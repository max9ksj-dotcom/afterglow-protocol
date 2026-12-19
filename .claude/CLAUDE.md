# 잔광 프로토콜 (Afterglow Protocol) — 작업 안내서 (공유용)

이 파일은 저장소에 올라가는 공유용 안내서다. 웹 Claude Code(claude.ai/code)와 PC의 Claude Code 모두 이 파일을 읽는다.
공개 저장소이므로 개인 정보(PC 경로, 이메일, 서명 키 위치·비밀번호, 채팅 링크)는 여기에 적지 않는다.

## 대화 방식
- 요청자는 한국어로 짧게, 맞춤법이 틀린 채로 요청한다. 답변도 한국어로, 쉬운 말로 한다(터미널·개발 용어는 풀어서 설명).
- 범위가 모호하면(예: "설명을 줄여라") 어느 화면의 무엇인지 먼저 확인한다. 전체 문구를 바꿨다가 롤백한 적이 있다.
- 밸런스 수치는 정한 값을 알려 주고 조정 의견을 받는다.

## 프로젝트 개요
- 톱뷰 생존 로그라이크. **게임이 두 벌이다**:
  - 웹판: 단일 HTML 파일 `afterglow_protocol.html`(HTML/CSS/JS 캔버스, 외부 이미지 없음, 모든 그림은 코드 안의 도트 데이터). 배경 음악 2곡은 `<audio id="bgmA"/"bgmB">`에 base64 WAV로 들어 있어 파일이 약 4MB다. 큰 파일이므로 통째로 읽지 말고 검색해서 필요한 부분만 본다.
  - 앱판: `android/` Kotlin 네이티브 게임(`com.afterglow.protocol`). Game.kt(로직) Render.kt(그리기) Ui.kt(메뉴·스킬트리) Gfx.kt(캔버스 래퍼) Data.kt(데이터·저장) Audio.kt(음악·효과음) Post.kt(심층·과부하 등 생존 이후 콘텐츠) Caps.kt(보급 캡슐) Debug.kt(개발용 자동 시험) MainActivity.kt.
- **게임 동작을 고치면 웹판과 앱판을 둘 다 고친다.** 같은 이름의 함수·수치를 맞춘다.
- 데이터(무기·스킬트리 노드·유물·도트 그림 `SPR`·`MON`·`ELD`·`BSP`·`HBP`·`WP` 등)는 `tools/export_game_data.js`가 HTML에서 뽑아 `android/app/src/main/assets/gamedata.json`으로 만든다(`tools/build_app.js`가 호출, gitignore 대상). 새 데이터 상수를 앱에서 쓰려면 export_game_data.js의 목록에 추가하고 Data.kt에서 읽는다.
- 도트 이펙트: `tools/bake_pfx.mjs <pixelfx 폴더>`가 [pixelfx](https://github.com/patch-gg/pixelfx)(MIT) 효과를 게임 색감으로 미리 그려 HTML의 `// PFX-DATA-BEGIN`~`END` 사이 `PFX`(프레임 시트 PNG base64·크기·원점·fps)를 다시 쓴다(`--preview <폴더>`로 확인용 PNG). 효과 목록·색은 그 파일의 `FX`. 라이선스 `licenses/pixelfx-LICENSE.txt`. pixelfx 코드는 저장소에 넣지 않고 굽기(bake)할 때만 `git clone`해서 쓴다.
- 앱 음악: `android/app/src/main/res/raw/bgm_game.wav`, `bgm_boss.wav`. 음악 생성기 `tools/make_music.py`(numpy, `python tools/make_music.py <출력폴더> 0.22` → 웹용 22kHz, 앱용 44kHz).

## 작업 규칙
- 새 게임을 만들지 말고 기존 파일을 수정한다. 웹판은 단일 HTML로 유지한다.
- 기존 저장 데이터(웹 localStorage, 앱 SharedPreferences)가 깨지지 않게 한다. 스킬트리 노드 id·효과·비용은 유지한다.
- 수정 후 항상 세 테스트를 돌린다(웹판만 검사, Node.js만 있으면 됨):
  - `node tests/regression.js`
  - `node tests/invest_relic.js`
  - `node tests/postgame.js`
  (HTML 안의 `<script>`를 꺼내 Node vm에서 가짜 캔버스로 실행한다.) BOSS(P1) quality 시험은 패턴이 무작위라 약 3% 확률로 우연히 실패한다 → 다시 돌려 본다.
- Kotlin 파일은 대부분 CRLF 줄바꿈이다. `sed -i`로 고치면 줄바꿈이 바뀔 수 있으니 Edit 도구나 줄바꿈을 보존하는 스크립트로 고친다.
- 웹판 HTML을 스크립트로 고칠 때도 원래 줄바꿈을 유지한다.

## 웹 Claude Code에서 작업할 때
- 웹 환경에는 안드로이드 에뮬레이터가 없다. 앱판(Kotlin)이 컴파일되는지는 **풀 리퀘스트를 만들면 GitHub Actions가 자동으로 확인**한다(테스트 3종 + APK 빌드, 이때는 공개 릴리스를 만들지 않음). PR의 검사 결과(체크)가 초록색인지 확인하고 결과를 요청자에게 알려 준다.
- 작업은 브랜치에서 하고 PR을 만든다. **main에 병합되면** GitHub Actions가 앱 릴리스(`v1.0.N`, afterglow-protocol.apk)와 웹사이트(GitHub Pages) 게시를 자동으로 한다. 병합은 요청자가 하거나, 요청자가 맡기면 한다.
- 커밋 메시지는 한국어로, 무엇을 바꿨는지 쉽게 적는다.
- 작업을 끝내면 이 파일의 "최근 상태"에 바뀐 점(함수 이름·수치)을 짧게 덧붙인다.

## 주소
- GitHub: https://github.com/max9ksj-dotcom/afterglow-protocol
- 웹사이트: https://max9ksj-dotcom.github.io/afterglow-protocol/
- 앱 다운로드: https://github.com/max9ksj-dotcom/afterglow-protocol/releases/latest/download/afterglow-protocol.apk

## 게임 구조 요약
- 무기 여러 종 + 레벨업 선택, 5레벨 무기 2개 합체(28종, 3단 합체 없음). 무기 그림 `WSH`.
- 몬스터 7종(기생충 처음부터, 지렁이 1분, 분열체 2분, 돌격수 4분, 폭탄귀 5분30초, 독침 사수 7분, 갑각 거신 8분) + 엘리트 7종(`ELD`, `eliteAI`, 처치 시 유물 3택1).
- 게임 시간 5분 시작(스킬트리로 연장), 보스 9분 등장. 보스 처치 시 2페이지(버그 컨셉 글리치, 공중 무적 보스 ERROR.exe, 3분 버티기) → 3페이지(캐릭터 하나로 변한 라이벌 ERROR_CLONE). 3페이지 클리어 후 심층(PAGE 4, 층당 45초, 변이 8종, 5층마다 수호자, 10층마다 거울 층).
- 스킬트리 371노드/736연결, 영구 능력치 투자 `UPS` 10종, 유물 15종(5종 영구), 각성 8종, 도전 과제 25개, 과부하 0~10등급, 보스 러시, 기록실.
- 증강(PD): 합체 무기는 합체 전 무기 둘 중 하나라도 해당되는 증강 효과를 받는다(`WD[k].req`). rld/dur/prj/rng 최대 5레벨.
- 보급 캡슐(`capDrop` 등, 앱 Caps.kt): 수리/자석/정화.
- 앱 개발용 빌드는 `am start ... --es jump soak|boss|glitch|p2|p3|lv|fitelite|fitcap|...`로 특정 장면을 띄운다(PC에서만).

## 최근 상태 (2026-11-14 기준, v1.0.18)
- 기본 몬스터 도트 `MON`(왼쪽 절반 줄 r, 전용 색 p, 걷기 frB 인자 a). 갑각 거신 18칸 배율 2(엘리트 거신 +2). 지렁이 `WPG`/`WPC` 14×5.
- 시간 난이도: `tmf` 1페이지 t/30×(1+t/600)(상한 45), 심층 14+층×2.5+층²×0.1+`ftR()`×(4+층×0.3). `dmgMul`·`eSp`·`eHp`에 시간/층 상승 포함(2·3페이지 제외). 수치는 의견 대기.
- 배경 음악은 Claude가 직접 작곡·합성(게임 A단조 120BPM, 보스 E단조 150BPM, 각 32초 반복).
- 공격 속도: `stat().iv`를 빼기 대신 속도 합산으로 계산 `1/(1+.05×acc+tb('iv')+relX.iv)`(풀 스킬트리에서 음수가 되어 공속 표시가 깨지던 문제 수정). 궤도형 무기 타격 간격 `OB().iv`도 공격 속도를 받음(최소 0.15초).
- 웹판 3페이지 라이벌 캐릭터 id를 `S.rid`에 저장(전에는 잔광 회수 대기시간 `S.rc`와 겹쳐서 라이벌이 항상 첫 캐릭터, 3페이지·심층에서 잔광 회수 증강이 안 됐음). 앱은 원래 `S.rivalId`로 분리돼 있었음.
- 줌(2026-11-16): 게임 화면 오른쪽 가장자리 줌 막대를 끌어 `ZM`(0.6~1.5, 기본 1)을 바꾼다. 웹 `zmBar/zmHit/zmSet/drawZoom`(PC는 마우스 휠), 앱 Render.kt의 같은 이름 함수 + MainActivity 터치(`pz`). 저장 키 `zm`. 넓게 볼 때(ZM<1)는 출현 거리·삭제 거리·`HW/HH`를 1/ZM로 넓힌다.
- 배속(2026-11-16): `spE()`가 실제 적용 배속(2페이지는 1 고정, 버튼 `spT`/`spLab`). 루프는 실제 흐른 시간(최대 0.1초)×배속을 0.034초 이하 조각으로 나눠 `upd`를 돌린다 → 게임 속 시간이 정확히 배속만큼 간다. 2배속 이상에서는 타격 멈춤(`S.hs`)이 시간을 늦추지 않는다.
- 신전·상자·책(2026-11-21, 요청자가 고른 "메가봉크 느낌" 두 가지): 처치 시 금화 `S.gd`(일반 1·엘리트 15·보스 50). 1페이지·심층에만(보스 러시 제외, `woOn`) 맵에 충전 신전 2개·보급 상자 2개(`S.wo`, `woUpd/drawWo/drawWoEdge`, 앱 Loot.kt). 신전: 반경 `SHR`70 안에 `SHT`4초 → 축복 3택1(`shrineUse`, `SHV`×등급), 사용 후 30초 뒤 재생성. 상자: 값 `chCost()`=12×1.4^연 횟수, 3택1(`chestOpen`, `opts(1)`=책 희귀 이상). 능력치 책 `BK` 9종(레벨업 선택지, 3칸 `BKS`, 각 10레벨 `BKX`, 등급 배율 `BKM` 1/1.5/2/3, 확률은 유물 `RG.w`+행운의 책). 효과 합계 `S.bkv`/`bv(k)`를 `stat()`·`gainXP`·수집 범위·금화에 더함. 선택 화면 `choose()`. 테스트 postgame.js LOOT/CHEST/SHRINE/BOOK.
- 신전·상자 도트(2026-11-21): `WOS`(sh 신전 16×23, ch/cho 닫힌·열린 상자 16×11, coin, arr 화살표, shi 작은 신전)+`WOP` 색, `wos(k,v)` 캐시(v: d 꺼짐, b 빛남, y 금색 화살표). export_game_data.js가 WOS/WOP를 내보내고 Data.kt가 읽음. 책 아이콘 `IC.b_*` 9종(ICP에 m 분홍·d 갈색 추가). 신전 충전은 점 24개 고리, 연 상자·다 쓴 신전은 `o.ot`초 동안 남아 사라짐. 금화는 HUD 첫 줄 오른쪽 `drawGold`.
- 몬스터·보스 도트 다시 그림(2026-11-21): 기본 몬스터 `MON` 6종을 16칸 폭(왼쪽 절반 8칸)으로, 엘리트 `ELD` 6종도 16칸 폭 + 전용 색 `q`(있으면 `mkS(r.map(MR),q)`로 그림, 앱 Eld.q). 걷기 인자 `a`도 새 줄 번호. 보스 `BS2`·`HB2`는 같은 날 모양까지 새로 그림(32×30 그대로, 걷기 인자 그대로): 잔광 거수는 휘어진 뿔·벌린 입 속 불꽃·가시 어깨·가슴 잔광 핵, ERROR.exe는 금 간 CRT 화면·성난 눈·지그재그 웃음·전선 팔과 플러그(`HBP.y` 금색 추가)·글리치 꼬리. 책 레벨 기록은 `S.bks`(2페이지 전환 `nextPage`의 `S.bk=0`과 겹쳐 책이 초기화되던 버그 수정, 앱도 `bks`).
- 후반 난이도 가파르게(2026-11-21): `tmf` 1페이지 t/30×(1+t/300)(상한 60, 9분≈50), `dmgMul` 1페이지 1+0.5×tmR(9분 2.6배), `eSp` 1페이지 1+min(0.5,0.15×tmR). 심층 `eHp` 1.32^층, `dmgMul` (1+0.12층+0.006층²), `eSp` 1+min(0.55,0.02층+0.1ftR). 1페이지 엘리트 간격 `S.elt`=max(50,70−t/27), 포위 웨이브 `S.rn`=max(12,24−t/45)초, 마릿수 min(12,8+t/120). 테스트 HARD CURVE.
- 보스 강화(2026-11-21): 1페이지 잔광 거수 체력 ×1.8(5000→9000, 9분 등장 블록에서), 분노 50%→60%(`bossAtk` 범위 기준도), 패턴 간격 4.2/3→3.4/2.4초, 새끼 소환 14초 5마리→10초 7마리, 몸통 충돌 22→30, 내려찍기 25→32. 패턴·소환·충돌은 같은 코드를 쓰는 심층 수호자에도 적용. 테스트 BOSS stronger.
- 레벨업 속도·구조물 보이기(2026-11-21): 필요 경험치 `xpNeed(lv)`=6+lv×4+round(0.5×max(0,lv−8)²)(전에는 6+lv×4, Lv30 약 2.9배), 경험치 보너스 상한 `xpB(b)`(b≤1 그대로, 넘으면 1+(b−1)/b, 최대 +200%) — 풀 강화 시 5분 Lv83→Lv45. 신전·상자 그림 1.5배(신전 48×69, 상자 48×33), 바닥 빛·빛기둥·맥동 고리, `WOP` 돌·나무 색을 밝게. 테스트 XP.
- 추가 구조물(2026-11-21, `woSpawnX/woX/drawWoX`, 앱 Loot.kt 같은 이름): 회복 샘 f(반경 `FNR`50·`FNT`1.5초, 체력 가득이면 충전 안 됨 → 최대 체력 `FNH`40% 회복, 45초 뒤 재생성 `S.wft`), 도전 비석 b(반경 `OBR`40·`OBT`1초 → `elSpawn()` 엘리트 1 + 기생충 10 포위 + 금화 `OBG`30, 60초 뒤 `S.wbt`), 금화 항아리 p(4개 무더기, 맵에 3개 미만이면 새 무더기, 닿으면 금화 3~8). 엘리트 소환은 `elSpawn(x,y)` 함수로 분리(시간 엘리트도 사용). 도트 `WOS.f/ob/pot`, `WOP`에 e/E 초록·r/R 빨강, `wos` 변형 g/r 화살표. 테스트 STRUCTURES.
- 레벨업 카드 등급(2026-11-28, 사용자 요청): 무기 강화·능력·증강 카드에 일반/희귀/영웅/전설(`RG`, 배율 `BKM` 1/1.5/2/3, 새 무기·합체·책은 제외 — 책은 예전 `rar` 그대로). 확률 `lvGW()`/`lvG(mn)`(앱 Loot.kt): 행운 단계 s=floor(`bv('lk')`/0.15) → 일반 80−5s, 희귀 20+5s(s=6에서 50, 이후 −2씩), 영웅 s≥3부터 2(s−2), 전설 s≥6부터 s−5 (가중치, 합으로 나눔). 덤은 레벨과 따로 저장: 능력 `S.pq[k]`(+배율−1), 무기 `w.q`(피해 식 `w.l−1+w.q`). `pl(k)`=레벨+덤(관통·연쇄·회수는 내림), 레벨 확인은 웹 `plv(k)`/앱 `S.ps`. 설명 숫자는 `gTx`로 배율만큼 바꿔 보여 줌. 앱 `wa()`는 Double. 테스트 GRADE.
- pixelfx 도트 이펙트(2026-11-28, 사용자 요청 "전체 임팩트를 pixelfx로"): 그림 효과 15종 `PFX`(hit/hit2 타격, crit 치명, zap 코일, boom 범위 폭발(aoe 반경 50 이상, 160 이상은 2배), plasma 엘리트·보스 처치, emp 정화 캡슐, heal 수리 캡슐·회복 샘, collect 상자·신전·자석·레벨업, k_red/brown/green/purple/steel/slate 처치 연기 `PFK`), 재생 `pfx(k,x,y,sc,fl)`/`pfxUpd`/`drawPfx`(최대 `PXC`70개, 같은 적 타격 효과는 0.12초 간격 `e.pft`), 앱 Pfx.kt 같은 이름. 나머지 선·원 이펙트는 `pRing/pDisc/pLine/pArc`(2px 격자 `PXS`, 초당 15장 `fstep`, 단계 투명도 `pa`), 입자도 2px 격자. 숫자 피해는 도트 글꼴 `pText`(pixelfx mini 3×5 `PXF`, 일반 2배·치명 3배 금색), 한글 글씨는 그대로. 앱 Gfx에 `rect()` 추가. 테스트 PIXELFX.
- 칼날 베기 pixelfx(2026-11-28): `tools/pfx/slash_arc.mjs`(pixelfx sword-slash 초승달을 위에서 본 부채꼴로, MIT)를 16방향으로 구워 `PFX.slash`(금빛, 따뜻한 색 무기)·`slash_c`(하늘색, 차가운 색·흰색). 굽기 도구에 `file`(직접 만든 효과)·`dirs`(방향 수) 추가, 시트는 방향×프레임(`dirs` 필드). `slash()`·칼날 `cone()`이 `pSlash(a,r,ha,l,c)` 사용(크기 r/56배, 방향 a를 16등분, 플레이어 따라감 `fp`), 이펙트를 끈 경우만 옛 부채꼴 'a'. 앱 `fxA`→`pSlash`. `pfx(k,x,y,sc,fl,dk,fp)`. 시험 가끔 실패 수정: BOOK 높은 등급 수 기준 500→440(평균 540·표준편차 20), PIXELFX 타격 검사에 치명타 허용. 테스트 SLASH.
- 무기 pixelfx(2026-11-28): 펄스 탄 `shot`(plasma-shot 16방향 반복, `S.pr` 그리기), 궤도 조각 `shard_y/g/c/v`(crystal-shard, 무기 색 계열 `pHue`: y 따뜻한·g 초록·c 차가운·v 보라, 머리만 그림+도트 꼬리), 서리 `snow`(snowflake-burst, `pSnow(e)` 같은 적 0.35초 간격 `e.pfs`), 중력 `implo`(implosion, `aoe` 색이 보라 계열이면 boom 대신), 중력장 'gw' `hole`(black-hole 반복). 공용 `pfxDraw(k,x,y,sc,fl,dk,t,lp)`(항상 보통 합성), `pDir(a)` 16방향. 그림 중심 보정: shard +26, snow +51, hole +76×배율. 앱 Pfx.kt 같은 이름. 레일·코일·지뢰는 기존(도트 광선·번개+zap·boom). 테스트 WEAPON FX.
- 레일·지뢰 pixelfx(2026-11-28): 레일 `beam()`이 `pBeam(x,y,a,len,w,c)` → arcane-beam `beam_v/c/y`(색 계열)를 광선 시작점(원점 +`BMX`15, `BMY`−24)에 두고 정확한 각도로 돌려 길이 len/`BML`168배, 굵기 w/7배(`S.px` 항목에 `rot`·`lx`, 그리기 `pfxBeam`), 이펙트를 끈 경우만 옛 선. 지뢰 `S.mn`은 grenade 심지 장면 `mine`(1.5~1.6초, 반복, `keep`로 끝 흐림 안 함)을 2배로 (−71, +21) 옮겨 그림, 설치 완료면 범위 도트 고리. `mBoom`은 grenade 폭발 `mboom`(1.6~2.6초), `S.npf`로 `aoe`의 boom을 막음. 굽기 옵션 `keep` 추가. 테스트 RAIL & MINE FX.
- 보스 공격 pixelfx(2026-11-28, 사용자 요청): 보스·엘리트·라이벌·ERROR.exe가 쓰는 공용 공격 함수를 바꿈. 적 탄환 `hb`→톱니 원반 `bshot`(energy-disc, 꼬리는 굽기 옵션 `clip`으로 잘라 내고 도트 꼬리 3칸을 그림, 탄마다 위상 `q.ph`, 그리기 `drawEp`; 독침 사수 침은 `m` 표시로 옛 분홍 구슬), 라이벌 궤도 조각 `S.os`도 `bshot`. 범위 공격 `harea` 터짐 `pBlast(x,y,r,c)`→mana-burst `mana_r/y/c/v`(색 계열 `eHue`: r 주황빨강·y 노랑·c 차가운·흰색·v 보라, 크기 r/50배, 중심 +32×배율). 경고 광선 `hbeam`→`pBeam(...,en)` 빨강 `beam_r`(보라·하늘색은 beam_v·beam_c). 내려찍기 `bossAtk`·분노 `bossRage`→어둠 폭발 `pSlam(x,y,sc)` `bslam`(2배·3배, 중심 +55×배율, 0.6초), 최후의 발악은 plasma 2배, 잔광 방출 고리 `bRing`에 mana_r, 플레이어 피격 `hurtP`→`phit`(빨간 hit-spark 2배). 경고 표시(원·선)는 그대로. `pfx()`가 true/false를 돌려줌. 이펙트를 끈 경우만 옛 그림. 테스트 BOSS FX.
- 그림 전체 교체 1단계 캐릭터(2026-12-05, 사용자 요청 "pixelfx 도트 생성 방식으로 게임 전체를 갈아엎자", 방식은 "그림을 코드로 새로 그림", 단계별 PR: 1 캐릭터 → 2 몬스터·엘리트·보스 → 3 맵 바닥·배경 → 4 구조물·아이템·아이콘·UI → 5 나머지): 그림 생성 도구 `tools/art/lib.mjs`(타원체·캡슐 조각, 왼쪽 위 빛, 5단계 색 `ramp5`, 잉크 외곽선·안쪽 선·잔광 테두리, 빛 버퍼)와 `tools/art/hero.mjs`(우주복 꼬마, 빛나는 목도리, 머리 장식 ant/bolt/crown/horns, 전체 배율 `SC`1.25)를 굽기 도구가 `file`로 불러 `PFX.pc_<id>_i`(서 있기 0.8초)·`pc_<id>_w`(걷기 0.6초)를 만든다(`HEROES` 표, 색은 CHR.pal과 같음, 굽기 옵션 `colors` 색 수 48). 그리기 `sprOk/pfxWhite/pfxHalo/sprDraw`(1px 격자, 발이 원점, `pfxHalo`는 바깥 1px 흰 테두리만 — 예전처럼 흰 그림을 겹치면 깜빡일 때 몸이 희뿌옇게 보였음), 플레이어는 발을 py+16에, 무기 `drawHeld(px,py+4)`. 앱 Pfx.kt 같은 이름 + Render.kt. 시트를 못 읽으면 옛 `HSC`. 라이벌·거울 층 복제(`rivalES`·`deepBoss`)는 아직 옛 `HSC`(2단계에서). 테스트 HERO ART.
- 그림 전체 교체 2단계 몬스터·엘리트·보스(2026-12-05): `tools/art/mon.mjs`(kind crawl/charge/split/mini/spit/bomb/tank/worm/beast/error, el 엘리트 장식, 오른쪽을 보는 옆모습, 발밑이 원점, ERROR.exe만 정면·모니터가 원점 위 반지름 자리)를 굽기 도구 `MONS`가 `PFX.m_<종류>`(일반)·`e_<종류>`(엘리트)·`b_beast`·`b_error`로 굽는다(색표 `MONP`/`ELQ`/`BSP`/`HBP`는 게임 MON.p/ELD.q/BSP/HBP와 같음, 일반 0.6초·거신·지렁이 0.8초·보스 1초 반복). lib.mjs에 상자 조각 `t:'b'`·`scale`·`bbox` 추가. 게임: `ESH`(그림 이름 → [시트, 기준 배율], e.sc/기준 배율로 그림, 엘리트 지렁이 `E_bat`), `shOf`(보통·흰색판·얼음색 묶음), `eLook(e)`, `eFace(e)`(플레이어 쪽을 봄, 6px 여유, `e.fd`), `shDraw(D,im,m,fl,t,gl)`(gl 글리치 조각), `shCenter`(컷신). 3페이지 라이벌·거울 층은 `rvSheet(id)`(캐릭터 걷기 시트를 칸마다 `cloneSpr`, 2배). 보스 쓰러짐·3페이지 제목 컷신도 새 그림. 앱 Pfx.kt 같은 이름(`Sh`/`ShD`) + Render.kt, En에 `fd`. 시트를 못 읽으면 옛 `ES`. 테스트 MONSTER ART.
- 그림 전체 교체 3단계 맵 바닥(2026-12-05): `tools/art/floor.mjs`가 32×32 바닥 타일 48칸(칸 = 종류×8 + 변형, 종류 0 맨바닥·1 금·2 회로(주황/하늘)·3 수정(하늘/보라)·4 돌·5 판(환기구·해치·주의 줄무늬·바닥 등·배수구·덧댄 판·배관 덮개·화살표))을 `PFX.floor`로, 회로·수정의 빛 번짐 16칸을 `PFX.floor_g`로 굽는다(1px 격자, 빛은 왼쪽 위). 게임 `bgChunk`: 새 비율 맨바닥 77·금 10·판 6·회로 4·돌 2·수정 1%, 변형 `(h>>8)&7`, 시트에서 1:1로 그림 + `floorSeams`(2×2칸 묶음마다 판 나누기 `SLB`/`SLW`/`slabs` 6가지, 판마다 옅은 밝기 차이, 왼쪽·위 잉크 선 `#080a17`·밝은 턱 `#20284d`·오른쪽·아래 그림자 `#10152c`). `drawBG` 빛 번짐은 floor_g를 더하기로 투명도 .42±.2 맥동. 시트를 못 읽으면 옛 `mkTile`/`TL`(덩어리 `c.nw`로 다시 그림). 앱 Render.kt 같은 이름. 테스트 FLOOR ART.
- 그림 전체 교체 4단계 구조물·아이템·아이콘·UI(2026-12-05): `tools/art/obj.mjs`(kind shrine/crystal/chest/chesto/fount/obel/pot/coin/gem/cap, 배율 `o.sc`)를 굽기 도구 `OBJ`가 `PFX.o_shrine`·`o_crystal`(돌며 반짝이는 수정, 신전 위에 따로 그림)·`o_chest`·`o_chesto`·`o_fount`·`o_obel`·`o_pot`·`o_coin`, 보석 `g_<종류>`(GS 9종, 모양 di/or/dr/sq/st/cr), 캡슐 `cap_h/m/b`로 굽는다. `tools/art/icon.mjs`는 게임 `IC`(10×10)를 Scale2x로 20×20으로 키우고 색 덩어리 높이로 명암(5단계)·잉크 외곽선 → `PFX.icons`(칸 하나 = 아이콘 하나, 순서는 `k` 필드 쉼표 목록, 굽기 도구가 HTML의 ICP/IC를 읽음). 게임: `sprAt(k,x,y,t,src)`(원점 기준 1px 그대로), `pfxDim(k)`(다 쓴 신전·샘·비석 어둡게, `PFD`), `objOk()`(o_* 8개가 다 있어야 새 그림, 아니면 옛 `WOS`), 보석·캡슐은 시트가 있으면 새 그림. 아이콘 `ric(k)`는 icons 시트에서 20×20(`icIdx`, `RIN`), `icDefs()`는 SVG `<image id="icsh">` + 칸 자르기 symbol(viewBox 0 0 20 20). UI: `pxPanel(x,y,w,h,bg,bd)`(1px 테두리·모서리 깎기·안쪽 밝은 턱·그늘)·`pxBar(x,y,w,h,r,col,bg,tr,trc)`(잉크 테두리·홈·위 밝게·끝 머리·6px 눈금·흔적)로 HUD 판·체력/경험치 막대·무기/유물 칸·보스 막대·2페이지/심층 시간 막대·라이벌 막대, `menuBG`는 바닥 시트가 있으면 `bgChunk`를 천천히 흘림(어둡게 .35). CSS 버튼·카드 모서리 0 + 안쪽 턱 + 2px 잉크 그림자. 앱: Pfx.kt `sprAt/pfxDim/objOk/icSheet`(PfxD에 `k`), Render.kt `ric`·`pxPanel/pxBar`·보석·menuBG, Loot.kt·Caps.kt, Ui.kt/MainActivity 모서리 0. 테스트 OBJECT ART.
- 그림 전체 교체 5단계 무기·나머지(2026-12-12): `tools/art/weapon.mjs`(모양 pulse/blade/rail/grav/orbit/arc/frost/mine + 합체 fz_slash/fz_core/fz_storm/fz_rail/fz_blade, 장비 합체 gf_*는 `WD[k].gd` 모양에 무기 색)를 굽기 도구 `WPN`이 HTML의 `WD`·`WSH` 색을 읽어 `PFX.weapons` 한 장으로 굽는다(칸 0..N−1 큰 그림 2배, N..2N−1 작은 그림 1배 = 등에 멘 무기, 순서 `k`, 무기마다 칸 경계 상자 `b` — 굽기 옵션 `bb`). 게임: `wpIdx(k)`, `wspNew(k,sm)`(칸을 잘라 캔버스로, `nw`·손잡이 위치 `gx/gy`), `wsp(k)`(손에 든 무기·HUD·카드·아이콘, 시트를 못 읽으면 옛 `WSH` 그림), `wspS(k)`(등). `drawHeld`는 새 그림이면 배율 1·손잡이 기준, 라이벌은 2배. HUD 무기 칸 폭 48(옛 40), 시트가 늦게 읽히면 메뉴를 다시 그림. `shd()`가 3자리 색(#a8f)도 처리(전에는 장비 합체 무기 어두운 색이 NaN). 독침 사수 탄은 독 덩어리 `PFX.o_spit`(obj.mjs kind spit, `drawEp`, 시트가 없으면 옛 `epSpr`). 앱: Pfx.kt `WpS`/`wspNew`(PfxD에 `b`), Render.kt 같은 이름. 테스트 WEAPON ART.
- 그림 전체 각지게(2026-12-12, 사용자 요청 "조금 각지게, 전체적으로" → 비교 사진 3단계 중 "많이 각지게"): `tools/art/lib.mjs`에 각진 정도 `A`(`core.ang`, 굽기 도구 `ANG`=1, `--ang`로 바꿔 볼 수 있음). 타원·캡슐 둘레를 팔각형 거리 `dist`로, 명암 법선을 평평한 면 `facet`(방위 8방향 × 기울기 3단: 0.4·0.76 경계)으로, 상자 둥근 모서리는 깎은 모서리로. 반짝임 점은 둥근 법선으로 계산해 작은 점 그대로. 캐릭터·몬스터·보스·구조물·무기 시트를 다시 구움(앱은 같은 PFX를 쓰므로 코드 변경 없음). 바닥 타일·아이콘·이펙트는 그대로.
- 그림 일부 되돌림(2026-12-19, 사용자 요청 "모션·무기·건축물 말고는 전으로 롤백" → 모션은 타격·폭발 이펙트, 아이템·아이콘·화면 UI는 지금 그대로, 무기·건축물은 각진 모양 그대로): 굽기 도구 `NEWART = false`로 캐릭터 `pc_*`·몬스터·엘리트·보스 `m_/e_/b_*`·바닥 `floor/floor_g` 시트를 굽지 않음 → 게임은 원래 있던 대체 경로로 옛 도트(`HSC`·`ES`·`TL`)를 그림(몬스터가 플레이어 쪽을 보는 `eFace`도 새 그림에서만이라 예전처럼). 무기 `weapons`·구조물 `o_*`·보석 `g_*`·캡슐 `cap_*`·아이콘 `icons`·이펙트는 그대로. 코드와 그림 도구(hero/mon/floor.mjs)는 남겨 두어 `NEWART = true`로 다시 구우면 새 그림이 돌아옴. 앱은 같은 PFX를 써서 코드 변경 없음. 테스트 HERO/MONSTER/FLOOR ART 3개 → ART ROLLBACK 1개.
- 무기·건축물 2px 도트(2026-12-19, 사용자 요청 "2px로 맞추기" — 되돌린 옛 캐릭터·몬스터·바닥은 도트 1칸이 2px인데 남긴 새 무기·구조물만 1px이라 섞여 보였음): 굽기 도구에 `px`(도트 1칸 크기) 옵션 — 절반 크기로 그린 뒤 칸마다 2×2로 키우고 원점·칸 상자 `b`도 2배, 반투명 점무늬(`quantize`의 BAYER)도 2px 칸 단위. 구조물은 `objFx2(kind,per,max,sc)`(배율 sc/2, px 2, 색 24) — 신전 40×60·수정 20×24·상자 48×32·열린 상자 48×38·샘 52×38·비석 32×64·항아리 24×26·독 덩어리 24×24. 금화 `o_coin`은 HUD·화면 끝 표시에 쓰여 1px 그대로, 보석·캡슐·아이콘·이펙트도 그대로. 무기 `weapons`는 `scs:[0.75,0.55]`(손에 든·등에 멘 그림 배율, weapon.mjs `o.scs`)·`px:2`, 배율이 1보다 작으면 조각 굵기 최소 0.6칸(얇은 칼·지뢰가 사라지지 않게) → 손에 든 무기 길이 최대 34px(전 36~41px, 캐릭터 32px). 게임·앱 코드는 그대로(시트 크기·원점만 바뀜, HUD 무기 칸 폭 48 그대로). 테스트 PIXEL 2X(PNG를 풀어 모든 2×2 칸이 한 색인지 확인).
- 의견 대기 중인 수치: 투자 비용, 영구 유물 선정, 궤도 무기 4초/2.5초, 심층·과부하 배율, 증강 수치, 보급 캡슐, 엘리트 패턴, 시간 난이도, 금화·상자 값·신전·책 수치, 레벨업 등급 배율·영웅/전설 시작 행운.
