/* Phrase-book matcher (23 Nov 2026): is what the speaker just said one of the prepared pieces (talk_phrases.js)?
   Words are compared loosely (numbers as digits, plural 's' dropped, small spelling slips allowed), small words
   ('the', 'is', ...) are ignored. Two numbers per piece and what was heard:
     cover = how much of the piece was heard,  prec = how much of what was heard belongs to the piece.
   Early (while still speaking, 'partial'): the start of a piece is enough (prec high, 3+ words) -> shown before the end.
   Final: the piece must be mostly heard. Pieces near the last one shown win a tie (the talk goes forward).
   window.NidhamMatch.make(phrases) -> { match(text, final) -> [index, ...] | null, cursor, reset() }
   Works in the browser and in node (module.exports) for tests. */
(function (root) {
  const NUM = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
    nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  const STOP = new Set(('a an the is are was were be been am of to in on at for with as by from and or but so if it its ' +
    'i my me we our you your this that these those there here do does did will would can could have has had just then ' +
    'also very really um uh okay ok').split(' '));
  function tokens(t) {
    t = String(t || '').toLowerCase().replace(/%/g, ' percent ').replace(/(\d),(\d)/g, '$1$2')
      .replace(/(\d)\.(\d)/g, '$1 point $2').replace(/[-–—/]/g, ' ').replace(/[^a-z0-9' ]+/g, ' ');
    const out = [];
    for (let w of t.split(/\s+/)) {
      w = w.replace(/^'+|'+$/g, '').replace(/'s$/, '');
      if (!w) continue;
      if (w in NUM) w = String(NUM[w]);
      if (STOP.has(w)) continue;
      if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
      out.push(w);
    }
    return out;
  }
  function lev1(a, b) {                                  // edit distance <= 1 ?
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, d = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++d > 1) return false;
      if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
    }
    return d + (a.length - i) + (b.length - j) <= 1;
  }
  const same = (a, b) => a === b || (a.length >= 5 && b.length >= 5 && a.slice(0, 5) === b.slice(0, 5)) ||
                         (a.length >= 4 && b.length >= 4 && lev1(a, b));
  function sentences(t) {
    return (String(t || '').match(/[^.!?]+[.!?]*/g) || []).map(s => s.trim()).filter(Boolean);
  }

  function make(phrases) {
    const P = phrases.map(p => [...new Set(tokens(p.en))]);
    const M = { cursor: -1 };
    function score(i, H) {
      const p = P[i];
      if (!p.length || !H.length) return null;
      const m = p.filter(w => H.some(h => same(w, h))).length;
      const used = H.filter(h => p.some(w => same(w, h))).length;
      return { i, m, cover: m / p.length, prec: used / H.length, n: p.length };
    }
    function near(i) {                                   // the talk goes forward: the next few pieces are expected
      const c = M.cursor;
      if (phrases[i].s === 0) return 0;                  // question-time pieces: anywhere
      if (c < 0) return i < 6 ? 0.08 : 0;
      return i > c && i <= c + 4 ? 0.08 : i === c ? 0.04 : 0;
    }
    function best(text, final) {
      const H = tokens(text);
      if (!H.length) return null;
      let top = null;
      for (let i = 0; i < P.length; i++) {
        const s = score(i, H);
        if (!s || !s.m) continue;
        let ok;
        if (s.n <= 2) ok = final && s.cover === 1 && H.length <= s.n;                // short pieces: all of it, nothing more, never early
        else if (final) ok = (s.cover >= 0.6 && s.prec >= 0.5) || (s.prec >= 0.8 && s.m >= 3) || (s.prec === 1 && s.m >= 2);   // last: one sentence of a 2-sentence piece
        else ok = s.prec >= 0.75 && s.m >= 3 && s.cover >= 0.4;                     // early: a clear start of the piece
        if (!ok) continue;
        s.v = s.cover * 0.6 + s.prec * 0.4 + near(i);
        if (!top || s.v > top.v) top = s;
      }
      return top;
    }
    M.match = (text, final) => {
      if (!final) {                                      // speaking: look at the sentence being said now
        const ss = sentences(text), cur = ss[ss.length - 1] || '';
        const b = best(cur, false) || (ss.length > 1 ? best(ss.slice(-2).join(' '), false) : null);
        if (!b) return null;
        M.cursor = b.i; M.cover = b.cover; return [b.i];   // cover: how much of the piece is said so far (for typing)
      }
      // a finished piece of speech: every real sentence in it must be in the phrase book, else null (-> translator)
      const whole = best(text, true), parts = [];
      for (const s of sentences(text)) {
        const b = best(s, true);
        if (b) { if (!parts.includes(b.i)) parts.push(b.i); }
        else if (tokens(s).length >= 2) return null;                               // a real sentence we do not know
      }
      const r = parts.length ? parts : whole ? [whole.i] : null;
      if (r) { M.cursor = r[r.length - 1]; M.cover = 1; }
      return r;
    };
    M.reset = () => { M.cursor = -1; };
    M.tokens = tokens;
    return M;
  }
  const api = { make, tokens };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NidhamMatch = api;
})(typeof window !== 'undefined' ? window : globalThis);
