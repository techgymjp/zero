// ゲーム本体
import * as THREE from 'three';
import { t, nm, shortName } from './i18n.js';
import { Terrain } from './world/terrain.js';
import { buildSky, buildLights, buildWater, updateSunShadow, cloudTexture, cloudLayout, FOG_COLOR } from './world/environment.js';
import { staticBillboards } from './fx/particles.js';
import { Effects } from './fx/effects.js';
import { initMaterials } from './models/aircraft.js';
import { Bullets, Bombs, Torpedoes } from './sim/weapons.js';
import { Ground } from './sim/ground.js';
import { PlayerFlight } from './sim/flight.js';
import { Aircraft } from './sim/aircraft.js';
import { setupShips, spawnWingmen, spawnFirstWave, Director, spawnAircraft } from './mission.js';
import { KAHUKU_START, ROUTE_WEST, ll } from './world/geo.js';
import { HUD } from './ui/hud.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { Music } from './music.js';
import { TouchControls, isTouchDevice } from './touch.js';
import { clamp, lerp, rand } from './util.js';
import { DECAL } from './models/aircraft.js';

export const DIFFS = {
  easy: { label: '易', playerDmg: 0.5, aaAcc: 0.6, aaDmg: 0.6, aaRate: 0.7, aiAimErr: 14, aiEvade: 0.35, playerFocus: 1.2, shipHp: 0.65, usCap: 9, capN: 2, launchInterval: 50, scrambleInterval: 70, waveFirst: 200, waveInterval: 110, waveSize: 6, lives: 5 },
  // 上手い人でクリア率 10% 前後になるよう、ボットのシミュレーションで調整した値
  normal: { label: '並', playerDmg: 0.21, aaAcc: 0.85, aaDmg: 0.45, aaRate: 1, aiAimErr: 14, aiEvade: 0.55, playerFocus: 0.9, shipHp: 0.85, usCap: 11, capN: 3, launchInterval: 38, scrambleInterval: 50, waveFirst: 240, waveInterval: 120, waveSize: 8, lives: 3, raidQuiet: 45, aiShipDmg: 0.2 },
  // 史実モード: 米軍は奇襲を受けて迎撃は少数。味方攻撃隊の爆撃・雷撃は史実どおりの威力
  hist: { label: '史', playerDmg: 0.21, aaAcc: 0.85, aaDmg: 0.45, aaRate: 1, aiAimErr: 14, aiEvade: 0.55, playerFocus: 0.9, shipHp: 0.85, usCap: 3, capN: 0, launchInterval: 1e9, scrambleInterval: 1e9, waveFirst: 1e9, waveInterval: 1e9, waveSize: 0, lives: 3, raidQuiet: 1e9, aiShipDmg: 1 },
  hard: { label: '難', playerDmg: 1.1, aaAcc: 1.1, aaDmg: 1.1, aaRate: 1.3, aiAimErr: 5, aiEvade: 0.8, playerFocus: 0.7, shipHp: 1.3, usCap: 20, capN: 4, launchInterval: 28, scrambleInterval: 38, waveFirst: 280, waveInterval: 140, waveSize: 4, lives: 2 },
};
export const US_TOTAL = 400;

export class Game {
  constructor(opts) {
    this.hist = opts.mode === 'hist'; // 史実モード
    this.diff = DIFFS[this.hist ? 'hist' : (opts.difficulty || 'normal')];
    this.state = 'loading';
    this.time = 0; this.missionTime = 0; this.timeScale = 1;
    this.aircraft = []; this.ships = []; this.aa = [];
    this.stats = { bbSunk: 0, cvSunk: 0, kills: 0, ground: 0, score: 0, shipDamage: 0, losses: 0, revives: 0 };
    this.lives = this.diff.lives;
    this.wingOrder = 'cover';
    this.camMode = 'chase';
    this.input = new Input();
    this.audio = opts.audio || new Audio();
    this.music = new Music(this.audio);
    this.isTouch = isTouchDevice();
  }

  async init(progress) {
    const step = async (msg, pct) => { progress(msg, pct); await new Promise(r => setTimeout(r, 30)); };
    const renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, isTouchDevice() ? 1 : 1.5));
    renderer.setSize(innerWidth, innerHeight);
    renderer.shadowMap.enabled = !isTouchDevice(); renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.55;
    document.getElementById('view').appendChild(renderer.domElement);
    this.renderer = renderer;
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(FOG_COLOR, 0.000028);
    this.scene = scene;
    this.camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.3, 400000);
    addEventListener('resize', () => {
      renderer.setSize(innerWidth, innerHeight);
      this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix();
    });
    await step(t('空と海を生成中…'), 5);
    buildSky(scene, renderer);
    this.lights = buildLights(scene);
    this.water = buildWater(); scene.add(this.water);
    await step(t('オアフ島の地形を生成中…'), 15);
    this.terrain = new Terrain();
    scene.add(this.terrain.mesh);
    await step(t('雲を生成中…'), 45);
    this.clouds = staticBillboards(cloudLayout(), cloudTexture(), [1, 1, 1, 0.8]);
    scene.add(this.clouds.mesh);
    this.fx = new Effects(scene);
    initMaterials();
    await step(t('艦艇を建造中…'), 55);
    this.bullets = new Bullets(this); this.bombs = new Bombs(this); this.torpedoes = new Torpedoes(this);
    setupShips(this);
    await step(t('飛行場を構築中…'), 75);
    this.ground = new Ground(this);
    this.hud = new HUD(this);
    this.director = new Director(this);
    // 米軍機 総数 400機: 地上駐機 + 哨戒機 + 空母搭載機
    const parked = this.ground.targets.filter(t => t.kind === 'parked').length;
    const capTotal = this.diff.capN * 4;
    const cvTotal = Math.max(30, US_TOTAL - parked - capTotal);
    this.usCarriers.forEach((cv, i) => { cv.airGroup = Math.floor(cvTotal / 3) + (i < cvTotal % 3 ? 1 : 0); });
    this.usLost = 0;
    await step(t('音声を準備中…'), 85);
    this.audio.init();
    await Promise.all([this.audio.prepare(), this.music.prerender()]);
    await step(t('攻撃隊 発進準備…'), 95);
    // シェーダーを事前コンパイル
    renderer.compile(scene, this.camera);
    progress(t('準備完了'), 100);
  }

  usRemaining() {
    const parked = this.ground.targets.filter(t => t.kind === 'parked' && t.alive).length;
    const air = this.aircraft.filter(a => a.alive && a.side === 'us').length;
    const cv = this.usCarriers.reduce((s, c) => s + (c.sunk ? 0 : c.airGroup), 0);
    return parked + air + cv;
  }

  start() {
    this.state = 'play';
    this.audio.init();
    this.music.start();
    if (this.isTouch) { this.input.touchUI = new TouchControls(this.input); this.input.touchUI.hud = this.hud; this.hud.forceCompact = true; this.hud.resize(); if (this.hist) this.input.touchUI.root.querySelector('.tb.bomb').style.display = 'none'; }
    this.spawnPlayer();
    // 第一次攻撃隊はカフク岬上空から西回りルートで進撃
    if (this.hist) {
      // 史実: 第一次攻撃隊は機動部隊の上空で集合し、カフク岬からオアフ島中央を南下して真珠湾へ
      const ak = this.akagi.pos;
      const kp = new THREE.Vector3(ak.x, 3000, ak.z).addScaledVector(this.akagi.fwd, 2500);
      const kf = new THREE.Vector3(KAHUKU_START[0] - kp.x, 0, KAHUKU_START[1] - kp.z).normalize();
      spawnFirstWave(this, kp, kf, [KAHUKU_START, ll(-158.03, 21.50), ll(-158.00, 21.40)]);
      this.aaFactor = 0;
    } else {
      const kp = new THREE.Vector3(KAHUKU_START[0], 3000, KAHUKU_START[1]);
      const kf = new THREE.Vector3(ROUTE_WEST[0][0] - kp.x, 0, ROUTE_WEST[0][1] - kp.z).normalize();
      spawnFirstWave(this, kp, kf);
      this.director.initialCAP();
    }
    setTimeout(() => this.message(t('赤城より発艦せよ'), 'info'), 1000);
    this.lastFrame = performance.now();
    requestAnimationFrame(() => this.loop());
  }

  // 空母赤城の甲板（艦尾寄り）から発艦
  // here=true: 撃墜された場所の上空から（リワード広告での復活）
  spawnPlayer(here = false) {
    const opts = { isPlayer: true, name: '小隊長機', modelOpts: { code: DECAL.AI101, leader: true, bombs: !this.hist } }; // 史実: 制空隊の零戦は爆弾を積まない
    const ac = new Aircraft(this, 'zero', opts);
    ac.stats = this.stats;
    if (here && this.lastPlayer) {
      const lp = this.lastPlayer;
      const pos = lp.pos.clone();
      pos.y = Math.max(pos.y, this.terrain.groundAt(pos.x, pos.z) + 600);
      const fwd = lp.fwd.clone().setY(0);
      if (fwd.lengthSq() < 1e-4) fwd.set(0, 0, 1);
      fwd.normalize();
      ac.setPose(pos, fwd, 130);
      ac.brain = new PlayerFlight(ac, this);
      ac.throttle = 0.85;
    } else {
      const ak = this.akagi;
      const pos = ak.localToWorld(new THREE.Vector3(0, ak.carrier.deckY + 1.95, -ak.L * 0.32));
      const fwd = ak.fwd.clone();
      ac.setPose(pos, fwd, 0);
      ac.brain = new PlayerFlight(ac, this);
      ac.brain.gear = true;
      ac.brain.onGround = { kind: 'deck', ship: ak };
      ac.brain.groundYaw = Math.atan2(fwd.x, fwd.z);
      ac.vel.copy(ak.vel);
      ac.throttle = 0;
    }
    this.aircraft.push(ac);
    this.player = ac;
    this.camPos = null;
    this.rearmed = true; this.rearmT = null; // 出撃時は満載なので補給しない
    // 列機: 生き残りは新しい長機に付き、欠けていれば発艦後に合流
    const alive = (this.wingmen || []).filter(w => w.alive);
    for (const w of alive) if (w.brain) w.brain.leader = ac;
    if (alive.length < 2) this.pendingWingmen = true;
  }

  message(t, k) { this.hud?.message(t, k); }

  // ---- イベント ----
  onAircraftKilled(ac, attacker) {
    // 史実モードの結果用: 撃墜された米軍機と、失われた味方機（プレイヤー以外）
    if (ac.side === 'us') this.usAirDown = (this.usAirDown || 0) + 1;
    else if (!ac.isPlayer) this.jpLost = (this.jpLost || 0) + 1;
    if (ac.side === 'us') {
      this.usLost++;
      if (attacker && attacker.isPlayer) {
        this.stats.kills++; this.stats.score += ac.spec.score;
        this.message(t('{n} 撃墜', { n: nm(ac.name) }), 'normal'); this.audio.beep();
      }
    } else if (ac.wingman) this.message(t('{n} 被撃墜', { n: nm(ac.name) }), 'bad');
    if (ac.isPlayer) this.onPlayerDown();
  }
  onPlayerHit(d) { this.hud.hitFlash = Math.min(0.5, this.hud.hitFlash + d * 0.02); this.audio.hit(); }
  onShipSunk(s, owner) {
    const byP = owner && owner.isPlayer;
    if (s.cls === 'BB') this.stats.bbSunk++;
    if (s.cls === 'CV') this.stats.cvSunk++;
    if (s.isTarget) this.stats.score += byP ? (s.cls === 'CV' ? 1500 : 1200) : 300;
    else if (byP) this.stats.score += 300;
    this.message(t('{n} 撃沈！', { n: shortName(s.name) }), 'big');
    // 史実モード: 実際の被害を短く添える
    if (this.hist) {
      const note = { '戦艦アリゾナ': '戦艦アリゾナ 前部弾薬庫が誘爆し爆沈', '戦艦オクラホマ': '戦艦オクラホマ 魚雷多数を受け転覆', '標的艦ユタ': '標的艦ユタ 転覆' }[s.name];
      if (note) setTimeout(() => this.message(t(note), 'info'), 1800);
    }
    if (this.stats.bbSunk >= 8 && this.stats.cvSunk >= 3 && this.state === 'play') setTimeout(() => this.finish(true), 4000);
  }
  onGroundDestroyed(t, owner) {
    if (owner && owner.isPlayer) {
      this.stats.ground++; this.stats.score += t.score || 50;
      if (t.kind === 'parked' && t.type !== 'b17' && t.type !== 'pby') this.usLost++;
    } else if (t.kind === 'parked') this.usLost++;
  }
  onTouchdown(surf, arrest) {
    if (surf.kind === 'deck') {
      this.message(t('着艦'), 'info');
      this.stats.score += 200;
      // 史実モード: 帰投命令のあとに赤城へ着艦すれば作戦完了
      if (this.hist && this.recall && this.state === 'play') setTimeout(() => this.finish(true), 2500);
    }
  }
  onTakeoff() { if (this.director) this.director.quietT = Math.max(this.director.quietT, this.diff.raidQuiet - 10); }
  playerCrash(reason) {
    const p = this.player;
    if (!p || !p.alive) return;
    this.message(reason, 'bad');
    this.fx.explosion(p.pos, 2.5); this.audio.explosion(p.pos, 1.5);
    p.hp = 0; p.alive = false; p.remove();
    this.onPlayerDown();
  }
  onPlayerCrashed() {}
  onPlayerDown() {
    if (this.state !== 'play') return;
    this.stats.losses++;
    this.lives--;
    this.state = 'dead';
    this.deadT = 0;
    this.lastPlayer = this.player;
    this.audio.setEngine(0, 0, false);
    setTimeout(() => {
      if (this.state !== 'dead') return;
      if (this.lives <= 0) { if (!this.ui.offerContinue || !this.ui.offerContinue()) this.finish(false); }
      else this.ui.showRespawn();
    }, 3500);
  }
  respawn() {
    this.ui.hideRespawn();
    this.state = 'play';
    this.spawnPlayer();
  }
  // リワード広告: 残機を減らさずに、撃墜された場所の上空から復活
  reviveHere() {
    this.ui.hideRespawn();
    this.lives++;
    this.stats.revives++;
    this.state = 'play';
    this.spawnPlayer(true);
  }
  finish(win) {
    if (this.state === 'over') return;
    this.state = 'over';
    this.audio.setEngine(0, 0, false);
    this.ui.showResult(win, this.stats, this.missionTime, this.usRemaining());
  }

  autoLand() {
    const pl = this.player, ak = this.akagi;
    if (!pl || !pl.alive || pl.brain.onGround) return;
    if (pl.pos.distanceTo(ak.pos) > 3000 || pl.pos.y > 600) return;
    const pos = ak.localToWorld(new THREE.Vector3(0, ak.carrier.deckY + 1.95, -ak.L * 0.15));
    pl.pos.copy(pos); pl.vel.copy(ak.vel);
    const fl = pl.brain;
    fl.gear = true; fl.onGround = { kind: 'deck', ship: ak }; fl.groundYaw = Math.atan2(ak.fwd.x, ak.fwd.z); fl.arrest = false;
    fl.deckLocal = null; fl.deckShip = null; // 前回の発艦時の甲板位置が残っていると、そこへ引き戻されて海に落ちる
    pl.throttle = 0;
    this.message(t('着艦'), 'info');
    if (this.hist && this.recall && this.state === 'play') setTimeout(() => this.finish(true), 2500);
  }

  rearm() {
    const pl = this.player;
    // 爆弾・弾薬・機体修理
    pl.hp = pl.maxHp; pl.onFire = false;
    if (pl.smoke) { pl.smoke.dead = true; pl.smoke = null; }
    pl.ammo = pl.guns.map(g => (g.ammoMax ?? (g.ammo === 'mg20' ? 250 : 400)) * g.pos.length);
    for (const s of pl.model.userData.stores) if (!s.parent) pl.model.add(s);
    this.message(t('補給完了'), 'info');
    this.pendingWingmen = true;
  }

  dropBomb() {
    const pl = this.player;
    const st = pl.model.userData.stores.filter(s => s.parent);
    if (!st.length) { this.message(t('爆弾なし（赤城で補給）'), 'bad'); return; }
    const pick = st.find(s => s.userData.kind === 250) || st[0];
    pl.model.position.copy(pl.pos); pl.model.quaternion.copy(pl.quat); pl.model.updateMatrixWorld(true);
    const wp = pick.getWorldPosition(new THREE.Vector3());
    pl.model.remove(pick);
    this.bombs.drop(wp, pl.vel.clone().add(new THREE.Vector3(0, -1, 0)), pick.userData.kind, 'jp', pl, pl.quat);
    this.audio.bombRelease();
  }

  // ---- メインループ ----
  loop() {
    if (this.destroyed) return;
    requestAnimationFrame(() => this.loop());
    const now = performance.now();
    let dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    const inp = this.input;
    inp.update(dt);
    if (inp.hit('KeyP') || inp.hit('Escape')) {
      if (this.state === 'play') this.ui.pauseGame();
      else if (this.state === 'pause') this.ui.resumeGame();
    }
    if (this.state === 'play' || this.state === 'dead') {
      this.handleKeys();
      // ゲーム全体を 1.25 倍速で進行（スピード感）
      const sim = this.timeScale * 1.25 * dt;
      const steps = Math.ceil(sim / (1 / 60) - 1e-6);
      const sdt = sim / Math.max(1, steps);
      for (let i = 0; i < steps; i++) this.step(sdt);
    }
    // ポーズ中・撃墜後は加速音を止める
    if (this.audio.boosting && (this.state !== 'play' || !this.player || !this.player.alive)) this.audio.setBoost(false);
    this.updateCamera(dt);
    this.fx.streaks.begin(); this.bullets.draw(this.fx.streaks); this.drawWindLines(); this.fx.streaks.end();
    this.water.material.uniforms.uTime.value = this.time;
    this.renderer.render(this.scene, this.camera);
    this.hud.draw(dt);
    inp.endFrame();
  }

  handleKeys() {
    const inp = this.input, pl = this.player;
    if (inp.hit('KeyV')) { this.camMode = { chase: 'cockpit', cockpit: 'far', far: 'chase' }[this.camMode]; }
    if (inp.hit('KeyM')) this.hud.mapZoom = this.hud.mapZoom === 1 ? 2 : 1; // 25km ⇔ 12km
    if (inp.hit('KeyT')) {
      const near = this.aircraft.some(a => a.alive && a.side === 'us' && pl && a.pos.distanceTo(pl.pos) < 4000);
      if (this.timeScale > 1) this.timeScale = this.timeScale === 4 ? 8 : 1;
      else if (!near) this.timeScale = 4;
      else this.message(t('敵機接近 加速不可'), 'bad');
    }
    if (inp.hit('KeyN')) { this.wingOrder = this.wingOrder === 'free' ? 'cover' : 'free'; this.message(t(this.wingOrder === 'free' ? '列機：自由戦闘' : '列機：援護'), 'info'); }
    if (inp.hit('KeyH')) this.ui.toggleHelp();
    if (inp.hit('KeyK')) { const on = this.music.toggle(); this.message(t(on ? 'BGM 入' : 'BGM 切')); this.ui.syncBgm?.(on); }
    if (this.state !== 'play' || !pl || !pl.alive) return;
    if (inp.hit('KeyB') && !this.hist) this.dropBomb();
    if (inp.hit('KeyL')) this.autoLand();
    if (this.timeScale > 1 && this.aircraft.some(a => a.alive && a.side === 'us' && a.pos.distanceTo(pl.pos) < 3000)) { this.timeScale = 1; this.message(t('敵機接近'), 'bad'); }
  }

  step(dt) {
    this.time += dt; this.missionTime += dt;
    for (const s of this.ships) s.update(dt, this.time);
    for (const a of this.aircraft) a.update(dt);
    this.aircraft = this.aircraft.filter(a => !a.removed);
    for (const b of this.aa) b.update(dt);
    this.bullets.update(dt); this.bombs.update(dt); this.torpedoes.update(dt);
    if (this.state === 'play') this.director.update(dt);
    this.fx.update(dt);
    const pl = this.player;
    if (pl && pl.alive && this.state === 'play') {
      if (pl.onFire) pl.damage(dt * 2.5, null);
      // 甲板上で停止 → 補給
      const g = pl.brain.onGround;
      if (g && g.kind === 'deck' && g.ship === this.akagi) {
        const rel = pl.vel.clone().sub(g.ship.vel).length();
        if (rel < 2) {
          if (this.rearmT === undefined || this.rearmT === null) this.rearmT = 4;
          this.rearmT -= dt;
          if (this.rearmT <= 0 && !this.rearmed) { this.rearm(); this.rearmed = true; }
        }
      } else { this.rearmT = null; this.rearmed = false; }
      // 列機の合流
      if (this.pendingWingmen && !pl.brain.onGround && pl.pos.y > 300) {
        this.pendingWingmen = false;
        const alive = (this.wingmen || []).filter(w => w.alive);
        if (alive.length < 2) {
          for (const w of alive) w.remove();
          this.wingmen = spawnWingmen(this, pl);
        }
      }
      // 加速ボタン（スマホ）またはスロットル増（PC）を押している間
      const inp = this.input;
      this.audio.setBoost(!!(inp.touch ? inp.touch.boost : inp.throttle > 0));
      this.audio.setEngine(pl.throttle, pl.vel.length(), true);
    }
  }

  // 機体の周りを流れる風切り線（スピード感）
  drawWindLines() {
    const pl = this.player;
    if (!pl || !pl.alive || this.state === 'pause') return;
    const v = pl.vel.length();
    const a = clamp((v - 90) / 80, 0, 1) * 0.35;
    if (a <= 0.01) return;
    const dir = pl.vel.clone().normalize();
    const cam = this.camera.position;
    if (!this.windPts) this.windPts = [];
    const spawn = (p, near) => {
      const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
      const up = new THREE.Vector3().crossVectors(side, dir);
      const r = 4 + Math.random() * 14, th = Math.random() * Math.PI * 2;
      return p.copy(cam).addScaledVector(dir, (near ? 5 : 30) + Math.random() * 50).addScaledVector(side, Math.cos(th) * r).addScaledVector(up, Math.sin(th) * r);
    };
    while (this.windPts.length < 45) this.windPts.push(spawn(new THREE.Vector3(), true));
    const len = Math.min(0.06, 12 / v);
    for (const p of this.windPts) {
      const rel = p.clone().sub(cam);
      if (rel.dot(dir) < -3 || rel.length() > 90) spawn(p, false);
      this.fx.streaks.add(p.x, p.y, p.z, p.x - pl.vel.x * len, p.y - pl.vel.y * len, p.z - pl.vel.z * len, 1, 1, 1, a, 0.035);
    }
  }

  updateCamera(dt) {
    const cam = this.camera;
    const pl = this.player && this.player.alive ? this.player : null;
    const target = pl || this.lastPlayer;
    if (!target) return;
    const inp = this.input;
    this.orbit = this.orbit || { yaw: 0, pitch: 0 };
    if (inp.drag.active) { this.orbit.yaw -= inp.drag.dx * 0.005; this.orbit.pitch = clamp(this.orbit.pitch + inp.drag.dy * 0.004, -1.2, 1.2); }
    else { this.orbit.yaw *= 0.92; this.orbit.pitch *= 0.92; }
    inp.drag.dx = inp.drag.dy = 0;
    if (pl && this.camMode === 'cockpit') {
      const p = new THREE.Vector3(0, 0.98, -0.25).applyQuaternion(pl.quat).add(pl.pos);
      cam.position.copy(p);
      const q = pl.quat.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-this.orbit.pitch, Math.PI + this.orbit.yaw * 2, 0, 'YXZ')));
      cam.quaternion.copy(q);
      pl.model.userData.prop.visible = true;
    } else {
      const dist = this.camMode === 'far' ? 45 : 13.5;
      const height = this.camMode === 'far' ? 10 : 5.4; // 機体を画面の下寄りに置き、照準と重ならないように
      const back = target.fwd.clone().multiplyScalar(-dist).applyAxisAngle(target.up, this.orbit.yaw);
      const desired = target.pos.clone().add(back).addScaledVector(target.up, height + this.orbit.pitch * dist);
      if (!this.camPos) this.camPos = desired.clone();
      this.camPos.lerp(desired, 1 - Math.exp(-dt * 10));
      if (pl) this.camPos.addScaledVector(pl.vel, 0); 
      const gh = this.terrain.groundAt(this.camPos.x, this.camPos.z) + 1.5;
      if (this.camPos.y < gh) this.camPos.y = gh;
      cam.position.copy(this.camPos);
      cam.up.lerp(target.up, 1 - Math.exp(-dt * 4)).normalize();
      cam.lookAt(target.pos.clone().addScaledVector(target.fwd, 45));
    }
    // 速度に応じて視野を広げ、高速時はわずかに揺らす
    const v = target.vel.length();
    const sp = clamp((v - 70) / 110, 0, 1);
    const fov = 60 + sp * 16;
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix(); }
    if (pl && this.camMode !== 'cockpit') {
      const sh = clamp((v - 120) / 60, 0, 1) * 0.07;
      cam.position.x += (Math.random() - 0.5) * sh; cam.position.y += (Math.random() - 0.5) * sh;
    }
    this.audio.listener = cam.position;
    updateSunShadow(this.lights.sun, target.pos);
  }
}
