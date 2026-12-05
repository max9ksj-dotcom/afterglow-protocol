// 몬스터·엘리트·보스를 pixelfx 방식으로 그린다(tools/art/lib.mjs 사용): 오른쪽을 보는 옆모습, 발밑이 원점(0, 0).
// kind: crawl 기생충 / charge 돌격수 / split 분열체(mini 작은 분열체) / spit 독침 사수 / bomb 폭탄귀 / tank 갑각 거신 /
//       worm 지렁이(가로로 누운 그림, 몸 가운데가 원점) / beast 잔광 거수(1페이지 보스) / error ERROR.exe(2페이지 보스, 정면)
// 게임은 원점을 e.y+e.r(발밑)에 둔다. el: 엘리트(왕관·가시 등 장식), pal: 색(게임 MON.p / ELD.q / BSP / HBP와 같은 글자), sc: 전체 배율, per: 반복 길이(초).
import { libFor } from "./lib.mjs";
export function make(core) {
  const { hex, mix, TAU } = core;
  const L = libFor(core);
  const meta = { name: "Afterglow monsters", size: [240, 270], origin: [120, 190], duration: 4, loop: true, fps: 10, options: { kind: "crawl", el: 0, pal: {}, sc: 1, per: 0.6, seed: 1 } };
  const H = (c) => (typeof c === "number" ? c : hex(c));
  const M = (a, b, t) => mix(H(a), H(b), t);
  const R5 = (...c) => c.map(H); // 직접 고른 5단계 색(가장 어두움 → 반짝임)
  // 0~1 해시(씨앗 고정 무작위)
  const hs = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // 관절 사슬(다리·뿔·전선): 점 목록을 캡슐로 잇는다. r0→r1로 가늘어짐
  function chain(parts, pts, r0, r1, z, m, g, extra = {}) {
    const n = pts.length - 1;
    for (let i = 0; i < n; i++) {
      const a = r0 + (r1 - r0) * (i / n), b = r0 + (r1 - r0) * ((i + 1) / n);
      parts.push({ t: "c", ax: pts[i][0], ay: pts[i][1], bx: pts[i + 1][0], by: pts[i + 1][1], r: a, r1: b, z: z + (extra.dz ?? 0) * i, m, g, ...extra });
    }
  }
  // 눈: 흰자(또는 빛나는 색) + 동공(오른쪽을 봄) + 반짝임. glow면 눈 전체가 빛나는 색
  function eye(parts, x, y, r, z, c, pupil, g, glow) {
    parts.push({ t: "e", x, y, rx: r, ry: r, z, m: R5(c, c, c, c, c), g, sharp: true, noRim: true, paint: (px, py) => {
      const u = (px - x) / r, v = (py - y) / r;
      if (pupil && Math.hypot(u - 0.35, v - 0.05) < 0.5) return H(pupil);
      if (Math.hypot(u + 0.35, v + 0.4) < 0.32) return M(c, "#ffffff", 0.7);
      return v > 0.35 ? M(c, "#000000", 0.25) : H(c);
    } });
    if (glow) parts.push({ t: "e", x, y, rx: 0.1, ry: 0.1, z: -99, m: [0], g: "fx", emit: [c, glow, r * 2.6] });
  }
  // 걷는 다리 하나(옆모습): 엉덩이 (hx,hy) → 무릎(위로 굽음) → 발. s 앞(+)·뒤(-) 기울기, sw 앞뒤 흔들림, lf 들림
  function leg(parts, hx, hy, s, sw, lf, len, kn, r0, r1, z, m, g, foot) {
    const fx = hx + s * len * 0.45 + sw, fy = -lf;
    const kx = (hx + fx) / 2 + s * kn * 0.6, ky = Math.min(hy, fy) - kn - lf * 0.5;
    chain(parts, [[hx, hy], [kx, ky], [fx, fy - (foot ? foot[1] * 0.6 : 0)]], r0, r1, z, m, g);
    if (foot) parts.push({ t: "e", x: fx + s * 0.4, y: fy - foot[1] * 0.4, rx: foot[0], ry: foot[1], z: z + 0.3, m: foot[2] ?? m, g });
  }

  // 벌어진 다리(벌레·거미): 엉덩이 → 무릎(kx,ky만큼 옆·위) → 발(fx만큼 옆). sw 흔들림, lf 들림
  function leg2(parts, hx, hy, kx, ky, fx, sw, lf, r0, r1, z, m, g) {
    chain(parts, [[hx, hy], [hx + kx + sw * 0.4, hy + ky - lf * 0.6], [hx + fx + sw, -lf]], r0, r1, z, m, g);
  }
  // ===== 종류별 그림 (설계 단위 = 배율 1일 때 1px) =====
  const K = {};
  // 기생충: 반들반들한 마디 배, 작은 머리, 노란 빛나는 눈, 크림색 송곳니, 다리 여섯(삼각 걸음)
  K.crawl = (P, ph, el) => {
    const ink = P.o, body = R5(P.d, P.A, P.r, P.R, P.h), far = R5(M(P.d, ink, 0.4), P.d, P.A, P.m, P.r), parts = [];
    const bob = Math.sin(ph * 2) > 0.2 ? -1 : 0;
    // 다리: 먼 쪽(뒤) 셋, 가까운 쪽(앞) 셋 — 삼각 걸음
    [-5.5, -1, 3.5].forEach((hx, i) => {
      for (const [side, z, m] of [[0, -6, far], [1, 6, body]]) {
        const o = ph + (i % 2 ? Math.PI : 0) + (side ? 0 : Math.PI), d = side ? 1 : 0.75;
        leg2(parts, hx + (side ? 0 : 1.4), -6 + bob, [-4, 0.6, 4][i] * d, -3.4, [-7, 1.2, 7][i] * d, Math.sin(o) * 1.5, Math.max(0, Math.cos(o)) * 1.4, 1.15, 0.65, z, m, "leg" + side + i);
      }
    });
    // 배(마디 줄무늬·반점) + 가슴·머리
    parts.push({ t: "e", x: -4, y: -9 + bob, rx: 8.6, ry: 6.6, rz: 6, z: 0, m: body, gloss: 9, g: "body", paint: (x, y, h, ti) => {
      const u = (x + 4) / 8.6;
      if (Math.abs(((u * 3.2 + 10) % 1) - 0.5) < 0.09 && ti < 4) return body[Math.max(0, ti - 1)];
      if (Math.hypot(x + 6.5, y + 12.5 - bob) < 1.3 && ti >= 2) return H(P.h);
      return body[ti];
    } });
    parts.push({ t: "e", x: 4.6, y: -7.6 + bob, rx: 5.2, ry: 4.6, rz: 4.5, z: 3, m: body, gloss: 10, g: "head" });
    // 송곳니(먼 쪽·가까운 쪽)
    const fang = R5(M(P.f, ink, 0.5), M(P.f, P.A, 0.4), M(P.f, P.R, 0.25), P.f, "#ffffff");
    chain(parts, [[7.5, -5.4 + bob], [9.2, -3.4 + bob], [8.4, -1.8 + bob]], 1, 0.45, 1, fang, "fangF");
    chain(parts, [[9.4, -5.6 + bob], [11.4, -3.6 + bob], [10.6, -2 + bob]], 1.1, 0.45, 8, fang, "fangN");
    eye(parts, 5.6, -10.6 + bob, 1.25, 6, P.w, null, "eyeF", 0.18);
    eye(parts, 8.2, -9.6 + bob, 1.55, 9, P.w, null, "eyeN", 0.22);
    if (el) { // 기생 군주: 등 위 왕관 가시 셋
      const cr = R5(M(P.y, ink, 0.5), M(P.y, ink, 0.2), P.y, P.Y, "#ffffff");
      [[-8, 3.4], [-4, 4.6], [0, 3.4]].forEach(([x, hh], i) => chain(parts, [[x, -14 + bob], [x - 0.6, -14 - hh + bob]], 1.4, 0.3, 4 + i * 0.1, cr, "crown" + i));
      parts.push({ t: "e", x: -4, y: -14 + bob, rx: 6, ry: 1.3, rz: 1, z: 3, m: cr, g: "crownB" });
    }
    return { parts, rim: P.R };
  };
  // 돌격수: 등딱지를 두른 뿔 짐승, 머리를 숙이고 큰 뿔이 앞으로 휘어짐, 굵은 다리 넷(대각선 걸음)
  K.charge = (P, ph, el) => {
    const ink = P.o, body = R5(P.d, P.A, P.r, P.R, P.h), far = R5(M(P.d, ink, 0.4), P.d, P.A, P.m, P.r), parts = [];
    const bob = Math.cos(ph * 2) > 0.3 ? -1 : 0, horn = R5(M(P.w, ink, 0.55), M(P.w, P.A, 0.45), M(P.w, P.R, 0.3), P.w, "#ffffff");
    const hoof = R5(ink, M(P.d, ink, 0.3), P.d, P.A, P.m);
    [[-6, 0], [3, 1]].forEach(([hx, i]) => {
      for (const [side, z, m] of [[0, -6, far], [1, 6, body]]) {
        const o = ph + (i ? Math.PI : 0) + (side ? 0 : Math.PI);
        leg(parts, hx + (side ? 0.8 : -0.8), -6 + bob, 0, Math.sin(o) * 2.4, Math.max(0, Math.cos(o)) * 1.8, 4, 0.3, 2.3, 1.9, z, m, "leg" + side + i, [2.1, 1.4, hoof]);
      }
    });
    parts.push({ t: "e", x: -2.5, y: -10.5 + bob, rx: 9.4, ry: 6.6, rz: 6, z: 0, m: body, gloss: 8, g: "body", paint: (x, y, h, ti) => {
      // 등딱지 판(위쪽 절반에 줄), 엘리트는 노란 띠
      if (y < -12.5 + bob && Math.abs(((x + 12) / 4.2 % 1) - 0.5) < 0.1) return body[Math.max(0, ti - 2)];
      if (el && Math.abs(y - (-9 + bob)) < 0.9) return ti >= 2 ? H(P.y) : M(P.y, ink, 0.35);
      return body[ti];
    } });
    parts.push({ t: "e", x: 7.2, y: -8 + bob, rx: 4.8, ry: 4.4, rz: 4, z: 3, m: body, gloss: 8, g: "head" });
    parts.push({ t: "e", x: 10.6, y: -6.4 + bob, rx: 2.4, ry: 2.2, z: 5, m: body, g: "head" }); // 코
    const hs2 = el ? 1.25 : 1;
    chain(parts, [[7.6, -11 + bob], [10.5, -13.5 * hs2 + bob], [13, -16.5 * hs2 + bob], [13.6, -19.5 * hs2 + bob]], 2.1 * hs2, 0.35, 7, horn, "horn");
    chain(parts, [[11.4, -8.2 + bob], [13.4, -9.6 + bob], [14.4, -11.6 + bob]], 1.3, 0.3, 8, horn, "horn2");
    eye(parts, 8.6, -9.6 + bob, 1.1, 8, el ? P.y : "#ffd24a", ink, "eye", 0.15);
    chain(parts, [[-11.5, -12 + bob], [-13.8, -10.5 + bob]], 0.9, 0.5, -1, body, "tail");
    return { parts, rim: P.R };
  };
  // 분열체: 출렁이는 젤리, 속에 빛나는 핵, 앞쪽 큰 눈 둘. mini는 작은 것(배율로)
  K.split = (P, ph, el) => {
    const ink = P.o, body = R5(M(P.A, ink, 0.3), P.A, P.r, P.R, P.h), parts = [];
    const s = Math.sin(ph), rx = 10 * (1 + 0.07 * s), ry = 8 * (1 - 0.08 * s), cy = -ry + 0.8, core = P.G;
    parts.push({ t: "e", x: -0.4, y: cy, rx, ry, rz: 7, z: 0, m: body, gloss: 12, g: "body", paint: (x, y, h, ti) => {
      if (y > 0) return null;
      const d = Math.hypot((x + 1.6) / 3.4, (y - cy - 1.2) / 3);
      if (d < 1) return d < 0.55 ? H(P.Y ?? "#ffffff") : H(core); // 속 핵
      if (d < 1.45 && ti < 3) return M(body[ti + 1], core, 0.25);
      if (el) for (const [sx, sy] of [[-6, -4], [3.5, -2.5], [-3, -11.5]]) if (Math.hypot(x - sx, y - (cy + sy + 8)) < 1.2) return H(P.G);
      if (Math.hypot(x + 5.5, y - cy + 4) < 1 || Math.hypot(x - 1, y - cy + 6) < 0.8) return H(P.h); // 거품
      return body[ti];
    } });
    parts.push({ t: "e", x: -1.6, y: cy + 1.2, rx: 0.1, ry: 0.1, z: -99, m: [0], g: "fx", emit: [core, 0.3, 6] });
    // 바닥에 흘러내린 방울
    parts.push({ t: "e", x: -8.6, y: -0.9, rx: 2.4, ry: 1.2, rz: 1, z: -1, m: body, g: "drip" });
    parts.push({ t: "e", x: 8, y: -0.8, rx: 1.8, ry: 1, rz: 1, z: -1, m: body, g: "drip" });
    eye(parts, 2.8, cy - 2.2, 1.7, 7, P.w, ink, "eyeF");
    eye(parts, 6.2, cy - 1.2, 2.1, 8, P.w, ink, "eyeN");
    if (el) { // 분열 여왕: 작은 관(노란 돌기 셋)
      const cr = R5(M(P.y, ink, 0.5), M(P.y, ink, 0.2), P.y, P.Y, "#ffffff");
      [[-4, 2.4], [-1, 3.4], [2, 2.4]].forEach(([x, hh], i) => chain(parts, [[x, cy - ry + 1.2], [x + 0.3, cy - ry + 1.2 - hh]], 1.2, 0.45, 5, cr, "crown" + i));
    }
    return { parts, rim: P.R };
  };
  // 독침 사수: 거미 다리 위의 둥근 몸, 앞쪽에 커다란 분홍 눈(독 주머니), 대롱 주둥이, 등에 노란 가시
  K.spit = (P, ph, el) => {
    const ink = P.o, body = R5(M(P.A, ink, 0.35), P.A, P.r, P.R, P.h), far = R5(M(P.A, ink, 0.6), M(P.A, ink, 0.3), P.A, P.r, P.R), parts = [];
    const bob = Math.sin(ph * 2) > 0.4 ? -1 : 0, pulse = 0.5 + 0.5 * Math.sin(ph), sp = R5(M(P.y, ink, 0.5), M(P.y, ink, 0.25), P.y, M(P.y, "#ffffff", 0.5), "#ffffff");
    [-4, -1.5, 1, 3.5].forEach((hx, i) => {
      for (const [side, z, m] of [[0, -7, far], [1, 7, body]]) {
        const o = ph + (i % 2 ? Math.PI : 0) + (side ? 0 : Math.PI), d = side ? 1 : 0.8;
        leg2(parts, hx + (side ? 0 : 1.2), -10 + bob, [-7, -4.5, 4.5, 7][i] * d, -6 + (i == 1 || i == 2 ? 1.5 : 0), [-10, -5.5, 5.5, 10][i] * d, Math.sin(o) * 1.4, Math.max(0, Math.cos(o)) * 1.4, 1, 0.55, z, m, "leg" + side + i);
      }
    });
    parts.push({ t: "e", x: -1, y: -13.5 + bob, rx: 8.2, ry: 7.4, rz: 7, z: 0, m: body, gloss: 10, g: "body", paint: (x, y, h, ti) => (Math.abs(((x + 9) / 3.4 % 1) - 0.5) < 0.1 && y > -12 + bob && ti < 4 ? body[Math.max(0, ti - 1)] : body[ti]) });
    // 큰 눈(독 주머니): 분홍 테·짙은 홍채·세로 동공·반짝임
    const ex = 5, ey = -13 + bob, er = 4.2;
    parts.push({ t: "e", x: ex, y: ey, rx: er, ry: er, rz: 3, z: 6, m: body, g: "eye", sharp: true, noRim: true, paint: (x, y) => {
      const u = (x - ex) / er, v = (y - ey) / er, d = Math.hypot(u, v);
      if (d > 0.82) return M(P.e, ink, 0.35);
      if (Math.abs(u - 0.18) < 0.13 && Math.abs(v) < 0.55) return H(ink);
      if (Math.hypot(u + 0.3, v + 0.35) < 0.2) return H("#ffffff");
      return d < 0.5 ? M(P.e, "#ffffff", 0.25 * pulse) : H(P.e);
    } });
    parts.push({ t: "e", x: ex, y: ey, rx: 0.1, ry: 0.1, z: -99, m: [0], g: "fx", emit: [P.e, 0.2 + 0.15 * pulse, 7] });
    chain(parts, [[8.4, -11 + bob], [10.8, -10.4 + bob], [12.2, -10.6 + bob]], 1.6, 1.1, 8, body, "snout");
    parts.push({ t: "e", x: 12.4, y: -10.6 + bob, rx: 1.1, ry: 1.1, z: 9, m: R5(P.e, P.e, P.e, "#ffffff", "#ffffff"), g: "tip", emit: [P.e, 0.25, 3] });
    const spines = el ? [[-7, -17, 4.6], [-4.4, -19.4, 5.6], [-1.4, -20.6, 6], [1.8, -20, 5.2], [4.4, -18.4, 4]] : [[-5.5, -18.4, 4], [-2.4, -20.2, 4.6], [0.8, -20.2, 4]];
    spines.forEach(([x, y, l], i) => { const a = -1.9 + i * 0.22 + Math.sin(ph + i) * 0.06; chain(parts, [[x, y + bob + 1.5], [x + Math.cos(a) * l, y + bob + 1.5 + Math.sin(a) * l]], 1.2, 0.25, 2 + i * 0.2, sp, "sp" + i); });
    return { parts, rim: P.R };
  };
  // 폭탄귀: 반들반들한 둥근 폭탄 몸, 노란 띠, 성난 빨간 눈, 심지 끝 불꽃, 짧은 발 둘로 뒤뚱
  K.bomb = (P, ph, el, t) => {
    const ink = P.o, body = R5(M(P.A, ink, 0.4), P.A, P.r, P.R, P.h), parts = [];
    const rock = Math.sin(ph) * 0.7, bob = Math.abs(Math.sin(ph)) > 0.6 ? -1 : 0, cx = rock, cy = -10 + bob;
    const band = R5(M(P.y, ink, 0.55), M(P.y, ink, 0.3), P.y, M(P.y, "#ffffff", 0.4), "#ffffff"), feet = R5(ink, M(P.A, ink, 0.4), P.A, P.r, P.R);
    for (const [side, z] of [[0, -4], [1, 4]]) { const o = ph + (side ? 0 : Math.PI); parts.push({ t: "e", x: (side ? 3 : -3.4) + Math.sin(o) * 1.6, y: -1.3 - Math.max(0, Math.cos(o)) * 1.4, rx: 2.6, ry: 1.6, z, m: feet, g: "foot" + side }); }
    parts.push({ t: "e", x: cx, y: cy, rx: 8.6, ry: 8.4, rz: 8, z: 0, m: body, gloss: 16, g: "body", paint: (x, y, h, ti) => {
      const v = y - cy;
      if (v > 2.2 && v < 4.4) return band[Math.min(4, ti + (Math.abs(((x + 20) / 2.6 % 1) - 0.5) < 0.2 ? 0 : -1) + 1)];
      return body[ti];
    } });
    // 성난 눈(기울어진 눈썹 아래 빨간 빛)
    for (const [ex, er, z, g] of [[cx + 2.2, 1.6, 6, "eyeF"], [cx + 5.6, 1.9, 9, "eyeN"]]) {
      const ey = cy - 1.2;
      parts.push({ t: "e", x: ex, y: ey, rx: er * 1.25, ry: er, rz: 1, z, m: body, g, sharp: true, noRim: true, paint: (x, y) => (y - ey < -(x - ex) * 0.5 - 0.2 ? null : (Math.hypot(x - ex - 0.3, y - ey) < er * 0.55 ? H("#ffffff") : H(P.w))) });
      parts.push({ t: "e", x: ex, y: ey, rx: 0.1, ry: 0.1, z: -99, m: [0], g: "fx", emit: [P.w, 0.2, 3.5] });
    }
    const fuse = R5(M("#c8a070", ink, 0.5), M("#c8a070", ink, 0.2), "#c8a070", "#ecd2a8", "#ffffff");
    const fuses = el ? [[-2.6, -1], [2.2, 1]] : [[0, 1]];
    fuses.forEach(([fx, s], i) => {
      const bx = cx + fx, by = cy - 8;
      parts.push({ t: "c", ax: bx, ay: by + 1, bx: bx + 0.3 * s, by: by - 1, r: el ? 1.7 : 2.2, z: 2, m: body, g: "cap" + i });
      const w = Math.sin(ph * 2 + i) * 0.6, tip = [bx + (1.8 + w) * s, by - 5.6];
      chain(parts, [[bx + 0.3 * s, by - 1.5], [bx + (1.6 + w * 0.5) * s, by - 3.4], tip], 0.75, 0.6, 3, fuse, "fuse" + i);
      // 불꽃: 프레임마다 크기·모양이 바뀌는 작은 섬광
      const k = Math.floor(t * 20) + i * 7, fr = 1.2 + hs(k, 3) * 1.1;
      parts.push({ t: "e", x: tip[0], y: tip[1] - 0.6, rx: fr, ry: fr * (1.1 + hs(k, 5) * 0.4), z: 4, m: R5(P.F, P.F, P.y, P.f, "#ffffff"), g: "spark" + i, noRim: true, paint: (x, y) => (Math.hypot(x - tip[0], y - tip[1] + 0.6) < fr * 0.5 ? H(P.f) : H(P.F)) });
      parts.push({ t: "e", x: tip[0], y: tip[1] - 0.6, rx: 0.1, ry: 0.1, z: -99, m: [0], g: "fx", emit: [P.F, 0.35 + hs(k, 9) * 0.2, 5] });
    });
    return { parts, rim: P.R };
  };
  // 갑각 거신: 철판을 이은 큰 돔 등딱지, 앞쪽 노란 빛 눈구멍, 굵은 다리 넷으로 쿵쿵
  K.tank = (P, ph, el) => {
    const ink = P.o, body = R5(P.d, P.A, P.r, P.R, P.h), far = R5(M(P.d, ink, 0.5), P.d, P.A, P.r, P.R), parts = [];
    const bob = Math.cos(ph * 2) > 0.5 ? -1 : 0, vis = R5(M(P.y, ink, 0.5), M(P.y, ink, 0.2), P.y, M(P.y, "#ffffff", 0.5), "#ffffff");
    [[-7, 0], [4.5, 1]].forEach(([hx, i]) => {
      for (const [side, z, m] of [[0, -8, far], [1, 8, body]]) {
        const o = ph + (i ? Math.PI : 0) + (side ? 0 : Math.PI);
        leg(parts, hx + (side ? 1 : -1), -7 + bob, 0, Math.sin(o) * 1.8, Math.max(0, Math.cos(o)) * 1.5, 3, 0.2, 3, 2.7, z, m, "leg" + side + i, [3.2, 1.7, far]);
      }
    });
    parts.push({ t: "e", x: -1, y: -7.5 + bob, rx: 11, ry: 3.4, rz: 3, z: -1, m: far, g: "belly" });
    parts.push({ t: "e", x: -1.5, y: -14 + bob, rx: 12, ry: 9.6, rz: 8, z: 0, m: body, gloss: 16, g: "shell", paint: (x, y, h, ti) => {
      const u = (x + 1.5) / 12;
      for (const sx of [-0.5, 0.05, 0.55]) if (Math.abs(u - sx) < 0.045 && ti < 4) return body[Math.max(0, ti - 2)]; // 판 이음매
      if (Math.abs(y - (-10.4 + bob)) < 0.55 && ti < 4) return body[Math.max(0, ti - 2)];
      for (const sx of [-0.27, 0.3]) if (Math.hypot(u - sx, (y - (-16 + bob)) / 9.6) < 0.06) return H(P.h); // 리벳
      return body[ti];
    } });
    // 얼굴판 + 노란 눈 틈
    parts.push({ t: "e", x: 8.6, y: -11 + bob, rx: 4.6, ry: 5.2, rz: 4, z: 6, m: body, gloss: 8, g: "face", paint: (x, y, h, ti) => (Math.abs(y - (-11.6 + bob)) < 1.05 && x > 6.4 ? (ti >= 2 ? vis[3] : vis[2]) : body[ti]) });
    parts.push({ t: "e", x: 11, y: -11.6 + bob, rx: 0.1, ry: 0.1, z: -99, m: [0], g: "fx", emit: [P.y, 0.3, 6] });
    if (el) [[-9, 2.6], [-5, 3.4], [-1, 3.8], [3, 3.4], [6.5, 2.6]].forEach(([x, hh], i) => {
      const y0 = -14 + bob - 9.6 * Math.sqrt(Math.max(0, 1 - ((x + 1.5) / 12) ** 2)) + 1.2;
      chain(parts, [[x, y0], [x - 0.5, y0 - hh]], 1.4, 0.3, 4, vis, "sp" + i);
    });
    return { parts, rim: P.R };
  };
  // 지렁이: 옆으로 누운 마디 몸(오른쪽이 머리), 물결치며 기어감. 원점 = 몸 가운데
  K.worm = (P, ph, el) => {
    const ink = P.o, body = R5(P.d, P.A, P.r, P.R, P.h), parts = [], n = 9;
    const sp = R5(M(P.y, ink, 0.5), M(P.y, ink, 0.2), P.y, M(P.y, "#ffffff", 0.5), "#ffffff");
    let last;
    for (let i = 0; i < n; i++) {
      const x = -12 + i * 3 + (i === n - 1 ? 0.8 : 0), y = Math.sin(ph - i * 0.75) * 1.5, r = i === n - 1 ? 3.9 : 1.8 + Math.min(1, i / 3) * 1.2;
      parts.push({ t: "e", x, y, rx: r * 1.05, ry: r, rz: r, z: i * 0.3, m: body, gloss: 10, g: i === n - 1 ? "head" : "s" + (i % 2), paint: (px, py, h, ti) => (i % 2 && ti > 0 && ti < 4 ? body[ti - 1] : body[ti]) });
      if (el && i > 0 && i < n - 1) chain(parts, [[x, y - r + 0.6], [x - 0.8, y - r - 1.8]], 0.8, 0.25, i * 0.3 - 0.5, sp, "sp" + i);
      last = [x, y];
    }
    const [hx, hy] = last;
    parts.push({ t: "e", x: hx + 3.2, y: hy + 0.6, rx: 1.4, ry: 1.8, z: 5, m: R5(ink, M(P.y, ink, 0.4), P.y, P.y, "#ffffff"), g: "mouth", sharp: true, paint: (x, y) => (Math.hypot(x - hx - 3.7, y - hy - 0.6) < 0.8 ? H(ink) : H(P.y)) });
    eye(parts, hx + 1.2, hy - 1.8, 1.3, 6, el ? P.y : "#ffffff", el ? null : P.k ?? ink, "eye", el ? 0.2 : 0);
    return { parts, rim: P.R, mid: true };
  };
  // 잔광 거수(1페이지 보스): 구부정한 거대한 짐승. 휘어진 뼈 뿔, 눈썹 그늘 아래 빛나는 눈, 벌린 입 속 잔광 불꽃,
  // 가시 돋친 어깨, 땅에 닿을 듯한 긴 팔과 발톱, 가슴의 잔광 핵(맥동), 굵은 다리 둘, 가시 꼬리
  K.beast = (P, ph) => {
    const ink = P.o, skin = R5(P.d, P.A, P.r, P.R, P.h), dark = R5(M(P.d, ink, 0.5), P.d, P.A, P.r, P.R), parts = [];
    const bone = R5(M(P.M, ink, 0.45), P.M, M(P.M, P.m, 0.5), P.m, "#fffaf0"), glow = R5(P.g, P.g, P.y, P.G, "#ffffff");
    const step = Math.sin(ph), bob = Math.abs(Math.cos(ph)) > 0.75 ? 0 : -1, pulse = 0.5 + 0.5 * Math.sin(ph * 2);
    // 다리(먼 쪽 → 가까운 쪽): 굵은 허벅지, 정강이, 발톱 달린 발
    for (const [side, z, m] of [[0, -14, dark], [1, 10, skin]]) {
      const o = side ? ph : ph + Math.PI, sw = Math.sin(o) * 4.2, lf = Math.max(0, Math.cos(o)) * 3, hx = side ? 1 : -5;
      const kx = hx + 2.5 + sw * 0.5, ky = -12 - lf * 0.6 + bob, fx = hx + sw, fy = -lf;
      parts.push({ t: "e", x: hx, y: -20 + bob, rx: 6.4, ry: 7, rz: 6, z: z - 1, m, g: "leg" + side });
      chain(parts, [[hx + 0.5, -18 + bob], [kx, ky], [fx, fy - 2.4]], 4.2, 3.2, z, m, "leg" + side);
      parts.push({ t: "e", x: fx + 1, y: fy - 1.8, rx: 5, ry: 2.4, rz: 2.4, z: z + 1, m, g: "leg" + side });
      for (const c of [0, 1, 2]) chain(parts, [[fx + 3.6 + c * 0.4, fy - 2.6 + c * 0.9], [fx + 6 + c * 0.3, fy - 0.8 + c * 0.4]], 0.9, 0.3, z + 2, bone, "leg" + side);
    }
    // 가시 꼬리
    chain(parts, [[-15, -26 + bob], [-22, -21 + bob], [-27, -14 + step], [-30, -8 + step]], 4, 1.2, -8, dark, "tail");
    [[-20, -23], [-25.5, -17]].forEach(([x, y], i) => chain(parts, [[x, y - 2 + bob], [x - 2, y - 6 + bob]], 1.4, 0.3, -7, bone, "tsp" + i));
    // 먼 쪽 팔
    const arm = (side, z, m) => {
      const o = side ? ph + Math.PI : ph, sw = Math.sin(o) * 3;
      const sx = side ? 9 : 3, sy = -41 + bob, ex = sx + 1 + sw * 0.4, ey = -30 + bob, hx = ex + 6 + sw, hy = -19 + bob;
      chain(parts, [[sx, sy], [ex, ey]], 3.6, 2.6, z, m, "arm" + side);
      parts.push({ t: "e", x: ex, y: ey, rx: 2.9, ry: 2.9, z: z + 0.3, m, g: "arm" + side });
      chain(parts, [[ex, ey], [hx, hy]], 2.7, 3.9, z + 0.5, m, "arm" + side);
      parts.push({ t: "e", x: hx + 0.6, y: hy + 1.4, rx: 4, ry: 3.3, z: z + 1, m, g: "arm" + side });
      for (const c of [0, 1, 2]) chain(parts, [[hx + 2 + c * 0.6, hy + 3 + c * 0.2], [hx + 3.6 + c * 1.1, hy + 7.2 - c * 0.3], [hx + 2.4 + c * 1.4, hy + 9.6 - c * 0.6]], 1.1, 0.3, z + 2, bone, "arm" + side);
    };
    arm(0, -10, dark);
    // 몸통(구부정한 등, 밝은 배) + 가슴 핵
    parts.push({ t: "e", x: -3, y: -33 + bob, rx: 16, ry: 14, rz: 12, z: 0, m: skin, gloss: 6, g: "body", paint: (x, y, h, ti) => {
      if (x > 2 && y > -32 + bob && ti >= 1) return M(skin[Math.min(4, ti + 1)], P.h, 0.2); // 배
      if (y < -40 + bob && Math.abs(((x + 30) / 4.5 % 1) - 0.5) < 0.12) return skin[Math.max(0, ti - 1)]; // 등 비늘 줄
      return skin[ti];
    } });
    const cr = 3.6 + pulse * 0.8, ccx = -1, ccy = -27;
    parts.push({ t: "e", x: ccx, y: ccy + bob, rx: cr, ry: cr, rz: 2, z: 13, m: glow, g: "core", sharp: true, noRim: true, paint: (x, y) => { const d = Math.hypot(x - ccx, y - ccy - bob) / cr; return d < 0.4 ? H("#ffffff") : d < 0.7 ? H(P.G) : d < 0.88 ? H(P.y) : H(P.g); } });
    parts.push({ t: "e", x: ccx, y: ccy + bob, rx: 0.1, ry: 0.1, z: -99, m: [0], g: "fx", emit: [P.g, 0.3 + pulse * 0.25, 10 + pulse * 3] });
    // 등 가시 줄
    [-15, -11, -7, -3].forEach((x, i) => { const y = -33 + bob - 14 * Math.sqrt(Math.max(0, 1 - ((x + 3) / 16) ** 2)) + 1.5, l = 3 + i * 0.5; chain(parts, [[x, y], [x - 1.6, y - l]], 1.5, 0.3, 1 + i * 0.1, bone, "bsp" + i); });
    // 가시 어깨
    parts.push({ t: "e", x: 4, y: -42 + bob, rx: 8.4, ry: 6.4, rz: 6, z: 6, m: skin, gloss: 6, g: "shoulder" });
    [[0, -46.5, -1.9, 6], [4, -48, -1.6, 7], [8, -46.5, -1.3, 5.5]].forEach(([x, y, a, l], i) => chain(parts, [[x, y + bob], [x + Math.cos(a) * l, y + Math.sin(a) * l + bob]], 1.8, 0.3, 7 + i * 0.1, bone, "ssp" + i));
    // 머리: 두개골 + 아래턱(입 벌림) + 입 속 불꽃 + 눈썹 그늘 + 빛나는 눈
    const jaw = 1.5 + 1.2 * (0.5 + 0.5 * Math.sin(ph * 2 + 1)), hx = 15, hy = -40 + bob;
    parts.push({ t: "e", x: hx + 2.5, y: hy + 6 + jaw, rx: 6.2, ry: 2.6, rz: 3, z: 8, m: skin, g: "jaw" });
    parts.push({ t: "e", x: hx + 3, y: hy + 3.6 + jaw * 0.5, rx: 4.8, ry: 1.6 + jaw * 0.6, rz: 1, z: 8.5, m: glow, g: "mouth", sharp: true, noRim: true, paint: (x, y) => (Math.abs(y - hy - 3.6 - jaw * 0.5) < 0.6 ? H(P.G) : H(P.g)) });
    parts.push({ t: "e", x: hx + 3, y: hy + 4, rx: 0.1, ry: 0.1, z: -99, m: [0], g: "fx", emit: [P.g, 0.4, 8] });
    for (const [tx, top] of [[hx + 1.5, 1], [hx + 4, 1], [hx + 6.3, 1], [hx + 2.5, 0], [hx + 5.2, 0]]) parts.push({ t: "c", ax: tx, ay: top ? hy + 2.6 : hy + 5.4 + jaw, bx: tx + 0.2, by: top ? hy + 4.4 : hy + 3.8 + jaw, r: 0.8, r1: 0.25, z: 9, m: bone, g: "tooth" });
    parts.push({ t: "e", x: hx, y: hy, rx: 9.2, ry: 7.2, rz: 7, z: 9, m: skin, gloss: 7, g: "head", paint: (x, y, h, ti) => (y > hy + 2.8 ? null : skin[ti]) });
    parts.push({ t: "c", ax: hx - 1, ay: hy - 2.6, bx: hx + 6.5, by: hy - 1, r: 1.7, z: 14.5, m: dark, g: "brow", sharp: true });
    for (const [ex, z, er] of [[hx + 1.2, 13, 1.1], [hx + 4.8, 15.5, 1.3]]) {
      parts.push({ t: "e", x: ex, y: hy - 0.4, rx: er * 1.4, ry: er, rz: 0.5, z, m: glow, g: "eye", sharp: true, noRim: true, paint: (x, y) => (Math.abs(x - ex) < er * 0.5 ? H("#ffffff") : H(P.G)) });
      parts.push({ t: "e", x: ex, y: hy - 0.4, rx: 0.1, ry: 0.1, z: -99, m: [0], g: "fx", emit: [P.y, 0.3, 4] });
    }
    // 뼈 뿔(먼 쪽 → 가까운 쪽)
    for (const [side, z, dx] of [[0, 4, -3.5], [1, 16, 0]]) {
      const b = [hx - 1.5 + dx, hy - 4.5];
      chain(parts, [b, [b[0] - 3.4, b[1] - 4.6], [b[0] - 2.6, b[1] - 10.4], [b[0] + 1.6, b[1] - 14], [b[0] + 6.4, b[1] - 13.6]], 3.3, 0.5, z, side ? bone : R5(M(P.M, ink, 0.6), M(P.M, ink, 0.4), P.M, M(P.M, P.m, 0.5), P.m), "horn" + side, { sharpIn: true });
    }
    arm(1, 18, skin);
    return { parts, rim: P.R, rimK: 0.4 };
  };
  // ERROR.exe(2페이지 공중 보스, 정면): 금 간 CRT 모니터 얼굴, 기울어진 성난 눈, 지그재그 웃음, 케이블 뿔,
  // 양옆에 늘어진 전선 팔과 플러그, 아래로 흩어지는 글리치 꼬리. 화면은 주사선이 흐르고 눈이 가끔 지지직
  K.error = (P, ph, el, t) => {
    const ink = P.o, cas = R5(P.d, P.A, P.r, P.R, P.h), cab = R5(M(P.d, ink, 0.5), P.d, P.A, P.r, P.R), plug = R5(M(P.m, ink, 0.5), M(P.m, ink, 0.2), P.m, P.M, "#ffffff");
    const parts = [], fi = Math.floor(t * 8), gl = hs(fi, 11) < 0.35, gx = gl ? Math.round((hs(fi, 12) - 0.5) * 4) : 0;
    const cy = -23, sw = Math.sin(ph); // 모니터 가운데가 맞는 자리(게임의 e.y)에 오도록: 원점(e.y+e.r)보다 반지름만큼 위
    // 글리치 꼬리: 아래로 갈수록 흩어지는 조각들
    for (let i = 0; i < 14; i++) {
      const v = i / 13, y = cy + 22 + v * 34, x = Math.sin(ph * 2 + i * 1.3) * (2 + v * 6) + (hs(i, fi % 4) - 0.5) * v * 10, s = 3.6 - v * 2.4;
      const c = [P.c, P.m, P.r, P.R][(i + fi) % 4];
      parts.push({ t: "b", x, y, w: s * (1.2 + hs(i, 3)), h: s * 0.7, bev: 0.6, rz: 1, z: -6 + i * 0.01, m: R5(M(c, ink, 0.5), M(c, ink, 0.25), c, M(c, "#ffffff", 0.4), "#ffffff"), g: "tail" + i, noRim: true });
    }
    parts.push({ t: "c", ax: 0, ay: cy + 18, bx: 0, by: cy + 26, r: 5, r1: 3, z: -3, m: cab, g: "neck" });
    // 전선 팔(양옆으로 늘어진 케이블 + 플러그)
    for (const s of [-1, 1]) {
      const w = Math.sin(ph + (s > 0 ? 0 : 2)) * 2.4, pts = [[s * 24, cy + 4], [s * 31, cy + 10 + w * 0.3], [s * 36 + w * 0.5, cy + 20 + w], [s * 37 + w, cy + 30 + w * 0.6]];
      chain(parts, pts, 2.1, 1.6, -2, cab, "arm" + s);
      const [px, py] = pts[3];
      parts.push({ t: "b", x: px, y: py + 4, w: 3.4, h: 3, bev: 1.2, rr: 1, rz: 2, z: -1, m: plug, g: "plug" + s });
      for (const k of [-1, 1]) parts.push({ t: "b", x: px + k * 1.5, y: py + 8.2, w: 0.6, h: 1.6, bev: 0.4, rz: 1, z: -1.2, m: R5("#6a5010", "#a07a1a", P.y, "#fff0a0", "#ffffff"), g: "plug" + s });
    }
    // 케이블 뿔
    for (const s of [-1, 1]) {
      const w = Math.sin(ph * 2 + s) * 0.8, pts = [[s * 14, cy - 18], [s * 17, cy - 25], [s * 23 + w, cy - 29], [s * 28 + w, cy - 27.5]];
      chain(parts, pts, 2.2, 1.4, 1, cab, "horn" + s);
      parts.push({ t: "e", x: pts[3][0] + s * 1.4, y: pts[3][1] + 0.6, rx: 2, ry: 2, z: 2, m: plug, g: "horn" + s, emit: [P.m, 0.25, 4] });
    }
    // 모니터 몸체(금 간 자국) + 화면
    parts.push({ t: "b", x: 0, y: cy, w: 25, h: 20, bev: 4, rr: 4, rz: 6, z: 0, m: cas, g: "case", paint: (x, y, h, ti) => {
      const cxk = [[14, -20], [12, -16], [15, -13], [12.5, -9]]; // 오른쪽 위 금
      for (let i = 0; i < 3; i++) { const [ax, ay] = cxk[i], [bx, by] = cxk[i + 1], u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - cy - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))); if (Math.hypot(x - ax - (bx - ax) * u, y - cy - ay - (by - ay) * u) < 0.55) return H(ink); }
      if (y > cy + 17 && Math.abs(x + 15) < 3.5) return H(P.c); // 전원 불빛 자리
      return cas[ti];
    } });
    const scr = (x, y) => {
      const u = x - gx, v = y - cy;
      // 성난 눈(안쪽으로 기울어진 평행사변형) — 눈동자가 깜빡이듯 지지직
      for (const s of [-1, 1]) {
        const ex = s * 8, ey = -4.5, slope = -0.45 * s;
        const top = ey - 2.4 + (u - ex) * slope;
        if (Math.abs(u - ex) < 5 && v > top && v < ey + 2.6) return Math.abs(u - ex - s * 0.5) < 1.6 && v > top + 1.2 ? H(P.w) : H(P.c);
      }
      // 지그재그 웃음
      if (Math.abs(u) < 12 && v > 3 && v < 10) { const z = 5.5 + Math.abs(((u + 24) / 3) % 2 - 1) * 3; if (Math.abs(v - z) < 1) return H(P.m); if (Math.abs(v - z - 1.6) < 0.6 && hs(Math.floor(u), fi) < 0.5) return H(P.M); }
      // 화면 금(왼쪽 아래)
      if (Math.abs(v - 9 - (u + 14) * -0.7) < 0.5 && u < -9 && u > -17) return H(P.C);
      // 주사선(흐름) + 글리치 띠
      const sl = (Math.floor(v + t * 24) % 3 + 3) % 3 === 0;
      if (gl && Math.abs(v - (hs(fi, 13) - 0.5) * 22) < 1) return M(P.c, P.s, 0.5);
      return sl ? M(P.s, P.c, 0.14) : H(P.s);
    };
    parts.push({ t: "b", x: 0, y: cy - 0.5, w: 20, h: 15, bev: 1.2, rr: 3, rz: 1, z: 6.6, m: cas, g: "screen", sharp: true, noRim: true, paint: (x, y) => scr(x, y) });
    parts.push({ t: "e", x: 0, y: cy - 2, rx: 0.1, ry: 0.1, z: -99, m: [0], g: "fx", emit: [P.c, 0.12, 34] });
    return { parts, rim: P.h, rimK: 0.35 };
  };
  K.mini = K.split;

  function draw(p, t, o) {
    const ph = ((t % o.per) / o.per) * TAU, f = K[o.kind];
    const r = f(o.pal, ph, o.el ? 1 : 0, t);
    const big = L.scale(r.parts, o.sc ?? 1);
    L.render(p, big.filter((q) => q.z > -50), L.bbox(big, 2), { ink: o.pal.o, rim: r.rim, rimK: r.rimK ?? 0.45 });
    for (const q of big) if (q.emit && q.z <= -50) p.glow(q.x, q.y, q.emit[2], H(q.emit[0]), q.emit[1]);
  }
  return { meta, draw };
}
