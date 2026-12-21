// Google Play のスクリーンショット（1920x1080）とフィーチャーグラフィック（1024x500）を言語ごとに作る
// 使い方: node tools/store-images/compose.js   （Playwright と Noto フォントが必要）
// 出力: fastlane/metadata/android/<locale>/images/phoneScreenshots/1..5.png, featureGraphic.png
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const dir = __dirname, root = path.resolve(dir, '../..');
const caps = JSON.parse(fs.readFileSync(path.join(dir, 'captions.json'), 'utf8'));
const titles = JSON.parse(fs.readFileSync(path.join(dir, 'titles.json'), 'utf8'));
const only = process.argv.slice(2);
// ストアの言語コード → ゲームの言語コード
const GAME = { 'ja-JP': 'ja', 'en-US': 'en', 'es-419': 'es', 'pt-BR': 'pt', 'de-DE': 'de', 'fr-FR': 'fr', 'it-IT': 'it', 'ko-KR': 'ko',
  'zh-TW': 'zh-TW', id: 'id', 'ru-RU': 'ru', vi: 'vi', 'tr-TR': 'tr', th: 'th', ar: 'ar' };
const FONT = {
  ja: "'Noto Serif CJK JP'", ko: "'Noto Serif CJK KR'", zh: "'Noto Serif CJK TC'",
  th: "'Noto Serif Thai'", ar: "'Noto Naskh Arabic'",
};
const font = (loc) => `${FONT[loc.slice(0, 2)] || "'Noto Serif'"}, 'Noto Serif', 'Noto Sans Symbols2', serif`;
const img = (f) => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(dir, 'raw', f)).toString('base64');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function shotHTML(loc, i, cap) {
  const raw = `${GAME[loc]}-${i}.jpg`; // その言語のゲーム画面（raw/ に撮ったもの）
  const rtl = loc === 'ar';
  return `<!doctype html><html lang="${loc}" dir="${rtl ? 'rtl' : 'ltr'}"><meta charset="utf-8"><style>
  html,body{margin:0;width:1920px;height:1080px;overflow:hidden;background:linear-gradient(#1c2128,#0d1013);}
  .bar{position:absolute;top:0;left:0;right:0;height:10px;background:#c8202a}
  .cap{position:absolute;top:10px;left:60px;right:60px;height:190px;display:flex;align-items:center;justify-content:center;
    font-family:${font(loc)};font-weight:700;color:#f6eedb;text-align:center;line-height:1.15;text-shadow:0 4px 14px rgba(0,0,0,.7)}
  .frame{position:absolute;left:50%;top:205px;transform:translateX(-50%);width:1540px;height:866px;border:4px solid #d9b45a;box-shadow:0 10px 40px rgba(0,0,0,.6)}
  .frame img{width:100%;height:100%;display:block}
  </style><div class="bar"></div><div class="cap" id="c">${esc(cap)}</div><div class="frame"><img src="${img(raw)}"></div>
</html>`;
}
// タイトルはコロンの後で改行し、「作品名」と「説明」の2行に分ける
function titleHTML(title) {
  const m = title.match(/^(.+?(?:：|\s?:))\s*(.+)$/);
  return m ? `<span style="font-size:1.3em">${esc(m[1])}</span><br>${esc(m[2])}` : esc(title);
}
function featureHTML(loc, title) {
  const rtl = loc === 'ar';
  return `<!doctype html><html lang="${loc}" dir="${rtl ? 'rtl' : 'ltr'}"><meta charset="utf-8"><style>
  html,body{margin:0;width:1024px;height:500px;overflow:hidden;background:#000}
  img{position:absolute;inset:0;width:1024px;height:500px;object-fit:cover}
  .shade{position:absolute;inset:0;background:linear-gradient(${rtl ? 'to left' : 'to right'},rgba(8,10,12,.92) 0,rgba(8,10,12,.8) 40%,rgba(8,10,12,0) 70%)}
  .bar{position:absolute;top:0;left:0;right:0;height:6px;background:#c8202a}
  .t{position:absolute;top:50%;transform:translateY(-50%);${rtl ? 'right' : 'left'}:48px;width:640px;max-height:400px;
    font-family:${font(loc)};font-weight:700;color:#f6eedb;line-height:1.2;text-shadow:0 3px 10px rgba(0,0,0,.8)}
  </style><img src="${img('feature-bg.jpg')}"><div class="shade"></div><div class="bar"></div>
  <div class="t" id="t">${titleHTML(title)}</div></html>`;
}

// 文字が枠に収まるまで小さくする（フォントの読み込み後に測る）
async function fit(page, id, start, min, padY) {
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(([id, start, min, padY]) => {
    const c = document.getElementById(id);
    const over = () => c.scrollWidth > c.clientWidth + 1 || c.scrollHeight > c.clientHeight + 12 - padY;
    // まず1行のまま縮め、それでも入らなければ折り返す
    let s = start; c.style.whiteSpace = 'nowrap'; c.style.fontSize = s + 'px';
    while (over() && s > min * 1.4) { s -= 2; c.style.fontSize = s + 'px'; }
    if (over()) { c.style.whiteSpace = 'normal'; s = start; c.style.fontSize = s + 'px'; while (over() && s > min) { s -= 2; c.style.fontSize = s + 'px'; } }
  }, [id, start, min, padY]);
}

(async () => {
  const b = await chromium.launch();
  for (const loc of Object.keys(caps).filter(k => !k.startsWith('_') && (!only.length || only.includes(k)))) {
    const out = path.join(root, 'fastlane/metadata/android', loc, 'images');
    fs.mkdirSync(path.join(out, 'phoneScreenshots'), { recursive: true });
    for (let i = 1; i <= caps[loc].length; i++) {
      const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
      await p.setContent(shotHTML(loc, i, caps[loc][i - 1]), { waitUntil: 'load' });
      await fit(p, 'c', 104, 40, 0);
      await p.screenshot({ path: path.join(out, 'phoneScreenshots', `${i}.png`) });
      await p.close();
    }
    if (titles[loc]) {
      const f = await b.newPage({ viewport: { width: 1024, height: 500 } });
      await f.setContent(featureHTML(loc, titles[loc]), { waitUntil: 'load' });
      await fit(f, 't', 58, 22, 0);
      await f.screenshot({ path: path.join(out, 'featureGraphic.png') });
      await f.close();
    } else console.log(`${loc}: titles.json にタイトルがないため featureGraphic は作らない`);
    console.log(loc, 'done');
  }
  await b.close();
})();
