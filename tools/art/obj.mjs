// 구조물·아이템을 pixelfx 방식으로 그린다(2026-12-05). 원점은 물체 자리(게임의 o.x, o.y), 빛은 왼쪽 위에서.
// kind: shrine 충전 신전 받침 · crystal 신전 위에 떠 있는 수정(회전) · chest 보급 상자 · chesto 열린 상자 · fount 회복 샘(물 움직임)
//       obel 도전 비석(룬이 아래에서 위로 맥동) · pot 금화 항아리 · coin 금화(회전)
//       gem 경험치 보석(shape di 마름모·or 구슬·dr 물방울·sq 사각 컷·st 별·cr 결정, col [어두움, 중간, 밝음], sz 크기, 반짝임)
//       cap 보급 캡슐(col 색, sym 기호 h 십자·m 자석·b 번개)
// 구조물은 작은 단위로 설계하고 sc배(기본 2)로 키워 1px 격자로 그린다(예전 16칸 그림 ×3과 비슷한 크기).
import { libFor } from "./lib.mjs";
export function make(core) {
  const { hex, mix, TAU } = core;
  const L = libFor(core), H = L.H;
  const meta = {
    name: "Afterglow objects", size: [104, 124], origin: [52, 88], duration: 4, loop: true, fps: 10,
    options: { kind: "shrine", per: 1, shape: "di", col: ["#1a4fb0", "#2a8cff", "#8fd0ff"], sz: 1, sym: "h" },
  };
  const INK = "#14102a", ink = H(INK);
  const STONE = L.ramp5("#3c4478", "#a2acdf", INK), DARK = L.ramp5("#262c4e", "#5a6496", INK);
  const CYAN = L.ramp5("#2a6a90", "#5fd8ff", INK, "#ffffff");
  const WOOD = L.ramp5("#5a2c10", "#b0743a", INK), GOLD = L.ramp5("#a06a10", "#ffd24a", INK, "#fff8d0"), CLAY = L.ramp5("#a04a1c", "#f0a060", INK, "#ffe0b0");
  const WATER = L.ramp5("#1f8a5a", "#7dffb0", INK, "#e8fff0"), METAL = L.ramp5("#2c335c", "#8a94c8", INK);
  const RUNE = [H("#4a1418"), H("#8a1a1a"), H("#e0302a"), H("#ff7a6a"), H("#ffd0c0")];
  const LIGHT = L.N(-0.6, -0.75, 0.65);
  const toneOf = (n) => { const v = 0.16 + Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) * 0.95; return v > 0.8 ? 3 : v > 0.52 ? 2 : v > 0.27 ? 1 : 0; };
  // 위쪽 면이 보이게: 상자 조각의 위 가장자리 줄은 한 단계 밝게
  const topLit = (m, top, k = 1.2) => (x, y, h, ti) => (y - top < k ? m[Math.min(4, ti + 1)] : m[ti]);
  // 직접 칠한 픽셀 묶음(Map "x,y" → 색)을 그리고 바깥에 잉크 외곽선
  function blit(p, buf, outline = true) {
    for (const [k, c] of buf) { const [x, y] = k.split(",").map(Number); p.px(x, y, c); }
    if (!outline) return;
    for (const [k] of buf) { const [x, y] = k.split(",").map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!buf.has(x + dx + "," + (y + dy))) p.px(x + dx, y + dy, ink); }
  }
  // 다각형 안(짝홀 규칙)
  const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
  // 면 깎은 보석: 다각형 꼭짓점에서 가운데(높이 h) 꼭대기로 이어지는 삼각형 면마다 평평한 명암. table이면 가운데 평평한 면
  function facet(P, cx, cy, h, ramp, table) {
    const buf = new Map(), [x0, x1, y0, y1] = [Math.min(...P.map((q) => q[0])), Math.max(...P.map((q) => q[0])), Math.min(...P.map((q) => q[1])), Math.max(...P.map((q) => q[1]))];
    const T = table ? P.map(([x, y]) => [cx + (x - cx) * table, cy + (y - cy) * table]) : null;
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
      const px = x + 0.5, py = y + 0.5;
      if (!inPoly(P, px, py)) continue;
      let ti;
      if (T && inPoly(T, px, py)) ti = 2 + (px - cx + (py - cy) < -1 ? 1 : 0);
      else {
        const a = Math.atan2(py - cy, px - cx);
        let best = 0, bd = 1e9;
        for (let i = 0; i < P.length; i++) { const q = P[i], r = P[(i + 1) % P.length], am = Math.atan2((q[1] + r[1]) / 2 - cy, (q[0] + r[0]) / 2 - cx); let d = Math.abs(a - am); if (d > Math.PI) d = TAU - d; if (d < bd) { bd = d; best = i; } }
        const q = P[best], r = P[(best + 1) % P.length], A = [q[0] - cx, q[1] - cy, -h], B = [r[0] - cx, r[1] - cy, -h];
        let n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]]; if (n[2] < 0) n = n.map((v) => -v);
        ti = toneOf(L.N(n[0], n[1], n[2]));
      }
      buf.set(x + "," + y, H(ramp[ti]));
    }
    return buf;
  }

  function draw(p, t, o) {
    const ph = ((t % o.per) / o.per) * TAU, k = o.kind, parts = [], over = []; // over: 그린 뒤 덧칠할 픽셀 [x, y, 색]
    let SC = o.sc || 2, rim = null;
    if (k === "shrine") {
      parts.push({ t: "b", x: 0, y: 4.5, w: 7.5, h: 1.6, bev: 1, rz: 1.5, z: 0, m: STONE, g: "b", paint: topLit(STONE, 2.9) });
      parts.push({ t: "b", x: 0, y: 1.6, w: 5.6, h: 1.4, bev: 1, rz: 1.5, z: 1, m: STONE, g: "s", paint: topLit(STONE, 0.2) });
      parts.push({ t: "b", x: 0, y: -5.8, w: 3.4, h: 6, bev: 1.2, rz: 2, z: 2, m: STONE, g: "c", paint: (x, y, h, ti) => {
        if (Math.abs(x) < 0.6 && y > -10.5 && y < -1.5 && Math.floor(y + 20) % 3 !== 0) return ti >= 2 ? CYAN[4] : CYAN[3];
        if (Math.abs(Math.abs(x) - 1.9) < 0.45 && y > -9 && y < -3 && Math.floor(y + 20) % 2 === 0) return CYAN[2];
        return STONE[ti];
      } });
      parts.push({ t: "b", x: 0, y: -12.6, w: 5, h: 1.4, bev: 1, rz: 1.5, z: 3, m: STONE, g: "k", paint: topLit(STONE, -14) });
      parts.push({ t: "e", x: 0, y: -14.6, rx: 4.4, ry: 1.5, rz: 1, z: 4, m: STONE, g: "w", paint: (x, y, h, ti) => (((x / 3.2) ** 2 + ((y + 14.4) / 0.9) ** 2) < 1 ? CYAN[2] : STONE[Math.min(4, ti + 1)]) });
      for (const sx of [-1, 1]) {
        parts.push({ t: "c", ax: sx * 5.6, ay: 3.2, bx: sx * 6.3, by: 0.6, r: 0.9, r1: 0.3, z: 2.5, m: CYAN, g: "x" + sx, gloss: 6 });
        parts.push({ t: "c", ax: sx * 4.6, ay: 3.4, bx: sx * 4.9, by: 1.6, r: 0.7, r1: 0.25, z: 2.6, m: CYAN, g: "y" + sx, gloss: 6 });
      }
      parts.push({ t: "e", x: 0, y: -15, rx: 0.1, ry: 0.1, z: -99, m: CYAN, emit: ["#5fd8ff", 0.35, 7] });
      parts.push({ t: "e", x: 0, y: -6, rx: 0.1, ry: 0.1, z: -99, m: CYAN, emit: ["#5fd8ff", 0.2, 6] });
    }
    if (k === "crystal") { // 회전하는 팔면체: 가운데 고리 꼭짓점 4개가 돌아간다
      const S2 = o.sc || 2, cy = -24.5, top = cy - 4.8, bot = cy + 4.6, R = 3.9, buf = new Map(), ring = [];
      for (let i = 0; i < 4; i++) { const a = ph / 4 + (i * TAU) / 4; ring.push([R * Math.cos(a), cy, R * Math.sin(a)]); }
      const sil = [[0, top], [R, cy], [0, bot], [-R, cy]];
      for (let y = Math.floor((top - 0.5) * S2); y <= Math.ceil((bot + 0.5) * S2); y++) for (let x = Math.floor(-R * S2) - 1; x <= Math.ceil(R * S2) + 1; x++) {
        const px = (x + 0.5) / S2, py = (y + 0.5) / S2;
        if (!inPoly(sil, px, py)) continue;
        const up = py < cy, apex = [0, up ? top : bot, 0];
        let best = null, bz = -1e9;
        for (let i = 0; i < 4; i++) {
          const A = ring[i], B = ring[(i + 1) % 4], zm = (A[2] + B[2]) / 2;
          const lo = Math.min(A[0], B[0]), hi = Math.max(A[0], B[0]);
          if (px < lo - 0.01 || px > hi + 0.01 || zm < bz) continue;
          bz = zm; best = [A, B];
        }
        if (!best) continue;
        const [A, B] = best, u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [apex[0] - A[0], apex[1] - A[1], apex[2] - A[2]];
        let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        if (n[2] < 0) n = n.map((q) => -q); // 바깥(보는 쪽 +z)을 향하게
        const ti = toneOf(L.N(n[0], n[1], n[2]));
        buf.set(x + "," + y, H(CYAN[Math.min(4, ti + (up ? 1 : 0))]));
      }
      blit(p, buf);
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (Math.sin(ph * 2) > 0.6) p.px(Math.round(-2.2 * S2) + dx, Math.round((cy - 2) * S2) + dy, H(dx || dy ? "#c8f4ff" : "#ffffff"));
      p.glow(0, cy * S2, 16 * S2 / 2.2, H("#5fd8ff"), 0.45);
      return;
    }
    if (k === "chest" || k === "chesto") {
      const op = k === "chesto";
      const band = (x) => Math.abs(Math.abs(x) - 6.2) < 0.9;
      parts.push({ t: "b", x: 0, y: 3.6, w: 9.4, h: 3.6, bev: 1, rz: 2, z: 3, m: WOOD, g: "body", paint: (x, y, h, ti) => {
        if (band(x) || y > 6.4) return GOLD[Math.min(3, ti + 1)];
        if (Math.abs(y - 3.6) < 0.35 || Math.abs(y - 1.6) < 0.3) return WOOD[Math.max(0, ti - 1)];
        return WOOD[ti];
      } });
      parts.push({ t: "b", x: 0, y: 2.1, w: 1.7, h: 1.9, bev: 0.8, rz: 1, z: 5.5, m: GOLD, g: "lock", paint: (x, y, h, ti) => (Math.abs(x) < 0.45 && y > 1.9 && y < 3.1 ? ink : GOLD[ti]) });
      if (!op) parts.push({ t: "b", x: 0, y: -2.2, w: 9.4, h: 3.2, bev: 1.6, rr: 2.6, rz: 2.4, z: 2, m: WOOD, g: "lid", paint: (x, y, h, ti) => {
        if (band(x)) return GOLD[Math.min(4, ti + 1)];
        if (y > 0.4) return GOLD[Math.max(1, ti)];
        if (Math.abs(y + 2.6) < 0.3) return WOOD[Math.max(0, ti - 1)];
        return WOOD[ti];
      } });
      else {
        // 뒤로 젖힌 뚜껑(안쪽 면이 보임) + 안의 금화 더미(빛남)
        parts.push({ t: "b", x: 0, y: -4.4, w: 9.4, h: 3.4, bev: 1, rr: 1, rz: 1, z: -3, m: WOOD, g: "lid", paint: (x, y, h, ti) => (band(x) || y < -7.2 ? GOLD[Math.max(1, ti)] : WOOD[Math.max(0, ti - 2)]) });
        parts.push({ t: "b", x: 0, y: 0.1, w: 8.6, h: 1.1, bev: 0.4, rz: 0.4, z: 1, m: WOOD, g: "in", paint: () => WOOD[0] });
        for (const [cx, cy, r] of [[-5.5, -0.4, 1.6], [-3, -1.1, 1.8], [-0.4, -1.4, 2], [2.4, -1, 1.8], [5, -0.5, 1.6], [-1.8, 0.2, 1.4], [1.4, 0.1, 1.4]]) parts.push({ t: "e", x: cx, y: cy, rx: r, ry: r * 0.75, rz: r * 0.6, z: 1.5, m: GOLD, g: "coin", gloss: 10 });
        parts.push({ t: "e", x: 0, y: -1.5, rx: 0.1, ry: 0.1, z: -99, m: GOLD, emit: ["#ffd24a", 0.45, 14] });
      }
    }
    if (k === "fount") {
      parts.push({ t: "e", x: 0, y: 2.6, rx: 11.2, ry: 4.2, rz: 2.5, z: 0, m: STONE, g: "basin" });
      parts.push({ t: "e", x: 0, y: 2, rx: 9.2, ry: 2.9, rz: 0.6, z: 3, m: WATER, g: "water", sharp: true, paint: (x, y, h, ti) => {
        const r = Math.hypot(x / 9.2, (y - 2) / 2.9), w = (r * 9 - t * 6) % 3;
        if (r > 0.86) return WATER[1];
        return w > 0 && w < 0.7 ? WATER[3] : WATER[2];
      } });
      parts.push({ t: "c", ax: 0, ay: 1.5, bx: 0, by: -5.8, r: 1.5, r1: 1.1, z: 4, m: STONE, g: "pil" });
      parts.push({ t: "e", x: 0, y: -6.4, rx: 2.8, ry: 1, rz: 0.8, z: 5, m: STONE, g: "top", paint: (x, y, h, ti) => (Math.abs(x) < 1.6 && y > -6.6 ? WATER[3] : STONE[Math.min(4, ti + 1)]) });
      parts.push({ t: "e", x: 0, y: -3, rx: 0.1, ry: 0.1, z: -99, m: WATER, emit: ["#5dff8a", 0.3, 16] });
      // 물줄기: 꼭대기에서 양옆으로 떨어지는 방울(시간에 따라 흐름)
      for (let s = -1; s <= 1; s += 2) for (let j = 0; j < 5; j++) {
        const u = ((t / o.per + j / 5) % 1), x = s * (1 + u * 5.2), y = -7 - 2.4 * Math.sin(u * Math.PI) + u * 7.2;
        over.push([Math.round(x * SC), Math.round(y * SC), j % 2 ? WATER[3] : WATER[4]]);
        over.push([Math.round(x * SC), Math.round(y * SC) + 1, WATER[2]]);
      }
    }
    if (k === "obel") {
      parts.push({ t: "b", x: 0, y: 2.5, w: 6, h: 1.5, bev: 1, rz: 1.5, z: 0, m: DARK, g: "p", paint: topLit(DARK, 1.1) });
      const segs = [[-3, 4, 3.4], [-10.4, 3.4, 2.9], [-16.8, 3, 2.4]];
      segs.forEach(([y, h, w], i) => parts.push({ t: "b", x: 0, y, w, h, bev: 0.9, rz: 1.5, z: 1 + i * 0.1, m: DARK, g: "s", paint: (x, yy, hh, ti) => {
        const gy = Math.floor((yy + 30) * 2), sd = (Math.floor(gy / 4) % 2 ? 1 : -1);
        const glyph = Math.abs(x) < w - 1.3 && Math.abs(yy - y) < h - 0.9 && ((Math.abs(x) < 0.5 && gy % 4 !== 3) || (gy % 4 === 1 && Math.abs(x - sd * 1) < 0.5));
        if (glyph) { const lv = 0.5 + 0.5 * Math.sin(ph - (yy + 20) * 0.35); return RUNE[lv > 0.75 ? 4 : lv > 0.45 ? 3 : lv > 0.2 ? 2 : 1]; }
        return DARK[ti];
      } }));
      parts.push({ t: "c", ax: 0, ay: -19.6, bx: 0, by: -23.4, r: 2.3, r1: 0.4, z: 1.5, m: DARK, g: "s" });
      parts.push({ t: "e", x: 0, y: -10, rx: 0.1, ry: 0.1, z: -99, m: DARK, emit: ["#ff3b3b", 0.1 + 0.07 * Math.sin(ph), 16] });
    }
    if (k === "pot") { // 금화 항아리: 둥근 몸통(금 띠) + 짧은 목 + 벌어진 입, 입 안에 금화가 반짝
      parts.push({ t: "e", x: 0, y: 1.4, rx: 4.4, ry: 3.6, z: 0, m: CLAY, g: "b", paint: (x, y, h, ti) => {
        if (Math.abs(y - 0.6) < 0.4) return GOLD[Math.min(3, ti + 1)];
        return CLAY[ti];
      } });
      parts.push({ t: "c", ax: 0, ay: -1.6, bx: 0, by: -2.8, r: 1.7, z: 2.5, m: CLAY, g: "n" });
      parts.push({ t: "e", x: 0, y: -3.3, rx: 3, ry: 1.2, rz: 0.5, z: 4, m: CLAY, g: "r", paint: (x, y, h, ti) => {
        if (((x / 2.2) ** 2 + ((y + 3.2) / 0.62) ** 2) < 1) return x > -0.9 && x < 0.9 && y > -3.25 ? (x < 0 ? GOLD[4] : GOLD[3]) : WOOD[0];
        return CLAY[Math.min(4, ti + 1)];
      } });
    }
    if (k === "coin") { // 도는 금화(폭이 cos로 변함)
      SC = 1;
      const w = Math.max(0.9, 4.3 * Math.abs(Math.cos(ph / 2))), buf = new Map();
      for (let y = -5; y <= 4; y++) for (let x = -5; x <= 4; x++) {
        const u = (x + 0.5) / w, v = (y + 0.5) / 4.3; if (u * u + v * v > 1) continue;
        const rr = Math.hypot(u, v), edge = w < 2.2;
        buf.set(x + "," + y, H(edge ? GOLD[u < 0 ? 3 : 1] : rr > 0.72 ? GOLD[u + v < -0.3 ? 4 : u + v > 0.5 ? 1 : 3] : u + v < -0.6 ? GOLD[3] : GOLD[2]));
      }
      blit(p, buf);
      return;
    }
    if (k === "gem") {
      const s = o.sz, cm = o.col, R5 = [mix(H(cm[0]), ink, 0.4), H(cm[0]), H(cm[1]), H(cm[2]), mix(H(cm[2]), H("#ffffff"), 0.6)];
      const sh = o.shape, sc = (P) => P.map(([x, y]) => [x * s, y * s]);
      let buf;
      if (sh === "or") { // 구슬: 타원체 명암
        buf = new Map(); const r = 4.6 * s;
        for (let y = Math.floor(-r); y <= Math.ceil(r); y++) for (let x = Math.floor(-r); x <= Math.ceil(r); x++) {
          const u = (x + 0.5) / r, v = (y + 0.5) / r, d = u * u + v * v; if (d > 1) continue;
          const n = [u, v, Math.sqrt(1 - d)], hl = Math.hypot(u + 0.38, v + 0.42) < 0.22;
          buf.set(x + "," + y, hl ? R5[4] : R5[toneOf(n)]);
        }
      } else {
        const P = { di: [[0, -6.4], [4.4, -1.2], [0, 6.4], [-4.4, -1.2]], dr: [[0, -6.8], [2.2, -2.8], [3.9, 0.4], [3.6, 3.2], [1.8, 5.2], [-1.8, 5.2], [-3.6, 3.2], [-3.9, 0.4], [-2.2, -2.8]],
          sq: [[-2.8, -5.2], [2.8, -5.2], [4.6, -3.4], [4.6, 3.4], [2.8, 5.2], [-2.8, 5.2], [-4.6, 3.4], [-4.6, -3.4]],
          st: [[0, -7], [1.7, -1.7], [7, 0], [1.7, 1.7], [0, 7], [-1.7, 1.7], [-7, 0], [-1.7, -1.7]],
          cr: [[0, -7.4], [3.2, -4.2], [3.2, 4.2], [0, 7.4], [-3.2, 4.2], [-3.2, -4.2]] }[sh];
        const cy = sh === "di" ? -1.2 * s : sh === "dr" ? 1 * s : 0;
        buf = facet(sc(P), 0, cy, (sh === "st" ? 3 : sh === "cr" ? 4.5 : 3.6) * s, R5, sh === "sq" ? 0.5 : null);
      }
      // 반짝임: 한 바퀴의 앞부분에서 왼쪽 위에 별빛
      const sp = t / o.per % 1;
      blit(p, buf);
      if (sp < 0.25) { const a = Math.round(-1.6 * s), b = Math.round(-2.6 * s), big = sp > 0.06 && sp < 0.18; p.px(a, b, H("#ffffff")); if (big) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p.px(a + dx, b + dy, R5[4]); }
      return;
    }
    if (k === "spit") { // 독침 사수의 독 덩어리: 출렁이는 방울 + 안쪽 밝은 독 + 작은 물방울 2개가 둘레를 돈다
      SC = o.sc || 1.5;
      const V = L.ramp5("#7a1030", "#ff3b6b", INK, "#ffe0ea"), w = Math.sin(ph) * 0.35;
      parts.push({ t: "e", x: 0, y: 0, rx: 3.3 + w, ry: 3.3 - w, rz: 2.8, z: 0, m: V, g: "v", gloss: 8, paint: (x, y, h, ti) => (((x + 0.4) ** 2 + (y + 0.3) ** 2) < 2.2 ? V[Math.min(4, ti + 1)] : V[ti]) });
      for (let i = 0; i < 2; i++) { const a = ph + i * Math.PI; parts.push({ t: "e", x: 4 * Math.cos(a), y: 4 * Math.sin(a), rx: 0.95, ry: 0.95, rz: 0.9, z: Math.sin(a) > 0 ? 1 : -1, m: V, g: "d" + i, gloss: 4 }); }
      parts.push({ t: "e", x: 0, y: 0, rx: 0.1, ry: 0.1, z: -99, m: V, emit: ["#ff3b6b", 0.35, 10] });
      rim = "#ff9ab0";
    }
    if (k === "cap") {
      SC = 1.6;
      const C5 = L.ramp5(mix(H(o.col), ink, 0.35), mix(H(o.col), H("#ffffff"), 0.35), INK);
      parts.push({ t: "c", ax: 0, ay: -3.2, bx: 0, by: 3.2, r: 3.6, z: 0, m: METAL, g: "pod", gloss: 8, paint: (x, y, h, ti) => {
        if (Math.abs(y) < 2.1) return C5[Math.min(4, ti + (Math.sin(ph) > 0.3 ? 1 : 0))];
        if (Math.abs(Math.abs(y) - 2.6) < 0.4) return METAL[0];
        return METAL[ti];
      } });
      parts.push({ t: "e", x: 0, y: 0, rx: 0.1, ry: 0.1, z: -99, m: METAL, emit: [o.col, 0.3 + 0.12 * Math.sin(ph), 12] });
      const W = H("#ffffff"), sym = { h: [[0, -2], [0, -1], [0, 0], [0, 1], [0, 2], [-2, 0], [-1, 0], [1, 0], [2, 0]], m: [[-2, -2], [-2, -1], [-2, 0], [-1, 1], [0, 1], [1, 1], [2, 0], [2, -1], [2, -2]], b: [[1, -3], [0, -2], [-1, -1], [0, -1], [1, -1], [0, 0], [-1, 1], [-2, 2]] }[o.sym];
      for (const [x, y] of sym) over.push([x, y, W]);
    }
    const big = L.scale(parts, SC);
    L.render(p, big.filter((q) => q.z > -50), L.bbox(big, 2), { ink: INK, rim, rimK: 0.4 });
    for (const q of big) if (q.emit && q.z <= -50) p.glow(q.x, q.y, q.emit[2], H(q.emit[0]), q.emit[1]);
    for (const [x, y, c] of over) p.px(x, y, typeof c === "number" ? c : H(c));
  }
  return { meta, draw };
}
