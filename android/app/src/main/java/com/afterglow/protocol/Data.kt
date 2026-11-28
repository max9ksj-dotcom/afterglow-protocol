package com.afterglow.protocol

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

// 무기·스킬트리·유물·도트 그림 데이터. tools/export_game_data.js가 게임 원본에서 뽑은 assets/gamedata.json을 읽는다.
class Wd(val id: String, val n: String, val d: Double, val i: Double, val r: Double, val c: String, val t: String,
         val fz: Boolean, val req: List<String>, val gd: String?, val rd: String?)
class Nd(val id: String, val t: Char, val x: Double, val y: Double, val c: Int, val nm: String,
         val e: List<Pair<String, Any>>, val rq: List<String>, val ex: List<String>, val rg: String?)
class Up(val id: String, val n: String, val ic: String, val max: Int, val per: Double, val b: Double, val g: Double, val u: String, val t: String)
class Rel(val id: String, val pm: Boolean, val n: String, val g: Int, val cat: String, val ic: String, val mx: Int,
          val d: String, val tr: String, val sy: String, val lim: String, val df: String)
class Pd(val id: String, val n: String, val mx: Int, val t: String)
class Chr(val id: String, val n: String, val d: String, val m: Map<String, Double>, val pal: Map<Char, String>,
          val ex: List<Triple<Int, Int, String>>, val cd: String)
class Mut(val id: String, val n: String, val d: String)
class Awk(val id: String, val n: String, val t: String, val k: String, val per: Double, val max: Int, val c: Int, val u: String)
class Ach(val id: String, val n: String, val d: String, val k: String, val v: Int, val r: Int)
class Lg(val f: Int, val n: String, val t: String)
class Wpx(val x: Int, val y: Double, val c: String, val fc: String)

val WD = LinkedHashMap<String, Wd>()
val NL = ArrayList<Nd>()
val NM = HashMap<String, Nd>()
val NB = HashMap<String, HashSet<String>>()
val LK = ArrayList<Pair<String, String>>()
val UPS = ArrayList<Up>()
val UM = HashMap<String, Up>()
val REL = ArrayList<Rel>()
val RM = HashMap<String, Rel>()
val PD = LinkedHashMap<String, Pd>()
var OCN = 10
val MUT = ArrayList<Mut>()
val AWK = ArrayList<Awk>()
val ACH = ArrayList<Ach>()
val LOG = ArrayList<Lg>()
val CHR = ArrayList<Chr>()
val IC = HashMap<String, List<String>>()
val ICP = HashMap<Char, String>()
val WP = ArrayList<Wpx>()
/** 엘리트 지렁이(심연 지렁이) 도트: 보라색 몸 + 금색 등가시 */
val WPE = ArrayList<Wpx>()
/** 잔광 거수 새 도트의 색 */
var BSP: Map<Char, String> = emptyMap()
/** ERROR.exe(2페이지 공중 보스) 도트의 색 */
var HBP: Map<Char, String> = emptyMap()
var dataTop: List<String> = emptyList()
var dataLg: List<List<String>> = emptyList()
var dataSpr: Map<String, List<String>> = emptyMap()
/** 엘리트: 이름, 도트(왼쪽 절반), 대표 색 3가지, 다리 흔들림 인자, 전용 색(q, 있으면 이것으로 그림) */
class Eld(val n: String, val r: List<String>, val p: List<String>, val a: List<Int>, val q: Map<Char, String>? = null)
val ELD = LinkedHashMap<String, Eld>()
/** 기본 몬스터 새 도트(웹판 MON): 왼쪽 절반 줄, 전용 색, 걷는 모습 frB 인자 */
class Mon(val r: List<String>, val p: Map<Char, String>, val a: List<Int>)
val MON = LinkedHashMap<String, Mon>()
var dataGems: Map<String, List<String>> = emptyMap()
val WSH = HashMap<String, List<String>>()
/** 신전·상자·금화·가장자리 화살표 도트와 색 (웹판 WOS/WOP) */
val WOS = HashMap<String, List<String>>()
val WOP = HashMap<Char, String>()
val WV = HashMap<String, Pair<String, Map<Char, String>>>()

private fun strs(a: JSONArray?): List<String> = if (a == null) emptyList() else List(a.length()) { a.getString(it) }
private fun pal(o: JSONObject): Map<Char, String> { val m = HashMap<Char, String>(); for (k in o.keys()) m[k[0]] = o.getString(k); return m }
private fun rowsMap(o: JSONObject): Map<String, List<String>> { val m = HashMap<String, List<String>>(); for (k in o.keys()) m[k] = strs(o.getJSONArray(k)); return m }

fun loadData(ctx: Context) {
    if (WD.isNotEmpty()) return
    val j = JSONObject(ctx.assets.open("gamedata.json").bufferedReader(Charsets.UTF_8).use { it.readText() })
    j.getJSONArray("WD").let { a ->
        for (i in 0 until a.length()) {
            val o = a.getJSONObject(i)
            WD[o.getString("id")] = Wd(o.getString("id"), o.getString("n"), o.getDouble("d"), o.getDouble("i"), o.getDouble("r"), o.getString("c"), o.getString("t"),
                o.optInt("fz", 0) != 0, strs(o.optJSONArray("req")), o.optString("gd", "").ifEmpty { null }, o.optString("rd", "").ifEmpty { null })
        }
    }
    j.getJSONArray("NL").let { a ->
        for (i in 0 until a.length()) {
            val o = a.getJSONObject(i)
            val ea = o.getJSONArray("e")
            val e = List(ea.length()) { q -> val p = ea.getJSONArray(q); Pair(p.getString(0), p.get(1)) }
            val n = Nd(o.getString("id"), o.getString("t")[0], o.getDouble("x"), o.getDouble("y"), o.getInt("c"), o.getString("nm"), e,
                strs(o.getJSONArray("rq")), strs(o.getJSONArray("ex")), if (o.isNull("rg")) null else o.getString("rg"))
            NL.add(n); NM[n.id] = n; NB[n.id] = HashSet()
        }
    }
    j.getJSONArray("LK").let { a ->
        for (i in 0 until a.length()) {
            val p = a.getJSONArray(i); val x = p.getString(0); val y = p.getString(1)
            LK.add(Pair(x, y)); NB[x]!!.add(y); NB[y]!!.add(x)
        }
    }
    j.getJSONArray("UPS").let { a ->
        for (i in 0 until a.length()) {
            val o = a.getJSONObject(i)
            val u = Up(o.getString("id"), o.getString("n"), o.getString("ic"), o.getInt("max"), o.getDouble("per"), o.getDouble("b"), o.getDouble("g"), o.getString("u"), o.getString("t"))
            UPS.add(u); UM[u.id] = u
        }
    }
    j.getJSONArray("REL").let { a ->
        for (i in 0 until a.length()) {
            val o = a.getJSONObject(i)
            val r = Rel(o.getString("id"), o.optInt("pm", 0) != 0, o.getString("n"), o.getInt("g"), o.getString("cat"), o.getString("ic"), o.getInt("mx"),
                o.getString("d"), o.getString("tr"), o.getString("sy"), o.getString("lim"), o.getString("df"))
            REL.add(r); RM[r.id] = r
        }
    }
    OCN = j.getInt("OCN")
    j.getJSONArray("MUT").let { a -> for (i in 0 until a.length()) { val o = a.getJSONObject(i); MUT.add(Mut(o.getString("id"), o.getString("n"), o.getString("d"))) } }
    j.getJSONArray("AWK").let { a ->
        for (i in 0 until a.length()) {
            val o = a.getJSONObject(i)
            AWK.add(Awk(o.getString("id"), o.getString("n"), o.getString("t"), o.getString("k"), o.getDouble("per"), o.getInt("max"), o.getInt("c"), o.getString("u")))
        }
    }
    j.getJSONArray("ACH").let { a ->
        for (i in 0 until a.length()) {
            val o = a.getJSONObject(i)
            ACH.add(Ach(o.getString("id"), o.getString("n"), o.getString("d"), o.getString("k"), o.getInt("v"), o.getInt("r")))
        }
    }
    j.getJSONArray("LOG").let { a -> for (i in 0 until a.length()) { val o = a.getJSONObject(i); LOG.add(Lg(o.getInt("f"), o.getString("n"), o.getString("t"))) } }
    j.getJSONArray("PD").let { a ->
        for (i in 0 until a.length()) { val p = a.getJSONArray(i); PD[p.getString(0)] = Pd(p.getString(0), p.getString(1), p.getInt(2), p.getString(3)) }
    }
    j.getJSONArray("CHR").let { a ->
        for (i in 0 until a.length()) {
            val o = a.getJSONObject(i)
            val mo = o.getJSONObject("m"); val m = HashMap<String, Double>(); for (k in mo.keys()) m[k] = mo.getDouble(k)
            val ea = o.getJSONArray("ex")
            val ex = List(ea.length()) { q -> val p = ea.getJSONArray(q); Triple(p.getInt(0), p.getInt(1), p.getString(2)) }
            CHR.add(Chr(o.getString("id"), o.getString("n"), o.getString("d"), m, pal(o.getJSONObject("pal")), ex, o.getString("cd")))
        }
    }
    IC.putAll(rowsMap(j.getJSONObject("IC")))
    j.optJSONObject("PFX")?.let { loadPfx(it) }
    ICP.putAll(pal(j.getJSONObject("ICP")))
    dataTop = strs(j.getJSONArray("TOP"))
    j.getJSONArray("LG").let { a -> dataLg = List(a.length()) { strs(a.getJSONArray(it)) } }
    dataSpr = rowsMap(j.getJSONObject("SPR"))
    j.optJSONObject("ELD")?.let { o -> for (k in o.keys()) { val d = o.getJSONObject(k); val aa = d.optJSONArray("a"); ELD[k] = Eld(d.getString("n"), d.optJSONArray("r")?.let { strs(it) } ?: emptyList(), strs(d.getJSONArray("p")), if (aa == null) emptyList() else List(aa.length()) { aa.getInt(it) }, d.optJSONObject("q")?.let { pal(it) }) } }
    j.optJSONObject("MON")?.let { o -> for (k in o.keys()) { val d = o.getJSONObject(k); val aa = d.getJSONArray("a"); val pm = HashMap<Char, String>(); val po = d.getJSONObject("p"); for (c in po.keys()) pm[c[0]] = po.getString(c); MON[k] = Mon(strs(d.getJSONArray("r")), pm, List(aa.length()) { aa.getInt(it) }) } }
    dataGems = rowsMap(j.getJSONObject("GEMS"))
    WSH.putAll(rowsMap(j.getJSONObject("WSH")))
    j.optJSONObject("WOS")?.let { WOS.putAll(rowsMap(it)) }
    j.optJSONObject("WOP")?.let { WOP.putAll(pal(it)) }
    j.getJSONObject("WV").let { o ->
        for (k in o.keys()) { val p = o.getJSONArray(k); WV[k] = Pair(p.getString(0), pal(p.getJSONObject(1))) }
    }
    j.getJSONArray("WP").let { a ->
        for (i in 0 until a.length()) { val p = a.getJSONArray(i); WP.add(Wpx(p.getInt(0), p.getDouble(1), p.getString(2), p.getString(3))) }
    }
    j.optJSONArray("WPE")?.let { a ->
        for (i in 0 until a.length()) { val p = a.getJSONArray(i); WPE.add(Wpx(p.getInt(0), p.getDouble(1), p.getString(2), p.getString(3))) }
    }
    j.optJSONObject("HBP")?.let { o -> val m = HashMap<Char, String>(); for (k in o.keys()) m[k[0]] = o.getString(k); HBP = m }
    j.optJSONObject("BSP")?.let { o -> val m = HashMap<Char, String>(); for (k in o.keys()) m[k[0]] = o.getString(k); BSP = m
    }
}

// ===== 저장 데이터 (원본의 ap_save2와 같은 구조) =====
/** 생존 이후 기록. 예전 저장에는 없으므로 전부 0에서 시작한다. */
class Xs {
    var clr = 0; var ocm = 0; var oc = 0; var occ = 0; var fl = 0; var br = 0; var tk = 0; var cr = 0; var bt = 0
    val ac = HashSet<String>()
    val aw = HashMap<String, Int>()
}
class Save {
    val x = Xs()
    var p = 6
    val n = HashSet<String>()
    val u = hashSetOf("kai")
    var stW = 0; var stMk = 0; var stB = 0; var stF = 0; var stG = 0
    var ch = "kai"
    var vol = 2
    var hud = 0
    val up = HashMap<String, Int>()
    var upc = 0
    val rd = HashSet<String>()
    val rk = HashMap<String, Int>()
}
var SV = Save()
private const val KEY = "ap_save2"

fun svLoad(ctx: Context) {
    val s = Save()
    try {
        val t = ctx.getSharedPreferences("afterglow", Context.MODE_PRIVATE).getString(KEY, null)
        if (t != null) {
            val o = JSONObject(t)
            s.p = Math.max(0, o.optInt("p", 6))
            o.optJSONObject("n")?.let { for (k in it.keys()) if (NM.containsKey(k) && k != "core") s.n.add(k) }
            o.optJSONObject("u")?.let { for (k in it.keys()) if (CHR.any { c -> c.id == k }) s.u.add(k) }
            o.optJSONObject("st")?.let {
                s.stW = it.optInt("w"); s.stMk = it.optInt("mk"); s.stB = it.optInt("b"); s.stF = it.optInt("f"); s.stG = it.optInt("g")
            }
            s.ch = o.optString("ch", "kai").let { if (s.u.contains(it)) it else "kai" }
            s.vol = o.optInt("vol", 2).coerceIn(0, 2)
            s.hud = o.optInt("hud", 0).coerceIn(0, 2)
            ZM = o.optDouble("zm", 1.0).let { if (it.isNaN()) 1.0 else it.coerceIn(ZMN, ZMX) }
            o.optJSONObject("up")?.let { for (u in UPS) { val l = it.optInt(u.id, 0).coerceIn(0, u.max); if (l > 0) s.up[u.id] = l } }
            o.optJSONObject("rd")?.let { for (k in it.keys()) if (RM.containsKey(k)) s.rd.add(k) }
            o.optJSONObject("rk")?.let { for (r in REL) if (r.pm) { val v = it.optInt(r.id, 0).coerceIn(0, r.mx); if (v > 0) s.rk[r.id] = v } }
            o.optJSONObject("x")?.let {
                val x = s.x
                fun n(k: String) = Math.max(0, it.optInt(k, 0))
                x.clr = n("clr"); x.ocm = Math.min(OCN, n("ocm")); x.occ = Math.min(OCN, n("occ")); x.oc = Math.min(x.ocm, n("oc"))
                x.fl = n("fl"); x.br = n("br"); x.tk = n("tk"); x.cr = n("cr"); x.bt = n("bt")
                it.optJSONObject("ac")?.let { q -> for (a in ACH) if (q.optInt(a.id, 0) != 0) x.ac.add(a.id) }
                it.optJSONObject("aw")?.let { q -> for (a in AWK) { val l = q.optInt(a.id, 0).coerceIn(0, a.max); if (l > 0) x.aw[a.id] = l } }
            }
        }
    } catch (e: Exception) { }
    SV = s
    SV.upc = SV.up.entries.sumOf { (id, l) -> (0 until l).sumOf { upCost(id, it) } }
    rcb()
}

fun sv() {
    try {
        val o = JSONObject()
        o.put("p", SV.p)
        o.put("n", JSONObject().also { j -> SV.n.forEach { j.put(it, 1) } })
        o.put("u", JSONObject().also { j -> SV.u.forEach { j.put(it, 1) } })
        o.put("st", JSONObject().put("w", SV.stW).put("mk", SV.stMk).put("b", SV.stB).put("f", SV.stF).put("g", SV.stG))
        o.put("ch", SV.ch); o.put("vol", SV.vol); o.put("hud", SV.hud); o.put("zm", ZM)
        o.put("up", JSONObject().also { j -> SV.up.forEach { (k, v) -> j.put(k, v) } })
        o.put("upc", SV.upc)
        o.put("rd", JSONObject().also { j -> SV.rd.forEach { j.put(it, 1) } })
        o.put("rk", JSONObject().also { j -> SV.rk.forEach { (k, v) -> j.put(k, v) } })
        val x = SV.x
        o.put("x", JSONObject().put("clr", x.clr).put("ocm", x.ocm).put("oc", x.oc).put("occ", x.occ).put("fl", x.fl).put("br", x.br).put("tk", x.tk).put("cr", x.cr).put("bt", x.bt)
            .put("ac", JSONObject().also { j -> x.ac.forEach { j.put(it, 1) } })
            .put("aw", JSONObject().also { j -> x.aw.forEach { (k, v) -> j.put(k, v) } }))
        host?.getSharedPreferences("afterglow", Context.MODE_PRIVATE)?.edit()?.putString(KEY, o.toString())?.apply()
    } catch (e: Exception) { }
}

// 스킬트리 효과 합계
private val TBc = HashMap<String, Double>()
fun rcb() {
    TBc.clear()
    for (n in NL) if (SV.n.contains(n.id)) for ((k, v) in n.e) if (v is Number) TBc[k] = (TBc[k] ?: 0.0) + v.toDouble()
    for (a in AWK) { val l = SV.x.aw[a.id] ?: 0; if (l > 0) TBc[a.k] = (TBc[a.k] ?: 0.0) + l * a.per }
}
fun tb(k: String): Double = TBc[k] ?: 0.0
fun chm(k: String): Double = (CHR.find { it.id == SV.ch } ?: CHR[0]).m[k] ?: 0.0
fun upL(id: String): Int = (SV.up[id] ?: 0).coerceIn(0, UM[id]!!.max)
fun up(id: String): Double = upL(id) * UM[id]!!.per
fun upCost(id: String, l: Int): Int {
    val u = UM[id]!!
    var c = 0
    for (i in 0..l) c = Math.max(c + 1, Math.round(u.b * Math.pow(u.g, i.toDouble())).toInt())
    return c
}
fun invT() = .6 + up("ib")
fun upFmt(id: String, v: Double): String {
    val u = UM[id]!!
    return when (u.u) {
        "p" -> "+" + fmtN(Math.round(v * 1000) / 10.0) + "%"
        "s" -> "+" + String.format(java.util.Locale.US, "%.2f", v) + "초"
        else -> "+" + Math.round(v)
    }
}
fun fmtN(v: Double): String = if (v == Math.floor(v)) v.toLong().toString() else v.toString()
fun upBuy(id: String): Boolean {
    val u = UM[id] ?: return false
    val l = upL(id)
    if (l >= u.max) return false
    val c = upCost(id, l)
    if (SV.p < c) return false
    SV.p -= c; SV.up[id] = l + 1; SV.upc += c; sv()
    return true
}
fun upReset() { SV.p += SV.upc; SV.up.clear(); SV.upc = 0; sv() }
fun UW(k: String): Boolean = k in listOf("pulse", "blade", "rail", "grav") || NL.any { n -> SV.n.contains(n.id) && n.e.any { it.first == "uw" && it.second == k } }
