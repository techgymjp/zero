// 史実タイムライン: 1941年12月7日（ハワイ時間）の攻撃の流れを地図上で再生する
// 3D とは独立した 2D 表示。時刻は分（ハワイ時間 0:00 からの経過）。日本時間 = ハワイ時間 + 19時間30分
import { LANG } from './i18n.js';
import { OAHU_LL, LON0, LAT0, MX, MZ } from './world/geo.js';
import { OSM_WATER, OSM_BOUNDS } from './world/harbor-osm.js';

const T0 = 5 * 60 + 30, T1 = 14 * 60;          // 05:30〜14:00
const hm = (h, m) => h * 60 + m;
const L = (ja, en) => ({ ja, en });
const tx = (o) => (LANG === 'en' ? o.en : o.ja);

// ---- 地名 ----
const P = {
  kahuku: [-157.99, 21.72], kaena: [-158.28, 21.575], rendez: [-158.55, 21.72],
  pearl: [-157.955, 21.366], row: [-157.950, 21.364], ford: [-157.962, 21.362], hickam: [-157.948, 21.335],
  wheeler: [-158.040, 21.482], ewa: [-158.050, 21.322], kaneohe: [-157.770, 21.448], bellows: [-157.712, 21.362],
  haleiwa: [-158.110, 21.580], opana: [-158.000, 21.687], barbers: [-158.11, 21.300], hospital: [-157.966, 21.349],
  entrance: [-157.972, 21.300], dd1: [-157.948, 21.355],
};
const PLACES = [
  [P.pearl, L('真珠湾', 'Pearl Harbor'), 1], [P.hickam, L('ヒッカム', 'Hickam'), 2], [P.wheeler, L('ホイラー', 'Wheeler'), 1],
  [P.ewa, L('エワ', 'Ewa'), 2], [P.kaneohe, L('カネオヘ', 'Kaneohe'), 1], [P.bellows, L('ベローズ', 'Bellows'), 2],
  [P.haleiwa, L('ハレイワ', 'Haleiwa'), 2], [P.opana, L('オパナ・レーダー', 'Opana radar'), 2],
  [P.kahuku, L('カフク岬', 'Kahuku Pt'), 1], [P.kaena, L('カエナ岬', 'Kaena Pt'), 2], [P.barbers, L('バーバーズ岬', 'Barbers Pt'), 2],
];

// 機動部隊の位置（オアフ島の北 約230浬。攻撃中はやや南下し、13:30頃 北西へ反転）
function fleetPos(t) {
  const k = [[T0, -158.0, 25.25], [hm(7, 30), -158.0, 25.0], [hm(13, 30), -158.05, 24.65], [T1 + 60, -158.6, 25.4]];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) {
    const a = k[i - 1], b = k[i], f = Math.max(0, (t - a[0]) / (b[0] - a[0]));
    return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }
  return [k[k.length - 1][1], k[k.length - 1][2]];
}

// ---- 編隊の航跡 [時刻, 地点 | 'F'(機動部隊)] ----
const JP = '#ffd24a', JP2 = '#ff9b4a', US = '#8cc8ff';
const TRACKS = [
  { id: 'recon', c: '#e6e6e6', n: L('偵察機（利根・筑摩）', 'Recon floatplanes'), k: [[hm(5, 30), 'F'], [hm(7, 38), P.pearl], [hm(7, 50), [-158.3, 21.5]]] },
  { id: 'w1', c: JP, n: L('第一次攻撃隊 183機', '1st wave · 183'), k: [[hm(6, 20), 'F'], [hm(7, 40), P.kahuku]], orbit: [hm(6, 0), hm(6, 20), 183] },
  { id: 'w1db1', c: JP, n: L('急降下爆撃隊（翔鶴）26', 'Dive bombers (Shokaku) 26'), k: [[hm(7, 40), P.kahuku], [hm(7, 50), [-158.03, 21.47]], [hm(7, 55), P.ford], [hm(8, 0), P.hickam], [hm(8, 25), [-157.96, 21.33]]] },
  { id: 'w1db2', c: JP, n: L('急降下爆撃隊（瑞鶴）25', 'Dive bombers (Zuikaku) 25'), k: [[hm(7, 40), P.kahuku], [hm(7, 51), P.wheeler], [hm(8, 20), [-158.06, 21.47]]] },
  { id: 'w1tb', c: JP, n: L('雷撃隊 40（村田）', 'Torpedo bombers 40 (Murata)'), k: [[hm(7, 40), P.kahuku], [hm(7, 48), [-158.07, 21.50]], [hm(7, 52), [-158.02, 21.32]], [hm(7, 55), [-157.93, 21.33]], [hm(7, 57), P.row], [hm(8, 8), [-158.0, 21.29]]] },
  { id: 'w1hb', c: JP, n: L('水平爆撃隊 49（淵田）', 'Level bombers 49 (Fuchida)'), k: [[hm(7, 40), P.kahuku], [hm(7, 55), [-158.25, 21.45]], [hm(8, 0), P.barbers], [hm(8, 5), P.row], [hm(8, 15), [-157.92, 21.39]], [hm(8, 25), [-157.99, 21.37]]] },
  { id: 'w1fk', c: JP2, n: L('制空隊（翔鶴・瑞鶴）11', 'Fighters (Shokaku, Zuikaku) 11'), k: [[hm(7, 40), P.kahuku], [hm(7, 48), P.kaneohe], [hm(8, 15), [-157.79, 21.46]]] },
  { id: 'w1fa', c: JP2, n: L('制空隊（赤城ほか・板谷）32', 'Fighters (Akagi etc., Itaya) 32'), k: [[hm(7, 40), P.kahuku], [hm(7, 52), P.wheeler], [hm(7, 56), P.ewa], [hm(8, 5), P.hickam], [hm(8, 25), [-158.0, 21.33]]] },
  { id: 'w1r', c: JP, n: L('第一次攻撃隊 帰投', '1st wave returning'), k: [[hm(8, 30), [-158.0, 21.38]], [hm(8, 55), P.rendez], [hm(10, 20), 'F']] },
  { id: 'w2', c: JP, n: L('第二次攻撃隊 167機', '2nd wave · 167'), k: [[hm(7, 45), 'F'], [hm(8, 40), P.kahuku]], orbit: [hm(7, 15), hm(7, 45), 167] },
  { id: 'w2hb', c: JP, n: L('水平爆撃隊 54（嶋崎）', 'Level bombers 54 (Shimazaki)'), k: [[hm(8, 40), P.kahuku], [hm(8, 48), [-157.86, 21.57]], [hm(8, 55), P.kaneohe], [hm(9, 1), P.hickam], [hm(9, 5), P.ford], [hm(9, 30), [-157.99, 21.36]]] },
  { id: 'w2db', c: JP, n: L('急降下爆撃隊 78（江草）', 'Dive bombers 78 (Egusa)'), k: [[hm(8, 40), P.kahuku], [hm(8, 47), [-157.88, 21.60]], [hm(8, 53), [-157.85, 21.42]], [hm(8, 58), P.row], [hm(9, 10), P.dd1], [hm(9, 35), [-157.97, 21.35]]] },
  { id: 'w2f', c: JP2, n: L('制空隊 35（進藤）', 'Fighters 35 (Shindo)'), k: [[hm(8, 40), P.kahuku], [hm(8, 52), P.kaneohe], [hm(8, 58), P.bellows], [hm(9, 10), P.hickam], [hm(9, 40), P.wheeler]] },
  { id: 'w2r', c: JP, n: L('第二次攻撃隊 帰投', '2nd wave returning'), k: [[hm(9, 45), [-158.0, 21.4]], [hm(10, 5), P.rendez], [hm(11, 40), 'F']] },
  { id: 'fuchida', c: '#ff5a5a', n: L('総指揮官機（淵田）', 'Strike leader (Fuchida)'), k: [[hm(8, 25), [-157.99, 21.37]], [hm(9, 55), [-157.97, 21.37]], [hm(10, 15), P.rendez], [hm(12, 10), 'F']], loiter: [hm(8, 25), hm(9, 55)] },
  { id: 'b17', c: US, us: 1, n: L('B-17 12機（本土から）', 'B-17s ×12 (from mainland)'), k: [[hm(7, 20), [-157.1, 22.15]], [hm(8, 0), P.hickam], [hm(8, 15), [-157.95, 21.33]]] },
  { id: 'sbd', c: US, us: 1, n: L('SBD（空母エンタープライズ）', 'SBDs (USS Enterprise)'), k: [[hm(7, 40), [-158.85, 21.40]], [hm(8, 20), P.ford], [hm(8, 30), P.ford]] },
  { id: 'p40', c: US, us: 1, n: L('P-40（ウェルチ、テイラー）', 'P-40s (Welch, Taylor)'), k: [[hm(8, 20), P.haleiwa], [hm(8, 35), P.ewa], [hm(9, 0), [-158.1, 21.45]], [hm(9, 20), P.haleiwa]] },
  { id: 'ward', c: US, us: 1, ship: 1, n: L('駆逐艦ワード', 'USS Ward'), k: [[hm(6, 30), [-157.99, 21.27]], [hm(7, 30), [-157.96, 21.27]]] },
  { id: 'nevada', c: US, us: 1, ship: 1, n: L('戦艦ネバダ', 'USS Nevada'), k: [[hm(8, 40), [-157.951, 21.367]], [hm(9, 10), P.hospital], [T1, P.hospital]] },
];

// 爆発・火災 [時刻, 地点, 大きさ, 炎上し続けるか]
const BURSTS = [
  [hm(6, 45), [-157.975, 21.28], 0.5, 0], [hm(7, 48), P.kaneohe, 1, 1], [hm(7, 51), P.wheeler, 1, 1], [hm(7, 55), P.ford, 1, 1],
  [hm(7, 56), P.hickam, 1, 1], [hm(7, 56), P.ewa, 0.8, 1], [hm(7, 57), P.row, 1.2, 1], [hm(8, 6), [-157.952, 21.366], 1.0, 1],
  [hm(8, 10), [-157.950, 21.365], 2.2, 1], [hm(8, 55), P.kaneohe, 1, 1], [hm(8, 58), P.bellows, 0.7, 1], [hm(9, 1), P.hickam, 1, 1],
  [hm(9, 0), P.dd1, 1, 1], [hm(9, 5), P.hospital, 0.8, 1], [hm(9, 30), [-157.944, 21.351], 1.8, 1],
];

// ---- 出来事（時系列） ----
const EVENTS = [
  [hm(5, 30), L('利根・筑摩から零式水上偵察機が発進し、真珠湾とラハイナ泊地の偵察へ向かう。', 'Tone and Chikuma launch Type 0 floatplanes to scout Pearl Harbor and Lahaina.')],
  [hm(6, 0), L('<b>第一次攻撃隊 発艦開始</b>（日本時間 8日 01:30）。オアフ島の北 約230浬。うねりで空母が大きく揺れるなか、先頭を切ったのは赤城の制空隊指揮官 板谷茂少佐の零戦。甲板の前方に並べた戦闘機から、後方の艦爆・艦攻の順に飛び立つ。', '<b>1st wave begins launching</b> (01:30 on the 8th, Japan time), about 230 nm north of Oahu. With the carriers pitching in a heavy swell, the first off is Lt Cdr Shigeru Itaya\'s Zero from Akagi. Fighters, spotted furthest forward, go first; dive and level/torpedo bombers follow.')],
  [hm(6, 15), L('<b>約15分で183機が発艦を終える</b>（予定189機。発艦できなかった機・引き返した機を除く）。各機は艦隊の上空を旋回しながら、母艦ごとの中隊、さらに大きな編隊へまとまっていく。', '<b>About 15 minutes later all 183 aircraft are up</b> (189 planned; a few failed to launch or turned back). They circle over the fleet, forming up by carrier and then into one large formation.')],
  [hm(6, 20), L('<b>編隊を組み終え、オアフ島へ進撃</b>。中央に淵田美津雄中佐の水平爆撃隊49機、その右に雷撃隊40機、左上に急降下爆撃隊51機、さらに上空に制空隊の零戦43機。高度約3,000m、雲の上を南下し、ホノルルのラジオ放送（KGMB）に方向探知機を合わせて針路を取った。', '<b>Formed up, the wave heads for Oahu.</b> Cdr Mitsuo Fuchida\'s 49 level bombers in the centre, 40 torpedo planes to their right, 51 dive bombers to the left and higher, and 43 Zeros above. At about 3,000 m above the clouds, Fuchida homes on Honolulu radio station KGMB with his direction finder.')],
  [hm(6, 45), L('湾口で駆逐艦ワードが特殊潜航艇を砲撃・撃沈。最初の砲火となったが、報告は重視されなかった。', 'At the harbour mouth USS Ward fires on and sinks a midget submarine — the first shots of the day. The report is not taken seriously.')],
  [hm(7, 2), L('オパナ・レーダー基地が北方約130マイルに大編隊を探知。07:20 に報告するが、本土から来る B-17 と判断され「気にするな」とされた。', 'Opana radar detects a large formation about 130 miles north. Reported at 07:20, it is dismissed as B-17s expected from the mainland.')],
  [hm(7, 15), L('<b>第二次攻撃隊 発艦開始</b>（日本時間 02:45）。嶋崎重和少佐の指揮で167機（水平爆撃54・急降下爆撃78・零戦35）。', '<b>2nd wave begins launching</b> (02:45 Japan time): 167 aircraft under Lt Cdr Shigekazu Shimazaki — 54 level bombers, 78 dive bombers, 35 Zeros.')],
  [hm(7, 38), L('筑摩の偵察機が「敵艦隊真珠湾ニアリ」と報告。', 'Chikuma\'s floatplane reports the US fleet in Pearl Harbor.')],
  [hm(7, 40), L('<b>第一次攻撃隊がカフク岬に到達</b>。淵田中佐が「奇襲」を示す信号弾を1発撃つが、制空隊が気づかず2発目を撃ったため、急降下爆撃隊は「強襲」と受け取り予定より先に突入した。', '<b>The 1st wave reaches Kahuku Point.</b> Fuchida fires one flare for "surprise"; thinking the fighters missed it he fires a second, which the dive bombers read as "surprise lost" and they attack early.')],
  [hm(7, 45), L('<b>最初の発艦から最後の発艦まで</b>：第一次の先頭（06:00）から第二次の最後の機（07:30頃）まで約1時間半。第二次攻撃隊は艦隊上空で集合を終え、進撃を始める。', '<b>First to last take-off:</b> about an hour and a half, from the first 1st-wave Zero (06:00) to the last 2nd-wave aircraft (about 07:30). The 2nd wave finishes forming up and sets course.')],
  [hm(7, 48), L('カネオヘ海軍航空基地を零戦が銃撃。最初の攻撃となる。', 'Zeros strafe Kaneohe naval air station — the first attack.')],
  [hm(7, 49), L('<b>「ト・ト・ト…」（全軍突撃せよ）</b>を下令（日本時間 03:19）。', '<b>"To, to, to…" — all forces attack</b> (03:19 Japan time).')],
  [hm(7, 51), L('ホイラー飛行場に急降下爆撃。整列していた戦闘機が次々に炎上。', 'Dive bombers hit Wheeler Field; fighters parked wingtip to wingtip burn.')],
  [hm(7, 53), L('<b>「トラ・トラ・トラ」（我奇襲ニ成功セリ）</b>を打電（日本時間 03:23）。電波は赤城を経て、遠く瀬戸内海の連合艦隊旗艦 長門でも受信された。', '<b>"Tora! Tora! Tora!" — surprise achieved</b> (03:23 Japan time). The signal is picked up by Akagi and even by the flagship Nagato in Japan\'s Inland Sea.')],
  [hm(7, 55), L('フォード島とヒッカム飛行場に急降下爆撃。エワ海兵隊基地も銃撃される。', 'Dive bombers hit Ford Island and Hickam Field; Ewa Marine air station is strafed.')],
  [hm(7, 57), L('雷撃隊が戦艦列に魚雷を放つ。オクラホマ、ウェストバージニア、カリフォルニアなどに命中。', 'Torpedo planes attack Battleship Row: Oklahoma, West Virginia, California and others are hit.')],
  [hm(7, 58), L('フォード島から「AIR RAID PEARL HARBOR. THIS IS NO DRILL（空襲、演習にあらず）」が発信される。', 'Ford Island signals "AIR RAID PEARL HARBOR. THIS IS NO DRILL."')],
  [hm(8, 0), L('本土から来た B-17 12機が攻撃のさなかに到着。空母エンタープライズの SBD も相次いで到着し、一部が撃墜される。', 'Twelve unarmed B-17s from the mainland arrive in the middle of the attack; SBDs from USS Enterprise arrive too, and some are shot down.')],
  [hm(8, 5), L('水平爆撃隊がバーバーズ岬を回って南から進入し、800kg 徹甲爆弾を投下。', 'The level bombers swing round Barbers Point and bomb from the south with 800 kg armour-piercing bombs.')],
  [hm(8, 10), L('<b>戦艦アリゾナ爆沈</b>。徹甲爆弾が前部弾薬庫を誘爆させ、1,177名が戦死。このころオクラホマも転覆する。', '<b>USS Arizona blows up</b> when a bomb sets off her forward magazine; 1,177 men die. Around this time Oklahoma capsizes.')],
  [hm(8, 20), L('このころハレイワ飛行場からウェルチ、テイラー両少尉の P-40 が発進し、迎撃にあたる。', 'Around now Lts Welch and Taylor take off from Haleiwa in P-40s and engage.')],
  [hm(8, 30), L('第一次攻撃隊は攻撃を終え、カエナ岬の北西の集合点へ。戦闘機と合流して機動部隊へ帰投する。総指揮官機は上空にとどまり戦果を確認する。', 'The 1st wave finishes and heads for the rendezvous northwest of Kaena Point, joining up with the fighters to return to the carriers. Fuchida stays overhead to assess the damage.')],
  [hm(8, 40), L('戦艦ネバダが出港を開始。第二次攻撃隊がカフク岬に到達し、島の東側を南下。', 'USS Nevada gets under way. The 2nd wave reaches Kahuku Point and comes down the east side of the island.')],
  [hm(8, 54), L('<b>第二次攻撃隊 突入</b>。水平爆撃隊はカネオヘ・ヒッカム・フォード島、急降下爆撃隊は山脈を越えて真珠湾の艦艇へ。', '<b>The 2nd wave attacks.</b> Level bombers hit Kaneohe, Hickam and Ford Island; dive bombers cross the mountains to attack ships in the harbour.')],
  [hm(9, 0), L('第1乾ドックのペンシルベニア、駆逐艦カッシン・ダウンズに爆弾が命中。', 'Bombs hit Pennsylvania and the destroyers Cassin and Downes in Dry Dock 1.')],
  [hm(9, 10), L('集中攻撃を受けたネバダは、水路を塞がないようホスピタル・ポイントに擱座。', 'Under heavy attack, Nevada is beached at Hospital Point so as not to block the channel.')],
  [hm(9, 30), L('浮きドックの駆逐艦ショーの前部弾薬庫が爆発。', 'The forward magazine of USS Shaw explodes in the floating dock.')],
  [hm(9, 45), L('第二次攻撃隊も攻撃を終えて帰投。10:00頃までに日本機は真珠湾上空から去る。総指揮官機は最後に引き揚げた。', 'The 2nd wave withdraws; by about 10:00 the Japanese aircraft have left. Fuchida is the last to go.')],
  [hm(10, 20), L('<b>第一次攻撃隊が母艦に帰着し、収容が始まる</b>。燃料の切れかけた機、被弾した機も多い。', '<b>The 1st wave reaches the carriers and recovery begins.</b> Many aircraft are low on fuel or damaged.')],
  [hm(11, 40), L('第二次攻撃隊が帰着。', 'The 2nd wave returns.')],
  [hm(12, 10), L('総指揮官機が赤城に帰着。淵田中佐は再攻撃を進言したとされる。', 'Fuchida lands on Akagi; he is said to have urged another strike.')],
  [hm(13, 30), L('<b>南雲忠一中将は第三次攻撃を行わず、機動部隊は北西へ反転</b>。失った航空機は29機（第一次9・第二次20）。', '<b>Vice Admiral Chuichi Nagumo decides against a third strike; the force turns northwest.</b> 29 aircraft were lost (9 from the 1st wave, 20 from the 2nd).')],
];

// ---- 表示範囲（時刻で切替） ----
const WIDE = { lon: -158.15, lat: 23.05, span: 5.0 };
const ISLE = { lon: -157.99, lat: 21.47, span: 0.62 };
const VIEWS = [[T0, WIDE], [hm(7, 34), WIDE], [hm(7, 40), ISLE], [hm(9, 50), ISLE], [hm(10, 0), WIDE]];
function viewAt(t) {
  for (let i = 1; i < VIEWS.length; i++) if (t <= VIEWS[i][0]) {
    const a = VIEWS[i - 1][1], b = VIEWS[i][1];
    let f = (t - VIEWS[i - 1][0]) / Math.max(1e-6, VIEWS[i][0] - VIEWS[i - 1][0]);
    f = f * f * (3 - 2 * f);
    const ls = Math.log(a.span) + (Math.log(b.span) - Math.log(a.span)) * f;
    return { lon: a.lon + (b.lon - a.lon) * f, lat: a.lat + (b.lat - a.lat) * f, span: Math.exp(ls) };
  }
  return VIEWS[VIEWS.length - 1][1];
}

function trackPos(tr, t) {
  const k = tr.k;
  const pt = (e, tt) => (e[1] === 'F' ? fleetPos(tt) : e[1]);
  if (t < k[0][0] || t > k[k.length - 1][0]) return null;
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) {
    const a = pt(k[i - 1], t), b = pt(k[i], t), f = (t - k[i - 1][0]) / Math.max(1e-6, k[i][0] - k[i - 1][0]);
    return { p: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], d: [b[0] - a[0], b[1] - a[1]] };
  }
  return { p: pt(k[k.length - 1], t), d: [0, -1] };
}

const fmt = (m) => {
  m = Math.floor(m); const h = Math.floor(m / 60) % 24, mm = m % 60;
  return String(h).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
};

// ---- 画面 ----
export class Timeline {
  constructor(root) {
    this.root = root;
    this.t = T0; this.playing = false; this.speed = 2; this.raf = 0; this.last = 0;
    root.innerHTML = `<div class="tl-panel">
      <div class="tl-head"><h2 id="tlTitle"></h2><button class="linkbtn tl-close" id="tlClose">✕</button></div>
      <div class="tl-body">
        <div class="tl-mapcol">
          <div class="tl-map"><canvas id="tlCanvas"></canvas><div class="tl-cap" id="tlCap"></div></div>
          <div class="tl-ctrl">
            <button class="tl-b" id="tlPlay">▶</button>
            <button class="tl-b" id="tlSpd"></button>
            <input type="range" id="tlRange" min="${T0}" max="${T1}" step="0.5" value="${T0}">
            <span class="tl-clock" id="tlClock"></span>
          </div>
        </div>
        <div class="tl-side" id="tlSide"></div>
      </div></div>`;
    this.cv = root.querySelector('#tlCanvas');
    this.ctx = this.cv.getContext('2d');
    this.cap = root.querySelector('#tlCap');
    this.range = root.querySelector('#tlRange');
    this.clock = root.querySelector('#tlClock');
    this.side = root.querySelector('#tlSide');
    root.querySelector('#tlPlay').onclick = () => this.toggle();
    root.querySelector('#tlSpd').onclick = () => { this.speed = this.speed >= 8 ? 1 : this.speed * 2; this.labels(); };
    root.querySelector('#tlClose').onclick = () => this.close();
    this.range.oninput = () => { this.t = +this.range.value; this.draw(); };
    this.side.addEventListener('click', (e) => {
      const li = e.target.closest('[data-t]');
      if (li) { this.t = Math.max(T0, +li.dataset.t - 0.2); this.draw(); }
    });
    this.onResize = () => this.resize();
    // オアフ島の海岸線と真珠湾の水域（経度・緯度に直す）
    this.oahu = OAHU_LL;
    this.water = OSM_WATER.map((r) => { const o = []; for (let i = 0; i < r.length; i += 2) o.push([r[i] / MX + LON0, -r[i + 1] / MZ + LAT0]); return o; });
    const b = OSM_BOUNDS;
    this.wb = [b.x0 / MX + LON0, -b.z1 / MZ + LAT0, b.x1 / MX + LON0, -b.z0 / MZ + LAT0];
  }
  open() {
    this.root.classList.remove('hidden');
    this.labels(); this.buildSide();
    addEventListener('resize', this.onResize);
    this.resize();
    if (this.t >= T1) this.t = T0;
    this.play(true);
  }
  close() {
    this.play(false);
    removeEventListener('resize', this.onResize);
    this.root.classList.add('hidden');
    if (this.onClose) this.onClose();
  }
  labels() {
    const en = LANG === 'en';
    this.root.querySelector('#tlTitle').textContent = en ? 'Timeline — 7 December 1941 (Hawaii time)' : 'タイムライン — 1941年12月7日（ハワイ時間）';
    this.root.querySelector('#tlSpd').textContent = (en ? 'Speed ×' : '速さ ×') + this.speed;
    this.root.querySelector('#tlPlay').textContent = this.playing ? '❚❚' : '▶';
  }
  buildSide() {
    const en = LANG === 'en';
    const qa = en
      ? `<div class="tl-qa"><h3>Key points</h3>
        <p><b>How did the strike form up?</b> Each carrier launched its aircraft in about 15 minutes; they circled above the fleet, formed into carrier units and then one great formation — level bombers in the centre, torpedo planes to the right, dive bombers to the left and above, fighters on top — and flew south above the clouds.</p>
        <p><b>First to last take-off?</b> Within a wave, about 15 minutes. From the first 1st-wave Zero (06:00) to the last 2nd-wave aircraft (about 07:30), about an hour and a half — 350 aircraft in all.</p>
        <p><b>From "Tora! Tora! Tora!" to the return?</b> 07:53 signal → torpedo and dive bombing until about 08:30 → 2nd wave 08:54–09:45 → rendezvous northwest of Kaena Point → 1st wave back aboard from about 10:20, 2nd wave about 11:40, Fuchida last, past noon → the force turns away at 13:30.</p>
        <p class="tl-note">Routes are simplified from published accounts; some times are approximate.</p></div>`
      : `<div class="tl-qa"><h3>ポイント</h3>
        <p><b>攻撃隊はどう集合したか</b>：各空母が約15分で全機を発艦させ、機体は艦隊の上空を旋回しながら母艦ごとの中隊にまとまり、さらに一つの大編隊になった。中央に水平爆撃隊、右に雷撃隊、左上に急降下爆撃隊、最上層に零戦。雲の上を南下した。</p>
        <p><b>最初と最後の発艦の時間差</b>：一つの攻撃隊の中では約15分。第一次の最初の零戦（06:00）から第二次の最後の機（07:30頃）までは約1時間半。合わせて350機。</p>
        <p><b>「トラ・トラ・トラ」から帰投まで</b>：07:53 打電 → 08:30頃まで雷撃・爆撃 → 08:54〜09:45 第二次攻撃 → カエナ岬北西の集合点で戦闘機と合流 → 第一次は10:20頃、第二次は11:40頃に帰着、総指揮官機は正午すぎに最後に帰着 → 13:30 反転。</p>
        <p class="tl-note">航路は記録をもとに簡略化したもの。時刻には「頃」を含む。</p></div>`;
    this.side.innerHTML = qa + '<ol class="tl-ev">' + EVENTS.map(([t, s]) =>
      `<li data-t="${t}"><span class="tl-tm">${fmt(t)}<small>${en ? 'JST ' : '日本 '}${fmt(t + 19 * 60 + 30)}</small></span><span>${tx(s)}</span></li>`).join('') + '</ol>';
    this.items = [...this.side.querySelectorAll('.tl-ev li')];
    this.cur = -1;
  }
  resize() {
    const r = this.cv.parentElement.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.cv.width = Math.max(1, r.width * dpr); this.cv.height = Math.max(1, r.height * dpr);
    this.cv.style.width = r.width + 'px'; this.cv.style.height = r.height + 'px';
    this.dpr = dpr; this.draw();
  }
  play(on) {
    if (on === undefined) on = !this.playing;
    this.playing = on; this.labels();
    cancelAnimationFrame(this.raf);
    if (on) { this.last = performance.now(); this.raf = requestAnimationFrame((n) => this.tick(n)); }
  }
  toggle() { if (!this.playing && this.t >= T1) this.t = T0; this.play(!this.playing); }
  tick(now) {
    const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now;
    // 攻撃の山場はゆっくり、移動中は速く
    const t = this.t;
    const dense = (t > hm(7, 36) && t < hm(8, 16)) || (t > hm(8, 50) && t < hm(9, 35));
    const quiet = (t > hm(10, 25) && t < hm(11, 35)) || t > hm(12, 15);
    this.t = Math.min(T1, t + dt * this.speed * (dense ? 0.5 : quiet ? 3 : 1.2));
    this.draw();
    if (this.t >= T1) { this.play(false); return; }
    this.raf = requestAnimationFrame((n) => this.tick(n));
  }
  draw() {
    const c = this.ctx, W = this.cv.width, H = this.cv.height, d = this.dpr || 1, t = this.t;
    if (W < 2) return;
    this.range.value = t;
    this.clock.textContent = `${fmt(t)}  (${LANG === 'en' ? 'JST' : '日本時間'} ${fmt(t + 19 * 60 + 30)})`;
    const v = viewAt(t), k = Math.cos(v.lat * Math.PI / 180);
    const s = Math.min(H / v.span, W / (v.span * 1.15)); // 1度(緯度)あたりのピクセル（縦長画面は幅で決める）
    const fs = Math.max(0.75, Math.min(1, W / d / 640)) * d; // 小さい画面は文字も小さく
    const boxes = [];
    const free = (x, y, w, h) => { for (const b of boxes) if (x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + h > b[1]) return false; boxes.push([x, y, w, h]); return true; };
    const X = (lon) => W / 2 + (lon - v.lon) * k * s, Y = (lat) => H / 2 - (lat - v.lat) * s;
    const zoom = v.span < 1.5;
    c.fillStyle = '#0c2433'; c.fillRect(0, 0, W, H);
    // 経緯線
    c.strokeStyle = 'rgba(160,200,220,0.12)'; c.lineWidth = d; c.fillStyle = 'rgba(160,200,220,0.45)'; c.font = `${11 * fs}px sans-serif`;
    const step = zoom ? 0.1 : 1;
    for (let la = Math.ceil((v.lat - v.span) / step) * step; la < v.lat + v.span; la += step) {
      c.beginPath(); c.moveTo(0, Y(la)); c.lineTo(W, Y(la)); c.stroke();
      if (!zoom) c.fillText(`${Math.round(la)}°N`, 4 * d, Y(la) - 3 * d);
    }
    const lspan = v.span * W / H / k;
    for (let lo = Math.ceil((v.lon - lspan) / step) * step; lo < v.lon + lspan; lo += step) {
      c.beginPath(); c.moveTo(X(lo), 0); c.lineTo(X(lo), H); c.stroke();
      if (!zoom) c.fillText(`${Math.round(-lo)}°W`, X(lo) + 3 * d, H - 4 * d);
    }
    // オアフ島
    c.beginPath(); this.oahu.forEach(([lo, la], i) => (i ? c.lineTo(X(lo), Y(la)) : c.moveTo(X(lo), Y(la)))); c.closePath();
    c.fillStyle = '#3b4a30'; c.fill(); c.strokeStyle = '#8e9a6a'; c.lineWidth = d; c.stroke();
    if (zoom) {
      c.save(); c.beginPath(); c.rect(X(this.wb[0]), Y(this.wb[3]), X(this.wb[2]) - X(this.wb[0]), Y(this.wb[1]) - Y(this.wb[3])); c.clip();
      c.beginPath();
      for (const r of this.water) r.forEach(([lo, la], i) => (i ? c.lineTo(X(lo), Y(la)) : c.moveTo(X(lo), Y(la))));
      c.fillStyle = '#0c2433'; c.fill('evenodd'); c.restore();
      c.font = `${12 * fs}px sans-serif`;
      for (const [p, n, lv] of PLACES) {
        const x = X(p[0]), y = Y(p[1]);
        c.fillStyle = '#d9d2b8'; c.beginPath(); c.arc(x, y, 2.2 * d, 0, 7); c.fill();
        const lw = c.measureText(tx(n)).width;
        if ((lv === 1 || v.span < 0.8) && free(x + 5 * d, y - 15 * fs, lw, 13 * fs)) { c.fillStyle = 'rgba(240,235,215,0.85)'; c.fillText(tx(n), x + 5 * d, y - 4 * d); }
      }
    } else {
      c.fillStyle = 'rgba(240,235,215,0.85)'; c.font = `${13 * fs}px sans-serif`;
      c.fillText(LANG === 'en' ? 'Oahu' : 'オアフ島', X(-157.75), Y(21.6));
    }
    // オパナ・レーダーの探知（07:02〜07:40）
    if (t >= hm(7, 2) && t < hm(7, 40)) {
      const f = trackPos(TRACKS[1], t);
      if (f) { c.setLineDash([4 * d, 4 * d]); c.strokeStyle = 'rgba(140,200,255,0.7)'; c.beginPath(); c.moveTo(X(P.opana[0]), Y(P.opana[1])); c.lineTo(X(f.p[0]), Y(f.p[1])); c.stroke(); c.setLineDash([]); }
    }
    // 爆発・火災
    for (const [bt, p, sz, keep] of BURSTS) {
      if (t < bt) continue;
      const a = t - bt, x = X(p[0]), y = Y(p[1]);
      if (a < 4) {
        const r = (6 + a * 7) * sz * d * (zoom ? 1 : 0.4);
        c.strokeStyle = `rgba(255,170,60,${1 - a / 4})`; c.lineWidth = 2 * d; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
        c.fillStyle = `rgba(255,90,30,${0.6 * (1 - a / 4)})`; c.beginPath(); c.arc(x, y, r * 0.5, 0, 7); c.fill();
      }
      if (keep && zoom) {
        const fl = 0.6 + 0.4 * Math.sin(t * 9 + bt);
        c.fillStyle = `rgba(255,${80 + 40 * fl | 0},30,${0.55 * fl})`; c.beginPath(); c.arc(x, y, 3.5 * sz * d, 0, 7); c.fill();
      }
    }
    // 機動部隊
    const fp = fleetPos(t), fx = X(fp[0]), fy = Y(fp[1]);
    const inView = fx > -20 && fx < W + 20 && fy > -20 && fy < H + 20;
    c.font = `${12 * fs}px sans-serif`;
    if (inView) {
      c.fillStyle = '#ff5a5a';
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; c.fillRect(fx + Math.cos(a) * 9 * d - 3 * d, fy + Math.sin(a) * 6 * d - 1.5 * d, 6 * d, 3 * d); }
      c.fillStyle = '#ffd0c8'; c.fillText(LANG === 'en' ? 'Kido Butai (6 carriers)' : '機動部隊（空母6隻）', fx + 14 * d, fy + 4 * d);
    } else {
      c.fillStyle = '#ffd0c8'; c.textAlign = 'center';
      c.fillText(LANG === 'en' ? '▲ Kido Butai ~230 nm north' : '▲ 機動部隊（北 約230浬）', W / 2, 16 * d); c.textAlign = 'left';
    }
    // 編隊
    for (const tr of TRACKS) {
      // 発艦・集合中: 艦隊の上空を旋回
      if (tr.orbit && t >= tr.orbit[0] && t < tr.orbit[1]) {
        const n = Math.min(tr.orbit[2], Math.round(tr.orbit[2] * (t - tr.orbit[0]) / 15));
        const rr = (inView ? 22 : 0) * d;
        for (let i = 0; i < 6; i++) {
          const a = t * 1.3 + i / 6 * Math.PI * 2;
          c.fillStyle = tr.c; c.beginPath(); c.arc(fx + Math.cos(a) * rr * (1 + i % 2 * 0.4), fy + Math.sin(a) * rr * 0.7, 2.5 * d, 0, 7); c.fill();
        }
        if (inView) { c.fillStyle = tr.c; c.fillText((LANG === 'en' ? 'Launching / forming up ' : '発艦・集合中 ') + `${n}/${tr.orbit[2]}`, fx + 14 * d, fy + 20 * fs); }
        continue;
      }
      const r = trackPos(tr, t);
      if (!r) continue;
      let [lo, la] = r.p;
      if (tr.loiter && t > tr.loiter[0] && t < tr.loiter[1]) { lo += Math.cos(t * 0.8) * 0.03; la += Math.sin(t * 0.8) * 0.02; }
      const x = X(lo), y = Y(la);
      if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue;
      // 航跡
      c.strokeStyle = tr.c + '55'; c.lineWidth = 1.5 * d; c.beginPath();
      const t0 = Math.max(tr.k[0][0], t - (zoom ? 5 : 15));
      for (let tt = t0; tt <= t; tt += 0.25) { const q = trackPos(tr, tt); if (q) { tt === t0 ? c.moveTo(X(q.p[0]), Y(q.p[1])) : c.lineTo(X(q.p[0]), Y(q.p[1])); } }
      c.stroke();
      c.fillStyle = tr.c;
      if (tr.ship) { c.fillRect(x - 5 * d, y - 2 * d, 10 * d, 4 * d); }
      else {
        const ang = Math.atan2(-r.d[1], r.d[0] * k);
        c.save(); c.translate(x, y); c.rotate(ang); c.beginPath();
        c.moveTo(8 * d, 0); c.lineTo(-6 * d, 5 * d); c.lineTo(-3 * d, 0); c.lineTo(-6 * d, -5 * d); c.closePath(); c.fill(); c.restore();
      }
      c.font = `${(zoom ? 11.5 : 12) * fs}px sans-serif`;
      const label = tx(tr.n), w = c.measureText(label).width;
      // 重なるラベルは位置をずらし、それでも重なれば省く（アイコンは残す）
      for (const oy of [0, -16, 16, -32, 32]) {
        const ly = y + oy * fs;
        if (!free(x + 8 * d, ly - 9 * fs, w + 6 * d, 15 * fs)) continue;
        c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(x + 8 * d, ly - 9 * fs, w + 6 * d, 15 * fs);
        c.fillStyle = tr.c; c.fillText(label, x + 11 * d, ly + 2 * fs); break;
      }
    }
    // 出来事
    let cur = -1;
    for (let i = 0; i < EVENTS.length; i++) if (EVENTS[i][0] <= t) cur = i;
    if (cur !== this.cur && this.items) {
      this.items.forEach((li, i) => { li.classList.toggle('on', i === cur); li.classList.toggle('past', i < cur); });
      if (cur >= 0) { const li = this.items[cur]; this.side.scrollTo({ top: li.offsetTop - this.side.clientHeight / 3, behavior: 'smooth' }); }
      this.cur = cur;
      this.cap.innerHTML = cur >= 0 ? `<b>${fmt(EVENTS[cur][0])}</b> ${tx(EVENTS[cur][1])}` : (LANG === 'en' ? 'Press ▶ to play. Tap an event to jump to it.' : '▶で再生。右（下）の出来事をタップするとその時刻へ。');
    }
  }
}
