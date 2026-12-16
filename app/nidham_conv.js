/* nidham_conv.js - conversation v2 (25 Nov 2026), shared by the website (index.html, guest.html) and the
   phone web app (nidham_app/web/, through lib/services/conv_web.dart).
   Nothing here is ever sent to a table: the conversation text lives in memory (and in this browser's
   local storage only when the user chooses "Keep on this phone"). Two-phone mode passes it through the
   private Realtime channel room:<id> (database rules: cloud/migrations/005_conversation.sql).

   window.NidhamConv:
     COMMANDS                      the 19 commands [{id:'UP', label:'Flick up'}, ...]
     roomId()                      random room id, 144 bits, base64url (24 characters)
     guestUrl(base, id)            link in the QR code: <base>guest.html#r=<id>
     qr(text) -> {n, m}            QR code (byte mode, level M), m[y][x] = 1 dark ; qrSvg(text, scale)
     Voice: speak(text, lang, id) / drop(id) / stop() / muted / setMuted(on)   read aloud (speechSynthesis) in a queue, ON by default
     Words: new Words(onChange)    add(text, extra) -> word, strikeLast() -> word|null, strike(id), list, clear()
     logCancel(method, src), cancelLog(), cancelLogCsv()            every cancel: time + method (no words)
     checkMsg(m) -> m | null       validates a 'conv' message from the room channel
     toText(items), share(text, name), download(text, name), keep(items), kept(), forget(i)

   Room channel room:<id>, event 'conv' (v:1):
     host -> guest  {kind:'word', id, text, place?} {kind:'cancel', id, method} {kind:'place', place}
                    {kind:'sync', words:[{id, text, struck}], place} {kind:'end'}
     guest -> host  {kind:'hello'} {kind:'cap', id, text, final} {kind:'bye'}                                     */
(function (root) {
  'use strict';
  const NAMES = ['UP', 'DOWN', 'LEFT', 'RIGHT', 'TWIST_CW', 'TWIST_CCW'];
  const LABELS = ['Flick up', 'Flick down', 'Flick left', 'Flick right', 'Twist clockwise', 'Twist anticlockwise'];
  const COMMANDS = [
    ...NAMES.map((n, i) => ({ id: n, label: LABELS[i] })),
    ...NAMES.map((n, i) => ({ id: 'PINCH_' + n, label: 'Pinch + ' + LABELS[i].toLowerCase() })),
    ...NAMES.map((n, i) => ({ id: 'FIST_' + n, label: 'Fist + ' + LABELS[i].toLowerCase() })),
    { id: 'SQUEEZE', label: 'Squeeze' },
  ];
  const WORD_MAX = 200, PLACE_MAX = 40;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
  };
  const clean = (t, max) => (typeof t === 'string' ? t.replace(/\s+/g, ' ').trim().slice(0, max) : '');

  /* ---------- room id + link ---------- */
  function roomId() {
    const b = new Uint8Array(18); crypto.getRandomValues(b);
    return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  const ROOM_RE = /^[A-Za-z0-9_-]{22,64}$/;
  function guestUrl(base, id) { return base.replace(/[^/]*$/, '') + 'guest.html#r=' + id; }

  /* ---------- QR code (ISO 18004: byte mode, error correction M, versions 1-10) ----------
     Checked against the Python 'qrcode' package, all 8 masks: nidham_desktop/tests/test_conv_js.py */
  const QRV = [null,   // [ec codewords per block, [blocks, data codewords], ...] for level M
    [10, [1, 16]], [16, [1, 28]], [26, [1, 44]], [18, [2, 32]], [24, [2, 43]], [16, [4, 27]], [18, [4, 31]],
    [22, [2, 38], [2, 39]], [22, [3, 36], [2, 37]], [26, [4, 43], [1, 44]]];
  const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  (() => { let x = 1; for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; } for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; })();
  const gmul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
  function rsEc(data, n) {
    let g = [1];
    for (let i = 0; i < n; i++) { const ng = new Array(g.length + 1).fill(0); for (let j = 0; j < g.length; j++) { ng[j] ^= g[j]; ng[j + 1] ^= gmul(g[j], EXP[i]); } g = ng; }
    const r = data.concat(new Array(n).fill(0));
    for (let i = 0; i < data.length; i++) { const c = r[i]; if (c) for (let j = 0; j < g.length; j++) r[i + j] ^= gmul(g[j], c); }
    return r.slice(data.length);
  }
  function bch(v, poly, bits) { let x = v << bits; const deg = Math.floor(Math.log2(poly)); while (x && Math.floor(Math.log2(x)) >= deg) x ^= poly << (Math.floor(Math.log2(x)) - deg); return (v << bits) | x; }
  const MASKS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x, y) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0];

  function qr(text, forceMask) {
    const bytes = Array.from(new TextEncoder().encode(text));
    let v = 1, cap = 0;
    for (; v <= 10; v++) { const t = QRV[v]; cap = t.slice(1).reduce((s, [b, d]) => s + b * d, 0); if (4 + (v < 10 ? 8 : 16) + 8 * bytes.length <= 8 * cap) break; }
    if (v > 10) throw new Error('text too long for the QR code');
    // data bits: mode 0100, count, bytes, terminator, pad
    const bits = [];
    const put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1); };
    put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => put(b, 8));
    put(0, Math.min(4, 8 * cap - bits.length)); while (bits.length % 8) bits.push(0);
    const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (let p = 0; data.length < cap; p++) data.push(p % 2 ? 0x11 : 0xec);
    // blocks + error correction, interleaved
    const ecn = QRV[v][0], blocks = []; let o = 0;
    for (const [nb, nd] of QRV[v].slice(1)) for (let b = 0; b < nb; b++) { const d = data.slice(o, o + nd); o += nd; blocks.push({ d, e: rsEc(d, ecn) }); }
    const cw = [], maxD = Math.max(...blocks.map(b => b.d.length));
    for (let i = 0; i < maxD; i++) for (const b of blocks) if (i < b.d.length) cw.push(b.d[i]);
    for (let i = 0; i < ecn; i++) for (const b of blocks) cw.push(b.e[i]);
    // function patterns
    const n = 17 + 4 * v, m = [], fn = [];
    for (let y = 0; y < n; y++) { m.push(new Array(n).fill(0)); fn.push(new Array(n).fill(false)); }
    const set = (x, y, d) => { if (x >= 0 && y >= 0 && x < n && y < n) { m[y][x] = d ? 1 : 0; fn[y][x] = true; } };
    for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]])
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const r = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, r !== 2 && r !== 4); }
    for (let i = 8; i < n - 8; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); }
    const al = ALIGN[v];
    for (const ay of al) for (const ax of al) {
      if ((ax === 6 && ay === 6) || (ax === 6 && ay === al[al.length - 1]) || (ax === al[al.length - 1] && ay === 6)) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    const fmtArea = () => { for (let i = 0; i < 9; i++) { fn[8][i] = fn[i][8] = true; } for (let i = 0; i < 8; i++) { fn[8][n - 1 - i] = fn[n - 1 - i][8] = true; } };
    fmtArea(); set(8, n - 8, 1);
    if (v >= 7) { const vb = bch(v, 0x1f25, 12); for (let i = 0; i < 18; i++) { const d = (vb >> i) & 1, a = Math.floor(i / 3), b = n - 11 + (i % 3); set(a, b, d); set(b, a, d); } }
    // data in the zig-zag
    let bi = 0;
    for (let x = n - 1; x > 0; x -= 2) {
      if (x === 6) x--;
      for (let k = 0; k < n; k++) {
        const y = ((n - 1 - x) >> 1) % 2 === 0 ? n - 1 - k : k;      // upward first
        for (const xx of [x, x - 1]) {
          if (fn[y][xx]) continue;
          m[y][xx] = bi < cw.length * 8 ? (cw[bi >> 3] >> (7 - (bi & 7))) & 1 : 0; bi++;
        }
      }
    }
    const withMask = mk => {
      const r = m.map(row => row.slice());
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fn[y][x] && MASKS[mk](x, y)) r[y][x] ^= 1;
      const f = bch((0 << 3) | mk, 0x537, 10) ^ 0x5412;                 // level M = 00
      for (let i = 0; i < 15; i++) {
        const d = (f >> i) & 1;
        if (i < 6) r[i][8] = d; else if (i < 8) r[i + 1][8] = d; else r[n - 15 + i][8] = d;
        if (i < 8) r[8][n - 1 - i] = d; else if (i < 9) r[8][7] = d; else r[8][14 - i] = d;
      }
      r[n - 8][8] = 1;
      return r;
    };
    const penalty = r => {
      let p = 0;
      for (let pass = 0; pass < 2; pass++) for (let a = 0; a < n; a++) {
        let run = 1;
        for (let b = 1; b < n; b++) { const c = pass ? r[b][a] : r[a][b], q = pass ? r[b - 1][a] : r[a][b - 1]; if (c === q) run++; else { if (run >= 5) p += run - 2; run = 1; } }
        if (run >= 5) p += run - 2;
        for (let b = 0; b + 10 < n; b++) {
          const s = []; for (let k = 0; k < 11; k++) s.push(pass ? r[b + k][a] : r[a][b + k]);
          const t = s.join('');
          if (t === '10111010000' || t === '00001011101') p += 40;
        }
      }
      for (let y = 0; y + 1 < n; y++) for (let x = 0; x + 1 < n; x++) { const c = r[y][x]; if (c === r[y][x + 1] && c === r[y + 1][x] && c === r[y + 1][x + 1]) p += 3; }
      let dark = 0; r.forEach(row => row.forEach(c => { dark += c; }));
      p += Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
      return p;
    };
    if (forceMask !== undefined) return { n, m: withMask(forceMask), v, mask: forceMask };
    let best = null;
    for (let k = 0; k < 8; k++) { const r = withMask(k), pv = penalty(r); if (!best || pv < best.p) best = { p: pv, r, k }; }
    return { n, m: best.r, v, mask: best.k };
  }
  function qrSvg(text, scale = 6) {
    const q = qr(text), b = 4, s = q.n + 2 * b;
    let d = '';
    for (let y = 0; y < q.n; y++) for (let x = 0; x < q.n; x++) if (q.m[y][x]) d += `M${x + b} ${y + b}h1v1h-1z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}" width="${s * scale}" height="${s * scale}" shape-rendering="crispEdges">` +
      `<rect width="${s}" height="${s}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }

  /* ---------- read aloud: ON by default, one mute button (saved in this browser) ---------- */
  // 26 Nov 2026: a QUEUE. A new word waits until the word being read is finished - it never cuts it.
  // drop(id) (a cancel) removes the struck word: if it is being read, the reading stops at once and the next
  // word in the queue (if any) starts; if it is still waiting, it is simply never read.
  const Voice = {
    muted: store.get('convMute', '0') === '1',
    q: [], cur: null,                                   // waiting [{id, text, lang}] / being read {id, u, t0}
    get ok() { return typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined'; },
    speaking() { return !!this.cur; },
    speak(text, lang, id) {
      if (this.muted || !this.ok || !text) return false;
      this.q.push({ id: id === undefined ? null : id, text, lang }); this.pump(); return true;
    },
    pump() {
      if (this.cur || this.muted || !this.q.length) return;
      const w = this.q.shift(), u = new SpeechSynthesisUtterance(w.text);
      if (w.lang) u.lang = w.lang;
      const done = () => { if (this.cur && this.cur.u === u) { this.cur = null; this.pump(); } };
      u.onend = u.onerror = done;
      this.cur = { id: w.id, u, t0: Date.now() };
      speechSynthesis.speak(u);
      // some browsers lose 'end': if nothing is speaking any more (after a 1 s start grace), go on
      const watch = () => { if (!this.cur || this.cur.u !== u) return;
        if (Date.now() - this.cur.t0 > 1000 && !speechSynthesis.speaking && !speechSynthesis.pending) done(); else setTimeout(watch, 250); };
      setTimeout(watch, 250);
    },
    drop(id) {                                          // a cancelled word: never read, or stopped now
      if (id === null || id === undefined) return false;
      const n = this.q.length; this.q = this.q.filter(w => w.id !== id);
      if (this.cur && this.cur.id === id) { this.cur = null; speechSynthesis.cancel(); setTimeout(() => this.pump(), 60); return true; }
      return this.q.length !== n;
    },
    stop() { this.q = []; this.cur = null; if (this.ok) speechSynthesis.cancel(); },   // mute, end, the guest's phone takes over
    setMuted(on) { this.muted = !!on; store.set('convMute', on ? '1' : '0'); if (on) this.stop(); },
  };

  /* ---------- the deaf user's words, with strike-through ---------- */
  class Words {
    constructor(onChange) { this.list = []; this.next = 1; this.onChange = onChange || (() => {}); }
    add(text, extra) {
      const t = clean(text, WORD_MAX); if (!t) return null;
      const w = Object.assign({ id: this.next++, text: t, struck: false, at: Date.now() }, extra || {});
      this.list.push(w); if (this.list.length > 500) this.list.shift();
      this.onChange(w, 'add'); return w;
    }
    strikeLast() {                                      // each cancel strikes the word before, back to the first
      for (let i = this.list.length - 1; i >= 0; i--) if (!this.list[i].struck) { this.list[i].struck = true; this.onChange(this.list[i], 'strike'); return this.list[i]; }
      return null;
    }
    strike(id) { const w = this.list.find(x => x.id === id); if (w && !w.struck) { w.struck = true; this.onChange(w, 'strike'); } return w || null; }
    clear() { this.list = []; this.onChange(null, 'clear'); }
  }

  /* ---------- cancel log: time + method + where it came from, never the words ---------- */
  function cancelLog() { try { return JSON.parse(store.get('nidhamCancelLog', '[]')) || []; } catch (e) { return []; } }
  function logCancel(method, src) {
    const l = cancelLog(); l.push({ t: new Date().toISOString(), method, src: src || '' });
    store.set('nidhamCancelLog', JSON.stringify(l.slice(-5000))); return l.length;
  }
  const cancelLogCsv = () => 'time,method,source\n' + cancelLog().map(r => `${r.t},${r.method},${r.src}`).join('\n') + '\n';

  /* ---------- messages from the room channel: never trust them ---------- */
  const KINDS = { word: 1, cancel: 1, place: 1, sync: 1, end: 1, hello: 1, cap: 1, bye: 1 };
  function checkMsg(m) {
    if (!m || typeof m !== 'object' || m.v !== 1 || !KINDS[m.kind]) return null;
    const o = { v: 1, kind: m.kind };
    const id = Number.isInteger(m.id) && m.id >= 0 && m.id < 1e9 ? m.id : null;
    if (m.kind === 'word') { o.text = clean(m.text, WORD_MAX); o.id = id; o.place = clean(m.place, PLACE_MAX); if (!o.text || id === null) return null; }
    else if (m.kind === 'cancel') { o.id = id; o.method = ['fist', 'shake', 'button'].includes(m.method) ? m.method : 'button'; }
    else if (m.kind === 'place') { o.place = clean(m.place, PLACE_MAX); if (!o.place) return null; }
    else if (m.kind === 'cap') { o.text = clean(m.text, 400); o.id = id; o.final = m.final === true; if (id === null) return null; }
    else if (m.kind === 'sync') {
      if (!Array.isArray(m.words)) return null;
      o.words = m.words.slice(-200).map(w => ({ id: Number.isInteger(w && w.id) ? w.id : -1, text: clean(w && w.text, WORD_MAX), struck: !!(w && w.struck) }))
        .filter(w => w.text && w.id >= 0);
      o.place = clean(m.place, PLACE_MAX);
    }
    return o;
  }

  /* ---------- end of the conversation: delete / keep on this device / share as text ---------- */
  const hm = t => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  // items: [{at, who: 'me'|'them', text, struck}]
  function toText(items) {
    const d = items.length ? new Date(items[0].at) : new Date();
    return `GesTalk conversation - ${d.toLocaleDateString()}\n\n` +
      items.map(i => `${hm(i.at)}  ${i.who === 'me' ? 'Me' : 'They'}: ${i.struck ? '(cancelled) ' : ''}${i.text}`).join('\n') + '\n';
  }
  function download(text, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    a.download = name || 'nidham_conversation.txt'; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  async function share(text, name) {                    // system share sheet when there is one, else a .txt download
    if (navigator.share) {
      try { await navigator.share({ title: 'GesTalk conversation', text }); return 'shared'; }
      catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
    }
    download(text, name); return 'downloaded';
  }
  function kept() { try { return JSON.parse(store.get('nidhamConvKept', '[]')) || []; } catch (e) { return []; } }
  function keep(items) {
    const k = kept(); k.unshift({ at: Date.now(), items: items.slice(-1000) });
    return store.set('nidhamConvKept', JSON.stringify(k.slice(0, 50)));
  }
  function forget(i) { const k = kept(); k.splice(i, 1); store.set('nidhamConvKept', JSON.stringify(k)); }

  const api = { COMMANDS, WORD_MAX, PLACE_MAX, ROOM_RE, roomId, guestUrl, qr, qrSvg, Voice, Words, logCancel, cancelLog, cancelLogCsv,
                checkMsg, toText, download, share, keep, kept, forget, clean };
  // JSON helpers for the phone app (Dart talks to it with strings)
  api.qrJson = text => JSON.stringify(qr(text).m);
  api.cancelLogJson = () => JSON.stringify(cancelLog());
  api.keptJson = () => JSON.stringify(kept());
  api.keepJson = s => keep(JSON.parse(s));
  api.toTextJson = s => toText(JSON.parse(s));
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NidhamConv = api;
})(typeof window !== 'undefined' ? window : globalThis);
