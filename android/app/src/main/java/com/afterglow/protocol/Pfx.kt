package com.afterglow.protocol

import android.graphics.BitmapFactory
import android.util.Base64
import org.json.JSONObject

// ===== pixelfx 도트 이펙트 (https://github.com/patch-gg/pixelfx, MIT License, Copyright (c) 2026 Patch, Hugo Duprez) =====
// 웹판 PFX/pfx/pfxUpd/drawPfx와 같음. tools/bake_pfx.mjs가 미리 그린 프레임 시트(PNG)를 gamedata.json의 PFX에서 읽어 재생만 한다
class PfxD(val w: Int, val h: Int, val ox: Int, val oy: Int, val n: Int, val fps: Double, val c: Int, val s: Spr, val dirs: Int = 1)
val PFXD = HashMap<String, PfxD>()
class Px(val k: String, val x: Double, val y: Double, val s: Double, val f: Double, val d: Int = 0, val fp: Boolean = false) { var t = 0.0 }
const val PXC = 70
val PFK = mapOf("crawl" to "red", "bat" to "red", "charge" to "brown", "split" to "green", "mini" to "green", "spit" to "purple", "tank" to "steel", "bomb" to "slate")

fun loadPfx(o: JSONObject) {
    for (k in o.keys()) {
        val d = o.getJSONObject(k)
        val bytes = Base64.decode(d.getString("d"), Base64.DEFAULT)
        val b = BitmapFactory.decodeByteArray(bytes, 0, bytes.size, BitmapFactory.Options().apply { inScaled = false }) ?: continue
        PFXD[k] = PfxD(d.getInt("w"), d.getInt("h"), d.getInt("ox"), d.getInt("oy"), d.getInt("n"), d.getDouble("fps"), d.getInt("c"), Spr(b), d.optInt("dirs", 1))
    }
}
/** k 효과를 (x,y)에 재생: 원점은 효과의 바닥(발밑), sc 배율(정수), fl 좌우 뒤집기, dk 방향 번호(여러 방향으로 구운 효과), fp 플레이어를 따라감 */
fun pfx(k: String, x: Double, y: Double, sc: Double = 1.0, fl: Boolean = false, dk: Int = 0, fp: Boolean = false) {
    if (Sn == null || FX < 1 || !PFXD.containsKey(k)) return
    if (S.px.size >= PXC) S.px.removeAt(0)
    S.px.add(Px(k, x, y, sc, if (fl) -1.0 else 1.0, dk, fp))
}
/** 칼날 베기(위에서 본 pixelfx 초승달, 16방향, 웹판 pSlash와 같음): 따뜻한 색 무기는 slash, 차가운 색·흰색은 slash_c. 못 그리면 false(옛 부채꼴로) */
fun pSlash(a: Double, r: Double, c: String): Boolean {
    val h = c.removePrefix("#")
    val f = if (h.length == 3) h.map { ("" + it + it).toInt(16) } else listOf(0, 2, 4).map { h.substring(it, it + 2).toInt(16) }
    val k = if (f[0] > f[2] + 20) "slash" else "slash_c"
    if (Sn == null || FX < 1 || !PFXD.containsKey(k)) return false
    pfx(k, P.x, P.y, Math.max(1.0, Math.round(r / 56).toDouble()), false, ((Math.round(a / (Math.PI / 8)) % 16 + 16) % 16).toInt(), true)
    return true
}
fun pfxUpd(dt: Double) {
    val s = Sn ?: return
    for (p in s.px) p.t += dt
    s.px.removeAll { val D = PFXD[it.k]; D == null || it.t * D.fps >= D.n }
}
fun drawPfx(g: G) {
    for (p in S.px) {
        val D = PFXD[p.k] ?: continue
        val i = p.d * D.n + Math.min(D.n - 1, Math.floor(p.t * D.fps).toInt()); val sx = (i % D.c) * D.w; val sy = (i / D.c) * D.h
        g.save(); g.translate(px2(if (p.fp) P.x else p.x), px2(if (p.fp) P.y else p.y)); g.scale(p.f * p.s, p.s)
        g.drawImage(D.s, sx.toDouble(), sy.toDouble(), D.w.toDouble(), D.h.toDouble(), -D.ox.toDouble(), -D.oy.toDouble(), D.w.toDouble(), D.h.toDouble()); g.restore()
    }
}

// ===== 도트 이펙트 그리기 도구 (웹판과 같음): 선·원·조각을 2px 격자에, 시간은 초당 15장 계단, 투명도는 단계로 =====
const val PXS = 2.0
fun px2(v: Double) = Math.round(v / PXS) * PXS
fun pa(a: Double) = if (a > .75) 1.0 else if (a > .45) .6 else if (a > .18) .35 else if (a > .04) .15 else 0.0
fun fstep(f: Fx) = Math.min(1.0, Math.max(0.0, 1 - Math.ceil(f.l * 15) / 15 / f.m))
fun pRing(g: G, x: Double, y: Double, r: Double, c: String, th: Int = 1) {
    if (r < 2) return
    g.fillStyle = c; g.beginPath()
    for (k in 0 until th) {
        val rr = r - k * PXS; val n = Math.max(8, Math.ceil(TAU * rr / PXS).toInt())
        for (i in 0 until n) { val a = i.toDouble() / n * TAU; g.rect(px2(x + cos(a) * rr), px2(y + sin(a) * rr), PXS, PXS) }
    }
    g.fill()
}
fun pDisc(g: G, x: Double, y: Double, r: Double, c: String) {
    g.fillStyle = c; g.beginPath()
    val cx = px2(x); val cy = px2(y); val R = Math.round(r / PXS).toInt()
    for (j in -R..R) { val hw = Math.round(Math.sqrt(Math.max(0.0, (R * R - j * j).toDouble()))).toInt(); g.rect(cx - hw * PXS, cy + j * PXS, (hw * 2 + 1) * PXS, PXS) }
    g.fill()
}
fun pLine(g: G, x1: Double, y1: Double, x2: Double, y2: Double, c: String, w: Double) {
    val L = hyp(x2 - x1, y2 - y1); val n = Math.max(1, Math.ceil(L / PXS).toInt()); val s = Math.max(PXS, Math.round(w / PXS) * PXS)
    g.fillStyle = c; g.beginPath()
    for (i in 0..n) { val u = i.toDouble() / n; g.rect(px2(x1 + (x2 - x1) * u - s / 2), px2(y1 + (y2 - y1) * u - s / 2), s, s) }
    g.fill()
}
fun pArc(g: G, x: Double, y: Double, r0: Double, r1: Double, a0: Double, a1: Double, c: String) {
    g.fillStyle = c; g.beginPath()
    var r = r0
    while (r <= r1) {
        val n = Math.max(2, Math.ceil(Math.abs(a1 - a0) * r / PXS).toInt())
        for (i in 0..n) { val a = a0 + (a1 - a0) * i / n; g.rect(px2(x + cos(a) * r), px2(y + sin(a) * r), PXS, PXS) }
        r += PXS
    }
    g.fill()
}
// 숫자 도트 글꼴(pixelfx src/core/font.js의 mini 3×5, MIT): s배 크기, 어두운 테두리 1칸
val PXF = mapOf('0' to "###|#.#|#.#|#.#|###", '1' to ".#.|##.|.#.|.#.|###", '2' to "##.|..#|.#.|#..|###", '3' to "##.|..#|.#.|..#|##.", '4' to "#.#|#.#|###|..#|..#",
    '5' to "###|#..|##.|..#|##.", '6' to ".##|#..|###|#.#|###", '7' to "###|..#|.#.|.#.|.#.", '8' to "###|#.#|###|#.#|###", '9' to "###|#.#|###|..#|##.",
    '+' to "...|.#.|###|.#.|...", '-' to "...|...|###|...|...")
private val PXN = Regex("^[+\\-0-9]+$")
fun pxNum(t: String) = PXN.matches(t)
fun pText(g: G, t: String, x: Double, y: Double, s: Double, c: String) {
    val gl = t.map { (PXF[it] ?: PXF['-']!!).split("|") }
    var w = -1.0; for (q in gl) w += q[0].length + 1
    val x0 = Math.round(x - w * s / 2).toDouble(); val y0 = Math.round(y).toDouble()
    for (pass in 0..1) {
        g.fillStyle = if (pass == 1) c else "#14102a"; g.beginPath()
        var ox = x0
        for (q in gl) {
            q.forEachIndexed { j, row -> for (i in row.indices) if (row[i] == '#') { if (pass == 1) g.rect(ox + i * s, y0 + j * s, s, s) else g.rect(ox + (i - 1) * s, y0 + (j - 1) * s, s * 3, s * 3) } }
            ox += (q[0].length + 1) * s
        }
        g.fill()
    }
}
