// 손으로 찍은 도트 그림 자료 (2026-12-19, 요청 "분석한 도트를 기반으로 다시 만들어라" → 캐릭터·몬스터·보스·바닥을 새 디자인으로).
// 예전 도트의 규칙을 따른다: 16칸 크기(보스 32칸), 칸 하나 = 2px(엘리트 3px·보스 3/4px, 굽기 도구 px), 색 10개 안팎,
// 단순한 명암(밝은 면·기본·그늘 + 어두운 외곽선), 빛은 왼쪽 위. 글자 하나가 칸 하나, '.'은 빈칸.
// 각 함수는 tools/art/dot.mjs가 그릴 { frames, pal, fps, anchor }를 돌려준다(굽기 도구 bake_pfx.mjs가 부름).

// 격자 도구: 빈 판 → 글자 줄을 (dx, dy)에 찍기('.'은 건너뜀) → 문자열 줄로
const blank = (w, h) => Array.from({ length: h }, () => Array(w).fill("."));
function stamp(cv, rows, dx = 0, dy = 0) {
  rows.forEach((r, y) => [...r].forEach((c, x) => { const X = x + dx, Y = y + dy; if (c !== "." && Y >= 0 && Y < cv.length && X >= 0 && X < cv[0].length) cv[Y][X] = c; }));
  return cv;
}
const out = (cv) => cv.map((r) => r.join(""));
const mix = (a, b, k) => { const p = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
const full = (c) => (c.length === 4 ? "#" + [...c.slice(1)].map((v) => v + v).join("") : c);

// ===== 플레이어 캐릭터: 오른쪽을 보는 3/4 시점, 16×16(+머리 장식 2줄), 발밑이 원점 =====
// 색 글자(게임 CHR.pal과 같음): o 외곽선, h/H 헬멧 그늘·밝은, v/V 바이저·반짝, a/A 옷 밝은·그늘, g 다리, w 흰색 + b 장화(g와 o 사이), c 머리 장식 색
const HEAD = [
  ".....oooooo.....",
  "...ooHHHHHHoo...",
  "..oHHwHHHHHhho..",
  ".oHHHooooooohho.",
  ".oHHovVVvvvvoho.",
  ".oHHovvvvvvvoho.",
  ".oHHhooooooohho.",
  "..ohhhhhhhhhho..",
];
const TORSO = [
  "....oaaaaaao....",
  "...oAaaawaaAHo..",
  "...oAaaaaaaAHo..",
  "....oAAAAAAoo...",
];
const SCARF = [
  ["..aa", ".aA.", "A..."],
  ["..aa", "aaA.", "...."],
];
const LEGS = {
  idle: [[
    ".....ogg.ggo....",
    ".....ogg.ggo....",
    ".....ogg.ggo....",
    "....obbo.obbo...",
  ]],
  walk: [[
    ".....oggggo.....",
    "....ogg..ggo....",
    "...obbo...ggo...",
    "...........obbo.",
  ], [
    ".....ogg.ggo....",
    ".....ogg.ggo....",
    ".....ogg.obbo...",
    ".....obbo.......",
  ], [
    ".....oggggo.....",
    "....ogg..ggo....",
    "...ogg...obbo...",
    "..obbo..........",
  ], [
    ".....ogg.ggo....",
    ".....ogg.ggo....",
    "....obbo.ggo....",
    ".........obbo...",
  ]],
};
// 머리 장식(헬멧 맨 위 줄 기준, 위로 2줄까지)
const ACC = {
  "": [],
  ant: ["......c.........", ".....oco........", "......o........."],
  bolt: ["........cc......", ".......cc.......", "......cc........"],
  crown: ["....c..c..c.....", "....cccccc......"],
  horns: [".c..........c...", ".cc........cc...", "..cc......cc...."],
};
export function hero(pal, acc, ac, mode) {
  const P = { ...pal, b: mix(full(pal.g), full(pal.o), 0.5), c: ac };
  for (const k in P) P[k] = full(P[k]);
  const walk = mode === "walk", legs = LEGS[walk ? "walk" : "idle"], n = 4, frames = [];
  const A = ACC[acc] || [];
  for (let i = 0; i < n; i++) {
    const dy = walk ? (i % 2 ? 0 : 1) : (i >= 2 ? 1 : 0), cv = blank(16, 18);
    stamp(cv, legs[i % legs.length], 0, 14);
    stamp(cv, TORSO, 0, 10 + dy);
    stamp(cv, SCARF[walk ? i % 2 : (i >> 1) & 1 ^ (i & 1)], 1, 10 + dy);
    stamp(cv, HEAD, 0, 2 + dy);
    stamp(cv, A, 0, 2 + dy - (A.length - 1));
    frames.push(out(cv));
  }
  return { frames, pal: P, fps: walk ? 8 : 5, anchor: "b" };
}

// ===== 몬스터: 오른쪽을 보는 옆모습(게임이 플레이어 쪽으로 뒤집음), 발밑이 원점(지렁이만 가운데) =====
// 색 글자는 게임 MON.p와 같은 뜻: o 외곽선, d 가장 어두움, A 그늘, m 중간 그늘, r 기본, R 밝은, h 반짝, 그 밖은 종류마다(눈·이빨 등)
const MP = {
  crawl: { o: "#1a0a14", d: "#3a0a16", A: "#7a1a28", m: "#a8243a", r: "#d8384a", R: "#ff7080", h: "#ffd0d4", k: "#1a0a14", w: "#ffe14a", f: "#fff4e0" },
  charge: { o: "#1a0c06", d: "#3a1a08", A: "#6a3a1a", m: "#94532a", r: "#b86a3a", R: "#e0a070", h: "#ffe0b8", w: "#fff1d8", k: "#1a0c06", y: "#ffd24a" },
  split: { o: "#0a1e10", A: "#2a8a3a", m: "#3fae40", r: "#5fd04a", R: "#a8f080", h: "#effff0", G: "#d8ff6a", w: "#ffffff", k: "#0a1e10" },
  spit: { o: "#1a0a22", A: "#6a2a88", m: "#8a38ac", r: "#b04ad0", R: "#e08af8", h: "#ffe0ff", w: "#fff4ff", e: "#ff3ac0", k: "#1a0a22", y: "#ffe14a" },
  bomb: { o: "#0e1020", A: "#2f3354", m: "#454b74", r: "#59608f", R: "#8a93c8", h: "#dfe4ff", w: "#ff4a3a", y: "#ffaa33", f: "#ffffff", F: "#ff7a2a", k: "#0e1020" },
  tank: { o: "#0c1420", d: "#22344a", A: "#3a5068", m: "#506e8c", r: "#6a8aa8", R: "#a8c4dc", h: "#eef6ff", y: "#ffd24a", Y: "#fff2b0", k: "#0c1420" },
  worm: { o: "#4a1f2e", d: "#6a2a40", A: "#a84a62", r: "#d9778a", R: "#f4a3b0", h: "#ffd0d8", k: "#111111", y: "#f0b090", w: "#ffffff" },
};
MP.mini = MP.split;
// 몸통(body)을 bob 칸만큼 내려 찍고, 다리 장면(legs)을 아래에 — 장면 4개
function walker(W, body, legs, bob = [0, 1, 0, 1]) {
  const H = body.length + legs[0].length;
  return bob.map((dy, i) => out(stamp(stamp(blank(W, H), legs[i % legs.length], 0, body.length), body, 0, dy)));
}
// 장면 그대로(이미 완성된 줄 배열)
const same = (fr) => fr.map((f) => [...f]);

const CRAWL = {
  body: [
    "...oooooo.......",
    "..oRRhhRRoo.....",
    ".oRRhhRRRrro....",
    ".oRRRRRRrrrrooo.",
    ".omRRRRrrrrorRwo",
    ".ormmRrrrrmorrko",
    ".orrrmmmmmmorrfo",
    "..ommrrrrmmoofo.",
    "...oooooooo.....",
  ],
  legs: [[
    "..om..om..om....",
    ".om..om..om.....",
    ".o...o...o......",
  ], [
    "..om..om..om....",
    "..om..om..om....",
    "..o...o...o.....",
  ], [
    "..om..om..om....",
    "...om..om..om...",
    "....o...o...o...",
  ], [
    "..om..om..om....",
    "..om..om..om....",
    "..o...o...o.....",
  ]],
};
const CHARGE = {
  body: [
    "............oo..",
    "...........ohwo.",
    "....ooooo.ohwo..",
    "..ooRRRRRoohwo..",
    ".oRRhhRRRRRrwo..",
    "oRRhRRRRRRrrro..",
    "oRRRRrrrrrrkyro.",
    "orrrrrrrrrrrrRo.",
    "oArrrrrrrmmmmmo.",
    ".oAAmmmmmmAAAo..",
    "..ooooooooooo...",
  ],
  legs: [[
    "..oAo.oAo..oAo..",
    "..oAo..oAo.oAo..",
    "..ooo..ooo.ooo..",
  ], [
    "..oAo.oAo..oAo..",
    "...oAooAo..oAo..",
    "...ooooo...ooo..",
  ], [
    "..oAo.oAo..oAo..",
    ".oAo..oAo.oAo...",
    ".ooo..ooo.ooo...",
  ], [
    "..oAo.oAo..oAo..",
    "...oAooAo..oAo..",
    "...ooooo...ooo..",
  ]],
};
const SPLIT = [[
  "................",
  "......oooo......",
  "....ooRRRRoo....",
  "...oRRhhRRrro...",
  "..oRRhhRRrrrro..",
  "..oRRRRrrrrrro..",
  ".oRRrrrrwkrrwko.",
  ".oRrrrrrkkrrkko.",
  ".orrrrrrrrrrrGo.",
  ".omrrrrrrrrrGro.",
  ".oAmrrrrrrrrrmo.",
  "..oAAAmmmmAAAo..",
  "...oooooooooo...",
], [
  "................",
  "................",
  ".....oooooo.....",
  "...ooRRRRRroo...",
  "..oRRhhRRRrrro..",
  ".oRRhhRRrrrrrro.",
  ".oRRrrrrwkrrwko.",
  "oRRrrrrrkkrrkkro",
  "orrrrrrrrrrrrGro",
  "omrrrrrrrrrrGrro",
  "oAmmrrrrrrrrrmAo",
  ".oAAAAmmmmAAAAo.",
  "..oooooooooooo..",
], [
  "................",
  "......oooo......",
  "....ooRRRRoo....",
  "...oRRhhRRrro...",
  "..oRRhhRRrrrro..",
  "..oRRRRrrrrrro..",
  ".oRRrrrrwkrrwko.",
  ".oRrrrrrkkrrkko.",
  ".orrrrrrrrrrrGo.",
  ".omrrrrrrrrrGro.",
  ".oAmrrrrrrrrrmo.",
  "..oAAAmmmmAAAo..",
  "...oooooooooo...",
], [
  ".......oo.......",
  ".....ooRRoo.....",
  "....oRRhRrro....",
  "...oRRhhRrrro...",
  "...oRRRRrrrro...",
  "..oRRrrrrrrrro..",
  "..oRrrrwkrrwko..",
  "..orrrrkkrrkko..",
  "..orrrrrrrrrGo..",
  "..omrrrrrrrGro..",
  "..oAmrrrrrrrmo..",
  "...oAAmmmmAAo...",
  "....oooooooo....",
]];
const SPIT = {
  body: [
    "...y..y..y......",
    "...oy.oy.oy.....",
    "..oooooooooo....",
    ".oRRhRRRRRrro...",
    "oRRhhwwwwRrrro..",
    "oRRwweeeewwrroo.",
    "oRwweekkeewrrAoo",
    "oRwweekkeewrrAeo",
    "oRRwweeeewwrroo.",
    ".oRRwwwwwwrro...",
    "..oArrrrrrAo....",
  ],
  legs: [[
    "..oAo.oAo.oAo...",
    "...oA..oA..oA...",
    "....o...o...o...",
  ], [
    "..oAo.oAo.oAo...",
    "..oA..oA..oA....",
    "..o...o...o.....",
  ], [
    "..oAo.oAo.oAo...",
    "...oA..oA..oA...",
    "....o...o...o...",
  ], [
    "..oAo.oAo.oAo...",
    "...Ao..Ao..Ao...",
    "...o...o...o....",
  ]],
};
const BOMB = [[
  "..........yF....",
  ".........yfy....",
  ".........oFo....",
  "........oAo.....",
  ".....oooAooo....",
  "...ooRRRRrrroo..",
  "..oRRhhRRrrrrro.",
  ".oRRhhRRrrrrrrro",
  ".oRRRRrrrrwwrwwo",
  ".oRRrrrrrwkwrkwo",
  ".orrrrrrrrrrrrro",
  ".omrrrrrrrrrrrmo",
  "..oAmrrrrrrrmAo.",
  "...ooAAAAAAAoo..",
  "....oAo...oAo...",
  "....ooo...ooo...",
]];
const TANK = {
  body: [
    ".....oooooooo.......",
    "...ooRRhhRRRRoo.....",
    "..oRRhhRRRRRRrro....",
    ".oRRhRRRmRRRRmrro...",
    ".oRRRRRmRRRRRmrrroo.",
    "oRRRRRmrRRRRRmrrrdyo",
    "oRRmmmmrrmmmmrrrdyYo",
    "orrrrrmrrrrrmrrrdyyo",
    "ommmmmmmmmmmmmmmdooo",
    "oAAAAAAAAAAAAAAAAo..",
    ".oddddddddddddddo...",
    "..oooooooooooooo....",
  ],
  legs: [[
    "..oAAo..oAAo.oAAo...",
    "..oAAo..oAAo.oAAo...",
    ".oAAAo.oAAAooAAAo...",
    ".ooooo.ooooo.oooo...",
  ], [
    "..oAAo..oAAo.oAAo...",
    "...oAAo.oAAo..oAAo..",
    "...oAAAooAAAo.oAAAo.",
    "...ooooo.oooo.ooooo.",
  ], [
    "..oAAo..oAAo.oAAo...",
    "..oAAo..oAAo.oAAo...",
    ".oAAAo.oAAAooAAAo...",
    ".ooooo.ooooo.oooo...",
  ], [
    "..oAAo..oAAo.oAAo...",
    ".oAAo..oAAo.oAAo....",
    "oAAAo.oAAAooAAAo....",
    "ooooo.oooooooooo....",
  ]],
};
// 지렁이: 몸통을 세로 조각으로 이어 그림(위 밝은·가운데 기본·아래 그늘 + 외곽선), 3칸마다 마디 고리, 머리는 오른쪽(눈·입). 장면 4개 꿈틀
function wormFrames(P, el) {
  const fr = [];
  for (let i = 0; i < 4; i++) {
    const cv = blank(18, 9), L = 15;
    for (let x = 0; x < L; x++) {
      const y = 4 + Math.round(Math.sin(x * 0.55 - i * Math.PI / 2) * 1.1), t = x < 2 ? 1 : 2; // 꼬리 쪽은 가늘게
      const col = t === 1 ? ["o", "R", "A", "o"] : ["o", "R", "r", "A", "o"], ring = x > 1 && x < L - 2 && x % 3 === 1;
      col.forEach((c, k) => { const Y = y - (t === 1 ? 1 : 2) + k; if (cv[Y]) cv[Y][x] = ring && c !== "o" ? (c === "R" ? "r" : "d") : c; });
      if (el && x % 3 === 2 && x < L - 2) cv[y - 3][x] = "y";
    }
    const hy = 4 + Math.round(Math.sin(L * 0.55 - i * Math.PI / 2) * 1.1);
    stamp(cv, [".oo..", "oRho.", "orkro", "orryo", "oAAo.", ".oo.."], L - 1, hy - 3);
    fr.push(out(cv));
  }
  return fr;
}
// ===== 엘리트: 기본 몸에 장식(왕관·가시·금 테두리)을 덧찍고 색은 게임 ELD.q(+ 없는 글자는 섞어서) — 굽기 px 3(엘리트 거신 4) =====
const EP = {
  crawl: { o: "#1a0a14", d: "#3a0a16", A: "#6a1222", m: "#9e1c30", r: "#c8283e", R: "#ff6a7a", h: "#ffc8d0", w: "#ffe14a", k: "#1a0a14", f: "#fff4e0", y: "#ffd24a", Y: "#fff2b0" },
  split: { o: "#06201a", A: "#16614f", m: "#20887a", r: "#2bb59a", R: "#8ff5dd", h: "#e8fff8", w: "#ffffff", k: "#06201a", G: "#d8ff6a", y: "#ffd24a", Y: "#ffffc0" },
  charge: { o: "#1a0804", d: "#3a1206", A: "#5c1d08", m: "#8a3010", r: "#c24a1a", R: "#ff9a5a", h: "#ffd8b0", w: "#fff1d8", k: "#1a0804", y: "#ffd24a", Y: "#fff2b0" },
  spit: { o: "#140826", A: "#3a106a", m: "#5a1c9c", r: "#7a2bd0", R: "#c69aff", h: "#efe0ff", w: "#f4ecff", e: "#ff3ac0", k: "#140826", y: "#ffd24a", Y: "#fff2b0" },
  bomb: { o: "#1a0606", A: "#3a0808", m: "#621010", r: "#8a1a1a", R: "#ff6a3a", h: "#ffc0a0", w: "#ffe14a", k: "#1a0606", y: "#ffd24a", f: "#ffffff", F: "#ff7a2a" },
  tank: { o: "#0a1420", d: "#14202c", A: "#1c2c3a", m: "#2c4356", r: "#3c5a70", R: "#9ec8e8", h: "#e8f6ff", y: "#ffd24a", Y: "#fff2b0", k: "#0a1420" },
  worm: { o: "#1a0a30", d: "#2a1050", A: "#5a2a9a", r: "#8a4ad0", R: "#d9b3ff", h: "#f0e0ff", k: "#ff3355", y: "#ffd24a", w: "#ffffff" },
};
// 줄 배열 rows에 [x, y, 글자들]을 덧찍은 새 배열('.'은 건너뜀), top 줄을 위에 더함
function patch(rows, ps, top = []) { const r = top.concat(rows).map((x) => [...x.padEnd(rows[0].length, ".")]); for (const [x, y, str] of ps) [...str].forEach((c, i) => { if (c !== "." && r[y + top.length]) r[y + top.length][x + i] = c; }); return r.map((a) => a.join("")); }
const EBODY = {
  crawl: () => walker(16, patch(CRAWL.body, [[12, 1, "y.y"], [12, 2, "yYy"], [4, 6, "yyyy"]]), CRAWL.legs),
  charge: () => walker(16, patch(CHARGE.body, [[12, 0, "yy"], [12, 1, "y"], [3, 3, "yyyyy"], [2, 4, "y"], [11, 6, "Yy"], [2, 8, "yyyyyyy"]]), CHARGE.legs),
  split: () => same(SPLIT).map((f) => patch(f, [[6, 0, "y.Y.y"], [6, 1, "yyyyy"], [3, 9, "Y"], [11, 4, "G"]], ["................"])),
  spit: () => walker(16, patch(SPIT.body, [[1, 0, "Y.y..y..y.Y"], [1, 1, "y"], [12, 1, "y"], [3, 10, "y.y.y.y"]], ["..Y..Y..Y..Y...."]), SPIT.legs),
  bomb: () => same([BOMB[0], BOMB[0], BOMB[0], BOMB[0]]).map((f, i) => patch(f.map((r, y) => (y < 2 && i % 2 ? r.replace(/y/g, "F").replace(/f/g, "y") : r)), [[2, 10, "yyyyyyyyyyyy"], [2, 11, "ymymymymymy"], [5, 5, "y..y..y"]])),
  tank: () => walker(20, patch(TANK.body, [[5, 0, "yyyyyyyy"], [2, 2, "y"], [1, 4, "y"], [3, 8, "yYyYyYyYyYyYy"], [6, 1, "Y"]], ["......y..y..y.......", ".....oyooyooyo......"]), TANK.legs),
};
export function elite(kind) {
  const P = { ...EP[kind] };
  if (kind === "worm") return { frames: wormFrames(P, 1), pal: P, fps: 8, anchor: "c" };
  return { frames: EBODY[kind](), pal: P, fps: kind === "tank" ? 5 : 7, anchor: "b" };
}
export function elites() { const R = {}; for (const k of Object.keys(EP)) R["e_" + k] = elite(k); return R; }
export function mon(kind, el) {
  const P = { ...MP[kind] }, fps = kind === "tank" ? 5 : 7;
  let frames;
  if (kind === "crawl") frames = walker(16, CRAWL.body, CRAWL.legs);
  else if (kind === "charge") frames = walker(16, CHARGE.body, CHARGE.legs);
  else if (kind === "split" || kind === "mini") frames = same(SPLIT);
  else if (kind === "spit") frames = walker(16, SPIT.body, SPIT.legs);
  else if (kind === "bomb") frames = [BOMB[0], BOMB[0], BOMB[0], BOMB[0]].map((f, i) => f.map((r, y) => (y < 2 && i % 2 ? r.replace(/y/g, "F").replace(/f/g, "y") : r)));
  else if (kind === "tank") frames = walker(20, TANK.body, TANK.legs);
  else if (kind === "worm") return { frames: wormFrames(P, el), pal: P, fps: 8, anchor: "c" };
  return { frames, pal: P, fps, anchor: "b" };
}
export function mons() { const R = {}; for (const k of Object.keys(MP)) R["m_" + k] = mon(k, 0); return R; }

// ===== 큰 그림용 붓: 타원을 채우고(왼쪽 위 빛 → 반짝·밝은·기본·그늘 4단) 둘레 한 칸을 외곽선으로. 뒤에서 앞 순서로 그리면
// 앞 조각의 외곽선이 뒤 조각 위에 찍혀 안쪽 선이 된다 =====
function ell(cv, cx, cy, rx, ry, ramp, o = "o") {
  const H = cv.length, W = cv[0].length, inE = (x, y, ax, ay, bx, by) => ((x + 0.5 - ax) / bx) ** 2 + ((y + 0.5 - ay) / by) ** 2 <= 1, inside = (x, y) => inE(x, y, cx, cy, rx, ry);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!inside(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inside(x + a, y + b))) cv[y][x] = o;
  // 초승달 그늘: 왼쪽 위로 옮긴 타원 밖이면 그늘, 더 작은 타원 안은 밝은 면, 아주 작은 타원은 반짝
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inside(x, y))
    cv[y][x] = inE(x, y, cx - 0.42 * rx, cy - 0.5 * ry, 0.16 * rx + 0.6, 0.13 * ry + 0.5) ? ramp[3] : inE(x, y, cx - 0.3 * rx, cy - 0.35 * ry, 0.55 * rx, 0.5 * ry) ? ramp[2] : inE(x, y, cx - 0.18 * rx, cy - 0.22 * ry, 0.97 * rx, 0.95 * ry) ? ramp[1] : ramp[0];
  return cv;
}
// 굵기 1칸 선(뿔·전선): 점들을 이어 칸을 채움, 둘레는 외곽선
function line(cv, pts, c, o = "o") {
  const cells = [];
  for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let k = 0; k <= n; k++) cells.push([Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n)]); }
  const key = new Set(cells.map(([x, y]) => x + "," + y));
  for (const [x, y] of cells) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (!key.has(X + "," + Y) && cv[Y] && cv[Y][X] !== undefined) cv[Y][X] = o; }
  cells.forEach(([x, y], i) => { if (cv[y] && cv[y][x] !== undefined) cv[y][x] = typeof c === "function" ? c(i, cells.length) : c; });
  return cv;
}

// ===== 1페이지 보스 '잔광 거수': 오른쪽을 보는 웅크린 짐승. 휘어진 뼈 뿔, 등에 잔광 불꽃 갈기, 벌린 입 속 불, 가슴 잔광 핵, 뼈 발톱.
// 32×30칸, 굽기 px 3(예전 보스와 같은 3px 칸). 색 글자는 게임 BSP =====
const BP = { o: "#140814", d: "#2a0612", A: "#4d1424", r: "#8a2b3d", R: "#c4506a", h: "#f2a0b4", g: "#ff7a3a", G: "#ffe9a8", y: "#ffd24a", m: "#e6d5bf", M: "#8c7a66", k: "#0a0308", w: "#fff1e0" };
const BHEAD = [
  ".om..........",
  ".omo.........",
  "..omo....oo..",
  "..oMmo..omo..",
  "...oMmo.oMmo.",
  "...ooMmooMmo.",
  "..oRRoMooMoo.",
  ".oRhRRooRRRRo",
  "oRRRRRRRRrrrro",
  "oRRoooooRrrrro",
  "oRroGyyorrrrro",
  "orrrooooorrrro",
  "orrrrrrrrooooo",
  "oArrrrrrowkwko",
  "oAArrrrrokggko",
  ".oAAArrrowwwwo",
  "..ooooooooooo.",
];
export function beast() {
  const frames = [];
  for (let i = 0; i < 4; i++) {
    const cv = blank(32, 30), b = i % 2, sw = [0, 1, 0, -1][i], body = ["A", "r", "R", "h"], dark = ["d", "A", "r", "R"];
    ell(cv, 10.5 + sw * 0.5, 25.5, 3.2, 3.8, dark); // 먼 쪽 다리
    stamp(cv, ["omom", "oooo"], 9 + sw, 28);
    ell(cv, 23.5, 19 + b, 2.8, 5, dark); // 먼 쪽 팔
    // 등 갈기(잔광 불꽃): 몸 뒤로 비스듬히 삐죽, 장면마다 끝 색이 바뀜
    for (const [x, h] of [[4, 4], [7, 6], [10, 7], [13, 7], [16, 5]]) line(cv, [[x + 1, 12 + b], [x - 1, 12 + b - h + ((i + x) % 3 === 0 ? 1 : 0)]], (k, n) => (k > n - 3 ? (i % 2 ? "G" : "y") : "g"));
    ell(cv, 13.5, 18 + b, 10.5, 8.5, body); // 몸통
    stamp(cv, i % 2 ? [".ooo.", "oggGo", "ogGGo", "oggGo", ".ooo."] : [".ooo.", "oyyGo", "oyGwo", "oyyGo", ".ooo."], 14, 16 + b); // 가슴 잔광 핵
    stamp(cv, BHEAD.map((r, y) => (y === 14 && i % 2 ? r.replace("kggk", "kgyk") : r)), 18, b); // 머리·뿔
    ell(cv, 18 - sw * 0.5, 26, 3.4, 3.4, body); // 가까운 쪽 다리
    stamp(cv, ["omom.", "ooooo"], 17 - sw, 28);
    ell(cv, 28, 21 + b, 3, 5.2, body); // 가까운 쪽 팔
    stamp(cv, ["omom", "m.m."], 27, 25 + b);
    frames.push(out(cv));
  }
  return { frames, pal: { ...BP }, fps: 4, anchor: "b" };
}

// ===== 2페이지 보스 'ERROR.exe': 정면을 보는 떠 있는 모니터. 화면 속 성난 눈·지그재그 입·금 간 유리, 위로 전선 뿔, 양옆 전선 팔과 플러그,
// 아래는 깨진 조각이 흩어지는 글리치 꼬리. 32×30칸, 굽기 px 4(예전과 같은 4px 칸). 색 글자는 게임 HBP =====
const HP = { o: "#0a0614", d: "#1a0a2e", A: "#3a1460", r: "#6a2a9a", R: "#a04ad8", h: "#e0a0ff", s: "#0b1a26", c: "#3bf4ff", C: "#c8ffff", m: "#ff3b9b", M: "#ffb0d8", w: "#ffffff", y: "#ffd24a" };
const rect = (cv, x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (cv[j] && cv[j][i] !== undefined) cv[j][i] = c; return cv; };
const mirror = (rows, W) => rows.map((r) => r + [...r].reverse().join("")).map((r) => r.slice(0, W));
export function error() {
  const frames = [];
  for (let i = 0; i < 4; i++) {
    const cv = blank(32, 30), sw = [0, 1, 0, 1][i];
    line(cv, [[9, 3], [8, 1], [6, 0]], (k) => (k === 2 ? "M" : "m")); line(cv, [[22, 3], [23, 1], [25, 0]], (k) => (k === 2 ? "M" : "m")); // 전선 뿔
    // 전선 팔 + 플러그(좌우)
    for (const s of [-1, 1]) { const X = (x) => (s < 0 ? x : 31 - x); line(cv, [[X(5), 11], [X(3), 13], [X(2), 16 + sw]], "A"); stamp(cv, s < 0 ? ["oMMo", "oMmo", "y..y"] : ["oMMo", "omMo", "y..y"], s < 0 ? 0 : 28, 17 + sw); }
    rect(cv, 5, 3, 22, 18, "o"); rect(cv, 6, 4, 20, 16, "r"); // 케이스
    rect(cv, 6, 4, 19, 1, "R"); rect(cv, 6, 4, 1, 15, "R"); rect(cv, 6, 4, 2, 1, "h"); rect(cv, 7, 19, 19, 1, "A"); rect(cv, 25, 5, 1, 15, "A");
    rect(cv, 8, 6, 16, 12, "d"); rect(cv, 9, 7, 14, 10, "s"); // 테두리·화면
    rect(cv, 9, 8 + i * 2, 14, 1, "d"); // 지나가는 주사선
    cv[8][10] = "C"; cv[8][11] = "C"; cv[9][10] = "C"; // 유리 반짝
    line(cv, [[22, 7], [20, 9], [21, 11], [19, 13]], "h", "s"); // 금
    const eye = i === 2 ? ["....", ".....", "ccccc", "....."] : ["cc...", "cCcc.", ".cCCc", "..ccc"];
    stamp(cv, eye, 10, 9); stamp(cv, eye.map((r) => [...r.padEnd(5, ".")].reverse().join("")), 17, 9);
    stamp(cv, i % 2 ? ["m..m..m..m", ".mm.mm.mm."] : [".mm.mm.mm.", "m..m..m..m"], 11, 14); // 지그재그 입
    rect(cv, 4, 20, 24, 1, "o"); stamp(cv, ["oAAAAAo", ".oAAAo."], 13, 21); // 받침
    // 글리치 꼬리: 아래로 갈수록 좁게 흩어지는 조각(장면마다 다름)
    let q = 7 + i * 13; const rnd = () => ((q = (q * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    for (let y = 23; y < 30; y++) { const half = Math.max(1, 6 - (y - 23)); for (let k = 0; k < 3; k++) { const x = 16 - half + Math.floor(rnd() * half * 2), w = 1 + Math.floor(rnd() * 2); rect(cv, x, y, w, 1, ["c", "m", "R", "A", "C"][Math.floor(rnd() * 5)]); } }
    frames.push(out(cv));
  }
  return { frames, pal: { ...HP }, fps: 4, anchor: "b" };
}

// ===== 맵 바닥: 16×16칸 타일 48개(칸 = 종류×8 + 변형, 게임 bgChunk의 종류 k): 0 맨바닥 1 금(갈라짐) 2 회로(짝수 주황·홀수 하늘)
// 3 수정(짝수 하늘·홀수 보라) 4 돌 5 판(환기구·해치·주의 줄무늬·바닥 등·배수구·덧댄 판·배관 덮개·화살표). 굽기 px 2 → 32px.
// 빛 번짐(floor_g)은 회로·수정 16개, 타일 둘레로 4칸씩 번지는 24×24칸(원점 = 타일 왼쪽 위 (4, 4)). 판 이음매는 게임(floorSeams)이 그린다 =====
const FP = {
  k: "#080a17", d: "#10152c", b: "#151b34", n: "#131830", l: "#1c2447", L: "#262f58", s: "#0f1428", p: "#1a2142",
  o: "#c97a2a", O: "#ffd27a", u: "#2a8ab0", U: "#9ef0ff",
  c: "#5fd8ff", C: "#c8f4ff", e: "#1f6a9a", v: "#c77dff", V: "#ecc8ff", x: "#6b2cc0",
  t: "#3a4066", T: "#5a6290", q: "#1a1f38", y: "#8a6a1e", Y: "#ffd27a", z: "#2a2410",
};
const GP = { a: "#5a2a08", A: "#2a1404", i: "#0a3a5a", I: "#05182a", j: "#3a1460", J: "#1a0a30" };
function rng(seed) { let q = seed * 2654435761 >>> 0; return () => ((q = (q * 1664525 + 1013904223) >>> 0) / 4294967296); }
function floorTile(k, s) {
  const r = rng(k * 101 + s * 7 + 3), cv = blank(16, 16), G = []; // G: 빛 번짐 칸 [x, y, 세기 2|1]
  rect(cv, 0, 0, 16, 16, "b");
  for (let i = 0; i < 26; i++) cv[(r() * 16) | 0][(r() * 16) | 0] = r() < 0.5 ? "p" : "s"; // 얼룩
  if (r() < 0.35) { const x = 2 + ((r() * 10) | 0), y = 2 + ((r() * 12) | 0); cv[y][x] = "l"; cv[y][x + 1] = "l"; cv[y + 1][x + 1] = "d"; } // 긁힘
  const glowAt = (x, y) => G.push([x, y]);
  const put = (x, y, c) => { if (y >= 0 && y < 16 && x >= 0 && x < 16) cv[y][x] = c; };
  if (k === 1) { // 금: 위에서 아래로 갈라진 선 + 한쪽 밝은 턱, 가끔 곁가지
    let x = 3 + ((r() * 9) | 0);
    for (let y = 0; y < 16; y++) {
      put(x, y, "k"); put(x + 1, y, "l"); if (r() < 0.25) put(x - 1, y, "k");
      const nx = Math.max(1, Math.min(13, x + ((r() * 3) | 0) - 1)); if (nx !== x && y < 15) put(Math.min(x, nx), y + 1, "k"); x = nx;
      if (y === 8 && r() < 0.6) for (let j = 1; j < 4; j++) put(x + j + 1, y + j, "k");
    }
  }
  if (k === 2) { // 회로: 가로 → 세로 → 가로로 꺾인 선, 양 끝 단자
    const [tr, nd] = s & 1 ? ["u", "U"] : ["o", "O"], y = 3 + ((r() * 8) | 0), x1 = 5 + ((r() * 6) | 0), y2 = Math.min(13, y + 3 + ((r() * 3) | 0));
    for (let x = 0; x <= x1; x++) { cv[y][x] = tr; glowAt(x, y); }
    for (let yy = y; yy <= y2; yy++) { cv[yy][x1] = tr; glowAt(x1, yy); }
    for (let x = x1; x < 16; x++) { cv[y2][x] = tr; glowAt(x, y2); }
    rect(cv, x1 - 1, y2 - 1, 3, 3, "k"); cv[y2][x1] = nd; rect(cv, 2, y - 1, 2, 1, "d");
    if (s > 3) { const yb = y > 8 ? 2 : 13; for (let x = 6; x < 16; x++) { cv[yb][x] = tr; glowAt(x, yb); } cv[yb][6] = nd; }
  }
  if (k === 3) { // 수정 덩어리: 세로 조각 2~3개(밝은 왼쪽·어두운 오른쪽·그림자)
    const [c0, c1, c2] = s & 1 ? ["v", "V", "x"] : ["c", "C", "e"], n = 2 + (s % 2), bx = 4 + ((r() * 5) | 0), by = 11 + ((r() * 3) | 0);
    for (let i = 0; i < n; i++) {
      const x = bx + i * 3 - (i === 2 ? 5 : 0), h = 4 + ((r() * 4) | 0) - i;
      rect(cv, x - 1, by + 1, 4, 1, "k");
      for (let j = 0; j < h; j++) { cv[by - j][x] = j === h - 1 ? c1 : c0; cv[by - j][x + 1] = j === h - 1 ? c0 : c2; glowAt(x, by - j); glowAt(x + 1, by - j); }
      cv[by - h][x] = "k"; cv[by - h][x + 1] = "k"; cv[by - h + 1][x] = c1; cv[by - 2][x] = c1;
    }
  }
  if (k === 4) for (let i = 0; i < 3 + (s % 3); i++) { // 돌멩이
    const x = 1 + ((r() * 12) | 0), y = 1 + ((r() * 12) | 0), w = 2 + ((r() * 2) | 0);
    rect(cv, x, y + 2, w, 1, "q"); rect(cv, x, y, w, 2, "t"); rect(cv, x, y, w - 1, 1, "T");
  }
  if (k === 5) panel(cv, s, r);
  return { rows: out(cv), G, gc: k === 2 ? (s & 1 ? "i" : "a") : s & 1 ? "j" : "i" };
}
function panel(cv, s, r) {
  const plate = (x, y, w, h) => { rect(cv, x, y, w, h, "p"); rect(cv, x, y, w, 1, "L"); rect(cv, x, y, 1, h, "L"); rect(cv, x, y + h - 1, w, 1, "s"); rect(cv, x + w - 1, y, 1, h, "s"); };
  if (s === 0) { plate(2, 3, 12, 10); for (let y = 5; y < 12; y += 2) rect(cv, 4, y, 8, 1, "k"); } // 환기구
  if (s === 1) { plate(2, 2, 12, 12); for (const [x, y] of [[3, 3], [12, 3], [3, 12], [12, 12]]) cv[y][x] = "T"; rect(cv, 6, 7, 4, 2, "k"); rect(cv, 6, 7, 4, 1, "l"); } // 해치
  if (s === 2) { rect(cv, 0, 5, 16, 6, "z"); for (let y = 5; y < 11; y++) for (let x = 0; x < 16; x++) if (((x + y) >> 1) % 3 === 0) cv[y][x] = "y"; rect(cv, 0, 4, 16, 1, "k"); rect(cv, 0, 11, 16, 1, "k"); } // 주의 줄무늬
  if (s === 3) { plate(5, 5, 6, 6); rect(cv, 6, 6, 4, 4, "y"); rect(cv, 7, 7, 2, 2, "Y"); } // 바닥 등
  if (s === 4) { const C = [7.5, 7.5]; for (let y = 2; y < 14; y++) for (let x = 2; x < 14; x++) { const d = Math.hypot(x - C[0], y - C[1]); if (d < 5.6) cv[y][x] = d > 4.6 ? (x + y < 15 ? "L" : "s") : (y % 2 ? "k" : "d"); } } // 배수구
  if (s === 5) { const x = 1 + ((r() * 5) | 0), y = 2 + ((r() * 5) | 0); plate(x, y, 9, 7); for (const [a, b] of [[1, 1], [7, 1], [1, 5], [7, 5]]) cv[y + b][x + a] = "T"; } // 덧댄 판
  if (s === 6) { plate(0, 5, 16, 6); rect(cv, 0, 7, 16, 1, "l"); rect(cv, 0, 8, 16, 1, "d"); for (const x of [3, 12]) rect(cv, x, 5, 1, 6, "k"); } // 배관 덮개
  if (s === 7) { for (let i = 0; i < 5; i++) { cv[4 + i][4 + i] = "y"; cv[12 - i][4 + i] = "y"; cv[4 + i][8 + i] = "y"; cv[12 - i][8 + i] = "y"; } } // 화살표
}
export function floor() {
  const frames = [];
  for (let k = 0; k < 6; k++) for (let s = 0; s < 8; s++) frames.push(floorTile(k, s).rows);
  return { frames, pal: { ...FP }, fps: 1, org: [0, 0] };
}
export function floorGlow() {
  const frames = [];
  for (let k = 2; k < 4; k++) for (let s = 0; s < 8; s++) {
    const { G, gc } = floorTile(k, s), cv = blank(24, 24), A = gc, B = gc.toUpperCase(), at = new Map();
    for (const [x, y] of G) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const d = Math.abs(i) + Math.abs(j); if (d > 3) continue; const key = (x + 4 + i) + "," + (y + 4 + j), v = d <= 1 ? 2 : 1; if ((at.get(key) || 0) < v) at.set(key, v); }
    for (const [key, v] of at) { const [x, y] = key.split(",").map(Number); if (cv[y] && cv[y][x]) cv[y][x] = v === 2 ? A : B; }
    cv[0][0] = B; cv[23][23] = B; // 칸 크기를 24×24로 고정(굽기 도구가 빈 가장자리를 잘라 내지 않게)
    frames.push(out(cv));
  }
  return { frames, pal: { ...GP }, fps: 1, org: [4, 4] };
}
