// 무기 그림을 pixelfx 방식으로 그린다(2026-12-12, 그림 전체 교체 5단계). 오른쪽을 겨눈 옆모습, 원점은 손잡이(쥐는 곳), 빛은 왼쪽 위에서.
// 모양 14가지(shape): pulse 권총 · blade 검 · rail 긴 총 · grav 구체 지팡이 · orbit 파편 발사기 · arc 코일 · frost 얼음 지팡이 · mine 지뢰
//                     fz_slash 대검 · fz_core 핵 지팡이 · fz_storm 쌍열 총 · fz_rail 세 줄 레일 · fz_blade 회전 칼날
// 색 역할(pal): m 본체, l 밝은 부분(구슬·수정), a 어두운 부분(손잡이·몸통), e 빛나는 부분, s 칼날 금속
// 프레임: 0..N-1은 큰 그림(SC 2, 손에 든 무기·HUD·메뉴), N..2N-1은 같은 무기의 작은 그림(SC 1, 등에 멘 무기). 순서는 keys.
// 모양은 예전 무기 그림(WSH, 1칸 = 예전 1픽셀) 크기에 맞춰 설계: x -3.5 ~ 13.5, y -4.5 ~ 4.5 안.
import { libFor } from "./lib.mjs";
export function make(core) {
  const { mix } = core;
  const L = libFor(core), H = L.H;
  const meta = { name: "Afterglow weapons", size: [72, 40], origin: [16, 20], duration: 200, loop: true, fps: 1, options: { keys: [], shapes: {}, pals: {} } };
  const INK = "#14102a", WHITE = "#ffffff";
  const R = (c, k1 = 0.3, k2 = 0.32) => L.ramp5(mix(H(c), H(INK), k1), mix(H(c), H(WHITE), k2), INK, WHITE);
  const flat = (c) => () => H(c);
  // 칼날: 가운데 홈(fuller)을 밝게, 위쪽 가장자리를 반짝이게
  const bladePaint = (S, cy, edge) => (x, y, h, ti) => (Math.abs(y - cy) < 0.35 && x > 2.2 ? (edge ? H(edge) : S[3]) : y - cy < -0.75 ? S[Math.min(4, ti + 1)] : S[ti]);
  function parts(shape, P) {
    const m = R(P.m), a = R(P.a, 0.2, 0.28), l = R(P.l || mix(H(P.m), H(WHITE), 0.5)), s = R(P.s || "#dfe8f5", 0.45, 0.25), e = P.e;
    const q = [];
    const cap = (ax, ay, bx, by, r, mm, z, g, ex = {}) => q.push({ t: "c", ax, ay, bx, by, r, z, m: mm, g, ...ex });
    const ell = (x, y, rx, ry, mm, z, g, ex = {}) => q.push({ t: "e", x, y, rx, ry, z, m: mm, g, ...ex });
    if (shape === "pulse" || shape === "fz_storm") {
      const big = shape === "fz_storm";
      cap(0.2, 1, -0.6, 3.8, 1.2, a, 1, "grip");
      cap(-2.2, -0.6, 7.8, -0.6, big ? 2.3 : 1.9, m, 3, "body", { gloss: 24 });
      if (big) { cap(7.6, -1.8, 11.6, -1.8, 0.8, l, 2, "b1"); cap(7.6, 0.6, 11.6, 0.6, 0.8, l, 2, "b2"); ell(12, -0.6, 0.7, 2.4, a, 1, "mz"); }
      else { cap(7.6, -0.9, 12.2, -0.9, 1.0, l, 2, "barrel"); ell(12.5, -0.9, 0.7, 1.3, a, 1, "mz"); }
      cap(0.8, -2.9, 3.4, -2.9, 0.55, a, 2.5, "sight");
      ell(3.6, -0.7, 1.7, 1.0, m, 4.5, "cell", { paint: flat(e), emit: [e, 0.35, 4], noRim: true });
      if (big) ell(13.1, -0.6, 0.8, 0.8, m, 3, "spark", { paint: flat(e), emit: [e, 0.55, 4], noRim: true });
    } else if (shape === "blade" || shape === "fz_slash") {
      const big = shape === "fz_slash", L0 = big ? 13.4 : 13, r = big ? 1.8 : 1.35;
      ell(-3.3, 0, 0.9, 0.9, m, 2, "pommel", { gloss: 20 });
      cap(-2.8, 0, -0.3, 0, big ? 0.9 : 0.8, a, 1, "hilt", { paint: (x, y, h, ti) => (Math.floor((x + 9) * 1.4) % 2 ? a[Math.max(0, ti - 1)] : a[ti]) });
      cap(0.4, big ? -3.6 : -2.8, 0.4, big ? 3.6 : 2.8, big ? 1.0 : 0.85, m, 3, "guard", { gloss: 18 });
      if (big) { ell(0.4, -3.6, 0.8, 0.8, l, 3.5, "gw1", { gloss: 12 }); ell(0.4, 3.6, 0.8, 0.8, l, 3.5, "gw2", { gloss: 12 }); }
      cap(1.2, 0, L0, 0, r, s, 2.5, "blade", { r1: 0.3, gloss: 30, paint: bladePaint(s, 0, e), ...(e ? { emit: [e, 0.2, 6] } : {}) });
    } else if (shape === "rail" || shape === "fz_rail") {
      const big = shape === "fz_rail", rb = big ? 2.5 : 2.1, cy = -0.5;
      cap(-3.2, 1.2, 0.2, 0.2, 1.5, a, 1, "stock");
      cap(0.6, 1.2, 0.1, 3.9, 1.1, a, 1.5, "grip");
      const stripes = big ? [cy - 1.25, cy, cy + 1.25] : [cy];
      cap(-0.8, cy, 12.4, cy, rb, m, 3, "body", { gloss: 20, paint: (x, y, h, ti) => {
        if (x > 1 && x < 11.8 && stripes.some((sy) => Math.abs(y - sy) < 0.36)) return x > 10.6 ? H(P.e2 || "#fff27a") : H(WHITE);
        return m[ti];
      }, emit: [P.l || P.m, 0.22, 7] });
      cap(2.6, cy - rb - 0.9, 6.6, cy - rb - 0.9, 0.75, a, 2, "scope");
      ell(12.9, cy, 0.8, rb * 0.8, a, 2.5, "mz");
    } else if (shape === "grav" || shape === "fz_core") {
      const core = shape === "fz_core", oc = core ? 10.4 : 11.2, orr = core ? 2.9 : 2.5;
      cap(-3.3, 0, 8.4, 0, 0.85, a, 1, "shaft");
      ell(-3.4, 0, 0.9, 1.1, m, 1.5, "end");
      ell(8.6, 0, 0.9, 1.9, m, 2, "collar", { gloss: 16 });
      cap(8.9, -1.4, oc + 0.4, -orr - 0.6, 0.45, m, 2.2, "p1"); cap(8.9, 1.4, oc + 0.4, orr + 0.6, 0.45, m, 2.2, "p2");
      ell(oc, 0, orr, orr, core ? m : l, 3, "orb", { gloss: 10, emit: [core ? P.m : P.l || P.m, 0.5, core ? 8 : 6] });
      if (core) { ell(oc + 3.4, -2.2, 0.55, 0.55, l, 4, "d1", { emit: [P.l, 0.4, 3] }); ell(oc - 0.4, 3.9, 0.55, 0.55, l, 4, "d2", { emit: [P.l, 0.4, 3] }); }
    } else if (shape === "orbit") {
      cap(-3.3, 0, 4.6, 0, 1.25, a, 1, "handle", { paint: (x, y, h, ti) => (Math.abs(x - 1.5) < 0.45 ? m[Math.min(4, ti + 1)] : a[ti]) });
      ell(5.2, 0, 1.0, 1.9, m, 2, "collar");
      q.push({ t: "e", x: 8.4, y: 0, rx: 2.9, ry: 2.4, z: 3, m: m, g: "crystal", gloss: 12, paint: (x, y, h, ti) => (Math.abs(x - 8.4) / 2.9 + Math.abs(y) / 2.4 > 1.02 ? null : x < 8.4 && y < 0 ? m[Math.min(4, ti + 1)] : m[ti]), emit: [P.l || P.m, 0.35, 5] });
      for (const [x, y, r] of [[12.2, -3.2, 0.8], [13, 0.4, 0.9], [11.6, 3.3, 0.7]]) ell(x, y, r, r, l, 4, "s" + x, { gloss: 8 });
    } else if (shape === "arc") {
      cap(0.2, 1.2, -0.5, 3.8, 1.1, a, 1, "grip");
      cap(-2.6, 0, 8, 0, 1.9, a, 2, "body", { gloss: 22 });
      for (const x of [0.6, 2.6, 4.6, 6.6]) ell(x, 0, 0.6, 2.5, m, 3, "coil" + x, { gloss: 14 });
      cap(8.2, 0, 10.6, 0, 0.7, s, 2.5, "prong");
      for (const [x, y] of [[11.4, -1.1], [12.3, 0.4], [13.1, -0.6]]) ell(x, y, 0.6, 0.6, m, 4, "z" + x, { paint: flat(e), emit: [e, 0.45, 3], noRim: true });
    } else if (shape === "frost") {
      cap(-3.4, 0, 7.8, 0, 0.8, a, 1, "shaft");
      for (const x of [-1.4, 1.2]) ell(x, 0, 0.5, 1.15, m, 1.5, "w" + x);
      for (const [y, r] of [[-1.9, 0.85], [1.9, 0.85]]) q.push({ t: "e", x: 9.2, y, rx: r * 1.6, ry: r, z: 2.4, m: l, g: "side" + y, gloss: 10 });
      q.push({ t: "e", x: 10.8, y: 0, rx: 2.8, ry: 2.1, z: 3, m: l, g: "crystal", gloss: 8, paint: (x, y, h, ti) => (Math.abs(x - 10.8) / 2.8 + Math.abs(y) / 2.1 > 1.02 ? null : x < 10.8 && y < 0 ? l[Math.min(4, ti + 1)] : l[ti]), emit: [P.l || P.m, 0.4, 6] });
    } else if (shape === "mine") {
      ell(4.6, 0.3, 4.6, 2.8, m, 2, "body", { gloss: 18, paint: (x, y, h, ti) => (Math.abs(x - 4.6) < 0.55 ? a[ti] : m[ti]) });
      cap(4.6, -2.4, 4.6, -3.2, 1.0, a, 3, "cap");
      ell(4.6, -4.2, 0.85, 0.85, m, 3.5, "lamp", { paint: flat(e), emit: [e, 0.55, 4], noRim: true });
      for (const x of [0.8, 8.4]) ell(x, 0.4, 0.55, 0.9, a, 2.6, "stud" + x);
    } else if (shape === "fz_blade") {
      const cx = 5, A0 = 0.35;
      for (let i = 0; i < 4; i++) { const an = A0 + (i * Math.PI) / 2, ex = cx + Math.cos(an) * 4.4, ey = Math.sin(an) * 4.4; cap(cx, 0, ex, ey, 1.35, s, 2, "bl" + i, { r1: 0.25, gloss: 26 }); }
      ell(cx, 0, 2.2, 2.2, a, 3, "hub", { gloss: 14 });
      ell(cx, 0, 1.2, 1.2, m, 4, "core", { gloss: 8, emit: [P.m, 0.5, 5] });
    }
    return q;
  }
  function draw(p, t, o) {
    const N = o.keys.length, i = Math.round(t), key = o.keys[i % N], small = i >= N;
    if (!key) return;
    const shape = o.shapes[key], P = o.pals[key], SC = (o.scs || [2, 1])[small ? 1 : 0]; // scs: [손에 든 그림, 등에 멘 그림] 배율(2px 도트일 때 굽기 도구가 줄여서 넘김)
    // 작게 그릴 때(SC < 1) 가는 조각(칼날·손잡이·전선)이 사라지지 않게 반지름·반폭을 최소 0.6칸으로
    const mn = SC < 1 ? 0.6 : 0, cl = (v) => (v == null ? v : Math.max(mn, v));
    const q = L.scale(parts(shape, P), SC).map((r) => (mn ? { ...r, r: cl(r.r), r1: r.r1 == null ? r.r1 : Math.max(mn * 0.7, r.r1), rx: cl(r.rx), ry: cl(r.ry), w: cl(r.w), h: cl(r.h) } : r));
    L.render(p, q, L.bbox(q, 2), { ink: INK, rim: P.l || P.m, rimK: 0.35 });
  }
  return { meta, draw };
}
