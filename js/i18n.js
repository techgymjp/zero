// 日本語 / English 切替
const KEY = 'zero.lang';
function detect() {
  try { const s = localStorage.getItem(KEY); if (s === 'ja' || s === 'en') return s; } catch (e) {}
  return (navigator.language || 'ja').toLowerCase().startsWith('ja') ? 'ja' : 'en';
}
export let LANG = detect();
export function setLang(l) { LANG = l; try { localStorage.setItem(KEY, l); } catch (e) {} applyHTML(); }

// 文字列テンプレート（日本語をキーに）: t('速度 {v} km/h', { v: 300 })
const EN = {
  '命中コース': 'ON TARGET', '着弾点': 'IMPACT',
  '▼ 赤城 {d}km': '▼ Akagi {d}km', '残機 {l}': 'Lives {l}', '残機{l}': 'Lives {l}',
  '失 速': 'STALL', '引き起こせ！': 'PULL UP!', '火災発生': 'ON FIRE',
  '「加速」長押し → スティックを上へで発艦': 'Hold BOOST → stick up to take off',
  'Shift で全開 → W で引き起こして発艦': 'Shift for full power → W to lift off',
  '補給中… {n}': 'Rearming… {n}', 'L: 着艦（自動）': 'L: Auto-land',
  '速度 {v} km/h': 'SPD {v} km/h', '高度 {v} m': 'ALT {v} m', '機体': 'HULL',
  '北': 'N', '北東': 'NE', '東': 'E', '南東': 'SE', '南': 'S', '南西': 'SW', '西': 'W', '北西': 'NW',
  '現地時間 {t}  (昭和16年12月7日)': 'Local time {t}  (Dec 7, 1941)',
  '戦艦 {a}/8  空母 {b}/3': 'BB {a}/8  CV {b}/3', '米軍機 {n}': 'US planes {n}',
  '戦艦撃沈   {n} / 8': 'Battleships  {n} / 8', '空母撃沈   {n} / 3': 'Carriers     {n} / 3',
  '撃墜 {k}  地上撃破 {g}': 'Kills {k}  Ground {g}', '戦果 {s} 点   {t}': 'Score {s}   {t}',
  '米軍機 残存 {n} / 400': 'US planes left {n} / 400',
  '地図 (M) {z}': 'Map (M) {z}', '全島': 'Island', '赤城 {d}km': 'Akagi {d}km', '赤城まで {d}km': 'To Akagi {d}km',
  '{n} 誘爆！': '{n} magazine explodes!', '{n} 撃沈！': '{n} sunk!', '{n} 撃墜': '{n} shot down', '{n} 被撃墜': '{n} lost',
  '脚下げ': 'Gear down', '脚上げ': 'Gear up', '海面に墜落': 'Crashed into the sea', '着艦失敗': 'Deck landing failed', '地面に激突': 'Crashed into the ground',
  '空と海を生成中…': 'Creating sky and ocean…', 'オアフ島の地形を生成中…': 'Generating Oahu terrain…', '雲を生成中…': 'Generating clouds…',
  '艦艇を建造中…': 'Building ships…', '飛行場を構築中…': 'Building airfields…', '音声を準備中…': 'Preparing audio…',
  '攻撃隊 発進準備…': 'Preparing strike force…', '準備完了': 'Ready',
  '赤城より発艦せよ': 'Take off from Akagi', '着艦': 'Landed', '補給完了': 'Rearmed', '爆弾なし（赤城で補給）': 'No bombs (rearm on Akagi)',
  '敵機接近 加速不可': 'Enemy near – no time warp', '列機：自由戦闘': 'Wingmen: free engage', '列機：援護': 'Wingmen: cover me',
  'BGM 入': 'Music on', 'BGM 切': 'Music off', '敵機接近': 'Enemy aircraft!', '攻撃隊 増援': 'Strike reinforcements',
  '作戦成功 — 米太平洋艦隊 壊滅': 'Mission accomplished — Pacific Fleet destroyed', '作戦失敗 — 未帰還': 'Mission failed — did not return',
  '撃墜王・金鵄勲章': 'Ace — Order of the Golden Kite', '殊勲甲': 'Distinguished Service, 1st class', '殊勲乙': 'Distinguished Service, 2nd class', '武功抜群': 'Outstanding Valor', '奮戦': 'Fought bravely',
  '初期化に失敗しました: ': 'Initialization failed: ',
  '音: {s}': 'Sound: {s}', 'エンジン音: {s}': 'Engine: {s}', 'BGM: {s} (K)': 'Music: {s} (K)', 'BGM: {s}': 'Music: {s}',
  '入': 'On', '切': 'Off', '普通': 'Normal', '小': 'Low', '大': 'High',
  '戦艦撃沈': 'Battleships sunk', '空母撃沈': 'Carriers sunk', '撃墜（小隊長機）': 'Kills (you)', '地上撃破': 'Ground targets', '米軍機 残存': 'US planes left',
  '被撃墜': 'Times shot down', '作戦時間': 'Mission time', '戦果点数': 'Score', '{m}分{s}秒': '{m}m {s}s',
  '広告を見てその場で復活': 'Watch an ad to respawn here', 'あと {n} 回 ・ {s} 秒': '{n} left · {s}s', 'その場で復活': 'Respawns (ad)',
  'コンティニュー？': 'Continue?', '撃墜された': 'Shot down', '『零戦 真珠湾攻撃』で戦艦 {bb}/8・空母 {cv}/3 を撃沈！ 戦果 {s} 点': 'Sank {bb}/8 battleships and {cv}/3 carriers in "Zero: Attack on Pearl Harbor"! Score {s}',
  'コピーしました': 'Copied',
  '爆弾切れ — 赤城へ帰還せよ': 'Out of bombs — return to Akagi', '機銃弾切れ — 赤城へ帰還せよ': 'Out of ammo — return to Akagi', '爆弾・機銃弾切れ': 'OUT OF BOMBS & AMMO', '爆弾切れ': 'OUT OF BOMBS', '機銃弾切れ': 'OUT OF AMMO', '爆弾 {b}': 'Bombs {b}',
  '機銃': 'GUN', '加速': 'BOOST', '爆弾': 'BOMB', 'ここをなぞって操縦': 'Drag here to fly',
  // 史実モード
  '07:49 総指揮官機「ト・ト・ト…」— 全軍突撃せよ': '07:49 Strike leader: "To, to, to…" — all forces attack',
  '07:53「トラ・トラ・トラ」— 我奇襲ニ成功セリ': '07:53 "Tora! Tora! Tora!" — surprise achieved',
  '07:58 真珠湾 各所で対空砲火が始まる': '07:58 Anti-aircraft fire opens up around the harbor',
  '米陸軍の P-40 が緊急発進': 'US Army P-40s scramble',
  '08:54 第二次攻撃隊 167機 突入': '08:54 Second wave (167 aircraft) attacks',
  '攻撃終了 — 全機 赤城へ帰投せよ': 'Attack over — all aircraft return to Akagi',
  '戦艦アリゾナ 前部弾薬庫が誘爆し爆沈': 'USS Arizona: forward magazine explodes',
  '戦艦オクラホマ 魚雷多数を受け転覆': 'USS Oklahoma capsizes after many torpedo hits',
  '標的艦ユタ 転覆': 'USS Utah capsizes',
  '戦艦 {a}/8': 'BB {a}/8', '地上撃破 {g}  撃墜 {k}': 'Ground {g}  Kills {k}', '戦艦 撃沈・着底 {n} / 8': 'Battleships sunk {n} / 8',
  '地上撃破 {g}': 'Ground kills {g}', '撃墜 {k}': 'Air kills {k}', '赤城へ帰投 {d}km': 'Return to Akagi {d} km', '7.7mm {a}  20mm {b}': '7.7mm {a}  20mm {b}',
  '作戦完了 — 赤城に帰投': 'Mission complete — back aboard Akagi', '今回': 'You', '史実': 'History',
  '戦艦 撃沈・着底': 'Battleships sunk', '4隻（ほか4隻損傷）': '4 (4 more damaged)', '米軍機 撃破（攻撃隊全体）': 'US aircraft destroyed (all units)',
  '188機': '188', '日本側 航空機の損失': 'Japanese aircraft lost', '29機': '29', '地上撃破（小隊長機）': 'Ground kills (you)',
  'ゲームは機数・距離・時間を縮めています。史実の詳細はタイトル画面の「史実解説」へ。': 'The game scales down numbers, distances and time. See "History" on the title screen for details.',
  '『零戦 真珠湾攻撃』史実モードで出撃！ 戦艦 {bb}/8 撃沈・着底、戦果 {s} 点': 'Flew the historical mission in "Zero: Pearl Harbor"! Battleships sunk {bb}/8, score {s}',
};
export function t(key, vars) {
  let s = LANG === 'en' && EN[key] !== undefined ? EN[key] : key;
  if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
  return s;
}

// 固有名詞
const NAMES = {
  '戦艦カリフォルニア': 'California', '戦艦メリーランド': 'Maryland', '戦艦オクラホマ': 'Oklahoma', '戦艦テネシー': 'Tennessee',
  '戦艦ウェストバージニア': 'West Virginia', '戦艦アリゾナ': 'Arizona', '戦艦ネバダ': 'Nevada', '戦艦ペンシルベニア': 'Pennsylvania',
  '給油艦ネオショー': 'Neosho', '工作艦ヴェスタル': 'Vestal', '駆逐艦ショー': 'Shaw', '標的艦ユタ': 'Utah',
  '軽巡ローリー': 'Raleigh', '軽巡デトロイト': 'Detroit', '軽巡ヘレナ': 'Helena', '重巡ニューオーリンズ': 'New Orleans',
  '軽巡ホノルル': 'Honolulu', '軽巡セントルイス': 'St. Louis', '空母レキシントン': 'Lexington', '空母サラトガ': 'Saratoga',
  '空母エンタープライズ': 'Enterprise', '重巡インディアナポリス': 'Indianapolis', '重巡シカゴ': 'Chicago', '駆逐艦': 'Destroyer',
  '空母赤城': 'Akagi', '空母加賀': 'Kaga', '戦艦霧島': 'Kirishima', '駆逐艦カッシン': 'USS Cassin', '駆逐艦ダウンズ': 'USS Downes', '浮きドックYFD-2': 'Floating dry dock YFD-2', '敷設艦オグララ': 'USS Oglala', '水上機母艦タンジール': 'USS Tangier', '水上機母艦カーチス': 'USS Curtiss', '空母蒼龍': 'Soryu', '空母飛龍': 'Hiryu', '空母翔鶴': 'Shokaku', '空母瑞鶴': 'Zuikaku', '戦艦比叡': 'Hiei', '重巡利根': 'Tone', '重巡筑摩': 'Chikuma', '軽巡阿武隈': 'Abukuma',
  '駆逐艦フェルプス': 'Phelps', '駆逐艦デューイ': 'Dewey', '駆逐艦ファラガット': 'Farragut', '駆逐艦ハル': 'Hull', '駆逐艦マクドノー': 'MacDonough',
  '駆逐艦ワーデン': 'Worden', '駆逐艦デール': 'Dale', '駆逐艦モナハン': 'Monaghan', '駆逐艦アイルウィン': 'Aylwin',
  '零戦': 'Zero', '九七艦攻': 'B5N Kate', '九九艦爆': 'D3A Val', '小隊長機': 'Leader', '列機1番': 'Wingman 1', '列機2番': 'Wingman 2',
  '真珠湾': 'Pearl Harbor', 'ホノルル': 'Honolulu', 'カエナ岬': 'Kaena Pt', 'カフク岬': 'Kahuku Pt', 'ダイヤモンドヘッド': 'Diamond Head',
};
export function nm(name) { return LANG === 'en' ? (NAMES[name] || name) : name; }
// 撃沈メッセージ用の短い艦名
export function shortName(name) { return LANG === 'en' ? nm(name) : name.replace(/^(戦艦|空母)/, ''); }

// ---- HTML（data-i18n 属性の要素を差し替え）----
const HTML_EN = {
  lead: 'You lead Akagi\'s fighter section. Destroy the US Pacific Fleet.<br><b>Win: sink 8 battleships and 3 carriers</b>',
  sub: 'December 8, 1941 (Japan time) — December 7 in Hawaii',
  start: 'SORTIE', how: 'HOW TO PLAY', privacy: 'Privacy policy', adSettings: 'Ad settings', toTitle: 'Back to title', share: 'Share', histStart: 'HISTORICAL', histDoc: 'History (aircraft, ships, timeline)', tlOpen: '▶ Timeline of the day (launch to return)', playLink: '▶ Android app (Google Play)', playTm: 'Google Play and the Google Play logo are trademarks of Google LLC.',
  shotdown: 'Shot down', respawn: 'Sortie again from Akagi', paused: 'Paused', pauseHint: 'Press P or Esc to resume', resume: 'Resume', again: 'Play again',
  brief: `<h2>Orders — 7 December 1941 (Hawaii time)</h2>
    <p>The Striking Force is about 230 nautical miles north of Oahu. Vice Admiral Chuichi Nagumo's First Air Fleet is built around six carriers: Akagi, Kaga, Soryu, Hiryu, Shokaku and Zuikaku.</p>
    <p>At 06:00 local time the first wave of 183 aircraft took off, led by Commander Mitsuo Fuchida of Akagi: 43 Zeros, 89 Type 97 carrier attack planes (49 level bombers, 40 torpedo bombers) and 51 Type 99 dive bombers.</p>
    <p><b>You lead a section of Akagi's fighter group.</b> The Zero Model 21 carries no bombs; it is armed with two 7.7 mm cowl guns (680 rounds each) and two 20 mm wing cannon (60 rounds each). Land on Akagi to rearm when you run out. Escort the strike, shoot down any US fighters that get airborne, then strafe the parked aircraft on the airfields (Hickam, Wheeler, Kaneohe, Ewa and others).</p>
    <p>The torpedo and dive bombers attack the battleships. No US carriers are in port.</p>
    <p>After the second wave you will be recalled. <b>Land on Akagi to complete the mission.</b></p>
    <button class="btn" id="briefGo">Take off</button>`,
  histdocBody: `<h2>History — the attack on Pearl Harbor</h2>
    <h3>Timeline (Hawaii time, 7 December 1941)</h3>
    <ul>
      <li>06:00 The first wave (183 aircraft) takes off from the Striking Force about 230 nm north of Oahu.</li>
      <li>07:02 The Army's Opana radar station detects a large formation, but it is taken for B-17s arriving from the mainland.</li>
      <li>07:15 The second wave (167 aircraft) takes off.</li>
      <li>07:49 Commander Mitsuo Fuchida orders "To, to, to…" (all forces attack).</li>
      <li>07:53 He signals "Tora! Tora! Tora!" (surprise achieved). The attack begins at 07:55.</li>
      <li>08:10 An 800 kg armor-piercing bomb hits USS Arizona; her forward magazine explodes.</li>
      <li>08:54 The second wave attacks. Nevada tries to leave the harbor and is beached under heavy attack.</li>
      <li>About 10:00 The attack ends. The Striking Force does not launch a third strike and turns north.</li>
    </ul>
    <h3>Forces and results</h3>
    <ul>
      <li>Japan: 6 carriers, 2 battleships, 2 heavy cruisers, 1 light cruiser, 9 destroyers and others; 350 aircraft in two waves (183 + 167). Losses: 29 aircraft, 5 midget submarines, 64 killed.</li>
      <li>United States: all eight battleships in port were damaged; Arizona and Oklahoma were lost, California and West Virginia sank at their moorings (later raised and returned to service). 188 aircraft destroyed. 2,403 killed, military and civilian.</li>
      <li>The US carriers were away: Enterprise and Lexington were at sea on transport missions, and Saratoga was on the mainland.</li>
    </ul>
    <h3>Battleship Row (southeast of Ford Island)</h3>
    <ul>
      <li><b>Nevada</b> (BB-36): the only one to get under way; beached off Hospital Point.</li>
      <li><b>Arizona</b> (BB-39): destroyed by the magazine explosion; 1,177 killed. She still lies in the harbor.</li>
      <li><b>Tennessee</b> (BB-43) with <b>West Virginia</b> (BB-48) outboard: West Virginia sank after torpedo hits; Tennessee was damaged.</li>
      <li><b>Maryland</b> (BB-46) with <b>Oklahoma</b> (BB-37) outboard: Oklahoma capsized after many torpedo hits, 429 killed; Maryland was lightly damaged.</li>
      <li><b>California</b> (BB-44): flooded and settled on the bottom.</li>
      <li><b>Pennsylvania</b> (BB-38): hit while in Dry Dock No. 1. The destroyers Cassin and Downes, at the gate end of the same dock, burned and were wrecked.</li>
      <li>Also: the destroyer Shaw, in floating dry dock YFD-2, blew up when her forward magazine exploded. At 1010 Dock the minelayer Oglala, moored outboard of Helena, capsized.</li>
    </ul>
    <h3>Aircraft</h3>
    <ul>
      <li><b>Mitsubishi A6M2 Zero Model 21</b>: Sakae 12 engine (940 hp), about 533 km/h. Two 7.7 mm machine guns and two 20 mm cannon (60 rounds each). Folding wingtips for carrier use. "AI" on the tail marks Akagi's aircraft.</li>
      <li><b>Nakajima B5N2 Type 97 carrier attack plane</b>: three crew. Type 91 aerial torpedo, or an 800 kg armor-piercing bomb (converted from a battleship shell) for level bombing.</li>
      <li><b>Aichi D3A1 Type 99 carrier bomber</b>: two-seat dive bomber with fixed landing gear; 250 kg bomb.</li>
      <li><b>Curtiss P-36A Hawk</b>: the P-40's radial-engined predecessor. Several P-36s from Wheeler took off and fought the attackers.</li>
      <li><b>Douglas SBD Dauntless</b>: Marine dive bombers parked at Ewa; most were destroyed on the ground.</li>
      <li><b>Curtiss P-40B</b>: the Army's front-line fighter. Lieutenants Welch and Taylor took off from Haleiwa and fought the attackers.</li>
      <li><b>Grumman F4F-3</b>: Navy and Marine carrier fighter (appears in the What-if mode).</li>
    </ul>
    <h3>Simplifications in this game</h3>
    <ul>
      <li>Distances and time are shortened (the Striking Force sits off Oahu's north shore and the clock runs fast).</li>
      <li>Far fewer aircraft. Ships and aircraft are simplified models.</li>
      <li>In the What-if mode the Zero fires only its 20 mm cannon with unlimited ammunition (Historical mode: two 7.7 mm and two 20 mm guns with limited ammunition).</li>
    </ul>
    <button class="btn" id="histdocTl">View the timeline</button>
    <button class="btn" id="histdocClose">Close</button>`,
  help: `<h2>How to play</h2>
    <h3>Mission</h3>
    <p>December 7, 1941, 07:40 local time. You are a <b>section leader</b> of the carrier <b>Akagi</b>'s fighter unit. Take off from Akagi's deck and lead your two wingmen to Pearl Harbor. The first wave flies from over <b>Kahuku Point</b>, down the <b>west coast</b>, turns northeast at <b>Barbers Point</b> and strikes the harbor (the yellow dotted line on the map points from Akagi to Pearl Harbor).</p>
    <p class="warn">In this game the US forces are on alert: anti-aircraft fire is ready, and interceptors keep taking off from every airfield and from <b>three US carriers</b> patrolling south of Pearl Harbor (400 US aircraft in total).</p>
    <p><b>Historical mode</b>: close to the real attack. The Striking Force is north of Oahu, the US carriers are away and few fighters get airborne. Your Zero carries no bombs and has its historical guns (two 7.7 mm, two 20 mm with 60 rounds each), so ammunition is limited: escort the strike and strafe the airfields. Follow the day from "To, to, to" and "Tora! Tora! Tora!" through the second wave to the recall, then land on Akagi to complete the mission. The US ship in your gunsight is labeled with its name.</p>
    <p><b>Victory: sink all 8 battleships and 3 carriers.</b> Further strike waves (B5N Kates and D3A Vals) arrive as reinforcements.</p>
    <h3>Controls</h3>
    <ul>
      <li class="touch-only"><b>Flying</b>: <b>drag on the left side of the screen</b> (up = climb, down = dive, left/right = roll).</li>
      <li class="touch-only"><b>Buttons</b>: hold <b>GUN</b> to fire, <b>BOMB</b> to drop, hold <b>BOOST</b> for full power (release for cruise). A <b>Land</b> button appears near Akagi (within 3 km, below 600 m). Tap the map to change its scale; Ⅱ at the top right pauses.</li>
      <li class="touch-only"><b>Bombing</b>: the yellow ▽ marks battleships and carriers. The green dashed line ends (○) where your bomb will fall. Dive so the ○ lands on a ▽ ship and press BOMB when it turns into a red ◇. Two hits sink any ship (8 bombs).</li>
      <li class="touch-only"><b>Dogfight</b>: red brackets mark enemy planes. Fire away with GUN (unlimited ammo).</li>
      <li class="pc-only"><b>Flight</b>: W/S (↑/↓) climb/dive, A/D (←/→) roll, Q/E rudder, Shift·R / Ctrl·F throttle</li>
      <li class="pc-only"><b>Gun</b>: Space or click fires the 20 mm cannon</li>
      <li class="pc-only"><b>Bombs</b>: the yellow ▽ marks battleships and carriers. The green dashed line ends (○) where your bomb will fall. Dive so the ○ lands on a ▽ ship and press B when it turns into a red ◇. Two hits sink any ship (8 bombs).</li>
      <li class="pc-only"><b>Dogfight</b>: red brackets mark enemy planes. Fire away with the gun (unlimited ammo).</li>
      <li class="pc-only"><b>Other</b>: G gear, V camera, middle-drag / Shift+drag to look around, T time warp, M map zoom, N wingman orders, K music, P pause, H help</li>
      <li class="pc-only"><b>Gamepad</b>: left stick to fly, right stick rudder, RT/LT gun, A bomb, Y camera, LB/RB throttle</li>
    </ul>
    <h3>Rearming and landing</h3>
    <ul>
      <li>When out of bombs, land on <b>Akagi</b> (off Pearl Harbor to the southwest) to restore bombs, ammo and damage.</li>
      <li class="touch-only">Near Akagi (within 3 km, below 600 m) press the <b>Land</b> button to land automatically.</li>
      <li class="pc-only">Near Akagi (within 3 km, below 600 m) press <b>L</b> to land automatically. To land manually, lower the gear (G) and approach slowly from astern.</li>
      <li class="touch-only">Take-off: hold BOOST, then drag the stick up once you have speed. Your wingmen join after take-off.</li>
      <li class="pc-only">Take-off: Shift for full power, then W (↑) to pull up once you have speed. Your wingmen join after take-off.</li>
    </ul>
    <h3>Tactics</h3>
    <ul>
      <li>Each airfield scrambles fighters while it still has parked fighters. Destroy them on the ground to stop launches.</li>
      <li>US carriers keep launching aircraft until they are sunk.</li>
      <li>Your wingmen fly behind you on either side and cover you.<span class="pc-only"> N switches between "cover me" and "free engage".</span></li>
    </ul>
    <button class="btn" id="helpClose">Close</button>`,
};
export function applyHTML() {
  document.documentElement.lang = LANG;
  for (const el of document.querySelectorAll('[data-i18n]')) {
    const k = el.dataset.i18n;
    if (el.dataset.ja === undefined) el.dataset.ja = el.innerHTML;
    el.innerHTML = LANG === 'en' && HTML_EN[k] ? HTML_EN[k] : el.dataset.ja;
  }
  for (const b of document.querySelectorAll('[data-lang]')) b.classList.toggle('active', b.dataset.lang === LANG);
  document.dispatchEvent(new Event('langchange'));
}
