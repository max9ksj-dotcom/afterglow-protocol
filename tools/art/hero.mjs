// 플레이어 캐릭터(우주복 꼬마)를 pixelfx 방식으로 그린다: 오른쪽을 보는 3/4 시점, 발이 원점(0, 0).
// mode 'idle'(숨쉬기·목도리 펄럭임, 0.8초 반복) / 'walk'(걷기, 0.6초 반복). 캐릭터 색 pal은 게임 CHR의 pal과 같은 글자:
// o 잉크, h/H 헬멧 어두운·밝은, v/V 바이저·하이라이트, a/A 옷 밝은·어두운, g 다리, w 흰색. acc는 머리 장식, ac는 장식 색.
import { libFor } from "./lib.mjs";
export function make(core) {
  const { hex, mix, TAU } = core;
  const L = libFor(core);
  const meta = {
    name: "Afterglow hero", size: [58, 60], origin: [29, 54], duration: 2.4, loop: true, fps: 10,
    options: { pal: { o: "#14102a", h: "#2c335c", H: "#5560a8", v: "#5fd8ff", V: "#e0faff", a: "#ffb347", A: "#c4701f", w: "#fff", g: "#3a3f66" }, acc: "", ac: "#ffffff", mode: "idle", seed: 1 },
  };
  function draw(p, t, o) {
    const P = o.pal, walk = o.mode === "walk", per = walk ? 0.6 : 0.8, ph = ((t % per) / per) * TAU;
    const ink = P.o, helm = L.ramp5(P.h, P.H, ink), suit = L.ramp5(P.A, P.a, ink), leg = L.ramp5(mix(hex(P.g), hex(ink), 0.25), P.g, ink);
    const boot = L.ramp5(mix(hex(P.g), hex(ink), 0.55), mix(hex(P.g), hex(ink), 0.1), ink), acc = L.ramp5(mix(hex(o.ac), hex(ink), 0.45), o.ac, ink);
    const glove = L.ramp5(mix(hex(P.H), hex(ink), 0.2), P.H, ink);
    // 몸 흔들림: 걷기는 발이 지나갈 때 1px 올라감, 서 있을 때는 숨쉬기
    const bob = walk ? (Math.abs(Math.sin(ph)) > 0.7 ? -1 : 0) : (Math.sin(ph) > 0.3 ? -1 : 0);
    const sw = walk ? Math.sin(ph) : 0, lift = (s) => (walk ? Math.max(0, s) * 2.2 : 0);
    const parts = [];
    // 다리·장화 (먼 쪽은 왼쪽 뒤, 가까운 쪽은 오른쪽 앞)
    for (const [side, z, s] of [[-1, -3, -sw], [1, 3, sw]]) {
      const hx = side * 2.2, fx = side * 2.3 + s * 3.2, fy = -2 - lift(Math.cos(ph) * (side > 0 ? 1 : -1));
      parts.push({ t: "c", ax: hx, ay: -8 + bob, bx: fx, by: fy - 1, r: 2.1, z, m: leg, g: "leg" + side });
      parts.push({ t: "e", x: fx + 0.8, y: fy, rx: 2.9, ry: 1.9, z: z + 0.5, m: boot, g: "leg" + side });
    }
    // 먼 쪽 팔(몸 뒤)
    const arm = (side, z) => {
      const sx = side * 4.2, sy = -14.5 + bob, hx = side * 5.5 - (walk ? sw * side * 2.4 : 0) + (side > 0 ? 1 : 0), hy = -9.5 + bob;
      parts.push({ t: "c", ax: sx, ay: sy, bx: hx, by: hy, r: 1.9, z, m: suit, g: "arm" + side });
      parts.push({ t: "e", x: hx, y: hy + 0.6, rx: 1.9, ry: 1.8, z: z + 0.4, m: glove, g: "arm" + side });
    };
    arm(-1, -4);
    // 몸통·허리띠·가슴 불빛
    parts.push({ t: "e", x: 0, y: -11.5 + bob, rx: 6.1, ry: 5.6, z: 0, m: suit, g: "body", paint: (x, y, h, ti) => {
      if (y > -8.6 + bob && y < -6.9 + bob) return suit[Math.max(0, ti - 2)];
      if (Math.abs(x - 2.6) < 1.3 && Math.abs(y - (-12.4 + bob)) < 1.3) return ti >= 2 ? hex(P.V) : hex(P.v);
      return suit[ti];
    }, emit: null });
    parts.push({ t: "e", x: 2.6, y: -12.4 + bob, rx: 0.1, ry: 0.1, z: -99, m: suit, g: "fx", emit: [P.v, 0.35, 4] });
    // 목도리(잔광 빛 천, 바이저 색): 목둘레 + 뒤로 흘러내리며 펄럭이는 꼬리 둘. 서 있으면 아래로 늘어지고 걸으면 뒤로 날린다
    const sc = L.ramp5(mix(hex(P.v), hex(ink), 0.45), P.v, ink, P.V);
    parts.push({ t: "e", x: -0.4, y: -16.4 + bob, rx: 5.8, ry: 2.3, z: 2.6, rz: 2.2, m: sc, g: "scarf" });
    for (const [k, dz, lag] of [[0, -5, 0], [1, -5.5, 0.9]]) {
      const n = 5, len = walk ? 2.5 : 2.0, ang0 = walk ? 0.32 + k * 0.28 : 1.05 + k * 0.35;
      let qx = -3.8, qy = -15.6 + bob;
      for (let i = 0; i < n; i++) {
        const a = ang0 + Math.sin(ph * (walk ? 2 : 1) - i * 0.9 - lag) * (walk ? 0.32 : 0.18) * (0.4 + i * 0.25);
        const nx = qx - Math.cos(a) * len, ny = qy + Math.sin(a) * len;
        parts.push({ t: "c", ax: qx, ay: qy, bx: nx, by: ny, r: 1.8 - i * 0.18 - k * 0.3, r1: 1.62 - i * 0.18 - k * 0.3, z: dz - i * 0.1, m: sc, g: "scarf" + k });
        qx = nx; qy = ny;
      }
      if (!k) parts.push({ t: "e", x: qx, y: qy, rx: 0.1, ry: 0.1, z: -99, m: sc, g: "fx", emit: [P.v, 0.28, 5] });
    }
    // 헬멧 + 바이저(유리: 위는 밝은 반사, 아래는 어둡게, 반짝이는 점)
    const hy = -24.6 + bob, vx = 3.7, vy = hy + 0.9;
    parts.push({ t: "e", x: 0.4, y: hy, rx: 9.3, ry: 8.4, rz: 8, z: 1.5, m: helm, gloss: 14, g: "head" });
    parts.push({ t: "e", x: vx, y: vy, rx: 6.0, ry: 3.8, rz: 2, z: 7.6, m: helm, g: "visor", sharp: true, noRim: true, paint: (x, y) => {
      const u = (x - vx) / 6, v = (y - vy) / 3.8;
      if (Math.hypot(u + 0.42, v + 0.42) < 0.24) return hex(P.V);
      if (v < -0.1 - 0.35 * u) return hex(P.v);
      if (v > 0.45) return mix(hex(P.v), hex(ink), 0.62);
      return mix(hex(P.v), hex(ink), 0.35);
    } });
    parts.push({ t: "e", x: vx + 1, y: vy, rx: 0.1, ry: 0.1, z: -99, m: helm, g: "fx", emit: [P.v, 0.22, 7] });
    // 머리 장식
    if (o.acc === "ant") { // 더듬이 하나 + 빛나는 구슬
      parts.push({ t: "c", ax: -1.5, ay: hy - 7.6, bx: -3.2, by: hy - 12, r: 0.7, z: 0, m: helm, g: "acc" });
      parts.push({ t: "e", x: -3.4, y: hy - 13.2, rx: 1.9, ry: 1.9, z: 1, m: acc, gloss: 10, g: "acc", emit: [o.ac, 0.3, 5] });
    } else if (o.acc === "bolt") { // 짧은 안테나 둘
      for (const s of [-1, 1]) {
        parts.push({ t: "c", ax: s * 4 + 0.4, ay: hy - 6.6, bx: s * 5.6 + 0.4, by: hy - 10.6, r: 0.8, z: s, m: acc, g: "acc" + s });
        parts.push({ t: "e", x: s * 5.8 + 0.4, y: hy - 11.2, rx: 1.3, ry: 1.3, z: s + 1, m: acc, gloss: 8, g: "acc" + s, emit: [o.ac, 0.2, 3] });
      }
    } else if (o.acc === "crown") { // 떠 있는 고리 왕관 + 뾰족 셋
      parts.push({ t: "e", x: 0.4, y: hy - 10.4, rx: 6.4, ry: 1.7, rz: 1, z: 0, m: acc, g: "acc", paint: (x, y, h, ti) => (Math.hypot((x - 0.4) / 4.4, (y - hy + 10.4) / 0.6) < 1 ? null : acc[Math.max(2, ti)]), emit: [o.ac, 0.25, 8] });
      for (const [dx, hh] of [[-3, 2.6], [0.4, 3.6], [3.8, 2.6]]) parts.push({ t: "c", ax: dx, ay: hy - 10.8, bx: dx, by: hy - 10.8 - hh, r: 0.9, r1: 0.3, z: 0.5, m: acc, g: "acc" });
    } else if (o.acc === "horns") { // 휘어진 뿔 둘
      for (const s of [-1, 1]) {
        const bx = s * 6 + 0.4, by = hy - 5;
        parts.push({ t: "c", ax: bx, ay: by, bx: bx + s * 2.6, by: by - 3.4, r: 1.5, r1: 1.1, z: s * 2, m: acc, g: "acc" + s });
        parts.push({ t: "c", ax: bx + s * 2.6, ay: by - 3.4, bx: bx + s * 2, by: by - 6.6, r: 1.1, r1: 0.4, z: s * 2, m: acc, g: "acc" + s });
      }
    }
    // 가까운 쪽 팔(몸 앞)
    arm(1, 5);
    // 전체 크기 배율 SC(모양은 그대로, 픽셀 수만 늘림)
    const SC = o.scale ?? 1.25, k = (v) => (v == null ? v : v * SC);
    const big = parts.map((q) => ({ ...q, x: k(q.x), y: k(q.y), rx: k(q.rx), ry: k(q.ry), rz: k(q.rz), ax: k(q.ax), ay: k(q.ay), bx: k(q.bx), by: k(q.by), r: k(q.r), r1: k(q.r1), z: q.z * SC,
      paint: q.paint && ((x, y, h, ti) => q.paint(x / SC, y / SC, h, ti)), emit: q.emit && [q.emit[0], q.emit[1], q.emit[2] * SC] }));
    L.render(p, big.filter((q) => q.z > -50), [-27, -52, 26, 3], { ink, rim: P.v, rimK: 0.45 });
    for (const q of big) if (q.emit && q.z <= -50) p.glow(q.x, q.y, q.emit[2], hex(q.emit[0]), q.emit[1]);
  }
  return { meta, draw };
}
