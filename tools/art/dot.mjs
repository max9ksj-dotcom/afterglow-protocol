// 손으로 찍은 도트(글자 격자)를 그대로 그리는 굽기용 모듈 (2026-12-19 "분석한 도트를 기반으로 다시").
// o.frames: 장면마다 글자 줄 배열(같은 크기), o.pal: 글자 → 색, o.fps: 초당 장면 수, o.anchor: 'b' 발밑(아래 가운데, 기본) / 'c' 가운데, o.org: [x, y] 원점 칸(바닥 타일).
// 칸 하나를 1px로 그리고, 굽기 도구의 px 옵션이 칸 크기(2px·3px…)로 키운다. 원점(0, 0)이 anchor 자리에 온다.
export function make(core) {
  const { hex } = core;
  const meta = { name: "Afterglow dot sprite", size: [96, 96], origin: [48, 72], duration: 1000, loop: true, fps: 10, options: { frames: [["o"]], pal: { o: "#000000" }, fps: 4, anchor: "b" } };
  const cache = new WeakMap();
  const colOf = (pal) => { let m = cache.get(pal); if (!m) { m = {}; for (const k in pal) m[k] = hex(pal[k]); cache.set(pal, m); } return m; };
  function draw(p, t, o) {
    const F = o.frames, i = ((Math.floor(t * o.fps + 1e-6) % F.length) + F.length) % F.length, rows = F[i], C = colOf(o.pal);
    const h = rows.length, w = rows[0].length, x0 = o.org ? -o.org[0] : -Math.floor(w / 2), y0 = o.org ? -o.org[1] : o.anchor === "c" ? -Math.floor(h / 2) : -h;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const ch = rows[y][x]; if (ch !== "." && ch !== " ") { const c = C[ch]; if (c === undefined) throw new Error("dot: 색 없는 글자 " + ch); p.px(x0 + x, y0 + y, c); } }
  }
  return { meta, draw };
}
