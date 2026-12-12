// 도트 그림 생성 도구 (pixelfx 방식): 몸을 타원체·캡슐 조각으로 만들고, 왼쪽 위에서 오는 빛으로 명암을 계산해
// 색 단계(램프)에 딱 끊어지게 맞춘 뒤, 바깥에 잉크 외곽선 한 줄, 앞뒤로 겹치는 곳에 안쪽 선, 빛 반대쪽 가장자리에
// 잔광 테두리(rim)를 넣는다. 빛나는 부분은 light 버퍼(더하기 빛)에 넣는다.
// pixelfx(https://github.com/patch-gg/pixelfx, MIT)의 Painter 위에서 돈다: tools/bake_pfx.mjs가 core를 넘긴다.
export function libFor(core) {
  const { hex, mix } = core;
  const N = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
  const LIGHT = N(-0.6, -0.75, 0.65), HALF = N(LIGHT[0], LIGHT[1], LIGHT[2] + 1);
  const H = (c) => (typeof c === "number" ? c : hex(c));
  // 각진 정도 A(0 = 둥근 타원·원, 1 = 팔각형, 굽기 도구 ANG): 둘레를 팔각형 쪽으로 당기고, 명암은 평평한 면(방위 8방향 × 기울기 3단)으로
  const A = Math.max(0, Math.min(1, core.ang ?? 0));
  const dist = (u, v) => { const r = Math.hypot(u, v); if (!A) return r; const au = Math.abs(u), av = Math.abs(v); return r + (Math.max(au, av, (au + av) * Math.SQRT1_2) - r) * A; };
  const FA = Math.PI / 4;
  function facet(u, v, d) { // 평평한 면의 법선 [x, y, z]
    if (!A || d < 0.4) return A ? [0, 0, 1] : null;
    const a = Math.round(Math.atan2(v, u) / FA) * FA, s = d < 0.76 ? 0.55 : 0.88;
    return [Math.cos(a) * s, Math.sin(a) * s, Math.sqrt(1 - s * s)];
  }
  // 5단계 램프: 가장 어두움, 어두움, 중간, 밝음, 반짝임 — 어두운 색 d와 밝은 색 l, 잉크 k로 만든다
  function ramp5(d, l, k = "#0b0a10", sp = "#ffffff") {
    d = H(d); l = H(l); k = H(k);
    return [mix(d, k, 0.45), d, mix(d, l, 0.5), l, mix(l, H(sp), 0.45)];
  }
  // 조각이 (x, y) 픽셀 중심을 덮으면 [깊이, 법선x, 법선y, 법선z, 따라 간 비율] — 아니면 null
  function hit(q, x, y) {
    if (q.t === "e") {
      const u = (x - q.x) / q.rx, v = (y - q.y) / q.ry, r = dist(u, v);
      if (r > 1) return null;
      const nz = Math.sqrt(1 - r * r), f = facet(u, v, r);
      return [q.z + nz * (q.rz ?? Math.min(q.rx, q.ry)), ...(f || [u, v, nz]), 0, u, v, nz];
    }
    if (q.t === "c") {
      const dx = q.bx - q.ax, dy = q.by - q.ay, L2 = dx * dx + dy * dy || 1;
      const s = Math.max(0, Math.min(1, ((x - q.ax) * dx + (y - q.ay) * dy) / L2));
      const cx = q.ax + dx * s, cy = q.ay + dy * s, r = q.r + ((q.r1 ?? q.r) - q.r) * s;
      const ex = x - cx, ey = y - cy, d = dist(ex / r, ey / r);
      if (d > 1) return null;
      const nz = Math.sqrt(Math.max(0, 1 - d * d)), f = facet(ex / r, ey / r, d);
      return [q.z + nz * r, ...(f || [ex / r, ey / r, nz]), s, ex / r, ey / r, nz];
    }
    if (q.t === "b") { // 정면 상자(모니터 등): 중심 x,y, 반폭 w·반높이 h, 가장자리 경사 bev, 모서리 둥글기 rr, 두께 rz
      const dx = Math.abs(x - q.x), dy = Math.abs(y - q.y);
      if (dx > q.w || dy > q.h) return null;
      const ex = q.w - dx, ey = q.h - dy, rr = q.rr ?? 0, bv = q.bev ?? 1.5;
      if (ex < rr && ey < rr && (A ? rr - ex + (rr - ey) > rr * (1 + 0.41 * (1 - A)) : Math.hypot(rr - ex, rr - ey) > rr)) return null; // 각지게: 둥근 모서리 → 깎은 모서리
      const nx = ex < bv ? Math.sign(x - q.x) * (1 - ex / bv) : 0, ny = ey < bv ? Math.sign(y - q.y) * (1 - ey / bv) : 0;
      const nz = Math.sqrt(Math.max(0.08, 1 - Math.min(1, nx * nx + ny * ny) * 0.9));
      return [q.z + (q.rz ?? 2) * nz, nx, ny, nz, 0];
    }
    return null;
  }
  // 명암 → 램프 칸 (딱 끊어지는 단계). gloss면 반짝임 칸까지 쓴다
  function tone(q, n, sm) { // sm: 둥근 법선(반짝임 점은 각진 면 전체가 아니라 작은 점으로)
    const nn = N(n[0], n[1], n[2]), d = Math.max(0, nn[0] * LIGHT[0] + nn[1] * LIGHT[1] + nn[2] * LIGHT[2]);
    const v = (q.amb ?? 0.16) + d * (q.kd ?? 0.95);
    if (q.gloss) { const g = sm ? N(sm[0], sm[1], sm[2]) : nn, s = Math.max(0, g[0] * HALF[0] + g[1] * HALF[1] + g[2] * HALF[2]); if (Math.pow(s, q.gloss) > 0.55) return 4; }
    return v > 0.8 ? 3 : v > 0.52 ? 2 : v > 0.27 ? 1 : 0;
  }
  /**
   * parts를 box [x0,y0,x1,y1] 안에 그린다. opt: ink(외곽선 색), rim(잔광 테두리 색), rimK, zt(안쪽 선 깊이 차)
   * 조각: { t:'e'|'c', ..., z, m: 램프, g: 무리 이름, gloss, paint(x,y,hit,idx) → 색(직접 칠하기), sharp(주변에 항상 안쪽 선),
   *        emit: [색, 세기, 반경](빛), noRim }
   */
  function render(p, parts, box, opt = {}) {
    const [x0, y0, x1, y1] = box, W = x1 - x0 + 1, Hh = y1 - y0 + 1, n = W * Hh;
    const col = new Int32Array(n), zb = new Float32Array(n).fill(-1e9), pid = new Int16Array(n).fill(-1), tid = new Int8Array(n);
    parts.forEach((q, qi) => {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const h = hit(q, x + 0.5, y + 0.5);
        if (!h) continue;
        const i = (y - y0) * W + (x - x0);
        if (h[0] <= zb[i]) continue;
        const ti = tone(q, [h[1], h[2], h[3]], h.length > 5 ? [h[5], h[6], h[7]] : null), c = q.paint ? q.paint(x + 0.5, y + 0.5, h, ti) : q.m[Math.min(ti, q.m.length - 1)];
        if (c === null) continue;
        zb[i] = h[0]; pid[i] = qi; col[i] = H(c); tid[i] = ti;
      }
    });
    const ink = H(opt.ink ?? "#0b0a10"), zt = opt.zt ?? 1.6, out = new Int32Array(col);
    const at = (x, y) => (x < x0 || x > x1 || y < y0 || y > y1 ? -1 : (y - y0) * W + (x - x0));
    const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = at(x, y), q = parts[pid[i]];
      if (pid[i] < 0) continue;
      // 안쪽 선: 다른 무리가 확실히 앞에 있거나(sharp) 붙어 있으면, 뒤쪽 픽셀을 잉크로
      for (const [dx, dy] of D4) {
        const j = at(x + dx, y + dy); if (j < 0 || pid[j] < 0) continue;
        const r = parts[pid[j]];
        if (r.g === q.g) continue;
        if (zb[j] > zb[i] + zt || (r.sharp && zb[j] >= zb[i] - 0.01) || (q.sharpIn && zb[j] > zb[i])) { out[i] = mix(ink, col[i], opt.inner ?? 0.25); break; }
      }
    }
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = at(x, y);
      if (pid[i] >= 0) {
        // 잔광 테두리: 빛 반대쪽(오른쪽·아래)이 비어 있는 가장자리
        const q = parts[pid[i]], er = at(x + 1, y), eb = at(x, y + 1);
        if (opt.rim && !q.noRim && out[i] === col[i] && ((er < 0 || pid[er] < 0) || (eb < 0 || pid[eb] < 0)) && tid[i] <= 2) out[i] = mix(col[i], H(opt.rim), opt.rimK ?? 0.5);
        p.px(x, y, out[i]);
        continue;
      }
      // 바깥 잉크 외곽선(4방향)
      for (const [dx, dy] of D4) { const j = at(x + dx, y + dy); if (j >= 0 && pid[j] >= 0) { p.px(x, y, ink); break; } }
    }
    for (const q of parts) if (q.emit) { const [c, k, r] = q.emit; p.glow(q.t === "e" ? q.x : (q.ax + q.bx) / 2, q.t === "e" ? q.y : (q.ay + q.by) / 2, r, H(c), k); }
    return { col: out, pid, W, H: Hh };
  }
  // 조각 전체를 SC배(모양은 그대로, 픽셀 수만 바꿈). paint는 원래 좌표로 불린다
  function scale(parts, SC) {
    const k = (v) => (v == null ? v : v * SC);
    return parts.map((q) => ({ ...q, x: k(q.x), y: k(q.y), rx: k(q.rx), ry: k(q.ry), rz: k(q.rz), ax: k(q.ax), ay: k(q.ay), bx: k(q.bx), by: k(q.by), r: k(q.r), r1: k(q.r1),
      w: k(q.w), h: k(q.h), bev: k(q.bev), rr: k(q.rr), z: q.z * SC,
      paint: q.paint && ((x, y, h, ti) => q.paint(x / SC, y / SC, h, ti)), emit: q.emit && [q.emit[0], q.emit[1], q.emit[2] * SC] }));
  }
  // 조각들을 다 담는 상자 [x0,y0,x1,y1] (+외곽선 여백)
  function bbox(parts, pad = 2) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const add = (x, y, rx, ry) => { x0 = Math.min(x0, x - rx); x1 = Math.max(x1, x + rx); y0 = Math.min(y0, y - ry); y1 = Math.max(y1, y + ry); };
    for (const q of parts) {
      if (q.z <= -50) continue;
      if (q.t === "e") add(q.x, q.y, q.rx, q.ry);
      else if (q.t === "c") { const r = Math.max(q.r, q.r1 ?? q.r); add(q.ax, q.ay, r, r); add(q.bx, q.by, r, r); }
      else if (q.t === "b") add(q.x, q.y, q.w, q.h);
    }
    return [Math.floor(x0) - pad, Math.floor(y0) - pad, Math.ceil(x1) + pad, Math.ceil(y1) + pad];
  }
  return { ramp5, render, hit, N, H, scale, bbox };
}
