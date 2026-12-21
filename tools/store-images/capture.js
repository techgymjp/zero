const { chromium } = require('playwright');
// ストア用の生のゲーム画面を撮る: node tools/store-images/capture.js <言語> [場面 1,2,..] [fg]
// 事前に python3 -m http.server 8123 をリポジトリのルートで起動しておく。出力: tools/store-images/raw/<言語>-<場面>.jpg
const path = require('path');
const RAW = path.join(__dirname, 'raw');
const lang = process.argv[2] || 'en';
const FG = process.argv[4] === 'fg';
const only = process.argv[3] ? process.argv[3].split(',').map(Number) : [1,2,3,4,5];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const shot = async (n, setup, wait) => {
    const ctx = await b.newContext({ viewport: FG ? { width: 1024, height: 500 } : { width: 896, height: 504 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    await ctx.addInitScript(() => { try { sessionStorage.setItem('zero.autostart', 'normal'); } catch (e) {} });
    const p = await ctx.newPage();
    p.on('pageerror', e => console.log('ERR', e.message));
    await p.goto('http://localhost:8123/?lang=' + encodeURIComponent(lang));
    await p.waitForFunction(() => window.game && window.game.player && window.game.state === 'play', null, { timeout: 300000 });
    await p.waitForTimeout(2500);
    const info = await p.evaluate(setup);
    if (n > 1) await p.evaluate(() => { window.game.hud.msgs = []; }); // 発艦の指示などの表示を消す
    await p.waitForTimeout(wait);
    await p.evaluate(() => { window.game.timeScale = 0; });
    await p.waitForTimeout(1200);
    if (FG) await p.evaluate(() => { document.getElementById('hud').style.display = 'none'; document.querySelectorAll('.tb, #touch, .touch-ui').forEach(e => e.style.display = 'none'); });
    await p.screenshot({ path: path.join(RAW, FG ? `feature-bg-${n}.jpg` : `${lang}-${n}.jpg`), type: 'jpeg', quality: 92 });
    // 確認用: 最後の場面のあと結果画面も撮る（CHECK_DIR を指定したとき）
    if (process.env.CHECK_DIR && n === 5) {
      await p.evaluate(() => { window.game.timeScale = 1; window.game.finish(true); });
      await p.waitForTimeout(2500);
      await p.screenshot({ path: path.join(process.env.CHECK_DIR, `result-${lang}.png`) });
    }
    console.log(lang, n, JSON.stringify(info));
    await ctx.close();
  };
  const S = {
    1: [() => 'deck', 2500],
    2: [() => { const g = window.game, pl = g.player, V = pl.pos.constructor;
      const pos = new V(-1500, 1100, -9000); const f = new V(0 - pos.x, -900, 1500 - pos.z).normalize();
      pl.brain.onGround = null; pl.brain.gear = false; pl.setPose(pos, f, 125); pl.throttle = 0.8; g.camPos = null; return 'fly'; }, 1500],
    3: [() => { const g = window.game, pl = g.player, V = pl.pos.constructor;
      const s = g.ships.find(s => /メリーランド/.test(s.name)) || g.ships.find(s => s.isTarget);
      const tgt = s.pos.clone(); tgt.y = 0;
      const h = new V(-0.55, 0, 1).normalize();
      const f = h.clone().multiplyScalar(Math.cos(0.75)); f.y = -Math.sin(0.75); f.normalize();
      const aim = tgt.clone().addScaledVector(h, window.__ahead || 120);
      const pos = aim.clone().addScaledVector(f, -1300);
      pl.brain.onGround = null; pl.brain.gear = false; pl.setPose(pos, f, 150); pl.throttle = 0.5; g.camPos = null; return [s.name, pos.y|0]; }, 900],
    4: [() => { const g = window.game, pl = g.player, V = pl.pos.constructor;
      const pos = new V(2600, 650, 4200); const f = new V(-1, -0.12, -0.8).normalize();
      pl.brain.onGround = null; pl.brain.gear = false; pl.setPose(pos, f, 130); pl.throttle = 0.8; g.camPos = null;
      const us = g.aircraft.filter(a => a.alive && a.side === 'us' && a.pos.y > 150);
      const e = us[0];
      if (e) { const ep = pos.clone().addScaledVector(f, 110); ep.y += 14; ep.x -= 10; const ef = new V(f.x + f.z * 0.8, 0, f.z - f.x * 0.8).normalize(); e.setPose(ep, ef, 120); window.__e = e; }
      return [us.length, e && e.type]; }, 60],
    5: [() => { const g = window.game, pl = g.player, V = pl.pos.constructor;
      const s = g.ships.find(s => /オクラホマ/.test(s.name));
      const h = new V(-0.4, 0, 1).normalize();
      const pos = s.pos.clone().addScaledVector(h, -800); pos.y = 300;
      const f = s.pos.clone().sub(pos); f.y = -300; f.normalize();
      pl.brain.onGround = null; pl.brain.gear = false; pl.setPose(pos, f, 120); pl.throttle = 0.7; g.camPos = null;
      setTimeout(() => s.sink(pl), 300); return s.name; }, 2600],
  };
  for (const n of only) await shot(n, S[n][0], S[n][1]);
  await b.close();
})();
