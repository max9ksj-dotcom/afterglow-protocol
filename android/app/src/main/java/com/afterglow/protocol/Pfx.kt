package com.afterglow.protocol

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.Rect
import android.util.Base64
import org.json.JSONObject

// ===== pixelfx 도트 이펙트 (https://github.com/patch-gg/pixelfx, MIT License, Copyright (c) 2026 Patch, Hugo Duprez) =====
// 웹판 PFX/pfx/pfxUpd/drawPfx와 같음. tools/bake_pfx.mjs가 미리 그린 프레임 시트(PNG)를 gamedata.json의 PFX에서 읽어 재생만 한다
class PfxD(val w: Int, val h: Int, val ox: Int, val oy: Int, val n: Int, val fps: Double, val c: Int, val s: Spr, val dirs: Int = 1, val k: String = "", val b: String = "", val px: Int = 1)
val PFXD = HashMap<String, PfxD>()
class Px(val k: String, val x: Double, val y: Double, val s: Double, val f: Double, val d: Int = 0, val fp: Boolean = false, val rot: Double? = null, val lx: Double = 1.0) { var t = 0.0 }
const val PXC = 70
val PFK = mapOf("crawl" to "red", "bat" to "red", "charge" to "brown", "split" to "green", "mini" to "green", "spit" to "purple", "tank" to "steel", "bomb" to "slate")

fun loadPfx(o: JSONObject) {
    for (k in o.keys()) {
        val d = o.getJSONObject(k)
        val bytes = Base64.decode(d.getString("d"), Base64.DEFAULT)
        val b = BitmapFactory.decodeByteArray(bytes, 0, bytes.size, BitmapFactory.Options().apply { inScaled = false }) ?: continue
        PFXD[k] = PfxD(d.getInt("w"), d.getInt("h"), d.getInt("ox"), d.getInt("oy"), d.getInt("n"), d.getDouble("fps"), d.getInt("c"), Spr(b), d.optInt("dirs", 1), d.optString("k", ""), d.optString("b", ""), d.optInt("px", 1))
    }
}
/** k 효과를 (x,y)에 재생: 원점은 효과의 바닥(발밑), sc 배율(정수), fl 좌우 뒤집기, dk 방향 번호(여러 방향으로 구운 효과), fp 플레이어를 따라감 */
fun pfx(k: String, x: Double, y: Double, sc: Double = 1.0, fl: Boolean = false, dk: Int = 0, fp: Boolean = false): Boolean {
    if (Sn == null || FX < 1 || !PFXD.containsKey(k)) return false
    if (S.px.size >= PXC) S.px.removeAt(0)
    S.px.add(Px(k, x, y, sc, if (fl) -1.0 else 1.0, dk, fp))
    return true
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
/** 효과 k의 t초 장면을 (x,y)에 그린다(lp면 반복). 항상 보통 합성, 2px 격자 (웹판 pfxDraw) */
fun pfxDraw(g: G, k: String, x: Double, y: Double, sc: Double, fl: Boolean, dk: Int, t: Double, lp: Boolean): Boolean {
    val D = PFXD[k] ?: return false
    var i = Math.floor(t * D.fps).toInt()
    i = (if (lp) ((i % D.n) + D.n) % D.n else Math.min(D.n - 1, i)) + dk * D.n
    val sx = (i % D.c) * D.w; val sy = (i / D.c) * D.h
    g.save(); g.lighter = false; g.translate(px2(x), px2(y)); g.scale((if (fl) -1.0 else 1.0) * sc, sc)
    g.drawImage(D.s, sx.toDouble(), sy.toDouble(), D.w.toDouble(), D.h.toDouble(), -D.ox.toDouble(), -D.oy.toDouble(), D.w.toDouble(), D.h.toDouble()); g.restore()
    return true
}
fun drawPfx(g: G) { for (p in S.px) { if (p.rot != null) pfxBeam(g, p) else pfxDraw(g, p.k, if (p.fp) P.x else p.x, if (p.fp) P.y else p.y, p.s, p.f < 0, p.d, p.t, false) } }
// 레일 광선(pixelfx arcane-beam, 웹판 pBeam과 같음): 광선 시작점(그림 원점 +15, -24)을 (x,y)에, 정확한 각도로 돌려 길이 len/168배, 굵기 w/7배(최소 1)
const val BMX = 15.0
const val BMY = -24.0
const val BML = 168.0
fun pBeam(x: Double, y: Double, a: Double, len: Double, w: Double, c: String, en: Boolean = false): Boolean {
    val k = "beam_" + when (pHue(c)) { 'v' -> "v"; 'y' -> if (en) "r" else "y"; else -> "c" }
    if (Sn == null || FX < 1 || !PFXD.containsKey(k)) return false
    if (S.px.size >= PXC) S.px.removeAt(0)
    S.px.add(Px(k, x, y, Math.max(1.0, Math.round(w / 7).toDouble()), 1.0, 0, false, a, len / BML))
    return true
}
fun pfxBeam(g: G, p: Px) {
    val D = PFXD[p.k] ?: return
    val i = Math.min(D.n - 1, Math.floor(p.t * D.fps).toInt()); val sx = (i % D.c) * D.w; val sy = (i / D.c) * D.h
    g.save(); g.lighter = false; g.translate(Math.round(p.x).toDouble(), Math.round(p.y).toDouble()); g.rotate(p.rot ?: 0.0); g.scale(p.lx, p.s)
    g.drawImage(D.s, sx.toDouble(), sy.toDouble(), D.w.toDouble(), D.h.toDouble(), -(D.ox + BMX), -(D.oy + BMY), D.w.toDouble(), D.h.toDouble()); g.restore()
}
// ===== 코드로 그린 그림 시트(캐릭터 등, tools/art/*.mjs → PFX의 pc_*). 웹판 pfxWhite/pfxHalo/sprDraw와 같음 =====
val PFW = HashMap<String, Spr>()
val PFH = HashMap<String, Spr>()
/** 시트 k의 흰색판(피격 번쩍임) */
fun pfxWhite(k: String): Spr? { PFW[k]?.let { return it }; val D = PFXD[k] ?: return null; return tintC(D.s, "#ffffff", 1.0).also { PFW[k] = it } }
/** 그림 바깥 흰 테두리만(몸 안은 비움, 두께 = 도트 1칸 D.px): 칸마다 사방 q px씩 넓힌 시트 → sprDraw(..., src, q) */
fun pfxHalo(k: String): Spr? {
    PFH[k]?.let { return it }
    val D = PFXD[k] ?: return null; val w = pfxWhite(k) ?: return null
    val q = D.px; val W = D.w + 2 * q; val H = D.h + 2 * q
    val b = Bitmap.createBitmap(W * D.c, H * ((D.n + D.c - 1) / D.c), Bitmap.Config.ARGB_8888)
    val cv = Canvas(b); val p = Paint().apply { isFilterBitmap = false }
    val po = Paint().apply { isFilterBitmap = false; xfermode = PorterDuffXfermode(PorterDuff.Mode.DST_OUT) }
    val sr = Rect(); val dr = Rect()
    for (i in 0 until D.n) {
        val sx = (i % D.c) * D.w; val sy = (i / D.c) * D.h; val dx = (i % D.c) * W + q; val dy = (i / D.c) * H + q
        sr.set(sx, sy, sx + D.w, sy + D.h)
        for ((ox, oy) in listOf(Pair(-q, 0), Pair(q, 0), Pair(0, -q), Pair(0, q))) { dr.set(dx + ox, dy + oy, dx + ox + D.w, dy + oy + D.h); cv.drawBitmap(w.b, sr, dr, p) }
        dr.set(dx, dy, dx + D.w, dy + D.h); cv.drawBitmap(D.s.b, sr, dr, po)
    }
    return Spr(b).also { PFH[k] = it }
}
/** 시트 k의 t초 장면(반복)을 원점(발밑)이 (x,y)에 오게 1px 격자로 그림. src 다른 시트(흰색판·테두리), p 칸 여백 */
fun sprDraw(g: G, k: String, x: Double, y: Double, fl: Boolean, t: Double, src: Spr? = null, p: Int = 0) {
    val D = PFXD[k] ?: return
    val i = ((Math.floor(t * D.fps).toInt() % D.n) + D.n) % D.n; val W = D.w + 2 * p; val H = D.h + 2 * p
    val sx = (i % D.c) * W; val sy = (i / D.c) * H
    g.save(); g.translate(Math.round(x).toDouble(), Math.round(y).toDouble()); if (fl) g.scale(-1.0, 1.0)
    g.drawImage(src ?: D.s, sx.toDouble(), sy.toDouble(), W.toDouble(), H.toDouble(), (-D.ox - p).toDouble(), (-D.oy - p).toDouble(), W.toDouble(), H.toDouble()); g.restore()
}
// ===== 적 그림 시트(2026-12-05, tools/art/mon.mjs). 웹판 ESH/shOf/eLook/eFace/rvSheet/shDraw/shCenter와 같음 =====
class ShD(val w: Int, val h: Int, val ox: Int, val oy: Int, val n: Int, val c: Int, val fps: Double)
/** 시트 묶음: D 크기·원점, n 보통, w 흰색판(맞음), f 얼음색(느려짐), bs 기준 배율(e.sc가 이 값이면 1배) */
class Sh(val D: ShD, val n: Spr, val w: Spr, val f: Spr, val bs: Double)
/** 그림 이름(e.c) → PFX 시트, 기준 배율. 엘리트 지렁이는 E_bat */
val ESH = mapOf("crawl" to Pair("m_crawl", 2.0), "charge" to Pair("m_charge", 2.0), "split" to Pair("m_split", 2.0), "mini" to Pair("m_mini", 1.0),
    "spit" to Pair("m_spit", 2.0), "bomb" to Pair("m_bomb", 2.0), "tank" to Pair("m_tank", 2.0), "bat" to Pair("m_worm", 2.0), "boss" to Pair("b_beast", 3.0),
    "hboss" to Pair("b_error", 4.0), "E_crawl" to Pair("e_crawl", 3.0), "E_split" to Pair("e_split", 3.0), "E_charge" to Pair("e_charge", 3.0),
    "E_spit" to Pair("e_spit", 3.0), "E_bomb" to Pair("e_bomb", 3.0), "E_tank" to Pair("e_tank", 4.0), "E_bat" to Pair("e_worm", 3.0))
private val ESC = HashMap<String, Sh>()
fun shOf(k: String, bs: Double): Sh? {
    ESC[k]?.let { return it }
    val D = PFXD[k] ?: return null
    return Sh(ShD(D.w, D.h, D.ox, D.oy, D.n, D.c, D.fps), D.s, pfxWhite(k) ?: D.s, tintC(D.s, "#9ef", .55), bs).also { ESC[k] = it }
}
fun eLook(e: En): Sh? {
    if (e.k == "rival") return rvSheet(e.cid ?: S.rivalId ?: return null)
    val q = ESH[if (e.k == "bat" && e.el) "E_bat" else e.c] ?: return null
    return shOf(q.first, q.second)
}
/** 적이 플레이어 쪽을 보게(그림은 오른쪽을 봄): 가로 차이 6px 넘게 바뀌어야 돌아섬 */
fun eFace(e: En): Double { val d = P.x - e.x; if (d < -6) e.fd = -1.0 else if (d > 6) e.fd = 1.0; return e.fd }
/** 3페이지 ERROR_CLONE·거울 층: 캐릭터 걷기 시트를 칸마다 '오염된 복제'(cloneSpr, 사방 2칸 넓어짐)로 바꾼 시트. 도트 칸이 2px 이상(D.px)이면
 *  칸 크기로 줄여 복제 → 예전처럼 e.sc배(5배)로 그림, 1px 그림이면 그대로 복제해 2배로 */
private val RVS = HashMap<String, Sh>()
fun rvSheet(id: String): Sh? {
    RVS[id]?.let { return it }
    val D = PFXD["pc_${id}_w"] ?: return null
    val q = D.px; val w0 = D.w / q; val h0 = D.h / q; val W = w0 + 4; val H = h0 + 4
    val b = Bitmap.createBitmap(W * D.c, H * ((D.n + D.c - 1) / D.c), Bitmap.Config.ARGB_8888)
    val cv = Canvas(b); val p = Paint().apply { isFilterBitmap = false }; val dr = Rect()
    for (i in 0 until D.n) {
        val fr = Bitmap.createBitmap(D.s.b, (i % D.c) * D.w, (i / D.c) * D.h, D.w, D.h)
        val cl = cloneSpr(Spr(if (q > 1) Bitmap.createScaledBitmap(fr, w0, h0, false) else fr))
        val dx = (i % D.c) * W; val dy = (i / D.c) * H; dr.set(dx, dy, dx + W, dy + H); cv.drawBitmap(cl.b, null, dr, p)
    }
    val s = Spr(b)
    return Sh(ShD(W, H, D.ox / q + 2, D.oy / q + 2, D.n, D.c, D.fps), s, tintC(s, "#fff", 1.0), s, if (q > 1) 1.0 else 2.5).also { RVS[id] = it }
}
/** 시트 L(그림 im)의 t초 장면을 원점이 지금 좌표의 (0,0)에 오게 m배로. fl 좌우 뒤집기, gl>0이면 가로 8조각이 ±gl/2 칸씩 어긋나는 글리치 */
fun shDraw(g: G, L: ShD, im: Spr, m: Double, fl: Boolean, t: Double, gl: Double) {
    val i = ((Math.floor(t * L.fps).toInt() % L.n) + L.n) % L.n; val sx = ((i % L.c) * L.w).toDouble(); val sy = ((i / L.c) * L.h).toDouble()
    val w = L.w.toDouble(); val h = L.h.toDouble()
    g.save(); g.scale(if (fl) -m else m, m)
    if (gl > 0) {
        val n = 8; val sh = h / n
        for (j in 0 until n) { val dx = if (rnd() < .22) Math.round((rnd() - .5) * gl).toDouble() else 0.0; g.drawImage(im, sx, sy + j * sh, w, sh, -L.ox + dx, -L.oy + j * sh, w, sh) }
    } else g.drawImage(im, sx, sy, w, h, -L.ox.toDouble(), -L.oy.toDouble(), w, h)
    g.restore()
}
/** 첫 장면을 가운데가 (x,y)에 오게 m배로 (컷신용) */
fun shCenter(g: G, L: Sh, x: Double, y: Double, m: Double) {
    g.save(); g.translate(Math.round(x + (L.D.ox - L.D.w / 2.0) * m).toDouble(), Math.round(y + (L.D.oy - L.D.h / 2.0) * m).toDouble()); shDraw(g, L.D, L.n, m, false, 0.0, 0.0); g.restore()
}
// ===== 구조물·보석·캡슐·아이콘 그림 시트(2026-12-05, tools/art/obj.mjs·icon.mjs). 웹판 sprAt/pfxDim/objOk/ric와 같음 =====
/** 시트 k의 t초 장면(반복)을 원점이 (x,y)에 오게 1px 격자로 그대로 그림(변환 없음). src 다른 시트(어둡게·흰색판) */
fun sprAt(g: G, k: String, x: Double, y: Double, t: Double, src: Spr? = null) {
    val D = PFXD[k] ?: return
    val i = ((Math.floor(t * D.fps).toInt() % D.n) + D.n) % D.n
    g.drawImage(src ?: D.s, ((i % D.c) * D.w).toDouble(), ((i / D.c) * D.h).toDouble(), D.w.toDouble(), D.h.toDouble(), Math.round(x).toDouble() - D.ox, Math.round(y).toDouble() - D.oy, D.w.toDouble(), D.h.toDouble())
}
private val PFDM = HashMap<String, Spr>()
/** 다 쓴 구조물(꺼진 신전·샘·비석): 어둡게 물든 시트 */
fun pfxDim(k: String): Spr? { PFDM[k]?.let { return it }; val D = PFXD[k] ?: return null; return tintC(D.s, "#14102a", .55).also { PFDM[k] = it } }
private val OBJK = listOf("o_shrine", "o_crystal", "o_chest", "o_chesto", "o_fount", "o_obel", "o_pot", "o_coin")
/** 구조물 시트가 모두 있으면 새 그림, 하나라도 없으면 옛 WOS 그림 */
fun objOk() = OBJK.all { PFXD.containsKey(it) }
private var ICK: HashMap<String, Int>? = null
/** 아이콘 시트(icons, 칸 순서는 k)에서 아이콘 k를 20×20 그림으로. 시트가 없거나 k가 없으면 null(옛 10×10 IC) */
fun icSheet(k: String): Spr? {
    val D = PFXD["icons"] ?: return null
    val m = ICK ?: HashMap<String, Int>().also { q -> D.k.split(",").forEachIndexed { i, s -> q[s] = i }; ICK = q }
    val i = m[k] ?: return null
    val b = Bitmap.createBitmap(20, 20, Bitmap.Config.ARGB_8888)
    val sx = (i % D.c) * D.w; val sy = (i / D.c) * D.h
    Canvas(b).drawBitmap(D.s.b, Rect(sx, sy, sx + D.w, sy + D.h), Rect(-D.ox, -D.oy, -D.ox + D.w, -D.oy + D.h), Paint().apply { isFilterBitmap = false })
    return Spr(b)
}
// ===== 무기 그림(2026-12-12, tools/art/weapon.mjs, 웹판 wspNew/wspS와 같음) =====
// weapons 시트: 칸 0..N-1 큰 그림(손에 든 무기·HUD·메뉴, 1px 그대로), N..2N-1 작은 그림(등에 멘 무기). b는 칸별 그림 상자 "x,y,w,h|..."
class WpS(val s: Spr, val gx: Double, val gy: Double)
private val WPN = HashMap<String, WpS>()
/** 무기 k의 새 그림(gx·gy = 손잡이 위치). 시트가 없거나 k가 없으면 null(옛 WSH 그림) */
fun wspNew(k: String, sm: Boolean = false): WpS? {
    val key = if (sm) k + "_s" else k
    WPN[key]?.let { return it }
    val D = PFXD["weapons"] ?: return null
    val i0 = D.k.split(",").indexOf(k); if (i0 < 0) return null
    val i = i0 + (if (sm) D.n / 2 else 0)
    val b = D.b.split("|").getOrNull(i)?.split(",")?.mapNotNull { it.toIntOrNull() } ?: return null
    if (b.size < 4 || b[2] <= 0 || b[3] <= 0) return null
    val bm = Bitmap.createBitmap(D.s.b, (i % D.c) * D.w + b[0], (i / D.c) * D.h + b[1], b[2], b[3])
    return WpS(Spr(bm), (D.ox - b[0]).toDouble(), (D.oy - b[1]).toDouble()).also { WPN[key] = it }
}
/** 각도 → 16방향 번호 */
fun pDir(a: Double) = ((Math.round(a / (Math.PI / 8)) % 16 + 16) % 16).toInt()
/** 색 → 계열: y 따뜻한, g 초록, c 차가운, v 보라 (웹판 pHue) */
fun pHue(c: String): Char {
    val h = c.removePrefix("#")
    val f = if (h.length == 3) h.map { ("" + it + it).toInt(16) } else listOf(0, 2, 4).map { h.substring(it, it + 2).toInt(16) }
    val r = f[0]; val gg = f[1]; val b = f[2]
    return if (gg > r + 20 && gg > b) 'g' else if (r > gg + 20 && b > gg + 20) 'v' else if (r > b + 20) 'y' else 'c'
}
// ===== 적 공격 pixelfx (웹판과 같음, 2026-11-28): 보스·엘리트·라이벌의 범위 공격·광선·탄환·내려찍기 =====
/** 범위 공격 색 계열: r 주황빨강, y 노랑, c 차가운·흰색, v 보라 */
fun eHue(c: String): Char {
    val h = pHue(c); val t = c.removePrefix("#")
    val gv = if (t.length == 3) ("" + t[1] + t[1]).toInt(16) else t.substring(2, 4).toInt(16)
    return if (h == 'y') (if (gv >= 190) 'y' else 'r') else if (h == 'v') 'v' else 'c'
}
/** 범위 공격 터짐 mana_*: 크기 r/50배, 그림 중심이 원점보다 32 위라 그만큼 내려 그린다 */
fun pBlast(x: Double, y: Double, r: Double, c: String): Boolean { val sc = Math.max(1.0, Math.round(r / 50).toDouble()); return pfx("mana_" + eHue(c), x, y + 32 * sc, sc) }
/** 보스 내려찍기·분노: 어둠 폭발 bslam(중심이 원점보다 55 위), sc배 */
fun pSlam(x: Double, y: Double, sc: Double): Boolean = pfx("bslam", x, y + 55 * sc, sc)
/** 서리 표식: 맞은 적 자리에 눈송이 터짐(같은 적은 0.35초에 한 번) */
fun pSnow(e: En) { if (e.dead || e.pfs > S.t) return; e.pfs = S.t + .35; pfx("snow", e.x, e.y + 51) }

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
