// pixelfx(https://github.com/patch-gg/pixelfx, MIT) 이펙트를 게임용 도트 애니메이션으로 미리 그려 넣는 개발 도구.
// 게임은 pixelfx 코드를 직접 돌리지 않고, 여기서 뽑은 프레임(스프라이트 시트 PNG)만 재생한다 → 웹판(단일 HTML)·앱판 둘 다 같은 그림.
//
//   git clone https://github.com/patch-gg/pixelfx <폴더>
//   node tools/bake_pfx.mjs <pixelfx 폴더>              → afterglow_protocol.html 안의 PFX 데이터를 다시 씀
//   node tools/bake_pfx.mjs <pixelfx 폴더> --preview <출력폴더>  → 효과마다 확인용 PNG(프레임을 가로로 늘어놓은 것)
//
// 효과 목록(FX)의 각 항목: 게임 안 이름 → pixelfx 효과 id, 색(palette 등 옵션), 초당 프레임, 최대 길이(초), 씨앗(seed).
// 그 밖에 from(시작 시각), dirs(방향 수), keep(끝을 흐리지 않음, 반복용), clip(원점 기준 [x0,y0,x1,y1] 밖을 버림), colors(색 수, 기본 15).
// 색은 게임 색감(잔광 주황·하늘색·몬스터별 색)에 맞춰 바꿨다. 프레임은 빈 가장자리를 잘라 내고 원점(피벗)을 같이 저장한다.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { deflateSync } from "node:zlib";

const ROOT = resolve(process.argv[2] || "");
const PREVIEW = process.argv.indexOf("--preview") > 0 ? process.argv[process.argv.indexOf("--preview") + 1] : null;
// 그림 생성 도구(tools/art)의 각진 정도: 0 둥글게 ~ 1 팔각형·평평한 면 (2026-12-12 요청 "조금 각지게, 전체적으로" → 비교 사진에서 ③ 많이 각지게 = 1을 고름). --ang 값으로 바꿔 볼 수 있다
const ANG = process.argv.indexOf("--ang") > 0 ? Number(process.argv[process.argv.indexOf("--ang") + 1]) : 1;
const HTML = join(import.meta.dirname, "..", "afterglow_protocol.html");
const core = await import(pathToFileURL(join(ROOT, "src/core/index.js")).href);
const { createFrame, clearFrame, createFx, composite } = core;

// 게임 색감 램프(어두움 → 밝음)
const AMB = ["#2a0a08", "#5a160c", "#a8300f", "#e0561e", "#ff8a2a", "#ffb347", "#ffe2a0", "#ffffff"]; // 잔광 주황
const CYAN = ["#06141e", "#0b2a40", "#11507a", "#1f86b8", "#3bbce8", "#5fd8ff", "#c8f4ff", "#ffffff"]; // 게임 하늘색
const GOLD = ["#1e1206", "#4a2c08", "#86520c", "#c48412", "#f0b424", "#ffd24a", "#fff2b0", "#ffffff"];
const VIOLET = ["#140a26", "#2b1252", "#481c88", "#6b2cc0", "#9a48ec", "#c684ff", "#ecc8ff", "#ffffff"];
const HEAL = ["#08201a", "#0f3f2c", "#17663e", "#24924e", "#3ec466", "#5dff8a", "#c8ffd8", "#ffffff"];
const BOSS = ["#2a0606", "#5a0e0a", "#a01c10", "#e03a1c", "#ff5a3a", "#ff8a5a", "#ffd2b0", "#ffffff"]; // 보스 공격(위험) 주황빨강
const RED = ["#1a0408", "#4a0a14", "#8a1424", "#c8243a", "#ff3b6b", "#ff7a9a", "#ffd0dc", "#ffffff"]; // 적 탄환 분홍빨강
// 캐릭터·몬스터·엘리트·보스·맵 바닥 그림을 어떤 것으로 굽나(ART):
// "dot"(2026-12-19 "분석한 도트를 기반으로 다시"): tools/art/dots.mjs의 손으로 찍은 도트. 예전 도트 규칙(16칸, 칸 하나 2px·엘리트 3px·보스 3/4px,
//        색 10개 안팎, 단순한 명암)을 따르는 새 디자인. tools/art/dot.mjs가 그리고 px로 칸 크기만큼 키운다
// "smooth"(2026-12-05): hero/mon/floor.mjs의 1px pixelfx 그림(많은 색·매끈한 명암)
// "old"(2026-12-19 롤백): 굽지 않음 → 게임이 예전 도트(HSC·ES·TL)로 그린다
const ART = process.argv.includes("--art") ? process.argv[process.argv.indexOf("--art") + 1] : "dot";
const NEWART = ART === "smooth";
const DOTS = await import(pathToFileURL(join(import.meta.dirname, "art/dots.mjs")).href);
const dotFx = (d, px, colors = 24) => ({ file: "art/dot.mjs", o: d, fps: d.fps, max: d.frames.length / d.fps, keep: true, colors, px });
// 플레이어 캐릭터(tools/art/hero.mjs, 2026-12-05): 게임 CHR의 pal과 같은 색 + 머리 장식(acc, 장식 색 ac). pc_<id>_i 서 있기(0.8초), pc_<id>_w 걷기(0.6초)
const HEROES = {
  kai: [{ o: "#14102a", h: "#2c335c", H: "#5560a8", v: "#5fd8ff", V: "#e0faff", a: "#ffb347", A: "#c4701f", w: "#fff", g: "#3a3f66" }, "", "#ffffff"],
  lira: [{ o: "#10202a", h: "#2c5a6e", H: "#6fc4e0", v: "#ff8ad8", V: "#ffe0f4", a: "#5fd8ff", A: "#2a8ab0", w: "#fff", g: "#36506a" }, "ant", "#ff8ad8"],
  bolt: [{ o: "#0e2012", h: "#2c5a3a", H: "#5aa070", v: "#ffe14a", V: "#fff7b0", a: "#7acb5a", A: "#3f8a30", w: "#fff", g: "#3a5a3a" }, "bolt", "#7dff9a"],
  nova: [{ o: "#1a1030", h: "#4a2c7a", H: "#8a5ac8", v: "#99eeff", V: "#e8fbff", a: "#c77dff", A: "#7a3ab0", w: "#fff", g: "#4a3a6a" }, "crown", "#e0b0ff"],
  ember: [{ o: "#2a0e0e", h: "#5a2020", H: "#a04040", v: "#ffb347", V: "#ffe9b0", a: "#e8452a", A: "#9a2010", w: "#fff", g: "#4a2a2a" }, "horns", "#ff5a3a"],
};
// 몬스터·엘리트·보스(tools/art/mon.mjs, 2026-12-05): 색은 게임 MON.p(일반)·ELD.q(엘리트)·BSP·HBP와 같음.
// m_<종류> 일반(배율 1.15, mini 0.63, tank 1.2), e_<종류> 엘리트(1.5배, tank 2.1배), b_beast 잔광 거수, b_error ERROR.exe. 게임의 ESH가 기준 배율을 정함
const MONP = {
  crawl: { o: "#1a0a14", d: "#3a0a16", A: "#7a1a28", m: "#a8243a", r: "#d8384a", R: "#ff7080", h: "#ffd0d4", w: "#ffe14a", f: "#fff4e0" },
  charge: { o: "#1a0c06", d: "#3a1a08", A: "#6a3a1a", m: "#94532a", r: "#b86a3a", R: "#e0a070", h: "#ffe0b8", w: "#fff1d8" },
  split: { o: "#0a1e10", A: "#2a8a3a", r: "#5fd04a", R: "#a8f080", h: "#effff0", G: "#d8ff6a", w: "#ffffff" },
  spit: { o: "#1a0a22", A: "#6a2a88", r: "#b04ad0", R: "#e08af8", h: "#ffe0ff", e: "#ff3ac0", y: "#ffe14a" },
  bomb: { o: "#0e1020", A: "#2f3354", r: "#59608f", R: "#8a93c8", h: "#dfe4ff", w: "#ff4a3a", y: "#ffaa33", f: "#ffffff", F: "#ff7a2a" },
  tank: { o: "#0c1420", d: "#22344a", A: "#3a5068", r: "#6a8aa8", R: "#a8c4dc", h: "#eef6ff", y: "#ffd24a" },
  worm: { o: "#4a1f2e", d: "#6a2a40", A: "#a84a62", r: "#d9778a", R: "#f4a3b0", h: "#ffd0d8", k: "#111111", y: "#f0b090" },
};
MONP.mini = MONP.split;
const ELQ = {
  crawl: { o: "#1a0a14", d: "#3a0a16", A: "#6a1222", m: "#9e1c30", r: "#c8283e", R: "#ff6a7a", h: "#ffc8d0", w: "#ffe14a", y: "#ffd24a", Y: "#fff2b0", f: "#fff4e0" },
  split: { o: "#06201a", A: "#16614f", r: "#2bb59a", R: "#8ff5dd", h: "#e8fff8", w: "#ffffff", G: "#d8ff6a", Y: "#ffffc0", y: "#ffd24a" },
  charge: { o: "#1a0804", d: "#3a1206", A: "#5c1d08", m: "#8a3010", r: "#c24a1a", R: "#ff9a5a", h: "#ffd8b0", w: "#fff1d8", y: "#ffd24a" },
  spit: { o: "#140826", A: "#3a106a", r: "#7a2bd0", R: "#c69aff", h: "#efe0ff", e: "#ff3ac0", y: "#ffd24a" },
  bomb: { o: "#1a0606", A: "#3a0808", r: "#8a1a1a", R: "#ff6a3a", h: "#ffc0a0", w: "#ffe14a", y: "#ffd24a", f: "#ffffff", F: "#ff7a2a" },
  tank: { o: "#0a1420", d: "#14202c", A: "#1c2c3a", r: "#3c5a70", R: "#9ec8e8", h: "#e8f6ff", y: "#ffd24a" },
  worm: { o: "#1a0a30", d: "#2a1050", A: "#5a2a9a", r: "#8a4ad0", R: "#d9b3ff", h: "#f0e0ff", k: "#ff3355", y: "#ffd24a" },
};
const BSP = { o: "#140814", d: "#2a0612", A: "#4d1424", r: "#8a2b3d", R: "#c4506a", h: "#f2a0b4", g: "#ff7a3a", G: "#ffe9a8", y: "#ffd24a", m: "#e6d5bf", M: "#8c7a66" };
const HBP = { o: "#0a0614", d: "#1a0a2e", A: "#3a1460", r: "#6a2a9a", R: "#a04ad8", h: "#e0a0ff", s: "#0b1a26", c: "#3bf4ff", C: "#c8ffff", m: "#ff3b9b", M: "#ffb0d8", w: "#ffffff", y: "#ffd24a" };
const monFx = (kind, pal, sc, el) => { const per = kind === "tank" || kind === "worm" ? 0.8 : 0.6; return { file: "art/mon.mjs", o: { kind, pal, sc, el, per }, fps: 10, max: per, keep: true, colors: 48 }; };
const MONS = {
  ...Object.fromEntries(Object.entries(MONP).map(([k, p]) => ["m_" + k, monFx(k, p, k === "mini" ? 0.63 : k === "tank" ? 1.2 : 1.15, 0)])),
  ...Object.fromEntries(Object.entries(ELQ).map(([k, p]) => ["e_" + k, monFx(k, p, k === "tank" ? 2.4 : 1.72, 1)])),
  b_beast: { file: "art/mon.mjs", o: { kind: "beast", pal: BSP, sc: 1.5, per: 1 }, fps: 8, max: 1, keep: true, colors: 48 },
  b_error: { file: "art/mon.mjs", o: { kind: "error", pal: HBP, sc: 1.5, per: 1 }, fps: 8, max: 1, keep: true, colors: 48 },
};
// 맵 바닥(tools/art/floor.mjs, 2026-12-05): floor 32×32 타일 48칸(칸 = 종류×8 + 변형, 종류는 게임 bgChunk의 k), floor_g 회로·수정 타일의 빛 번짐 16칸.
// 프레임 하나가 타일 하나라서 fps 1, max = 칸 수. 판 경계(이음매)는 게임이 그린다
const FLOOR = {
  floor: { file: "art/floor.mjs", o: { mode: "base" }, fps: 1, max: 48, keep: true, colors: 48 },
  floor_g: { file: "art/floor.mjs", o: { mode: "glow" }, fps: 1, max: 16, keep: true, colors: 24 },
};
// 손 도트(ART "dot"): 캐릭터 pc_<id>_i 서 있기(장면 4개, 초당 5)·_w 걷기(4개, 초당 8), 몬스터 m_<종류>(px 2, 분열체 새끼 mini만 1),
// 엘리트 e_<종류>(px 3, 거신 4), 보스 b_beast(px 3)·b_error(px 4), 바닥 floor(16×16칸 타일 48개)·floor_g(빛 번짐 16개). px = 게임 ESH의 기준 배율
function DOT_ART() {
  const R = {};
  for (const [id, [pal, acc, ac]] of Object.entries(HEROES)) for (const [mode, k] of [["idle", "i"], ["walk", "w"]]) R["pc_" + id + "_" + k] = dotFx(DOTS.hero(pal, acc, ac, mode), 2, 16);
  for (const k of ["crawl", "charge", "split", "mini", "spit", "bomb", "tank", "worm"]) R["m_" + k] = dotFx(DOTS.mon(k, 0), k === "mini" ? 1 : 2, 16);
  for (const k of ["crawl", "split", "charge", "spit", "bomb", "tank", "worm"]) R["e_" + k] = dotFx(DOTS.elite(k), k === "tank" ? 4 : 3, 16);
  R.b_beast = dotFx(DOTS.beast(), 3, 16);
  R.b_error = dotFx(DOTS.error(), 4, 16);
  R.floor = dotFx(DOTS.floor(), 2, 32);
  R.floor_g = dotFx(DOTS.floorGlow(), 2, 8);
  return R;
}
// 구조물·아이템(tools/art/obj.mjs, 2026-12-05): o_* 신전 받침·수정·상자·열린 상자·회복 샘·도전 비석·금화 항아리·금화·독 덩어리(spit, 독침 사수 탄), g_<종류> 경험치 보석(색은 게임 GS), cap_<h|m|b> 보급 캡슐(색은 CPD)
const objFx = (kind, per, max, extra) => ({ file: "art/obj.mjs", o: { kind, per, ...extra }, fps: 10, max, keep: true, colors: 40 });
// 2px 도트(2026-12-19 "2px로 맞추기"): 건축물은 절반 크기(sc/2)로 그려 칸마다 2×2로 키움 → 예전 도트(캐릭터·몬스터·바닥 2배)와 칸 크기가 같음. 색도 줄임
const objFx2 = (kind, per, max, sc, extra) => ({ ...objFx(kind, per, max, { sc: sc / 2, ...extra }), px: 2, colors: 24 });
const gemFx = (shape, col, sz) => objFx("gem", 1.2, 1.2, { shape, col, sz });
const OBJ = {
  o_shrine: objFx2("shrine", 1, 0.1, 2.4), o_crystal: objFx2("crystal", 0.8, 0.8, 2.2), o_chest: objFx2("chest", 1, 0.1, 2.3), o_chesto: objFx2("chesto", 1, 0.1, 2.3),
  o_fount: objFx2("fount", 0.8, 0.8, 2.2), o_obel: objFx2("obel", 1.2, 1.2, 2.2), o_pot: objFx2("pot", 1, 0.1, 2.2), o_coin: objFx("coin", 0.6, 0.6), o_spit: objFx2("spit", 0.5, 0.5, 2),
  g_crawl: gemFx("di", ["#1a4fb0", "#2a8cff", "#8fd0ff"], 1.45), g_bat: gemFx("or", ["#b02068", "#ff4fa0", "#ff9fd0"], 1.45), g_split: gemFx("dr", ["#1c8a35", "#3ddc5a", "#9dffb0"], 1.45),
  g_charge: gemFx("sq", ["#b35a00", "#ff9a2a", "#ffd08a"], 1.4), g_bomb: gemFx("st", ["#c9a000", "#ffe14a", "#fff4a0"], 1.35), g_spit: gemFx("cr", ["#6a24b0", "#b45cff", "#e0b0ff"], 1.3),
  g_tank: gemFx("sq", ["#5a6e82", "#9fb4c8", "#e0eaf2"], 2.1), g_boss: gemFx("st", ["#a01010", "#ff3b3b", "#ffa0a0"], 2.9), g_mini: gemFx("dr", ["#1c8a35", "#3ddc5a", "#9dffb0"], 0.85),
  cap_h: objFx("cap", 0.8, 0.8, { col: "#5dff8a", sym: "h" }), cap_m: objFx("cap", 0.8, 0.8, { col: "#5fd8ff", sym: "m" }), cap_b: objFx("cap", 0.8, 0.8, { col: "#ff5a5a", sym: "b" }),
};
// 아이콘(tools/art/icon.mjs, 2026-12-05): 게임 IC(10×10)·ICP를 HTML에서 읽어 20×20으로 다시 그린 시트. 칸 순서는 k(쉼표로 이은 아이콘 이름)
const ICS = (() => { const h = readFileSync(HTML, "utf8"), a = h.indexOf("const ICP="), b = h.indexOf("const icDefs"); return new Function(h.slice(a, b) + ";return {ICP, IC};")(); })();
const ICONS = { icons: { file: "art/icon.mjs", o: { icons: ICS.IC, keys: Object.keys(ICS.IC), pal: ICS.ICP }, fps: 1, max: Object.keys(ICS.IC).length, keep: true, colors: 100 } };
// 무기(tools/art/weapon.mjs, 2026-12-12): 게임 WD(무기 36종)·WV(모양·색)를 HTML에서 읽는다. 칸 0..N-1 큰 그림, N..2N-1 작은 그림(등에 멘 무기),
// 순서는 k. 무기마다 그림이 차지하는 칸이 달라 bb로 칸별 경계 상자(b: "x,y,w,h|...")를 함께 저장한다
const WPN = (() => {
  const h = readFileSync(HTML, "utf8"), a = h.indexOf("const WSH="), b = h.indexOf("const shd=");
  const { WV } = new Function(h.slice(a, b) + ";return {WV};")();
  // WD: 기본 무기 + 특수 합체(Object.assign) + 색만 다른 합체(GFR.forEach로 gf_*)까지 그 부분 코드를 그대로 돌려서 읽음
  const s = h.indexOf("const WD="), f = h.indexOf("GFR.forEach(", s), e = h.indexOf("\n", f);
  const WD = new Function(h.slice(s, e) + ";return WD;")();
  const x6 = (c) => (c.length === 4 ? "#" + [...c.slice(1)].map((v) => v + v).join("") : c).toLowerCase();
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(x6(c).slice(i, i + 2), 16)), hx = (v) => "#" + v.map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0")).join("");
  const mixc = (c1, c2, k) => { const A = rgb(c1), B = rgb(c2); return hx(A.map((v, i) => v + (B[i] - v) * k)); };
  // 기본 무기·특수 합체: 예전 그림의 색 역할을 그대로 (m 본체, l 밝은 부분, a 어두운 부분, e 빛, s 칼날 금속, e2 레일 끝)
  const BASE = {
    pulse: { m: "#4ab0ff", l: "#9fd8ff", a: "#1a5a9a", e: "#fff27a", s: "#9fd8ff" }, blade: { m: "#c9a000", l: "#ffe680", a: "#8a6a2a", s: "#dfe8f5" },
    rail: { m: "#c050ff", l: "#e8a0ff", a: "#6a1a9a", e2: "#fff27a" }, grav: { m: "#8a5ae8", l: "#c8a8ff", a: "#4a2a8a" }, orbit: { m: "#4ac84a", l: "#a0ffa0", a: "#1a601a" },
    arc: { m: "#c9a000", l: "#fff27a", a: "#8a7a30", e: "#fff27a", s: "#cfd6e8" }, frost: { m: "#5fd8ff", l: "#cff6ff", a: "#6a8aa8" }, mine: { m: "#c04030", l: "#ff8a70", a: "#401010", e: "#fff27a" },
    fz_slash: { m: "#99eeff", l: "#cff6ff", a: "#4a6a8a", s: "#e8f8ff", e: "#99eeff" }, fz_core: { m: "#ff5ad8", l: "#ffb0ee", a: "#601a50" },
    fz_storm: { m: "#ffd24a", l: "#fff0a0", a: "#a07a00", e: "#ffffff" }, fz_rail: { m: "#ff8a40", l: "#ffd0a0", a: "#a03a00", e2: "#ffffff" },
    fz_blade: { m: "#ff9a2a", l: "#ffe0a0", a: "#a04a10", s: "#ffe0a0" },
  };
  const keys = Object.keys(WD), shapes = {}, pals = {};
  for (const k of keys) {
    const sh = WD[k].gd || (WV[k] && WV[k][0]) || k; shapes[k] = sh;
    if (BASE[k]) { pals[k] = BASE[k]; continue; }
    const c = x6(WD[k].c), l = mixc(c, "#ffffff", 0.5); // 색만 다른 합체 무기: 무기 색으로 본체·빛
    pals[k] = { m: c, l, a: mixc(c, "#000000", 0.55), e: sh === "blade" ? l : "#ffffff", s: mixc("#e8f0ff", c, 0.3), e2: "#ffffff" };
  }
  // 2px 도트(2026-12-19): 손에 든 그림 0.75배·등에 멘 그림 0.55배로 그려 2×2로 키움 → 손에 든 무기 길이 약 26~30px(예전 1px 그림 36~41px보다 작게)
  return { weapons: { file: "art/weapon.mjs", o: { keys, shapes, pals, scs: [0.75, 0.55] }, fps: 1, max: keys.length * 2, keep: true, colors: 120, bb: true, px: 2 } };
})();
const KILL = { // 처치 연기: 몬스터 색 계열
  red: ["#14040a", "#3a0a14", "#6a1a28", "#a8243a", "#d8384a", "#ff7080", "#ffd0d4"],
  brown: ["#1a0c06", "#3a1a08", "#6a3a1a", "#94532a", "#b86a3a", "#e0a070", "#ffe0b8"],
  green: ["#0a1e10", "#14401c", "#2a8a3a", "#3fae46", "#5fd04a", "#a8f080", "#effff0"],
  purple: ["#1a0a22", "#3a1450", "#6a2a88", "#8a38ac", "#b04ad0", "#e08af8", "#ffe0ff"],
  steel: ["#0c1420", "#22344a", "#3a5068", "#52708c", "#6a8aa8", "#a8c4dc", "#eef6ff"],
  slate: ["#0e1020", "#1e2240", "#2f3354", "#444a76", "#59608f", "#8a93c8", "#dfe4ff"],
};

export const FX = {
  hit: { id: "impacts/hit-spark", o: { palette: AMB, height: 0, aim: 0 }, fps: 24, max: 0.32, seed: 4 },
  hit2: { id: "impacts/hit-spark", o: { palette: AMB, height: 0, aim: 0 }, fps: 24, max: 0.32, seed: 9 },
  crit: { id: "impacts/crit-hit", o: { palette: AMB, height: 0, aim: 0 }, fps: 20, max: 0.5, seed: 3 },
  zap: { id: "lightning/zap-hit", o: { palette: GOLD }, fps: 20, from: 0.2, max: 0.6, seed: 3 },
  boom: { id: "explosions/small-explosion", o: { palette: AMB, size: 0.7 }, fps: 15, max: 0.6, seed: 7 },
  plasma: { id: "explosions/plasma-explosion", o: { palette: GOLD }, fps: 15, max: 0.8, seed: 5 },
  emp: { id: "scifi/emp-blast", o: { palette: CYAN }, fps: 15, from: 0.45, max: 1.2, seed: 4 },
  heal: { id: "holy/heal-aoe", o: { palette: HEAL, reach: 70 }, fps: 15, from: 0.3, max: 1.2, seed: 6 },
  collect: { id: "pickups/collect-burst", o: { palette: GOLD }, fps: 15, max: 0.8, seed: 3 },
  // 칼날 베기(위에서 본 부채꼴, tools/pfx/slash_arc.mjs): 16방향으로 돌려 굽는다. 따뜻한 색 무기는 slash, 차가운 색·흰색은 slash_c
  slash: { file: "pfx/slash_arc.mjs", o: { palette: ["#4a2c08", "#86520c", "#c48412", "#f0b424", "#ffd24a", "#fff2b0", "#ffffff"] }, fps: 20, max: 0.35, seed: 2, dirs: 16 },
  // 무기별(2026-11-28): 펄스 탄(16방향, 반복), 궤도 수정 조각(색 4벌, 반복), 서리 눈송이, 중력 내파·블랙홀(반복)
  shot: { id: "projectiles/plasma-shot", o: { palette: CYAN, size: 0.7 }, fps: 10, seed: 3, dirs: 16 },
  shard_g: { id: "pickups/crystal-shard", o: { palette: ["#0a1e10", "#14401c", "#2a8a3a", "#3fae46", "#5fd04a", "#a8f080", "#e8ffe0"] }, fps: 10, seed: 2 },
  shard_y: { id: "pickups/crystal-shard", o: { palette: GOLD }, fps: 10, seed: 2 },
  shard_c: { id: "pickups/crystal-shard", o: { palette: CYAN }, fps: 10, seed: 2 },
  shard_v: { id: "pickups/crystal-shard", o: { palette: VIOLET }, fps: 10, seed: 2 },
  snow: { id: "ice/snowflake-burst", o: { palette: CYAN, count: 6 }, fps: 15, from: 0.25, max: 1.1, seed: 4 },
  implo: { id: "explosions/implosion", o: { palette: VIOLET }, fps: 15, max: 1.2, seed: 5 },
  hole: { id: "shadow/black-hole", o: { palette: VIOLET }, fps: 8, seed: 3 },
  // 레일 광선(arcane-beam, 색 계열 3벌; 게임에서 정확한 각도로 돌려 길이만큼 늘림 — 광선 시작점 = 원점 +15, -24, 길이 168)
  beam_v: { id: "arcane/arcane-beam", o: { palette: ["#1a0516", "#3d0a33", "#701560", "#b0228f", "#f53cd1", "#ff86e6", "#ffd2f6", "#ffffff"] }, fps: 20, max: 0.35, seed: 10 },
  beam_c: { id: "arcane/arcane-beam", o: { palette: CYAN }, fps: 20, max: 0.35, seed: 10 },
  beam_y: { id: "arcane/arcane-beam", o: { palette: GOLD }, fps: 20, max: 0.35, seed: 10 },
  // 반응 지뢰(grenade): 땅에서 심지가 타는 장면(반복) + 터지는 장면
  mine: { id: "explosions/grenade", o: { palette: AMB, body: ["#1a0e10", "#3a1c1c", "#6a2e26", "#a04a36", "#e07a54"] }, fps: 30, from: 1.5, max: 1.6, seed: 6, keep: true },
  mboom: { id: "explosions/grenade", o: { palette: AMB, body: ["#1a0e10", "#3a1c1c", "#6a2e26", "#a04a36", "#e07a54"] }, fps: 15, from: 1.6, max: 2.6, seed: 6 },
  slash_c: { file: "pfx/slash_arc.mjs", o: { palette: ["#212f6b", "#2c58aa", "#3a8bd8", "#62c8f4", "#9ee8ff", "#e8f8ff", "#ffffff"], sparks: ["#e8f8ff", "#9ee8ff", "#62c8f4", "#3a8bd8"] }, fps: 20, max: 0.35, seed: 2, dirs: 16 },
  // 보스·엘리트·라이벌 공격(2026-11-28): 적 탄환 bshot(톱니 원반, 꼬리는 잘라 내고 게임이 도트 꼬리를 그림), 범위 공격 터짐 mana_*(색 계열),
  // 보스 내려찍기·분노 bslam(어둠 폭발), 경고 광선 beam_r(빨강, 보라·하늘색은 beam_v·beam_c), 플레이어가 맞을 때 phit
  bshot: { id: "projectiles/energy-disc", o: { palette: ["#3a0a14", "#8a1424", "#c8243a", "#ff3b6b", "#ff7a9a", "#ffd0dc", "#ffffff"] }, fps: 20, seed: 5, clip: [-16, -16, 16, 16], keep: true },
  bslam: { id: "shadow/dark-explosion", o: { palette: BOSS }, fps: 15, from: 0.55, max: 1.2, seed: 6 },
  mana_r: { id: "arcane/mana-burst", o: { palette: BOSS }, fps: 15, from: 0.25, max: 1.3, seed: 9 },
  mana_y: { id: "arcane/mana-burst", o: { palette: GOLD }, fps: 15, from: 0.25, max: 1.3, seed: 9 },
  mana_c: { id: "arcane/mana-burst", o: { palette: CYAN }, fps: 15, from: 0.25, max: 1.3, seed: 9 },
  mana_v: { id: "arcane/mana-burst", o: { palette: VIOLET }, fps: 15, from: 0.25, max: 1.3, seed: 9 },
  beam_r: { id: "arcane/arcane-beam", o: { palette: BOSS }, fps: 20, max: 0.35, seed: 10 },
  phit: { id: "impacts/hit-spark", o: { palette: RED, height: 0, aim: 0 }, fps: 24, max: 0.32, seed: 4 },
  ...(NEWART ? Object.fromEntries(Object.entries(HEROES).flatMap(([id, [pal, acc, ac]]) => [["idle", "i", 0.8], ["walk", "w", 0.6]].map(([mode, k, max]) => ["pc_" + id + "_" + k, { file: "art/hero.mjs", o: { pal, acc, ac, mode }, fps: 10, max, keep: true, colors: 48 }]))) : {}),
  ...(NEWART ? MONS : {}),
  ...(NEWART ? FLOOR : {}),
  ...(ART === "dot" ? DOT_ART() : {}),
  ...OBJ,
  ...ICONS,
  ...WPN,
  ...Object.fromEntries(Object.entries(KILL).map(([k, pal]) => ["k_" + k, { id: "spawn/poof", o: { palette: pal }, fps: 15, max: 0.6, seed: 5 }])),
};

// 색 줄이기: 이펙트마다 15색(미디언 컷) + 투명도 3단계(0·절반·불투명)를 4×4 바이어 점무늬로 → 도트 느낌, 용량 1/5 이하
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
function quantize(frames, w, h, N = 15, P = 1) {
  const pts = [];
  for (const px of frames) for (let j = 0; j < px.length; j += 4) if (px[j + 3] >= 24) pts.push([px[j], px[j + 1], px[j + 2]]);
  let boxes = [pts];
  while (boxes.length < N) {
    let bi = -1, bc = -1, br = 0;
    boxes.forEach((b, i) => { if (b.length < 2) return; for (let c = 0; c < 3; c++) { let lo = 255, hi = 0; for (const p of b) { if (p[c] < lo) lo = p[c]; if (p[c] > hi) hi = p[c]; } if (hi - lo > br) { br = hi - lo; bi = i; bc = c; } } });
    if (bi < 0 || br < 6) break;
    const b = boxes[bi].sort((a, z) => a[bc] - z[bc]), m = b.length >> 1;
    boxes.splice(bi, 1, b.slice(0, m), b.slice(m));
  }
  const pal = boxes.map((b) => [0, 1, 2].map((c) => Math.round(b.reduce((a, p) => a + p[c], 0) / b.length)));
  const near = new Map();
  const idx = (r, g, b) => { const k = (r << 16) | (g << 8) | b; let v = near.get(k); if (v === undefined) { let bd = 1e9; pal.forEach((q, i) => { const d = (q[0] - r) ** 2 * 3 + (q[1] - g) ** 2 * 4 + (q[2] - b) ** 2 * 2; if (d < bd) { bd = d; v = i; } }); near.set(k, v); } return v; };
  // 색표: 0 = 투명, 1..N = 절반 투명, N+1..2N = 불투명
  const plte = [[0, 0, 0], ...pal, ...pal], trns = [0, ...pal.map(() => 128), ...pal.map(() => 255)];
  const out = frames.map((px) => { const o = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = (y * w + x) * 4, a = px[j + 3] / 255; if (a < 0.1) continue; const th = BAYER[((y / P | 0) & 3) * 4 + ((x / P | 0) & 3)], // 반투명 점무늬도 도트 칸(P×P) 단위로
       lv = a >= 0.5 ? (a - 0.5) * 2 > th ? 2 : 1 : a * 2 > th ? 1 : 0; if (lv) o[y * w + x] = idx(px[j], px[j + 1], px[j + 2]) + 1 + (lv === 2 ? pal.length : 0); } return o; });
  return { plte, trns, out };
}
function pngIdx(w, h, ix, plte, trns) {
  const crcT = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 3;
  const raw = Buffer.alloc((w + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w + 1)] = 0; Buffer.from(ix.buffer, ix.byteOffset + y * w, w).copy(raw, y * (w + 1) + 1); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("PLTE", Buffer.from(plte.flat())), chunk("tRNS", Buffer.from(trns)), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}
function png(w, h, rgba) {
  const crcT = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

async function bake(key, s) {
  const mod = s.file ? (await import(pathToFileURL(join(import.meta.dirname, s.file)).href)).make({ ...core, ang: ANG }) : await import(pathToFileURL(join(ROOT, "src/fx", s.id + ".js")).href);
  const meta = mod.meta, [W, H] = meta.size, [OX, OY] = meta.origin, dirs = s.dirs ?? 1;
  const t0 = s.from ?? 0, n = Math.max(1, Math.round((Math.min(meta.duration, s.max ?? meta.duration) - t0) * s.fps));
  const fr = createFrame(W, H), frames = [];
  // dirs > 1: 방향마다(0 = 오른쪽, 시계 방향) angle을 돌려 같은 길이로 굽고 차례로 이어 붙인다 → 게임은 방향 번호 × n + 프레임
  for (let dk = 0; dk < dirs; dk++) {
  const inst = createFx(mod, { x: OX, y: OY, seed: s.seed, ...s.o, ...(dirs > 1 ? { angle: (dk / dirs) * Math.PI * 2 } : {}) });
  if (t0 > 0) inst.update(t0);
  for (let i = 0; i < n; i++) {
    if (i > 0) inst.update(1 / s.fps);
    clearFrame(fr); inst.draw(fr);
    const px = composite(fr, new Uint8ClampedArray(W * H * 4), null);
    // 마지막 몇 프레임은 알파를 줄여 뚝 끊기지 않게(원본이 더 길게 사라지는 효과를 잘라 쓸 때, keep이면 그대로 — 반복용)
    const tail = n - i; if (!s.keep && tail <= 2 && meta.duration > (s.max ?? 99)) for (let j = 3; j < px.length; j += 4) px[j] = Math.round(px[j] * (tail === 2 ? 0.6 : 0.3));
    for (let j = 3; j < px.length; j += 4) if (px[j] < 24) px[j] = 0; // 거의 안 보이는 빛 번짐은 버림(도트 느낌, 용량)
    if (s.clip) { const [cx0, cy0, cx1, cy1] = s.clip; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x - OX < cx0 || x - OX > cx1 || y - OY < cy0 || y - OY > cy1) px[(y * W + x) * 4 + 3] = 0; } // clip: 원점 기준 [x0,y0,x1,y1] 밖은 버림(꼬리 등)
    frames.push(px);
  }
  }
  const N = frames.length;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (const px of frames) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) throw new Error(key + ": 빈 효과");
  const w0 = x1 - x0 + 1, h0 = y1 - y0 + 1, P = s.px ?? 1;
  let crop = frames.map((px) => { const o = new Uint8ClampedArray(w0 * h0 * 4); for (let y = 0; y < h0; y++) o.set(px.subarray(((y + y0) * W + x0) * 4, ((y + y0) * W + x1 + 1) * 4), y * w0 * 4); return o; });
  // px: 도트 1칸 크기(2026-12-19 "2px로 맞추기"). 절반 크기로 그린 그림을 칸마다 P×P로 키워 예전 도트(2배)와 칸 크기를 맞춘다. 원점·칸 상자도 P배
  if (P > 1) crop = crop.map((px) => { const o = new Uint8ClampedArray(w0 * P * h0 * P * 4); for (let y = 0; y < h0 * P; y++) for (let x = 0; x < w0 * P; x++) { const si = ((Math.floor(y / P) * w0) + Math.floor(x / P)) * 4, di = (y * w0 * P + x) * 4; o[di] = px[si]; o[di + 1] = px[si + 1]; o[di + 2] = px[si + 2]; o[di + 3] = px[si + 3]; } return o; });
  const w = w0 * P, h = h0 * P, c = Math.min(N, Math.max(1, Math.ceil(Math.sqrt(N * h / w)))), r = Math.ceil(N / c);
  const q = quantize(crop, w, h, s.colors ?? 15, P), sheet = new Uint8Array(w * c * h * r);
  q.out.forEach((ix, i) => { const cx = (i % c) * w, cy = Math.floor(i / c) * h; for (let y = 0; y < h; y++) sheet.set(ix.subarray(y * w, y * w + w), (cy + y) * w * c + cx); });
  const data = pngIdx(w * c, h * r, sheet, q.plte, q.trns);
  // bb: 칸마다 실제 그림이 있는 상자(칸 안 좌표) — 크기가 제각각인 그림(무기)을 칸 하나씩 잘라 쓸 때
  const bb = s.bb ? crop.map((px) => { let a = w, b = h, c2 = -1, d2 = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3]) { a = Math.min(a, x); c2 = Math.max(c2, x); b = Math.min(b, y); d2 = Math.max(d2, y); } return c2 < 0 ? "0,0,0,0" : [a, b, c2 - a + 1, d2 - b + 1].join(","); }).join("|") : null;
  if (PREVIEW) {
    mkdirSync(PREVIEW, { recursive: true });
    const strip = new Uint8ClampedArray(w * N * h * 4); // 확인용: 어두운 배경 위 가로 띠
    q.out.forEach((ix, i) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = ix[y * w + x], b = (y * w * N + i * w + x) * 4, al = q.trns[v] / 255, cl = q.plte[v]; strip[b] = 13 + (cl[0] - 13) * al; strip[b + 1] = 16 + (cl[1] - 16) * al; strip[b + 2] = 32 + (cl[2] - 32) * al; strip[b + 3] = 255; } });
    writeFileSync(join(PREVIEW, key + ".png"), png(w * N, h, strip));
  }
  return { w, h, ox: (OX - x0) * P, oy: (OY - y0) * P, n, fps: s.fps, c, ...(P > 1 ? { px: P } : {}), ...(dirs > 1 ? { dirs } : {}), ...(s.o && s.o.keys ? { k: s.o.keys.join(",") } : {}), ...(bb ? { b: bb } : {}), d: data.toString("base64") };
}

const out = {};
for (const [k, s] of Object.entries(FX)) { out[k] = await bake(k, s); console.log(k.padEnd(10), (s.id ?? s.file).padEnd(28), out[k].w + "x" + out[k].h, out[k].n + "f", (out[k].d.length / 1024).toFixed(1) + "KB"); }
const total = Object.values(out).reduce((a, v) => a + v.d.length, 0);
console.log("합계", (total / 1024).toFixed(0) + "KB");
if (!PREVIEW) {
  const html = readFileSync(HTML, "utf8"), A = "// PFX-DATA-BEGIN", B = "// PFX-DATA-END", i = html.indexOf(A), j = html.indexOf(B);
  if (i < 0 || j < i) throw new Error("afterglow_protocol.html에 PFX-DATA 표시가 없음");
  const eol = html.includes("\r\n") ? "\r\n" : "\n";
  const body = A + eol + "const PFX=" + JSON.stringify(out) + ";" + eol;
  writeFileSync(HTML, html.slice(0, i) + body + html.slice(j));
  console.log("afterglow_protocol.html의 PFX 데이터를 갱신함");
}
