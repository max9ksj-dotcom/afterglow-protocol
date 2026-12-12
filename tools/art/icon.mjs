// 아이콘을 pixelfx 방식으로 다시 그린다(2026-12-05): 게임 IC(10×10 도트, 색 글자 ICP)를 Scale2x로 매끄럽게 2배(20×20)로 키우고,
// 색 덩어리마다 가장자리까지의 거리로 높이를 만들어 왼쪽 위 빛으로 명암(5단계 램프)을 넣는다. 바깥 테두리는 잉크 한 줄.
// 프레임 하나가 아이콘 하나(옵션 keys 순서). 모양은 예전 아이콘 그대로라 알아보기 쉽다.
export function make(core) {
  const { hex, mix } = core;
  const S = 20;
  const meta = { name: "Afterglow icons", size: [S, S], origin: [0, 0], duration: 200, loop: true, fps: 1, options: { icons: {}, keys: [], pal: {} } };
  const N = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
  const LIGHT = N(-0.6, -0.75, 0.65);
  function scale2x(rows) { // 문자 격자 → 2배 (Scale2x/EPX)
    const h = rows.length, w = rows[0].length, at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? "." : rows[y][x]), out = [];
    for (let y = 0; y < h * 2; y++) out.push(new Array(w * 2).fill("."));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const P = at(x, y), A = at(x, y - 1), B = at(x + 1, y), C = at(x - 1, y), D = at(x, y + 1);
      out[2 * y][2 * x] = C === A && C !== D && A !== B ? A : P;
      out[2 * y][2 * x + 1] = A === B && A !== C && B !== D ? B : P;
      out[2 * y + 1][2 * x] = D === C && D !== B && C !== A ? C : P;
      out[2 * y + 1][2 * x + 1] = B === D && B !== A && D !== C ? D : P;
    }
    return out;
  }
  function draw(p, t, o) {
    const key = o.keys[Math.round(t)], rows = o.icons[key];
    if (!rows) return;
    const pal = o.pal, ink = hex(pal.o || "#10152a"), white = hex("#ffffff");
    const g = scale2x(rows), at = (x, y) => (x < 0 || y < 0 || x >= S || y >= S ? "." : g[y][x]);
    const isCol = (c) => c !== "." && c !== "o" && pal[c];
    // 1) 바깥 잉크 두 줄 → 한 줄: 색과 닿지 않는 잉크는 지움  2) 바깥(투명)과 닿은 색 픽셀은 잉크로(테두리 없는 아이콘도 외곽선)
    const L = g.map((r) => r.slice());
    const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]], D4 = D8.slice(0, 4);
    const nearCol = (x, y) => D8.some(([dx, dy]) => isCol(at(x + dx, y + dy)));
    // 색 덩어리를 감싼 두 겹 잉크의 바깥 겹만 지운다(잉크만으로 된 선·고리는 그대로)
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (g[y][x] === "o" && !nearCol(x, y) && D4.some(([dx, dy]) => at(x + dx, y + dy) === ".") && D4.some(([dx, dy]) => at(x + dx, y + dy) === "o" && nearCol(x + dx, y + dy))) L[y][x] = ".";
    const at2 = (x, y) => (x < 0 || y < 0 || x >= S || y >= S ? "." : L[y][x]);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (isCol(L[y][x]) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at2(x + dx, y + dy) === ".")) L[y][x] = "o";
    // 높이: 같은 색 덩어리 안에서 다른 것까지의 거리(최대 3)
    const hgt = (x, y) => { const c = L[y]?.[x]; if (!c || !isCol(c)) return 0; for (let r = 1; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; if ((L[y + dy]?.[x + dx] ?? ".") !== c) return r - 0.5; } return 3; };
    const Hm = []; for (let y = -1; y <= S; y++) { const r = []; for (let x = -1; x <= S; x++) r.push(hgt(x, y)); Hm.push(r); }
    const hv = (x, y) => Hm[y + 1][x + 1];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const c = L[y][x];
      if (c === ".") continue;
      if (c === "o") { p.px(x, y, ink); continue; }
      const base = hex(pal[c]), n = N(hv(x - 1, y) - hv(x + 1, y), hv(x, y - 1) - hv(x, y + 1), 1.7), d = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]), v = 0.16 + d * 0.95;
      const ramp = [mix(base, ink, 0.55), mix(base, ink, 0.28), base, mix(base, white, 0.32), mix(base, white, 0.65)];
      const ti = v > 0.97 ? 4 : v > 0.8 ? 3 : v > 0.52 ? 2 : v > 0.3 ? 1 : 0;
      p.px(x, y, ramp[ti]);
    }
  }
  return { meta, draw };
}
