// 위에서 본 칼날 베기: 플레이어(원점)를 중심으로 앞쪽 부채꼴을 휩쓰는 초승달.
// 초승달 칠하기·잔상·끝 반짝임·불꽃은 pixelfx melee/sword-slash.js(MIT, Copyright (c) 2026 Patch, Hugo Duprez;
// Sprite Fusion의 slash 기반)를 그대로 빌려 왔고, 옆에서 본 기울어진 타원을 위에서 본 원(sy=1, 회전 없음)으로 바꿨다.
// tools/bake_pfx.mjs가 pixelfx core를 넘겨 make(core)로 만든다. 0도 = 오른쪽, angle 옵션으로 방향을 돌려 굽는다.
export function make(core) {
  const { Particles, P, Rng, fit, clamp, smooth, ease, sparkle, TAU } = core;
  const meta = {
    name: "Top-down slash", size: [150, 150], origin: [75, 75], duration: 0.5, loop: false, fps: 30,
    options: { palette: ["#212f6b", "#2c58aa", "#3a8bd8", "#62c8f4", "#b8c9e8", "#e8f1ff", "#ffffff"], sparks: ["#fff3a6", "#ffe26b", "#ff8a2a", "#f2561d"], radius: 56, span: 2.2, seed: 2 },
  };
  const onArc = (s, r, a) => [s.cx + Math.cos(a) * r, s.cy + Math.sin(a) * r];
  function crescent(p, s, ta, L, W, age) {
    if (Math.abs(L) < 0.02 || W < 0.3) return;
    const R = s.ramp, n = R.length, dir = Math.sign(L), span = Math.abs(L), B = s.R + 2;
    p.shade(s.cx - B, s.cy - B, s.cx + B, s.cy + B, (x, y, out) => {
      const lx = x - s.cx, ly = y - s.cy, r = Math.hypot(lx, ly);
      if (r > s.R + 0.5 || r < s.R - W - 1) return;
      let u = (dir * (Math.atan2(ly, lx) - ta)) % TAU;
      if (u < 0) u += TAU;
      if (u > span) return;
      const v = u / span, w = W * Math.pow(Math.sin(Math.PI * Math.pow(v, 2.2)), 0.6);
      if (w < 0.35) return;
      const q = (s.R - r) / w;
      if (q < 0 || q > 1) return;
      const ci = q < 0.22 && age < 0.5 ? 0 : Math.round(q * (n - 1) * 0.75 + age * 2.4 - v * 0.8 + 0.4);
      out.c = R[n - 1 - clamp(ci, 0, n - 1)];
      out.a = Math.min(1, v / 0.4);
    });
    for (let u = 0; u <= span; u += 0.3) {
      const [x, y] = onArc(s, s.R - W * 0.4, ta + dir * u);
      p.glow(x, y, 5 + W, R[n - 3], 0.22 * (1 - age) * (u / span));
    }
  }
  function drawSlash(p, s, t) {
    const u = t - s.t0;
    if (u < 0) return;
    const span = s.a1 - s.a0, head = ease.outExpo(clamp(u / s.sweep)), tail = smooth(s.sweep + s.hold, s.sweep + s.hold + s.trail, u);
    const age = clamp(u / (s.sweep + s.hold + s.trail));
    if (tail < 1) crescent(p, s, s.a0 + span * tail, span * (head - tail), s.W * (1 - tail * 0.55), age);
    const th = 0.7 * (1 - clamp((u - s.sweep - s.hold) / (s.trail + 0.2)));
    if (tail > 0.02 && th > 0)
      for (let k = 0; k <= tail; k += 0.6 / (Math.abs(span) * s.R)) {
        const [x, y] = onArc(s, s.R - 0.5, s.a0 + span * k);
        p.dot(x, y, s.ramp[1], th * (0.4 + 0.6 * k));
      }
  }
  function create(o) {
    const C = fit(o.palette, 7), Rg = new Rng(o.seed), ps = new Particles({ rng: Rg, sparks: o.sparks });
    const R0 = o.radius, a0 = -o.span / 2, a1 = o.span / 2;
    const A = { cx: 0, cy: 0, R: R0, a0, a1, W: R0 * (12 / 42), t0: 0, sweep: 0.06, hold: 0.06, trail: 0.22, ramp: C };
    const E = { ...A, R: R0 * (33 / 42), W: R0 * (4.5 / 42), a0: a0 + (a1 - a0) * 0.1, a1: a1 - (a1 - a0) * 0.05, t0: 0.017, hold: 0.03, trail: 0.18, ramp: C.slice(0, 6) };
    const [tx, ty] = onArc(A, A.R - A.W * 0.3, A.a1), tdx = -Math.sin(A.a1), tdy = Math.cos(A.a1);
    let t = 0, landed = false;
    return {
      update(dt) {
        t += dt;
        if (!landed && t >= A.sweep) {
          landed = true;
          for (let i = 0; i < 7; i++) { const a = Math.atan2(tdy, tdx) + Rg.range(-0.5, 0.5), sp = Rg.range(150, 330); ps.spawn(P.SPARK, tx, ty, Math.cos(a) * sp, Math.sin(a) * sp, Rg.range(0.1, 0.25)); }
          for (let i = 0; i < 10; i++) { const a = a0 + (a1 - a0) * Rg.range(0.3, 1), [x, y] = onArc(A, A.R, a), sp = Rg.range(30, 90); ps.spawn(P.MOTE, x, y, Math.cos(a) * sp, Math.sin(a) * sp, Rg.range(0.2, 0.4), C[4 + Rg.int(0, 1)], 0.6); }
        }
        ps.update(dt);
      },
      draw(p) {
        drawSlash(p, E, t);
        drawSlash(p, A, t);
        const g = t - A.sweep * 0.6;
        if (g > 0 && g < 0.2) sparkle(p, tx, ty, 9 * ease.outBack(Math.min(1, g / 0.05)) * (1 - g / 0.2), C[5], C[3], 0.6);
        if (t < 0.25) { const [x, y] = onArc(A, A.R - 4, A.a0 + (A.a1 - A.a0) * ease.outExpo(clamp(t / A.sweep))); p.glow(x, y, 36, C[3], 0.45 * (1 - t / 0.25)); }
        ps.draw(p);
      },
    };
  }
  return { meta, create };
}
