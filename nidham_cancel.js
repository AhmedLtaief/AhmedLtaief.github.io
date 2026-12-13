/* nidham_cancel.js - "cancel the last word" from the rig (25 Nov 2026).
   Python twin: nidham_desktop/nidham/cancel_core.py (same rules, same numbers; tests/test_cancel.py runs both).
   Two detectors, one sample at a time (the decoder's rate, 1 kHz):

   LongFist - from the EMG ENVELOPES (not the classifier). Fist = EVERY muscle channel above its fist threshold
     (FIST_FRAC x the calibrated full-fist level, model ML[2]). One event:
       'cancel' after CANCEL_MS of fist -> stop speech AND strike the last word, together. CANCEL_MS > SQ_MAX_MS (3 s),
                                           so a squeeze (0.3-3 s) can never be a cancel. A shorter fist (a squeeze,
                                           a fist gesture) never touches the speech (26 Nov 2026: no 'hush' any more).
     The fist ends when a channel stays under the threshold for OFF_MS.

   Shake - from the GYRO (rad/s, offset removed). The rate is projected on the axis of the first fast sample.
     A half-swing = the rate keeps one sign (outside a small dead band). It COUNTS when its peak >= RATE.
     Fires when REVERSALS (3) direction changes between counting half-swings happen with the first and the
     last peak within WINDOW_MS (1 s). A half-swing under RATE breaks the chain, so a normal flick
     (one big swing + small rebound) never fires, and slow drift (never >= RATE) never fires.

   Use:  const d = new NidhamCancel.Detector({fs: 1000, fistThr: [t1, t2], fist: true, shake: true, rate: 5});
         d.push([gx, gy, gz], [e1, e2])  -> null | {kind: 'cancel', method: 'fist'|'shake'}             */
(function (root) {
  'use strict';
  const D = {
    FIST_FRAC: 0.5, CANCEL_MS: 3200, OFF_MS: 100, SQ_MAX_MS: 3000,
    RATE: 5, REVERSALS: 3, WINDOW_MS: 1000, DEAD_FRAC: 0.2, REFRACT_MS: 1000,
    STILL_RATE: 1, STILL_MS: 300,          // after a shake: no gesture is decoded until |gyro| < 1 rad/s for 0.3 s
  };

  class LongFist {
    constructor(fs, thr, o = {}) {
      this.ms = 1000 / fs; this.thr = thr.slice();
      this.cancelMs = o.cancelMs ?? D.CANCEL_MS; this.offMs = o.offMs ?? D.OFF_MS;
      if (!(this.cancelMs > D.SQ_MAX_MS)) throw new Error('cancel fist must be longer than the longest squeeze (3 s)');
      this.ok = this.thr.length > 0 && this.thr.every(t => Number.isFinite(t) && t > 0);
      this.reset();
    }
    reset() { this.n = 0; this.low = 0; this.on = false; this.fired = false; }
    push(e) {
      if (!this.ok) return null;
      let all = true;
      for (let m = 0; m < this.thr.length; m++) if (!(e[m] > this.thr[m])) { all = false; break; }
      if (!this.on) { if (!all) return null; this.on = true; this.n = 0; this.low = 0; }
      this.n++;
      if (all) this.low = 0;
      else if (++this.low * this.ms >= this.offMs) { this.reset(); return null; }
      const held = (this.n - this.low) * this.ms;
      if (!this.fired && held >= this.cancelMs) { this.fired = true; return 'cancel'; }
      return null;
    }
  }

  class Shake {
    constructor(fs, o = {}) {
      this.fs = fs; this.ms = 1000 / fs;
      this.rate = o.rate ?? D.RATE; this.rev = o.reversals ?? D.REVERSALS;
      this.win = Math.round((o.windowMs ?? D.WINDOW_MS) / this.ms);
      this.dead = (o.deadFrac ?? D.DEAD_FRAC) * this.rate;
      this.refractN = Math.round((o.refractMs ?? D.REFRACT_MS) / this.ms);
      this.i = 0; this.refract = 0; this.reset();
    }
    reset() { this.u = null; this.cur = 0; this.peak = 0; this.peakI = 0; this.chain = []; this.quiet = 0; }
    close() {                              // the current half-swing ended
      if (this.cur === 0) return;
      if (this.peak >= this.rate) {
        this.chain.push(this.peakI);
        while (this.chain.length && this.peakI - this.chain[0] > this.win) this.chain.shift();
      } else { this.chain = []; this.u = null; }   // a small half-swing breaks the chain (flick rebound); new axis next time
    }
    push(g) {
      const i = this.i++;
      if (this.refract > 0) { this.refract--; return false; }
      const w = Math.hypot(g[0], g[1], g[2]);
      if (!Number.isFinite(w)) return false;
      if (!this.u) {
        if (w < this.rate) return false;
        this.u = [g[0] / w, g[1] / w, g[2] / w];
      }
      const p = g[0] * this.u[0] + g[1] * this.u[1] + g[2] * this.u[2];
      const s = p > this.dead ? 1 : p < -this.dead ? -1 : 0;
      if (s === 0) { if (++this.quiet > this.win) this.reset(); return false; }
      this.quiet = 0;
      if (s !== this.cur) {
        this.close();
        if (!this.u) { if (w < this.rate) return false; this.u = [g[0] / w, g[1] / w, g[2] / w]; this.cur = 1; this.peak = w; }
        else { this.cur = s; this.peak = Math.abs(p); }
        this.peakI = i;
      } else if (Math.abs(p) > this.peak) { this.peak = Math.abs(p); this.peakI = i; }
      // the current half-swing counts as soon as it is fast enough
      if (this.peak >= this.rate && this.chain.length >= this.rev && this.peakI - this.chain[this.chain.length - this.rev] <= this.win) {
        this.reset(); this.refract = this.refractN; return true;
      }
      return false;
    }
  }

  class Detector {
    // o: {fs, fistThr: [per channel], fist: bool, shake: bool, rate, cancelMs}
    constructor(o) {
      this.fs = o.fs || 1000;
      this.useFist = o.fist !== false; this.useShake = o.shake !== false;
      this.fist = new LongFist(this.fs, o.fistThr || [], { cancelMs: o.cancelMs });
      this.shake = new Shake(this.fs, { rate: o.rate });
      this.stillN = Math.round(D.STILL_MS * this.fs / 1000); this.muted = false; this.still = 0;
    }
    // -> null | {kind:'cancel', method} ; this.muted = true while the hand is still shaking after a shake cancel
    push(g, e) {
      if (this.useShake && this.shake.push(g)) { this.muted = true; this.still = 0; return { kind: 'cancel', method: 'shake' }; }
      if (this.muted) { this.still = Math.hypot(g[0], g[1], g[2]) < D.STILL_RATE ? this.still + 1 : 0; if (this.still >= this.stillN) this.muted = false; }
      const f = this.useFist ? this.fist.push(e) : null;
      return f ? { kind: f, method: 'fist' } : null;
    }
  }
  // fist threshold of each muscle from a decoder model (ML[2] = calibrated full-fist envelope level)
  const fistThr = (ML, frac = D.FIST_FRAC) => (ML && ML[2] ? ML[2].map(v => frac * v) : []);

  const api = { LongFist, Shake, Detector, fistThr, DEFAULTS: D };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NidhamCancel = api;
})(typeof window !== 'undefined' ? window : globalThis);
