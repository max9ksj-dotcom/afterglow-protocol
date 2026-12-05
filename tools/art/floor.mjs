// 맵 바닥 타일(32×32)을 pixelfx 방식으로 그린다(2026-12-05). 프레임 번호 i = 종류 k × 8 + 변형 s.
// 종류: 0 맨바닥, 1 금 간 바닥, 2 회로(짝수 변형 주황·홀수 하늘색), 3 수정(짝수 하늘색·홀수 보라), 4 돌무더기, 5 판(환기구·해치 등).
// 빛은 왼쪽 위에서: 튀어나온 것은 왼쪽 위가 밝고 오른쪽 아래가 어둡고, 파인 것은 그 반대. 잉크 외곽선 한 줄, 딱 끊어지는 색 단계.
// 판 경계(이음매)는 게임이 배경 덩어리를 만들 때 그린다(판이 1~2칸 크기로 섞이게) → 타일 가장자리 3px 안에는 무늬를 두지 않는다.
// mode 'glow': 회로·수정 타일(종류 2·3)의 빛 번짐만 그린다(프레임 i = (k − 2) × 8 + s). 게임이 맥동시키며 더하기로 겹친다.
import { libFor } from "./lib.mjs";
export function make(core) {
  const { hex, mix } = core;
  const L = libFor(core);
  const T = 32, M = 3;
  const meta = { name: "Afterglow floor", size: [64, 64], origin: [16, 16], duration: 48, loop: true, fps: 1, options: { mode: "base" } };
  const C = {}; // 바닥 색: 잉크, 그림자 둘, 바탕 둘(+어두운 얼룩), 밝음 셋
  for (const [k, v] of Object.entries({ k: "#080a17", d0: "#0c1024", d1: "#10152c", bd: "#12172f", b: "#141a33", b2: "#171e3a", l1: "#1c2445", l2: "#242d55", l3: "#323d70" })) C[k] = hex(v);
  const PAN = { f: hex("#192040"), hi: hex("#29335f"), sh: hex("#0d1127"), l3: hex("#3a4680") };
  const TRACE = [
    { c: hex("#b8481a"), m: hex("#6a2410"), b: hex("#ff9a3a"), g: hex("#ff8a2a") }, // 주황
    { c: hex("#2386b8"), m: hex("#124a6a"), b: hex("#8ae4ff"), g: hex("#5fd8ff") }, // 하늘색
  ];
  const XTAL = [
    { d: hex("#11507a"), m: hex("#2a9fd0"), l: hex("#5fd8ff"), r: hex("#c8f4ff"), w: hex("#ffffff"), g: hex("#5fd8ff") },
    { d: hex("#3a1670"), m: hex("#8a3ae0"), l: hex("#c684ff"), r: hex("#ecc8ff"), w: hex("#ffffff"), g: hex("#c684ff") },
  ];
  const ROCK = L.ramp5("#232b52", "#4d5a96", "#080a17");
  function rng(s) { s = (s * 2654435761) >>> 0; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  function draw(p, t, o) {
    const glowMode = o.mode === "glow", i = Math.round(t) + (glowMode ? 16 : 0), k = Math.floor(i / 8), s = i % 8;
    const R = rng(1013 + i * 7919), ri = (a, b) => a + Math.floor(R() * (b - a + 1));
    const B = new Int32Array(T * T).fill(C.b), mark = new Uint8Array(T * T); // mark: 1 무늬(겹치지 않게)
    const G = []; // 빛: [x, y, r, 색, 세기] 또는 선 [x0, y0, x1, y1, r, 색, 세기]
    const parts = []; // lib 조각(돌)
    const ok = (x, y) => x >= 0 && y >= 0 && x < T && y < T;
    const set = (x, y, c) => { if (ok(x, y)) B[y * T + x] = c; };
    const get = (x, y) => (ok(x, y) ? B[y * T + x] : -1);
    const ell = (cx, cy, rx, ry, f) => { for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) { const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry; if (u * u + v * v <= 1) f(x, y, u, v); } };
    // ── 바탕: 아주 옅은 얼룩·작은 점·패인 자국(어두운 점 + 오른쪽 아래 밝은 턱)
    const patches = ri(1, 2);
    for (let n = 0; n < patches; n++) { const px0 = ri(8, 23), py0 = ri(8, 23); for (let j = 0; j < 3; j++) ell(px0 + ri(-3, 3), py0 + ri(-2, 2), 1.5 + R() * 2.5, 1.2 + R() * 1.6, (x, y, u, v) => { if (u * u + v * v < 0.55 || (x + y) % 2) set(x, y, C.b2); }); }
    const specks = ri(3, 7);
    for (let n = 0; n < specks; n++) set(ri(M, T - 1 - M), ri(M, T - 1 - M), R() < 0.5 ? C.l1 : C.d1);
    const pit = (x, y) => { set(x, y, C.d0); set(x + 1, y + 1, C.l1); };
    const scratch = (x, y, dx, dy, n) => { for (let j = 0; j < n; j++) set(x + dx * j, y + dy * j, C.l1); };
    const pebble = (x, y) => { set(x, y, C.l2); set(x + 1, y, C.l1); set(x + 1, y + 1, C.d0); set(x + 2, y + 1, C.d1); };
    const bolt = (x, y, P = PAN) => { set(x, y, P.l3); set(x + 1, y, P.hi); set(x, y + 1, P.hi); set(x + 1, y + 1, C.k); };
    // 튀어나온 판: 잉크 테두리, 위·왼쪽 밝음, 아래·오른쪽 어두움
    const rbox = (x0, y0, x1, y1, P = PAN) => {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const e = x === x0 || x === x1 || y === y0 || y === y1;
        set(x, y, e ? C.k : y === y0 + 1 || x === x0 + 1 ? P.hi : y === y1 - 1 || x === x1 - 1 ? P.sh : P.f);
      }
      for (let x = x0 + 1; x <= x1; x++) set(x, y1 + 1, C.d0); // 바닥에 지는 그림자(오른쪽 아래)
      for (let y = y0 + 1; y <= y1 + 1; y++) set(x1 + 1, y, C.d0);
    };
    // 파인 홈(가로): 위 줄 잉크, 아래 줄 밝은 턱
    const slot = (x0, x1, y) => { for (let x = x0; x <= x1; x++) { set(x, y, C.k); if (x > x0) set(x, y + 1, PAN.hi); } };

    if (k === 0) {
      if (s === 1) { pit(ri(6, 24), ri(6, 24)); pit(ri(6, 24), ri(6, 24)); }
      if (s === 2) { const dy = R() < 0.5 ? 1 : -1; scratch(ri(6, 12), ri(10, 20), 1, dy, ri(4, 7)); scratch(ri(14, 20), ri(10, 20), 1, dy, ri(3, 5)); }
      if (s === 3) ell(ri(12, 19), ri(12, 19), 6 + R() * 3, 4 + R() * 2, (x, y, u, v) => { if (u * u + v * v < 0.6 || (x + y) % 2) set(x, y, C.b2); });
      if (s === 4) for (let n = ri(2, 3); n > 0; n--) pebble(ri(5, 25), ri(5, 25));
      if (s === 5) { // 그을음 + 가운데 꺼져 가는 잔광 불씨
        const cx = ri(13, 18) + 0.5, cy = ri(13, 18) + 0.5;
        for (let j = 0; j < 4; j++) { const a = R() * 6.28, rr = R() * 2.5; ell(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 3 + R() * 2.5, 2.2 + R() * 1.6, (x, y, u, v) => { const d = u * u + v * v; if (d < 0.4) set(x, y, C.d0); else if (get(x, y) !== C.d0 && (d < 0.75 || (x + y) % 2 === 0)) set(x, y, C.d1); }); }
        set(cx - 0.5, cy - 0.5, hex("#6a2410")); set(cx + 0.5, cy - 0.5, hex("#3a160c")); set(cx - 0.5, cy + 0.5, hex("#3a160c"));
      }
      if (s === 6) { const a = ri(7, 9), b = T - 2 - a; for (const [x, y] of [[a, a], [b, a], [a, b], [b, b]]) bolt(x, y, { l3: C.l3, hi: C.l2 }); }
      if (s === 7) { const y = ri(12, 19); for (let x = 6; x <= 25; x++) { set(x, y, C.k); set(x, y + 1, C.l1); } bolt(5, y - 3, { l3: C.l3, hi: C.l2 }); bolt(25, y + 2, { l3: C.l3, hi: C.l2 }); }
    }

    if (k === 1) {
      // 금: 한쪽에서 시작해 흔들리며 나아가는 잉크 선(가운데는 두껍게) + 갈래, 아래 턱은 밝게
      const crack = (x, y, dx, dy, n, thick) => {
        const pts = [];
        for (let j = 0; j < n; j++) {
          if (x < M || y < M || x > T - 1 - M || y > T - 1 - M) break;
          pts.push([x, y]); mark[y * T + x] = 1;
          if (thick && j > n * 0.2 && j < n * 0.75 && R() < 0.7) { pts.push([x + (dx ? 0 : 1), y + (dx ? 1 : 0)]); }
          if (dx) { x += dx; if (R() < 0.45) y += R() < 0.5 ? -1 : 1; } else { y += dy; if (R() < 0.45) x += R() < 0.5 ? -1 : 1; }
        }
        for (const [a, b] of pts) set(a, b, C.k);
        for (const [a, b] of pts) { const w = thick && get(a + 1, b) === C.k; if (get(a, b + 1) !== C.k) set(a, b + 1, w ? C.l3 : C.l2); if (get(a - 1, b) !== C.k && get(a - 1, b) !== C.l2 && get(a - 1, b) !== C.l3) set(a - 1, b, C.d0); if (get(a, b - 1) !== C.k && get(a, b - 1) !== C.l2 && get(a, b - 1) !== C.l3) set(a, b - 1, C.d1); }
        return pts;
      };
      const hor = s % 2 === 0, big = s >= 4;
      const main = hor ? crack(M, ri(9, 22), 1, 0, ri(20, 26), true) : crack(ri(9, 22), M, 0, 1, ri(20, 26), true);
      for (let n = big ? 3 : ri(1, 2); n > 0 && main.length > 6; n--) {
        const [x, y] = main[ri(3, main.length - 3)];
        hor ? crack(x, y, 0, R() < 0.5 ? -1 : 1, ri(4, big ? 9 : 6), false) : crack(x, y, R() < 0.5 ? -1 : 1, 0, ri(4, big ? 9 : 6), false);
      }
      if (s >= 6) for (let n = 0; n < 3; n++) { const [x, y] = main[ri(Math.floor(main.length * 0.3), Math.floor(main.length * 0.7))]; set(x, y, n ? hex("#5a1e0c") : hex("#8a3412")); }
      if (big) { // 깨져 들뜬 조각 몇 개
        for (let n = ri(2, 3); n > 0; n--) { const [x, y] = main[ri(2, main.length - 2)]; pebble(x + ri(-4, 3), y + ri(2, 4)); }
      }
    }

    if (k === 2) {
      // 회로: 바닥에 박힌 빛나는 선(가운데 1px) + 둘레 잉크 홈 + 오른쪽 아래 밝은 턱, 끝에 패드
      const P = TRACE[s % 2], core = new Set(), pads = [], segs = [];
      const put = (x, y) => { if (x >= M && y >= M && x <= T - 1 - M && y <= T - 1 - M) core.add(y * T + x); };
      const line = (x0, y0, x1, y1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), sx = Math.sign(x1 - x0), sy = Math.sign(y1 - y0); for (let j = 0; j <= n; j++) put(x0 + sx * j, y0 + sy * j); segs.push([x0, y0, x1, y1]); };
      const tr = s >= 2 && s < 4 ? (x, y) => [y, x] : (x, y) => [x, y]; // 세로 변형은 x·y 바꿈
      const L2 = (x0, y0, x1, y1) => { const a = tr(x0, y0), b = tr(x1, y1); line(a[0], a[1], b[0], b[1]); };
      const pad = (x, y, via) => { const [a, b] = tr(x, y); pads.push([a, b, via]); };
      if (s < 4) { // 2~3줄 버스, 45도로 한 번 꺾임
        const nb = s < 2 ? 2 : 3, D = ri(4, 6), dn = R() < 0.5 ? 1 : -1, y0 = dn > 0 ? ri(5, 26 - 4 * (nb - 1) - D) : ri(5 + D, 26 - 4 * (nb - 1)), xa = ri(11, 14), x0 = 5, x1 = 26;
        for (let j = 0; j < nb; j++) {
          const y = y0 + 4 * j, xb = dn > 0 ? xa - 2 * j : xa - 2 * (nb - 1 - j);
          const xs = x0 + (j % 2) * 2, xe = x1 - ((j + 1) % 2) * 2;
          L2(xs, y, xb, y); L2(xb, y, xb + D, y + dn * D); L2(xb + D, y + dn * D, xe, y + dn * D);
          pad(xs, y, j === 1); pad(xe, y + dn * D, false);
        }
      } else if (s < 6) { // 칩 하나 + 다리 선
        const cx0 = ri(10, 13), cy0 = ri(10, 13), cx1 = cx0 + ri(7, 9), cy1 = cy0 + ri(5, 7);
        L2(5, cy0 + 2, cx0, cy0 + 2); pad(5, cy0 + 2, false);
        L2(cx1, cy1 - 2, 26, cy1 - 2); pad(26, cy1 - 2, true);
        const xm = cx0 + 3; L2(xm, cy1, xm, cy1 + 3); L2(xm, cy1 + 3, xm + 4, cy1 + 7 > 26 ? 26 : cy1 + 7); pad(xm + 4, Math.min(26, cy1 + 7), false);
        segs.chip = [cx0, cy0, cx1, cy1];
      } else { // 한 줄 + 갈래 + 고리 패드
        const y = ri(9, 13), xb = ri(12, 17);
        L2(5, y, 26, y); pad(5, y, true); pad(26, y, false);
        L2(xb, y, xb + 6, y + 6); L2(xb + 6, y + 6, xb + 6, 25); pad(xb + 6, 25, s === 7);
        if (s === 7) { L2(9, y, 9, y - 4); pad(9, y - 4, false); }
      }
      // 홈(8방향 잉크) → 빛나는 선 → 패드
      for (const q of core) { const x = q % T, y = (q / T) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!core.has((y + dy) * T + x + dx)) set(x + dx, y + dy, C.k); }
      for (const q of core) { const x = q % T, y = (q / T) | 0; for (const [dx, dy] of [[1, 2], [2, 1], [2, 2]]) { const j = (y + dy) * T + x + dx; if (!core.has(j) && get(x + dx, y + dy) !== C.k && get(x + dx, y + dy) !== -1) set(x + dx, y + dy, C.l1); } }
      for (const q of core) set(q % T, (q / T) | 0, P.c);
      for (const [x, y, via] of pads) {
        if (via) { ell(x + 0.5, y + 0.5, 2.9, 2.9, (a, b) => set(a, b, C.k)); ell(x + 0.5, y + 0.5, 2.2, 2.2, (a, b, u, v) => set(a, b, u * u + v * v < 0.3 ? C.k : u + v < -0.2 ? P.b : P.c)); }
        else { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.abs(dx) === 2 || Math.abs(dy) === 2 ? C.k : dx + dy < 0 ? P.b : dx === 1 || dy === 1 ? P.m : P.c); }
        G.push([x + 0.5, y + 0.5, 9, P.g, 0.6]);
      }
      if (segs.chip) {
        const [x0, y0, x1, y1] = segs.chip;
        for (let x = x0 + 2; x <= x1 - 2; x += 2) { set(x, y0 - 1, P.m); set(x, y1 + 1, P.m); } // 칩 다리
        rbox(x0, y0, x1, y1, { f: hex("#1a1a2c"), hi: hex("#33344e"), sh: hex("#0e0e1a") });
        set(x0 + 2, y0 + 2, P.b); G.push([x0 + 2.5, y0 + 2.5, 4, P.g, 0.3]);
      }
      for (const sg of segs) if (Array.isArray(sg)) G.push([sg[0] + 0.5, sg[1] + 0.5, sg[2] + 0.5, sg[3] + 0.5, 6, P.g, 0.38]);
    }

    if (k === 3) {
      // 수정: 바닥 구멍에서 솟은 뾰족한 결정 3~5개(왼쪽 면 밝음, 가운데 능선, 끝 흰색)
      const X = XTAL[s % 2], big = s >= 4, cx = ri(14, 17), cy = ri(19, 22), n = big ? 5 : 3, hw = big ? 7 : 5;
      ell(cx + 3, cy + 1.5, hw + 1, 2.6, (x, y) => set(x, y, C.d0)); // 오른쪽 아래 그림자
      ell(cx, cy, hw, 2.4, (x, y, u, v) => set(x, y, v > 0.45 ? C.l2 : C.k)); // 구멍(아래 턱 밝음)
      const sh = [];
      for (let j = 0; j < n; j++) {
        const f = n === 1 ? 0 : j / (n - 1) - 0.5, mid = Math.abs(f) < 0.2;
        sh.push({ bx: cx + f * hw * 1.5 + (R() - 0.5), by: cy + 0.5, a: f * 1.1 + (R() - 0.5) * 0.25, len: (mid ? (big ? 17 : 14) : (big ? 11 : 9)) + R() * 3, w: mid ? 2.7 : 2.1, z: mid ? 1 : 0 });
      }
      sh.sort((a, b) => a.z - b.z || a.len - b.len);
      const isIn = (q, x, y) => {
        const ux = Math.sin(q.a), uy = -Math.cos(q.a), vx = Math.cos(q.a), vy = Math.sin(q.a), px = x + 0.5 - q.bx, py = y + 0.5 - q.by;
        const du = px * ux + py * uy, dv = px * vx + py * vy, tip = q.w * 1.6;
        if (du < -1 || du > q.len) return null;
        const hw2 = du < q.len - tip ? q.w : (q.w * (q.len - du)) / tip;
        return Math.abs(dv) <= hw2 ? [du, dv] : null;
      };
      for (const q of sh) {
        const pts = [];
        for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const h = isIn(q, x, y); if (h) pts.push([x, y, h]); }
        const inS = new Set(pts.map(([x, y]) => y * T + x));
        for (const [x, y] of pts) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!inS.has((y + dy) * T + x + dx) && y + dy < cy + 1) set(x + dx, y + dy, C.k);
        for (const [x, y, [du, dv]] of pts) {
          let c = dv < -0.55 ? X.l : dv > 0.55 ? X.m : du > q.len * 0.3 ? X.r : X.l;
          if (q.len - du < 1.6) c = X.w; else if (du < 2.2) c = X.d;
          set(x, y, c);
        }
        G.push([q.bx + Math.sin(q.a) * q.len * 0.5, q.by - Math.cos(q.a) * q.len * 0.5, big ? 13 : 11, X.g, 0.5]);
      }
      for (let m2 = ri(1, 3); m2 > 0; m2--) { const x = cx + (R() < 0.5 ? -1 : 1) * ri(hw + 2, hw + 5), y = cy + ri(-1, 3); set(x, y - 1, X.r); set(x, y, X.l); set(x + 1, y, X.m); set(x + 1, y + 1, C.d0); set(x - 1, y, C.k); set(x, y + 1, C.k); }
      G.push([cx + 0.5, cy, big ? 16 : 13, X.g, 0.35]);
    }

    if (k === 4) {
      // 돌무더기: 왼쪽 위에서 빛 받은 둥근 돌 + 오른쪽 아래 그림자 + 작은 자갈
      const rocks = [];
      if (s < 4) for (let n = ri(3, 4); n > 0; n--) rocks.push([ri(7, 24), ri(7, 24), 2.2 + R() * 1.8, 1.8 + R() * 1.2]);
      else if (s < 6) { const x = ri(13, 18), y = ri(13, 18); rocks.push([x, y, 5.5 + R(), 4.2 + R()]); rocks.push([x + ri(5, 7), y + ri(2, 4), 2.4, 2]); rocks.push([x - ri(6, 8), y + ri(1, 4), 2, 1.6]); }
      else { const x = ri(13, 18), y = ri(14, 18); for (let n = 0; n < 6; n++) rocks.push([x + (R() - 0.5) * 11, y + (R() - 0.5) * 7, 2.4 + R() * 2.4, 2 + R() * 1.6]); }
      rocks.sort((a, b) => a[1] - b[1]);
      for (const [x, y, rx, ry] of rocks) ell(x + 1.6, y + 1.4, rx + 0.6, ry * 0.8, (a, b) => set(a, b, C.d0));
      rocks.forEach(([x, y, rx, ry], j) => parts.push({ t: "e", x: Math.max(M + rx, Math.min(T - M - rx, x)), y: Math.max(M + ry, Math.min(T - M - ry, y)), rx, ry, rz: Math.min(rx, ry) * 0.8, z: j * 0.6, m: ROCK, g: "r" + j }));
      for (let n = ri(2, 4); n > 0; n--) pebble(ri(5, 25), ri(5, 25));
    }

    if (k === 5) {
      if (s === 0) { // 환기구
        rbox(6, 8, 25, 23); for (let y = 11; y <= 20; y += 3) slot(9, 22, y);
        bolt(7, 9); bolt(23, 9); bolt(7, 21); bolt(23, 21);
      }
      if (s === 1) { // 둥근 해치
        const cx = 15.5, cy = 15.5;
        for (let y = 2; y < 30; y++) for (let x = 2; x < 30; x++) {
          const dx = x + 0.5 - 16, dy = y + 0.5 - 16, r = Math.hypot(dx, dy), lit = dx + dy < -2, dk = dx + dy > 2;
          if (r <= 11.2 && r > 10.2) set(x, y, C.k);
          else if (r <= 10.2 && r > 8.2) set(x, y, lit ? PAN.hi : dk ? PAN.sh : PAN.f);
          else if (r <= 8.2 && r > 7.3) set(x, y, C.k);
          else if (r <= 7.3) set(x, y, dx + dy > 3 ? C.d1 : C.bd);
          if (r > 11.2 && r <= 12.2 && dx + dy > 3) set(x, y, C.d0);
        }
        for (let x = 10; x <= 21; x++) { set(x, 14, C.k); set(x, 15, PAN.hi); set(x, 16, PAN.f); set(x, 17, C.k); set(x, 18, C.d0); }
        set(10, 15, C.k); set(10, 16, C.k); set(21, 15, C.k); set(21, 16, C.k);
        for (const [a, b] of [[-6.4, -6.4], [5.6, -6.4], [-6.4, 5.6], [5.6, 5.6]]) bolt(Math.round(cx + a), Math.round(cy + b));
      }
      if (s === 2) { // 주의 줄무늬 판(빛바랜 노랑)
        rbox(5, 9, 26, 22);
        for (let y = 11; y <= 20; y++) for (let x = 7; x <= 24; x++) if (((x + y) >> 2) % 2 === 0) set(x, y, (x * 7 + y * 3) % 11 === 0 ? PAN.f : hex("#3a2a14"));
        bolt(6, 10); bolt(24, 10); bolt(6, 20); bolt(24, 20);
      }
      if (s === 3) { // 바닥 등
        rbox(11, 11, 20, 20);
        for (let y = 13; y <= 18; y++) for (let x = 13; x <= 18; x++) set(x, y, x === 13 || y === 13 ? C.k : x + y < 29 ? hex("#8ae4ff") : x + y < 33 ? hex("#3bbce8") : hex("#1f7aa8"));
        if (!glowMode) p.glow(16, 16, 5, hex("#5fd8ff"), 0.15);
      }
      if (s === 4) { // 배수구
        for (let y = 7; y < 25; y++) for (let x = 7; x < 25; x++) {
          const dx = x + 0.5 - 16, dy = y + 0.5 - 16, r = Math.hypot(dx, dy);
          if (r <= 8.2 && r > 7.2) set(x, y, C.k);
          else if (r <= 7.2 && r > 6) set(x, y, dx + dy < 0 ? PAN.sh : PAN.hi);
          else if (r <= 6) set(x, y, x % 3 === 0 || y % 3 === 0 ? PAN.f : C.k);
        }
      }
      if (s === 5) { // 덧댄 판 + 용접 자국
        rbox(8, 7, 24, 19); bolt(9, 8); bolt(21, 8); bolt(9, 16); bolt(21, 16);
        for (let x = 8; x <= 25; x += 2) set(x, 21, C.l2);
        for (let y = 8; y <= 20; y += 2) set(26, y, C.l2);
      }
      if (s === 6) { // 배관 덮개
        rbox(4, 12, 27, 19);
        for (let x = 9; x <= 23; x += 5) for (let y = 13; y <= 18; y++) { set(x, y, C.k); set(x + 1, y, PAN.hi); }
        bolt(5, 14); bolt(25, 14);
      }
      if (s === 7) { // 칠한 화살표(닳음)
        const pc = hex("#173a4e"), pl = hex("#1f5068");
        for (const ox of [7, 15]) for (let j = 0; j < 7; j++) for (let w = 0; w < 3; w++) {
          const x1 = ox + j + w, y1 = 9 + j, y2 = 23 - j;
          if (R() > 0.15) set(x1, y1, w === 0 ? pl : pc);
          if (j < 6 && R() > 0.15) set(x1, y2, pc);
        }
      }
    }

    if (glowMode) {
      for (const q of G) q.length === 5 ? p.glow(q[0], q[1], q[2], q[3], q[4]) : p.glowLine(q[0], q[1], q[2], q[3], q[4], q[5], q[6]);
      return;
    }
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) p.px(x, y, B[y * T + x]);
    if (parts.length) L.render(p, parts, [0, 0, T - 1, T - 1], { ink: C.k });
  }
  return { meta, draw };
}
