/* 铁翼苍穹 · IRON WINGS —— 简化版 3D 空战前端
 * 技术栈：Three.js（本地 three.min.js，全局 THREE）+ 原生 JS
 * 后端接口：/api/me /api/register /api/login /api/logout /api/save（见 app.py）
 */
(function () {
  'use strict';

  /* ============================================================
   * 基础工具
   * ============================================================ */
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const fmt = (n) => Math.round(n).toLocaleString('zh-CN');
  const fmtTime = (sec) => {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    return String(m).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  };
  function setText(el, val) {
    if (el && el.__txt !== val) { el.__txt = val; el.textContent = val; }
  }

  /* ============================================================
   * 配置数据
   * ============================================================ */
  const JET_ORDER = ['f16', 'mig29', 'fa18', 'rafale', 'typhoon', 'su27', 'f15', 'f14', 'f35', 'su57', 'f22', 'j20'];
  const JETS = {
    f16:      { name: 'F-16 战隼',      role: '轻型多用途', price: 0,    speed: 1.00, agility: 1.00, armor: 1.00, gun: 1.00, missile: 4, twinTail: false, canard: false, desc: '均衡的经典机型，格斗与容错都很稳，新手首选。' },
    mig29:    { name: 'MiG-29 支点',    role: '高速截击',   price: 0,    speed: 1.08, agility: 0.98, armor: 0.95, gun: 1.02, missile: 4, twinTail: true,  canard: false, desc: '速度见长，装甲稍薄，适合打了就跑。' },
    fa18:     { name: 'F/A-18 大黄蜂',  role: '多用途',     price: 0,    speed: 0.96, agility: 1.02, armor: 1.10, gun: 1.05, missile: 6, twinTail: true,  canard: false, desc: '皮实耐打，导弹挂载多，稳健型选手。' },
    rafale:   { name: '阵风',           role: '高机动',     price: 0,    speed: 0.98, agility: 1.12, armor: 1.00, gun: 1.00, missile: 5, twinTail: false, canard: true,  desc: '鸭翼布局，转向灵活，狗斗利器。' },
    typhoon:  { name: '台风',           role: '极速截击',   price: 0,    speed: 1.12, agility: 1.05, armor: 0.95, gun: 1.00, missile: 4, twinTail: false, canard: true,  desc: '起步赠送机里最快的一架，抢占先机。' },
    su27:     { name: 'Su-27 侧卫',     role: '重型制空',   price: 1200, speed: 1.05, agility: 1.04, armor: 1.15, gun: 1.02, missile: 6, twinTail: true,  canard: false, desc: '航程与载弹兼备的重型选手。' },
    f15:      { name: 'F-15 鹰',        role: '制空霸主',   price: 1800, speed: 1.10, agility: 0.98, armor: 1.20, gun: 1.08, missile: 6, twinTail: true,  canard: false, desc: '空战王牌，火力与装甲俱佳。' },
    f14:      { name: 'F-14 雄猫',      role: '远程导弹',   price: 1800, speed: 1.06, agility: 0.92, armor: 1.05, gun: 0.96, missile: 8, twinTail: true,  canard: false, desc: '可变后掠翼，导弹挂载全场最多。' },
    f35:      { name: 'F-35 闪电II',    role: '隐身多用途', price: 3500, speed: 1.00, agility: 1.08, armor: 1.25, gun: 1.12, missile: 6, twinTail: false, canard: false, desc: '隐身涂装与高生存力，综合性能优秀。' },
    su57:     { name: 'Su-57 重罪犯',   role: '超机动',     price: 5000, speed: 1.18, agility: 1.12, armor: 1.10, gun: 1.10, missile: 6, twinTail: true,  canard: true,  desc: '极速与超机动并存，五级升级后宛如鬼魅。' },
    f22:      { name: 'F-22 猛禽',      role: '隐身制空',   price: 6500, speed: 1.16, agility: 1.15, armor: 1.15, gun: 1.15, missile: 6, twinTail: true,  canard: false, desc: '制空天花板，火力与机动全面压制。' },
    j20:      { name: '歼-20 威龙',     role: '终极威龙',   price: 8000, speed: 1.15, agility: 1.14, armor: 1.20, gun: 1.12, missile: 8, twinTail: true,  canard: true,  desc: '威龙展翼，攻防一体的终极座驾。' }
  };

  const SKIN_ORDER = ['gray', 'stealth', 'navy', 'desert', 'aggressor', 'silver', 'rainbow'];
  const SKINS = {
    gray:      { name: '经典灰',   color: 0x8d98a4, price: 0,    metal: 0.25 },
    stealth:   { name: '隐身黑',   color: 0x23272e, price: 800,  metal: 0.55 },
    navy:      { name: '海军蓝',   color: 0x2c5c8f, price: 800,  metal: 0.40 },
    desert:    { name: '沙漠黄',   color: 0xc9a86a, price: 800,  metal: 0.25 },
    aggressor: { name: '假想敌绿', color: 0x4d6b4f, price: 1200, metal: 0.30 },
    silver:    { name: '铬银',     color: 0xd9dee6, price: 1500, metal: 0.85 },
    rainbow:   { name: '彩虹',     color: 0xff5a7a, price: 5000, metal: 0.50, rainbow: true }
  };

  const UPGRADES = {
    gun:     { name: '机炮', desc: '提升机炮伤害与射速', base: 200, growth: 1.60 },
    missile: { name: '导弹', desc: '提升挂载量与再装填速度', base: 250, growth: 1.60 },
    armor:   { name: '装甲', desc: '提升机体生命值', base: 200, growth: 1.50 },
    engine:  { name: '引擎', desc: '提升基础航速与加力推力', base: 220, growth: 1.55 },
    agility: { name: '机动', desc: '提升俯仰与转向速率', base: 180, growth: 1.50 }
  };
  const UPGRADE_KEYS = ['gun', 'missile', 'armor', 'engine', 'agility'];

  const SUPPLIES = {
    reserves: { name: '备用机', desc: '战机被击落后自动满血重返战场（每场最多生效 3 次）', price: 300, max: 3 },
    knife:    { name: '近战飞刃', desc: '战斗中按 Q，秒杀 160 距离内最近的敌机', price: 250, max: 3 }
  };

  const LEVEL_NAMES = ['近海巡航', '云端巡逻', '峡谷突防', '雷暴空域', '王牌试炼', '极光防线', '黄昏拦截', '深海前哨', '午夜制空', '铁翼决战'];
  const ROMAN = ['', ' Ⅰ', ' Ⅱ', ' Ⅲ', ' Ⅳ', ' Ⅴ', ' Ⅵ', ' Ⅶ', ' Ⅷ', ' Ⅸ', ' Ⅹ'];
  function levelName(n) {
    if (n >= 100) return '铁翼终章';
    const base = LEVEL_NAMES[(n - 1) % 10];
    const tier = Math.floor((n - 1) / 10);
    return base + (tier > 0 ? (ROMAN[tier] || '') : '');
  }

  function levelConfig(n) {
    return {
      total: Math.min(30, 6 + Math.floor(n * 1.4)),
      maxAlive: Math.min(12, 4 + Math.floor(n / 4)),
      enemyHp: 18 + n * 5,
      enemySpeed: Math.min(70, 34 + n * 0.7),
      fireGap: Math.max(0.8, 2.6 - n * 0.035),
      elite: n % 5 === 0
    };
  }

  function upgradeCost(key, level) {
    const u = UPGRADES[key];
    return Math.round(u.base * Math.pow(u.growth, level - 1) / 10) * 10;
  }
  function upgradeEffect(key, lv) {
    switch (key) {
      case 'gun': return `伤害 +${Math.round((lv - 1) * 15)}% · 射速 +${Math.round((lv - 1) * 8)}%`;
      case 'missile': return `挂载 +${lv - 1} 发 · 再装填 -${Math.round((lv - 1) * 10)}%`;
      case 'armor': return `生命值 +${Math.round((lv - 1) * 20)}%`;
      case 'engine': return `航速 +${Math.round((lv - 1) * 6)}% · 加力 +${Math.round((lv - 1) *5)}%`;
      case 'agility': return `转向速率 +${Math.round((lv - 1) * 8)}%`;
      default: return '';
    }
  }
  function playerStats(jetId, upgrades) {
    const j = JETS[jetId] || JETS.f16;
    const u = upgrades || { gun: 1, missile: 1, armor: 1, engine: 1, agility: 1 };
    return {
      jet: j,
      maxHp: Math.round(100 * j.armor * (1 + 0.2 * (u.armor - 1))),
      speed: 58 * j.speed * (1 + 0.06 * (u.engine - 1)),
      boostMul: 1.55 + 0.05 * (u.engine - 1),
      turn: 1.55 * j.agility * (1 + 0.08 * (u.agility - 1)),
      gunRate: 9 * j.gun * (1 + 0.08 * (u.gun - 1)),
      gunDmg: 14 * j.gun * (1 + 0.15 * (u.gun - 1)),
      missileMax: j.missile + (u.missile - 1),
      missileRegen: 5.5 - 0.5 * (u.missile - 1),
      missileDmg: 95 * (1 + 0.2 * (u.missile - 1))
    };
  }

  /* ============================================================
   * 存档读写与接口
   * ============================================================ */
  const GUEST_KEY = 'iron-wings-guest-save-v1';

  function defaultSave() {
    return {
      coins: 500,
      progress: 1,
      cleared: 0,
      selectedJet: 'f16',
      jets: ['f16', 'mig29', 'fa18', 'rafale', 'typhoon'],
      upgrades: { gun: 1, missile: 1, armor: 1, engine: 1, agility: 1 },
      skin: 'gray',
      skins: ['gray'],
      muted: false,
      totalKills: 0,
      mode: 'solo',
      wingmen: [],
      reserves: 0,
      knife: 0,
      eggs: { konami: false, duck: false, ufo: false }
    };
  }

  function mergeSave(raw) {
    const d = defaultSave();
    if (!raw || typeof raw !== 'object') return d;
    const num = (v, lo, hi, fb) => { const n = Number(v); return Number.isFinite(n) ? Math.round(clamp(n, lo, hi)) : fb; };
    const s = defaultSave();
    s.coins = num(raw.coins, 0, 10000000, d.coins);
    s.progress = num(raw.progress, 1, 100, 1);
    s.cleared = num(raw.cleared, 0, 100, 0);
    s.totalKills = num(raw.totalKills, 0, 10000000, 0);
    s.muted = !!raw.muted;
    s.reserves = num(raw.reserves, 0, 3, 0);
    s.knife = num(raw.knife, 0, 3, 0);
    s.selectedJet = JETS[raw.selectedJet] ? raw.selectedJet : 'f16';
    const jets = (Array.isArray(raw.jets) ? raw.jets : []).filter((k) => JETS[k]);
    s.jets = Array.from(new Set(jets.concat(['f16', 'mig29', 'fa18', 'rafale', 'typhoon'])));
    s.skin = SKINS[raw.skin] ? raw.skin : 'gray';
    const skins = (Array.isArray(raw.skins) ? raw.skins : []).filter((k) => SKINS[k]);
    s.skins = Array.from(new Set(skins.concat(['gray'])));
    if (raw.upgrades && typeof raw.upgrades === 'object') {
      UPGRADE_KEYS.forEach((k) => { s.upgrades[k] = num(raw.upgrades[k], 1, 5, 1); });
    }
    if (raw.mode === 'solo' || raw.mode === 'wingman' || raw.mode === 'duo') s.mode = raw.mode;
    if (Array.isArray(raw.wingmen)) s.wingmen = raw.wingmen.filter((k) => JETS[k]).slice(0, 2);
    if (raw.eggs && typeof raw.eggs === 'object') {
      s.eggs = { konami: !!raw.eggs.konami, duck: !!raw.eggs.duck, ufo: !!raw.eggs.ufo };
    }
    return s;
  }

  const state = {
    view: 'boot',              // boot | auth | menu | battle | result
    user: { callsign: '', guest: false },
    save: defaultSave(),
    authMode: 'login',
    saveTimer: null
  };
  let menuTab = 'jets';

  const Net = {
    async request(url, opts) {
      const res = await fetch(url, Object.assign({
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' }
      }, opts || {}));
      let data = null;
      try { data = await res.json(); } catch (e) { data = null; }
      return { ok: res.ok, status: res.status, data: data || {} };
    },
    me() { return this.request('/api/me'); },
    register(callsign, password) { return this.request('/api/register', { method: 'POST', body: JSON.stringify({ callsign, password }) }); },
    login(callsign, password) { return this.request('/api/login', { method: 'POST', body: JSON.stringify({ callsign, password }) }); },
    logout() { return this.request('/api/logout', { method: 'POST', body: '{}' }); },
    save(save) { return this.request('/api/save', { method: 'POST', body: JSON.stringify({ save }) }); }
  };

  function pushSave() {
    if (state.user.guest) {
      try { localStorage.setItem(GUEST_KEY, JSON.stringify(state.save)); } catch (e) { /* 忽略本地存储失败 */ }
      return;
    }
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(async () => {
      try {
        const r = await Net.save(state.save);
        if (!r.ok || r.data.ok === false) {
          showToast('存档同步失败：' + ((r.data && r.data.error) || ('HTTP ' + r.status)), 'err');
        }
      } catch (e) {
        showToast('存档同步失败，请检查网络', 'err');
      }
    }, 320);
  }

  function loadGuestSave() {
    try {
      const raw = localStorage.getItem(GUEST_KEY);
      return raw ? mergeSave(JSON.parse(raw)) : defaultSave();
    } catch (e) { return defaultSave(); }
  }

  /* ============================================================
   * Toast 与音效
   * ============================================================ */
  function showToast(msg, kind) {
    const wrap = $('toast-wrap');
    if (!wrap) return;
    const div = document.createElement('div');
    div.className = 'toast ' + (kind || '');
    div.textContent = msg;
    wrap.appendChild(div);
    setTimeout(() => { div.classList.add('out'); setTimeout(() => div.remove(), 320); }, 2300);
    while (wrap.children.length > 4) wrap.firstChild.remove();
  }

  const Sound = {
    ctx: null,
    init() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) { try { this.ctx = new AC(); } catch (e) { this.ctx = null; } }
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    },
    enabled() { return !!(this.ctx && !state.save.muted); },
    tone(freq, dur, type, vol, slideTo, delay) {
      if (!this.enabled()) return;
      try {
        const ctx = this.ctx;
        const t0 = ctx.currentTime + (delay || 0);
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t0); osc.stop(t0 + dur + 0.04);
      } catch (e) { /* 忽略音频错误 */ }
    },
    noise(dur, vol, cutoff) {
      if (!this.enabled()) return;
      try {
        const ctx = this.ctx;
        const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const flt = ctx.createBiquadFilter();
        flt.type = 'lowpass'; flt.frequency.value = cutoff || 900;
        const g = ctx.createGain(); g.gain.value = vol || 0.1;
        src.connect(flt); flt.connect(g); g.connect(ctx.destination);
        src.start();
      } catch (e) { /* 忽略音频错误 */ }
    },
    gun() { this.tone(rand(180, 230), 0.045, 'square', 0.02, 90); },
    missile() { this.tone(300, 0.36, 'sawtooth', 0.045, 900); this.noise(0.3, 0.05, 1400); },
    boom(scale) { this.noise(0.2 + 0.12 * (scale || 1), 0.2, 520); this.tone(90, 0.24, 'sine', 0.1, 40); },
    hit() { this.tone(150, 0.12, 'square', 0.055, 70); },
    buy() { this.tone(660, 0.09, 'triangle', 0.05); this.tone(990, 0.12, 'triangle', 0.05, null, 0.08); },
    error() { this.tone(140, 0.16, 'sawtooth', 0.045, 100); },
    ui() { this.tone(520, 0.04, 'sine', 0.03); },
    warn() { this.tone(880, 0.14, 'square', 0.035); this.tone(880, 0.14, 'square', 0.035, null, 0.2); },
    revive() { this.tone(440, 0.12, 'triangle', 0.055); this.tone(660, 0.16, 'triangle', 0.055, null, 0.1); },
    egg() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.055, null, i * 0.09)); },
    clear() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.24, 'triangle', 0.055, null, i * 0.11)); },
    fail() { [330, 262, 196].forEach((f, i) => this.tone(f, 0.28, 'sawtooth', 0.04, null, i * 0.16)); }
  };

  /* ============================================================
   * Three.js 公共资源
   * ============================================================ */
  const SHARED = {};
  let renderer = null;
  const canvas = $('scene');

  function makeSkyTexture() {
    const c = document.createElement('canvas');
    c.width = 16; c.height = 512;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#0f2c54');
    g.addColorStop(0.38, '#2f67a6');
    g.addColorStop(0.64, '#86b7e4');
    g.addColorStop(0.8, '#cfe2f4');
    g.addColorStop(1, '#6f98bd');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 16, 512);
    const tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeGroundTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#15496b';
    ctx.fillRect(0, 0, 512, 512);
    // 海面细碎波纹（限制在边缘内，保证平铺无接缝）
    for (let i = 0; i < 1100; i++) {
      ctx.fillStyle = `rgba(210,235,255,${rand(0.02, 0.05).toFixed(3)})`;
      ctx.fillRect(rand(0, 478), rand(0, 510), rand(6, 30), rand(1, 2));
    }
    // 零星岛屿陆地（不越过贴图边界）
    for (let i = 0; i < 6; i++) {
      const cx = rand(95, 417), cy = rand(95, 417), r = rand(26, 70);
      ctx.fillStyle = pick(['#2c5145', '#365543', '#4a5a41', '#5a5540']);
      ctx.beginPath();
      for (let a = 0; a < 12; a++) {
        const ang = (a / 12) * Math.PI * 2;
        const rr = r * rand(0.6, 1.15);
        const x = cx + Math.cos(ang) * rr;
        const y = cy + Math.sin(ang) * rr * 0.72;
        if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      // 岛屿浅滩描边
      ctx.strokeStyle = 'rgba(170, 205, 215, 0.16)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(64, 64);
    tex.anisotropy = 4;
    return tex;
  }

  function initShared() {
    SHARED.skyTex = makeSkyTexture();
    SHARED.groundTex = makeGroundTexture();
    SHARED.cloudGeo = new THREE.SphereGeometry(1, 8, 6);
    SHARED.cloudMat = new THREE.MeshLambertMaterial({ color: 0xf4f8fd, transparent: true, opacity: 0.78, flatShading: true });
    SHARED.bulletGeo = new THREE.BoxGeometry(0.32, 0.32, 5.2);
    SHARED.pBulletMat = new THREE.MeshBasicMaterial({ color: 0xaef8ff });
    SHARED.aBulletMat = new THREE.MeshBasicMaterial({ color: 0x8effc9 });
    SHARED.eBulletGeo = new THREE.SphereGeometry(0.9, 6, 5);
    SHARED.eBulletMat = new THREE.MeshBasicMaterial({ color: 0xffa14d });
    SHARED.missileGeo = new THREE.CylinderGeometry(0.15, 0.15, 1.8, 6);
    SHARED.missileConeGeo = new THREE.ConeGeometry(0.16, 0.55, 8);
    SHARED.missileMat = new THREE.MeshBasicMaterial({ color: 0xfff1a8 });
    SHARED.missileNoseMat = new THREE.MeshBasicMaterial({ color: 0xff6a3d });
    SHARED.explosionGeo = new THREE.SphereGeometry(1, 12, 9);
    SHARED.ringGeo = new THREE.TorusGeometry(1, 0.08, 6, 24);
  }

  // 让对象本地 -Z 轴朝向 dir（与战机模型机头方向一致）
  const _lookM4 = new THREE.Matrix4();
  const _origin = new THREE.Vector3(0, 0, 0);
  const _upVec = new THREE.Vector3(0, 1, 0);
  function orientTo(obj, dir) {
    _lookM4.lookAt(_origin, dir, _upVec);
    obj.quaternion.setFromRotationMatrix(_lookM4);
  }

  function forwardOf(p) {
    return new THREE.Vector3(0, 0, -1).applyQuaternion(p.root.quaternion);
  }

  /* ============================================================
   * 战机模型（程序化几何体拼装，机头朝 -Z）
   * ============================================================ */
  const G = {
    nose: new THREE.ConeGeometry(0.62, 3.4, 14),
    body: new THREE.CylinderGeometry(0.78, 0.62, 5.0, 14),
    canopy: new THREE.SphereGeometry(0.5, 14, 10),
    spine: new THREE.BoxGeometry(0.5, 0.46, 3.2),
    wing: new THREE.BoxGeometry(4.6, 0.12, 1.7),
    stab: new THREE.BoxGeometry(2.2, 0.1, 1.0),
    fin: new THREE.BoxGeometry(0.1, 2.0, 1.3),
    canard: new THREE.BoxGeometry(1.9, 0.08, 0.8),
    nozzle: new THREE.CylinderGeometry(0.44, 0.5, 0.9, 12, 1, true),
    flame: new THREE.ConeGeometry(0.36, 1.6, 10),
    stripe: new THREE.BoxGeometry(0.12, 0.18, 2.6),
    tip: new THREE.BoxGeometry(0.36, 0.16, 1.5),
    light: new THREE.SphereGeometry(0.13, 6, 5)
  };

  function buildJetModel(jetId, skinId, opts) {
    opts = opts || {};
    const jet = JETS[jetId] || JETS.f16;
    const skin = SKINS[skinId] || SKINS.gray;
    const accentColor = opts.accent !== undefined ? opts.accent : 0x35d0ff;
    const bodyColor = opts.bodyColor !== undefined ? opts.bodyColor : skin.color;
    const metal = opts.metal !== undefined ? opts.metal : skin.metal;
    const scale = opts.scale || 1;
    const track = opts.mats || null;

    const reg = (mat) => { if (track) track.push(mat); return mat; };

    const root = new THREE.Group();
    root.rotation.order = 'YXZ';
    const body = new THREE.Group();
    root.add(body);

    const bodyMats = [];
    const matBody = reg(new THREE.MeshStandardMaterial({ color: bodyColor, metalness: metal, roughness: 0.38 }));
    bodyMats.push(matBody);
    const matDark = reg(new THREE.MeshStandardMaterial({ color: 0x1c222c, metalness: 0.55, roughness: 0.5 }));
    const matCanopy = reg(new THREE.MeshStandardMaterial({ color: 0x0d1c2e, metalness: 0.9, roughness: 0.08, emissive: 0x1f5b80, emissiveIntensity: 0.7 }));
    const matAccent = reg(new THREE.MeshStandardMaterial({ color: accentColor, emissive: accentColor, emissiveIntensity: 1.4, metalness: 0.2, roughness: 0.4 }));
    const matFlame = reg(new THREE.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    const matRed = reg(new THREE.MeshBasicMaterial({ color: 0xff3b4e }));
    const matGreen = reg(new THREE.MeshBasicMaterial({ color: 0x4dff9e }));

    const add = (geo, mat, x, y, z, rx, ry, rz) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      if (rx) m.rotation.x = rx;
      if (ry) m.rotation.y = ry;
      if (rz) m.rotation.z = rz;
      body.add(m);
      return m;
    };

    // 机身
    add(G.nose, matBody, 0, 0, -3.1, -Math.PI / 2);
    add(G.body, matBody, 0, 0, 1.1, Math.PI / 2);
    const canopy = add(G.canopy, matCanopy, 0, 0.48, -1.5);
    canopy.scale.set(0.8, 0.72, 2.1);
    add(G.spine, matBody, 0, 0.55, 1.5);

    // 主翼（后掠）
    add(G.wing, matBody, 2.95, -0.06, 1.35, 0, -0.34, 0);
    add(G.wing, matBody, -2.95, -0.06, 1.35, 0, 0.34, 0);
    // 翼尖识别条
    add(G.tip, matAccent, 4.5, -0.02, 2.05, 0, -0.34, 0);
    add(G.tip, matAccent, -4.5, -0.02, 2.05, 0, 0.34, 0);
    // 平尾
    add(G.stab, matBody, 1.2, 0.08, 3.95, 0, -0.42, 0);
    add(G.stab, matBody, -1.2, 0.08, 3.95, 0, 0.42, 0);

    // 垂尾
    if (jet.twinTail) {
      add(G.fin, matBody, 0.72, 1.05, 3.35, 0.32, 0, -0.16);
      add(G.fin, matBody, -0.72, 1.05, 3.35, 0.32, 0, 0.16);
    } else {
      add(G.fin, matBody, 0, 1.1, 3.35, 0.32, 0, 0);
    }
    // 鸭翼
    if (jet.canard) {
      add(G.canard, matBody, 1.42, 0.32, -1.55, 0, 0.22, 0);
      add(G.canard, matBody, -1.42, 0.32, -1.55, 0, -0.22, 0);
    }
    // 机身识别条
    add(G.stripe, matAccent, 0.7, 0.18, 1.15);
    add(G.stripe, matAccent, -0.7, 0.18, 1.15);

    // 喷口与尾焰
    const flames = [];
    const nozzleXs = jet.twinTail ? [-0.5, 0.5] : [0];
    nozzleXs.forEach((nx) => {
      add(G.nozzle, matDark, nx, 0, 3.95, Math.PI / 2);
      const f = add(G.flame, matFlame, nx, 0, 4.85, Math.PI / 2);
      f.visible = false;
      flames.push(f);
    });

    // 航行灯
    add(G.light, matRed, 4.25, 0.05, 1.95);
    add(G.light, matGreen, -4.25, 0.05, 1.95);

    root.scale.setScalar(scale);
    root.userData = {
      jetId, skinId, bodyMats, flames, accent: accentColor, body
    };
    return root;
  }

  function applyRainbow(model, t) {
    if (!model || !model.userData || model.userData.skinId !== 'rainbow') return;
    const mats = model.userData.bodyMats || [];
    for (let i = 0; i < mats.length; i++) {
      mats[i].color.setHSL((t * 0.09 + i * 0.12) % 1, 0.72, 0.55);
    }
  }

  /* ============================================================
   * 机库场景（主菜单背景 + 3D 展台）
   * ============================================================ */
  const hangar = {
    scene: new THREE.Scene(),
    camera: new THREE.PerspectiveCamera(40, 1, 0.1, 500),
    raycaster: new THREE.Raycaster(),
    angle: 0.6,
    dragging: false,
    jet: null,
    mats: [],
    duck: null,
    ufo: null,
    clickables: []
  };

  function initHangar() {
    const scene = hangar.scene;
    scene.background = new THREE.Color(0x070d18);
    scene.fog = new THREE.FogExp2(0x070d18, 0.016);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(36, 48),
      new THREE.MeshStandardMaterial({ color: 0x0c1728, metalness: 0.65, roughness: 0.35 })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const grid = new THREE.GridHelper(90, 45, 0x1e4d78, 0x11263f);
    grid.position.y = 0.02;
    if (grid.material) { grid.material.transparent = true; grid.material.opacity = 0.55; }
    scene.add(grid);

    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(7.4, 7.8, 0.7, 40),
      new THREE.MeshStandardMaterial({ color: 0x142338, metalness: 0.5, roughness: 0.4 })
    );
    pad.position.y = 0.35;
    scene.add(pad);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(7.55, 0.1, 8, 60),
      new THREE.MeshBasicMaterial({ color: 0x35d0ff })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.72;
    scene.add(ring);

    scene.add(new THREE.HemisphereLight(0x9fc8ff, 0x081020, 0.42));
    const key = new THREE.DirectionalLight(0xffffff, 0.85);
    key.position.set(9, 16, 12);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x38d3ff, 0.55);
    rim.position.set(-12, 7, -10);
    scene.add(rim);

    buildDuck();
    buildUfo();
  }

  // 彩蛋②：机库里的橡皮鸭
  function buildDuck() {
    const g = new THREE.Group();
    const yellow = new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.5, metalness: 0.05, emissive: 0x3a2a00, emissiveIntensity: 0.4 });
    const orange = new THREE.MeshStandardMaterial({ color: 0xff8a1f, roughness: 0.5 });
    const black = new THREE.MeshBasicMaterial({ color: 0x101010 });
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), yellow);
    b.scale.set(1.1, 0.9, 1.25); b.position.y = 0.72; g.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), yellow);
    h.position.set(0, 1.35, 0.42); g.add(h);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 8), orange);
    beak.rotation.x = Math.PI / 2; beak.position.set(0, 1.28, 0.88); g.add(beak);
    [-0.15, 0.15].forEach((x) => {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), black);
      e.position.set(x, 1.45, 0.74); g.add(e);
    });
    g.position.set(-10.5, 0.45, 6.0);
    g.rotation.y = 0.6;
    g.scale.setScalar(0.9);
    g.userData.kind = 'duck';
    hangar.scene.add(g);
    hangar.duck = g;
    hangar.clickables.push(g);
  }

  // 彩蛋③：通关第 10 关后出现的 UFO
  function buildUfo() {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0x9fb4c8, metalness: 0.9, roughness: 0.2 });
    const disc = new THREE.Mesh(new THREE.SphereGeometry(2.2, 24, 12), mat);
    disc.scale.y = 0.26; g.add(disc);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x8cffbe, emissive: 0x35ff9a, emissiveIntensity: 1.2, transparent: true, opacity: 0.85 })
    );
    dome.position.y = 0.42; g.add(dome);
    const glow = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.08, 8, 40), new THREE.MeshBasicMaterial({ color: 0x5bffb0 }));
    glow.rotation.x = Math.PI / 2; g.add(glow);
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(1.4, 5, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x5bffb0, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })
    );
    beam.position.y = -2.7; g.add(beam);
    g.position.set(-8.5, 10.5, -4.5);
    g.visible = false;
    g.userData.kind = 'ufo';
    hangar.scene.add(g);
    hangar.ufo = g;
    hangar.clickables.push(g);
  }

  function refreshHangarJet() {
    if (hangar.jet) hangar.scene.remove(hangar.jet);
    hangar.mats.forEach((m) => { try { m.dispose(); } catch (e) { /* 忽略 */ } });
    hangar.mats = [];
    const model = buildJetModel(state.save.selectedJet, state.save.skin, { scale: 1.0, mats: hangar.mats });
    model.position.set(0, 4.8, 0);
    model.rotation.y = -0.35;
    hangar.scene.add(model);
    hangar.jet = model;
  }

  function refreshHangarEggs() {
    if (hangar.ufo) hangar.ufo.visible = !!(state.save.eggs && state.save.eggs.ufo);
    const e = state.save.eggs || {};
    const n = ['konami', 'duck', 'ufo'].filter((k) => e[k]).length;
    setText($('ui-eggs'), `彩蛋 ${n}/3`);
  }

  function updateHangar(dt, t) {
    if (!hangar.dragging) hangar.angle += dt * 0.16;
    const tx = -2.6, ty = 4.4, radius = 24;
    hangar.camera.position.set(
      tx + Math.sin(hangar.angle) * radius,
      9.6 + Math.sin(t * 0.5) * 0.35,
      -Math.cos(hangar.angle) * radius
    );
    hangar.camera.lookAt(tx, ty, 0);
    if (hangar.jet) {
      hangar.jet.rotation.y = -0.35 + Math.sin(t * 0.3) * 0.12;
      hangar.jet.position.y = 4.8 + Math.sin(t * 1.2) * 0.22;
      applyRainbow(hangar.jet, t);
    }
    if (hangar.duck) {
      hangar.duck.position.y = 0.45 + Math.sin(t * 2.2) * 0.08;
      hangar.duck.rotation.y = 0.6 + Math.sin(t * 0.8) * 0.2;
    }
    if (hangar.ufo && hangar.ufo.visible) {
      hangar.ufo.position.y = 10.5 + Math.sin(t * 1.1) * 0.9;
      hangar.ufo.rotation.y += dt * 0.9;
    }
  }

  /* ============================================================
   * 输入
   * ============================================================ */
  const input = {
    keys: Object.create(null),
    mouseX: 0,
    mouseY: 0,
    mouseSteer: false,
    mouseLeft: false
  };
  const GAME_KEYS = new Set([
    'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
    'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'Enter', 'Slash', 'KeyF', 'KeyQ'
  ]);
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];
  let konamiIdx = 0;

  function checkKonami(code) {
    if (code === KONAMI[konamiIdx]) {
      konamiIdx++;
      if (konamiIdx >= KONAMI.length) {
        konamiIdx = 0;
        triggerEgg('konami');
      }
    } else {
      konamiIdx = (code === KONAMI[0]) ? 1 : 0;
    }
  }

  function triggerEgg(kind) {
    const e = state.save.eggs;
    if (!e) return;
    if (e[kind]) {
      if (kind === 'duck') showToast('鸭子说：嘎。', 'ok');
      return;
    }
    e[kind] = true;
    let bonus = 0;
    let msg = '';
    if (kind === 'konami') {
      bonus = 1000;
      msg = '彩蛋① 上上下下左右左右 BA：金币 +1000，解锁彩虹涂装！';
      if (!state.save.skins.includes('rainbow')) state.save.skins.push('rainbow');
    } else if (kind === 'duck') {
      bonus = 500;
      msg = '彩蛋② 找到机库里的橡皮鸭：金币 +500！';
    } else if (kind === 'ufo') {
      bonus = 2000;
      msg = '彩蛋③ 通关第 10 关，UFO 造访机库：金币 +2000！';
    }
    state.save.coins = Math.min(10000000, state.save.coins + bonus);
    pushSave();
    refreshHangarEggs();
    renderMenu();
    Sound.egg();
    showToast(msg, 'ok');
  }

  /* ============================================================
   * HTML 事件绑定
   * ============================================================ */
  let authOffline = false;

  function bindEvents() {
    // 登录/注册 tab
    $('auth-tabs').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      state.authMode = btn.dataset.action;
      document.querySelectorAll('#auth-tabs .tab').forEach((b) => b.classList.toggle('active', b === btn));
      $('auth-submit').textContent = state.authMode === 'login' ? '登录' : '注册并起飞';
      $('auth-msg').textContent = '';
      Sound.ui();
    });
    $('auth-submit').addEventListener('click', submitAuth);
    ['auth-callsign', 'auth-password'].forEach((id) => {
      $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter') submitAuth(); });
    });
    $('auth-guest').addEventListener('click', () => {
      Sound.init();
      state.user = { callsign: '游客', guest: true };
      state.save = loadGuestSave();
      enterMenu();
    });

    // 顶栏
    $('btn-mute').addEventListener('click', () => {
      state.save.muted = !state.save.muted;
      setText($('btn-mute'), state.save.muted ? '音效：关' : '音效：开');
      Sound.ui();
      pushSave();
    });
    $('btn-logout').addEventListener('click', doLogout);

    // 机库 tab
    $('hangar-tabs').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-tab]');
      if (!btn) return;
      menuTab = btn.dataset.tab;
      Sound.ui();
      applyMenuTab();
    });
    applyMenuTab();

    // 卡片里的按钮（事件委托）
    $('tab-jets').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-act="jet"]');
      if (btn) buyOrSelectJet(btn.dataset.key);
    });
    $('tab-skins').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-act="skin"]');
      if (btn) buyOrSelectSkin(btn.dataset.key);
    });
    $('tab-upgrades').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-act="upgrade"]');
      if (btn) buyUpgrade(btn.dataset.key);
    });
    $('tab-supplies').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-act="supply"]');
      if (btn) buySupply(btn.dataset.key);
    });

    // 模式
    $('mode-switch').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-mode]');
      if (!btn) return;
      state.save.mode = btn.dataset.mode;
      Sound.ui();
      pushSave();
      renderMode();
      renderMission();
    });
    $('wingman-pick').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-wing]');
      if (!btn) return;
      const s = state.save;
      const key = btn.dataset.wing;
      if (!s.jets.includes(key)) return;
      const idx = s.wingmen.indexOf(key);
      if (idx >= 0) {
        s.wingmen.splice(idx, 1);
      } else {
        if (s.wingmen.length >= 2) s.wingmen.shift();
        s.wingmen.push(key);
      }
      Sound.ui();
      pushSave();
      renderMode();
    });
    $('btn-start').addEventListener('click', () => {
      Sound.init();
      startBattle(state.save.mode, clamp(state.save.progress, 1, 100));
    });

    // 暂停与结算
    $('btn-resume').addEventListener('click', () => togglePause(false));
    $('btn-quit').addEventListener('click', () => { togglePause(false); backToMenu(); });
    $('btn-next').addEventListener('click', () => {
      Sound.ui();
      startBattle(state.save.mode, clamp(state.save.progress, 1, 100));
    });
    $('btn-retry').addEventListener('click', () => {
      Sound.ui();
      startBattle(battle.mode, battle.level);
    });
    $('btn-back').addEventListener('click', () => {
      Sound.ui();
      backToMenu();
    });

    // 键盘
    window.addEventListener('keydown', (e) => {
      if (state.view === 'menu') checkKonami(e.code);
      if (e.code === 'Escape') {
        if (state.view === 'battle') { togglePause(); e.preventDefault(); }
        return;
      }
      if (state.view === 'battle') {
        if (GAME_KEYS.has(e.code)) e.preventDefault();
        if (!e.repeat) {
          if (e.code === 'KeyF') fireMissile(0);
          if (e.code === 'Slash' && battle.players[1]) fireMissile(1);
          if (e.code === 'KeyQ') useKnife();
        }
        if (e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD') input.mouseSteer = false;
      }
      input.keys[e.code] = true;
    });
    window.addEventListener('keyup', (e) => { input.keys[e.code] = false; });
    window.addEventListener('blur', () => {
      input.keys = Object.create(null);
      input.mouseLeft = false;
    });

    // 鼠标
    canvas.addEventListener('mousemove', (e) => {
      input.mouseX = (e.clientX / window.innerWidth) * 2 - 1;
      input.mouseY = (e.clientY / window.innerHeight) * 2 - 1;
      if (state.view === 'battle') input.mouseSteer = true;
    });
    canvas.addEventListener('mousedown', (e) => {
      if (state.view !== 'battle' || battle.paused) return;
      if (e.button === 0) input.mouseLeft = true;
      if (e.button === 2) fireMissile(0);
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) input.mouseLeft = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // 机库拖拽旋转与点击彩蛋（pointer 事件在 canvas 上）
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => {
      if (state.view === 'menu' && e.button === 0) {
        drag = { x: e.clientX, moved: 0 };
        hangar.dragging = true;
      }
    });
    window.addEventListener('pointermove', (e) => {
      if (!drag || state.view !== 'menu') return;
      const dx = e.clientX - drag.x;
      drag.x = e.clientX;
      drag.moved += Math.abs(dx);
      hangar.angle -= dx * 0.006;
    });
    window.addEventListener('pointerup', (e) => {
      if (!drag) return;
      const wasClick = drag.moved < 5;
      drag = null;
      hangar.dragging = false;
      if (wasClick && state.view === 'menu') handleMenuClick(e);
    });

    window.addEventListener('resize', onResize);
  }

  function applyMenuTab() {
    document.querySelectorAll('#hangar-tabs .tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === menuTab));
    ['jets', 'skins', 'upgrades', 'supplies'].forEach((t) => {
      $('tab-' + t).classList.toggle('hidden', t !== menuTab);
    });
  }

  function handleMenuClick(e) {
    const visibleTargets = hangar.clickables.filter((o) => o.visible);
    if (!visibleTargets.length) return;
    const rect = canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    hangar.raycaster.setFromCamera(ndc, hangar.camera);
    const hits = hangar.raycaster.intersectObjects(visibleTargets, true);
    if (!hits.length) return;
    let obj = hits[0].object;
    while (obj && !(obj.userData && obj.userData.kind)) obj = obj.parent;
    if (obj && obj.userData && obj.userData.kind) triggerEgg(obj.userData.kind);
  }

  /* ============================================================
   * 登录流程与页面切换
   * ============================================================ */
  function setView(view) {
    state.view = view;
    $('boot').classList.toggle('show', view === 'boot');
    $('auth').classList.toggle('show', view === 'auth');
    $('menu').classList.toggle('show', view === 'menu');
    const inBattle = view === 'battle' || view === 'result';
    $('hud').classList.toggle('hidden', !inBattle);
    if (view !== 'battle') $('pause').classList.add('hidden');
  }

  function showAuth(msg) {
    setView('auth');
    const el = $('auth-msg');
    el.textContent = msg || '';
    el.classList.toggle('info', !!msg);
    $('auth-password').value = '';
  }

  async function submitAuth() {
    const callsign = $('auth-callsign').value.trim();
    const password = $('auth-password').value;
    const msg = $('auth-msg');
    msg.classList.remove('info');
    msg.textContent = '';
    if (callsign.length < 2 || callsign.length > 16) { msg.textContent = '代号长度需为 2-16 位'; return; }
    if (!/^[A-Za-z0-9_\-\u4e00-\u9fa5]{2,16}$/.test(callsign)) { msg.textContent = '代号只能包含中文、字母、数字、下划线或短横线'; return; }
    if (password.length < 4 || password.length > 32) { msg.textContent = '密码长度需为 4-32 位'; return; }
    const btn = $('auth-submit');
    btn.disabled = true;
    try {
      const r = state.authMode === 'login'
        ? await Net.login(callsign, password)
        : await Net.register(callsign, password);
      if (!r.data || !r.data.ok) {
        msg.textContent = (r.data && r.data.error) || ('操作失败（HTTP ' + r.status + '）');
        Sound.error();
        return;
      }
      state.user = { callsign: r.data.callsign, guest: false };
      state.save = mergeSave(r.data.save);
      Sound.ui();
      enterMenu();
    } catch (e) {
      msg.textContent = '无法连接服务器，可先使用游客试玩';
    } finally {
      btn.disabled = false;
    }
  }

  async function doLogout() {
    if (!state.user.guest) {
      try { await Net.logout(); } catch (e) { /* 忽略网络错误 */ }
    }
    state.user = { callsign: '', guest: false };
    state.save = defaultSave();
    showAuth('');
  }

  function enterMenu() {
    Sound.init();
    $('result').classList.add('hidden');
    $('pause').classList.add('hidden');
    setView('menu');
    menuTab = 'jets';
    applyMenuTab();
    refreshHangarJet();
    refreshHangarEggs();
    renderMenu();
  }

  /* ============================================================
   * 机库 UI 渲染
   * ============================================================ */
  function barPct(v, max) { return clamp(Math.round((v / max) * 100), 6, 100); }
  function skinSwatch(sk) {
    if (sk.rainbow) return 'conic-gradient(from 0deg, #ff5a7a, #ffb347, #f7ff5a, #5aff9a, #5ad8ff, #8f7bff, #ff5a7a)';
    const hex = '#' + sk.color.toString(16).padStart(6, '0');
    return `linear-gradient(135deg, ${hex} 0%, ${hex} 45%, #00000055 100%)`;
  }

  function renderMenu() {
    const s = state.save;
    setText($('ui-callsign'), state.user.callsign || '-');
    setText($('ui-coins'), fmt(s.coins));
    setText($('ui-progress'), String(s.progress));
    setText($('ui-kills'), fmt(s.totalKills));
    setText($('btn-mute'), s.muted ? '音效：关' : '音效：开');
    renderJets();
    renderSkins();
    renderUpgrades();
    renderSupplies();
    renderMode();
    renderMission();
    refreshHangarEggs();
    applyMenuTab();
  }

  function renderJets() {
    const s = state.save;
    $('tab-jets').innerHTML = JET_ORDER.map((key) => {
      const j = JETS[key];
      const owned = s.jets.includes(key);
      const selected = s.selectedJet === key;
      const stats = [
        ['速度', barPct(j.speed, 1.2)],
        ['机动', barPct(j.agility, 1.2)],
        ['装甲', barPct(j.armor, 1.3)],
        ['火力', barPct(j.gun, 1.2)]
      ].map((st) => `<div class="stat"><span>${st[0]}</span><div class="stat-bar"><i style="width:${st[1]}%"></i></div></div>`).join('');
      const btnLabel = owned ? (selected ? '使用中' : '选择出战') : '解锁 ' + fmt(j.price) + ' 金币';
      const btnClass = selected ? '' : (owned ? '' : 'primary');
      return `<div class="card jet-card ${selected ? 'selected' : ''} ${owned ? 'owned' : 'locked'}">
        <div class="card-head"><b>${j.name}</b><span class="tag">${j.role}</span></div>
        ${stats}
        <div class="card-desc">${j.desc}</div>
        <div class="card-foot">
          <span class="price ${owned ? 'muted' : ''}">${owned ? '已拥有 · 导弹 ' + j.missile + ' 发' : '售价 ' + fmt(j.price)}</span>
          <button class="btn small ${btnClass}" data-act="jet" data-key="${key}" ${selected ? 'disabled' : ''}>${btnLabel}</button>
        </div>
      </div>`;
    }).join('');
  }

  function renderSkins() {
    const s = state.save;
    $('tab-skins').innerHTML = '<div class="skin-grid">' + SKIN_ORDER.map((key) => {
      const sk = SKINS[key];
      const owned = s.skins.includes(key);
      const selected = s.skin === key;
      const label = owned ? (selected ? '使用中' : '已拥有') : fmt(sk.price) + ' 金币';
      return `<button class="skin-card ${selected ? 'selected' : ''} ${owned ? '' : 'locked'}" data-act="skin" data-key="${key}">
        <div class="swatch" style="background:${skinSwatch(sk)}"></div>
        <div class="skin-name">${sk.name}<small class="${owned ? 'owned' : ''}">${label}</small></div>
      </button>`;
    }).join('') + '</div>';
  }

  function renderUpgrades() {
    const s = state.save;
    $('tab-upgrades').innerHTML = UPGRADE_KEYS.map((key) => {
      const u = UPGRADES[key];
      const lv = s.upgrades[key];
      const maxed = lv >= 5;
      const cost = upgradeCost(key, lv);
      const pips = [1, 2, 3, 4, 5].map((n) => `<i class="${n <= lv ? 'on' : ''}"></i>`).join('');
      return `<div class="card upg-card">
        <div class="card-head"><b>${u.name}</b><span class="tag">Lv.${lv} / 5</span></div>
        <div class="pips">${pips}</div>
        <div class="small">${u.desc}<br>当前：${upgradeEffect(key, lv)}</div>
        <div class="card-foot">
          <span class="price ${maxed ? 'muted' : ''}">${maxed ? '已满级' : '升级花费 ' + fmt(cost) + ' 金币'}</span>
          <button class="btn small ${maxed ? '' : 'primary'}" data-act="upgrade" data-key="${key}" ${maxed ? 'disabled' : ''}>${maxed ? '满级' : '升级'}</button>
        </div>
      </div>`;
    }).join('');
  }

  function renderSupplies() {
    const s = state.save;
    $('tab-supplies').innerHTML = Object.keys(SUPPLIES).map((key) => {
      const item = SUPPLIES[key];
      const have = s[key];
      const maxed = have >= item.max;
      return `<div class="card supply-card">
        <div class="card-head"><b>${item.name}</b><span class="tag">持有 ${have} / ${item.max}</span></div>
        <div class="small">${item.desc}</div>
        <div class="card-foot">
          <span class="price ${maxed ? 'muted' : ''}">${maxed ? '已携带满' : '单价 ' + fmt(item.price) + ' 金币'}</span>
          <button class="btn small ${maxed ? '' : 'primary'}" data-act="supply" data-key="${key}" ${maxed ? 'disabled' : ''}>${maxed ? '已满' : '购买'}</button>
        </div>
      </div>`;
    }).join('');
  }

  function renderMode() {
    const s = state.save;
    document.querySelectorAll('#mode-switch button').forEach((b) => b.classList.toggle('active', b.dataset.mode === s.mode));
    const hints = {
      solo: '单机：独自迎敌，节奏紧凑',
      wingman: '僚机：AI 僚机自动跟随开火（从已拥有战机中选 0-2 架，未选则默认当前战机）',
      duo: '双人同屏：P2 方向键机动 · Enter 机炮 · 右Shift 加力 · / 导弹'
    };
    setText($('ui-mode-hint'), hints[s.mode] || '');
    const pickWrap = $('wingman-pick');
    if (s.mode !== 'wingman') { pickWrap.innerHTML = ''; return; }
    const owned = JET_ORDER.filter((k) => s.jets.includes(k));
    pickWrap.innerHTML = '<span class="label">僚机选择</span>' + owned.map((k) =>
      `<button class="wing-chip ${s.wingmen.includes(k) ? 'on' : ''}" data-wing="${k}">${JETS[k].name}</button>`
    ).join('');
  }

  function renderMission() {
    const lv = clamp(state.save.progress, 1, 100);
    const cfg = levelConfig(lv);
    setText($('ui-level'), String(lv));
    setText($('ui-levelname'), levelName(lv));
    setText($('ui-mission-sub'), `目标：击落 ${cfg.total} 架敌机${cfg.elite ? '（含 1 架精英机）' : ''}`);
  }

  /* ============================================================
   * 购买逻辑
   * ============================================================ */
  function buyOrSelectJet(key) {
    const s = state.save;
    const j = JETS[key];
    if (!j) return;
    if (s.jets.includes(key)) {
      if (s.selectedJet !== key) {
        s.selectedJet = key;
        Sound.ui();
        pushSave();
        refreshHangarJet();
        renderJets();
      }
      return;
    }
    if (s.coins < j.price) {
      Sound.error();
      showToast('金币不足，还差 ' + fmt(j.price - s.coins) + ' 金币', 'err');
      return;
    }
    s.coins -= j.price;
    s.jets.push(key);
    s.selectedJet = key;
    Sound.buy();
    showToast('已解锁 ' + j.name + '！', 'ok');
    pushSave();
    refreshHangarJet();
    renderMenu();
  }

  function buyOrSelectSkin(key) {
    const s = state.save;
    const sk = SKINS[key];
    if (!sk) return;
    if (s.skins.includes(key)) {
      if (s.skin !== key) {
        s.skin = key;
        Sound.ui();
        pushSave();
        refreshHangarJet();
        renderSkins();
      }
      return;
    }
    if (s.coins < sk.price) {
      Sound.error();
      showToast('金币不足，还差 ' + fmt(sk.price - s.coins) + ' 金币', 'err');
      return;
    }
    s.coins -= sk.price;
    s.skins.push(key);
    s.skin = key;
    Sound.buy();
    showToast('已解锁涂装：' + sk.name, 'ok');
    pushSave();
    refreshHangarJet();
    renderMenu();
  }

  function buyUpgrade(key) {
    const s = state.save;
    const u = UPGRADES[key];
    if (!u) return;
    const lv = s.upgrades[key];
    if (lv >= 5) return;
    const cost = upgradeCost(key, lv);
    if (s.coins < cost) {
      Sound.error();
      showToast('金币不足，还差 ' + fmt(cost - s.coins) + ' 金币', 'err');
      return;
    }
    s.coins -= cost;
    s.upgrades[key] = lv + 1;
    Sound.buy();
    showToast(u.name + ' 升至 Lv.' + (lv + 1), 'ok');
    pushSave();
    renderMenu();
  }

  function buySupply(key) {
    const s = state.save;
    const item = SUPPLIES[key];
    if (!item) return;
    if (s[key] >= item.max) {
      Sound.error();
      showToast(item.name + '已达携带上限', 'err');
      return;
    }
    if (s.coins < item.price) {
      Sound.error();
      showToast('金币不足，还差 ' + fmt(item.price - s.coins) + ' 金币', 'err');
      return;
    }
    s.coins -= item.price;
    s[key] += 1;
    Sound.buy();
    showToast(`购买 ${item.name} ×1（${s[key]}/${item.max}）`, 'ok');
    pushSave();
    renderMenu();
  }

  /* ============================================================
   * 战斗场景
   * ============================================================ */
  const battle = {
    scene: new THREE.Scene(),
    camera: new THREE.PerspectiveCamera(62, 1, 0.5, 6000),
    dynamic: null,
    ownedMats: [],
    clouds: [],
    players: [],
    allies: [],
    enemies: [],
    pBullets: [],
    eBullets: [],
    missiles: [],
    explosions: [],
    level: 1,
    mode: 'solo',
    cfg: null,
    killed: 0,
    spawned: 0,
    runCoins: 0,
    reserveLeft: 0,
    knifeLeft: 0,
    elapsed: 0,
    spawnTimer: 0,
    shake: 0,
    paused: false,
    ended: false,
    success: false,
    endPos: new THREE.Vector3(),
    endT: 0,
    msgTimer: null,
    lastDamageFlash: 0
  };

  function initBattleScene() {
    const scene = battle.scene;
    scene.background = SHARED.skyTex;
    scene.fog = new THREE.Fog(0xa9c9e6, 320, 1500);

    scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x2a3a4a, 0.55));
    const sun = new THREE.DirectionalLight(0xfff2d8, 1.1);
    sun.position.set(120, 240, 80);
    scene.add(sun);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(30000, 30000),
      new THREE.MeshLambertMaterial({ map: SHARED.groundTex })
    );
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);

    for (let i = 0; i < 26; i++) {
      const g = new THREE.Group();
      const n = randInt(3, 5);
      for (let k = 0; k < n; k++) {
        const m = new THREE.Mesh(SHARED.cloudGeo, SHARED.cloudMat);
        m.position.set(rand(-26, 26), rand(-4, 4), rand(-18, 18));
        m.scale.set(rand(14, 26), rand(5, 9), rand(12, 22));
        g.add(m);
      }
      g.position.set(rand(-1200, 1200), rand(180, 420), rand(-1200, 1200));
      scene.add(g);
      battle.clouds.push({ group: g });
    }

    battle.dynamic = new THREE.Group();
    scene.add(battle.dynamic);
  }

  function clearBattleDynamic() {
    if (battle.dynamic) battle.scene.remove(battle.dynamic);
    battle.ownedMats.forEach((m) => { try { m.dispose(); } catch (e) { /* 忽略 */ } });
    battle.ownedMats = [];
    battle.dynamic = new THREE.Group();
    battle.scene.add(battle.dynamic);
    battle.players = [];
    battle.allies = [];
    battle.enemies = [];
    battle.pBullets = [];
    battle.eBullets = [];
    battle.missiles = [];
    battle.explosions = [];
  }

  function activeAnchor() {
    for (const p of battle.players) if (p.alive) return p;
    return battle.players[0];
  }

  function createPlayer(isP2) {
    const s = state.save;
    const stats = playerStats(s.selectedJet, s.upgrades);
    const model = buildJetModel(s.selectedJet, s.skin, {
      scale: 1.0,
      accent: isP2 ? 0xffa62b : 0x35d0ff,
      mats: battle.ownedMats
    });
    model.position.set(isP2 ? 18 : 0, 120, isP2 ? 12 : 0);
    model.rotation.set(0, 0, 0, 'YXZ');
    battle.dynamic.add(model);
    return {
      isP2,
      jetId: s.selectedJet,
      skinId: s.skin,
      stats,
      root: model,
      body: model.userData.body,
      yaw: 0,
      pitch: 0,
      roll: 0,
      speed: stats.speed,
      boost: false,
      hp: stats.maxHp,
      maxHp: stats.maxHp,
      alive: true,
      invuln: 1.2,
      fireCd: 0,
      gunSide: 1,
      missileAmmo: stats.missileMax,
      missileTimer: 0
    };
  }

  function createAlly(jetId, idx) {
    const s = state.save;
    const model = buildJetModel(jetId, s.skin, {
      scale: 0.9,
      accent: 0x63f5c8,
      mats: battle.ownedMats
    });
    const p1 = battle.players[0];
    model.position.copy(p1.root.position).add(new THREE.Vector3(idx === 0 ? -13 : 13, 2, 14));
    model.quaternion.copy(p1.root.quaternion);
    battle.dynamic.add(model);
    return {
      root: model,
      body: model.userData.body,
      offset: new THREE.Vector3(idx === 0 ? -13 : 13, 2, 14),
      fireCd: rand(0.4, 1.2),
      idx
    };
  }

  function startBattle(mode, level) {
    Sound.init();
    clearBattleDynamic();
    const s = state.save;
    battle.level = level;
    battle.mode = mode;
    battle.cfg = levelConfig(level);
    battle.killed = 0;
    battle.spawned = 0;
    battle.runCoins = 0;
    battle.elapsed = 0;
    battle.spawnTimer = 0.6;
    battle.shake = 0;
    battle.paused = false;
    battle.ended = false;
    battle.success = false;
    battle.endT = 0;
    battle.reserveLeft = s.reserves;
    battle.knifeLeft = s.knife;
    input.mouseLeft = false;
    input.mouseSteer = false;
    input.keys = Object.create(null);
    $('hud-msg').classList.remove('show');
    $('damage-flash').style.opacity = '0';

    for (const c of battle.clouds) {
      c.group.position.set(rand(-1200, 1200), rand(180, 420), rand(-1200, 1200));
    }

    const p1 = createPlayer(false);
    battle.players.push(p1);
    if (mode === 'duo') {
      const p2 = createPlayer(true);
      battle.players.push(p2);
    }
    if (mode === 'wingman') {
      let ids = s.wingmen.filter((k) => s.jets.includes(k));
      if (!ids.length) ids = [s.selectedJet];
      ids.slice(0, 2).forEach((id, i) => battle.allies.push(createAlly(id, i)));
    }

    battle.camera.position.set(p1.root.position.x, 124.4, 21);
    battle.camera.fov = 62;
    battle.camera.updateProjectionMatrix();

    setupHudForBattle();
    $('result').classList.add('hidden');
    $('pause').classList.add('hidden');
    setView('battle');
    hudNotice('任务开始：击落 ' + battle.cfg.total + ' 架敌机');
  }

  function setupHudForBattle() {
    const p1 = battle.players[0];
    setText($('hud-level'), String(battle.level));
    setText($('hud-levelname'), levelName(battle.level));
    setText($('hud-total'), String(battle.cfg.total));
    setText($('hud-p1-name'), JETS[p1.jetId].name + ' · ' + SKINS[p1.skinId].name);
    setText($('hud-hp-max'), String(p1.maxHp));
    setText($('hud-mode-tag'), { solo: '单机模式', wingman: '僚机模式', duo: '双人模式' }[battle.mode] || '');
    const duo = battle.mode === 'duo';
    $('hud-p2').classList.toggle('hidden', !duo);
    $('hud-p2-bar').classList.toggle('hidden', !duo);
    $('hud-p2-text-wrap').classList.toggle('hidden', !duo);
    $('hud-p2').classList.remove('dead');
    if (duo) setText($('hud-p2-name'), JETS[p1.jetId].name + ' · ' + SKINS[p1.skinId].name);
    const help = duo
      ? 'P1：WASD/鼠标 机动 · 左键/空格 机炮 · F/右键 导弹 · Shift 加力 · Q 飞刃　|　P2：方向键 · Enter 机炮 · 右Shift 加力 · / 导弹'
      : '鼠标 / WASD 操纵 · 左键 / 空格 机炮 · 右键 / F 导弹 · Shift 加力 · Q 飞刃 · Esc 暂停';
    setText($('ui-hud-help'), help);
  }

  function hudNotice(msg) {
    const el = $('hud-msg');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(battle.msgTimer);
    battle.msgTimer = setTimeout(() => el.classList.remove('show'), 1500);
  }

  let flashTimer = null;
  function flashDamage() {
    const el = $('damage-flash');
    el.style.opacity = '0.8';
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { el.style.opacity = '0'; }, 90);
  }

  function togglePause(force) {
    if (state.view !== 'battle' || battle.ended) return;
    battle.paused = typeof force === 'boolean' ? force : !battle.paused;
    $('pause').classList.toggle('hidden', !battle.paused);
    if (battle.paused) {
      input.mouseLeft = false;
      input.keys = Object.create(null);
    }
    Sound.ui();
  }

  /* ============================================================
   * 战斗：玩家
   * ============================================================ */
  function updatePlayer(p, dt) {
    if (!p.alive) return;
    p.invuln = Math.max(0, p.invuln - dt);
    const keys = input.keys;
    let yawIn = 0;
    let pitchIn = 0;

    if (!p.isP2) {
      if (keys.KeyA) yawIn += 1;
      if (keys.KeyD) yawIn -= 1;
      if (keys.KeyW) pitchIn += 1;
      if (keys.KeyS) pitchIn -= 1;
      if (battle.mode !== 'duo') {
        if (keys.ArrowLeft) yawIn += 1;
        if (keys.ArrowRight) yawIn -= 1;
        if (keys.ArrowUp) pitchIn += 1;
        if (keys.ArrowDown) pitchIn -= 1;
      }
      if (input.mouseSteer && yawIn === 0 && pitchIn === 0) {
        const mx = input.mouseX;
        const my = input.mouseY;
        if (Math.abs(mx) > 0.1) yawIn = clamp(-mx * 1.6, -1, 1);
        if (Math.abs(my) > 0.1) pitchIn = clamp(-my * 1.6, -1, 1);
      }
      p.boost = !!keys.ShiftLeft;
    } else {
      if (keys.ArrowLeft) yawIn += 1;
      if (keys.ArrowRight) yawIn -= 1;
      if (keys.ArrowUp) pitchIn += 1;
      if (keys.ArrowDown) pitchIn -= 1;
      p.boost = !!keys.ShiftRight;
    }

    const turn = p.stats.turn;
    p.yaw += yawIn * turn * dt;
    p.pitch = clamp(p.pitch + pitchIn * turn * 0.78 * dt, -1.02, 1.02);
    if (pitchIn === 0) {
      p.pitch -= Math.sign(p.pitch) * Math.min(Math.abs(p.pitch), 0.12 * dt);
    }
    // 视觉滚转：右转时右翼下压（rotation.z 为负）
    p.roll = lerp(p.roll, yawIn, Math.min(1, dt * 5));
    p.root.rotation.set(p.pitch, p.yaw, 0, 'YXZ');
    p.body.rotation.z = p.roll * 0.55;
    p.body.rotation.x = 0;

    const fwd = forwardOf(p);
    const targetSpeed = p.stats.speed * (p.boost ? p.stats.boostMul : 1);
    p.speed = lerp(p.speed, targetSpeed, Math.min(1, dt * 2.2));
    p.root.position.addScaledVector(fwd, p.speed * dt);

    // 高度软限制
    const y = p.root.position.y;
    if (y < 24) {
      p.root.position.y = 24;
      if (p.pitch < 0.1) p.pitch = Math.min(0.1, p.pitch + dt * 1.4);
    }
    if (y > 430) {
      p.root.position.y = 430;
      if (p.pitch > 0.02) p.pitch = Math.max(0.02, p.pitch - dt * 1.4);
    }

    // 尾焰
    const flames = p.root.userData.flames || [];
    for (let i = 0; i < flames.length; i++) {
      const f = flames[i];
      f.visible = true;
      f.scale.set(1, (p.boost ? 2.6 : 1.0) + Math.sin(battle.elapsed * 30 + i) * 0.22, 1);
    }

    // 开火
    p.fireCd -= dt;
    const firing = p.isP2 ? !!keys.Enter : (!!keys.Space || input.mouseLeft);
    if (firing && p.fireCd <= 0) {
      playerShoot(p);
      p.fireCd = 1 / p.stats.gunRate;
    }

    // 导弹回充
    if (p.missileAmmo < p.stats.missileMax) {
      p.missileTimer += dt;
      if (p.missileTimer >= p.stats.missileRegen) {
        p.missileTimer = 0;
        p.missileAmmo++;
        if (!p.isP2) hudNotice('导弹已重新挂载');
      }
    }
  }

  function playerShoot(p) {
    const fwd = forwardOf(p);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(p.root.quaternion);
    p.gunSide = -p.gunSide;
    const origin = p.root.position.clone()
      .addScaledVector(fwd, 5)
      .addScaledVector(right, p.gunSide * 2.4);
    const dir = fwd.clone();
    dir.x += rand(-0.012, 0.012);
    dir.y += rand(-0.012, 0.012);
    dir.normalize();
    spawnBullet('player', origin, dir, p.speed + 240, p.stats.gunDmg);
    Sound.gun();
  }

  function spawnBullet(kind, origin, dir, speed, dmg) {
    let mesh;
    if (kind === 'enemy') {
      mesh = new THREE.Mesh(SHARED.eBulletGeo, SHARED.eBulletMat);
    } else {
      mesh = new THREE.Mesh(SHARED.bulletGeo, kind === 'ally' ? SHARED.aBulletMat : SHARED.pBulletMat);
      orientTo(mesh, dir);
    }
    mesh.position.copy(origin);
    battle.dynamic.add(mesh);
    const obj = { mesh, dir: dir.clone(), speed, dmg, life: kind === 'enemy' ? 3.2 : 1.6, kind };
    if (kind === 'enemy') battle.eBullets.push(obj);
    else battle.pBullets.push(obj);
  }

  function removeBullet(arr, idx) {
    const b = arr[idx];
    battle.dynamic.remove(b.mesh);
    arr.splice(idx, 1);
  }

  function fireMissile(playerIdx) {
    if (state.view !== 'battle' || battle.paused || battle.ended) return;
    const p = battle.players[playerIdx];
    if (!p || !p.alive) return;
    if (p.missileAmmo <= 0) {
      if (playerIdx === 0) hudNotice('导弹装填中…');
      Sound.error();
      return;
    }
    const fwd = forwardOf(p);
    let target = null;
    let best = Infinity;
    for (const e of battle.enemies) {
      if (!e.alive) continue;
      const to = e.root.position.clone().sub(p.root.position);
      const dist = to.length();
      if (dist > 620) continue;
      const dot = to.normalize().dot(fwd);
      if (dot < 0.45) continue;
      const score = dist - dot * 120;
      if (score < best) { best = score; target = e; }
    }
    if (!target) {
      if (playerIdx === 0) hudNotice('无锁定目标');
      Sound.error();
      return;
    }
    p.missileAmmo--;
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(p.root.quaternion);
    const pos = p.root.position.clone()
      .addScaledVector(fwd, 2)
      .addScaledVector(right, p.gunSide * 3.2);
    pos.y -= 0.5;
    const g = new THREE.Group();
    const mBody = new THREE.Mesh(SHARED.missileGeo, SHARED.missileMat);
    mBody.rotation.x = Math.PI / 2;
    g.add(mBody);
    const mNose = new THREE.Mesh(SHARED.missileConeGeo, SHARED.missileNoseMat);
    mNose.rotation.x = -Math.PI / 2;
    mNose.position.z = -1.15;
    g.add(mNose);
    g.position.copy(pos);
    orientTo(g, fwd);
    battle.dynamic.add(g);
    battle.missiles.push({ group: g, dir: fwd.clone(), speed: 85, target, life: 4.5, dmg: p.stats.missileDmg });
    Sound.missile();
    if (playerIdx === 0) hudNotice('导弹发射！');
  }

  function useKnife() {
    if (state.view !== 'battle' || battle.paused || battle.ended) return;
    const p = battle.players[0];
    if (!p || !p.alive) return;
    if (battle.knifeLeft <= 0) { hudNotice('没有飞刃了'); Sound.error(); return; }
    let target = null;
    let best = Infinity;
    for (const e of battle.enemies) {
      if (!e.alive) continue;
      const d = e.root.position.distanceTo(p.root.position);
      if (d < 160 && d < best) { best = d; target = e; }
    }
    if (!target) { hudNotice('范围内没有目标'); Sound.error(); return; }
    battle.knifeLeft--;
    damageEnemy(target, 999999);
    hudNotice('飞刃出击！');
    Sound.missile();
  }

  /* ============================================================
   * 战斗：僚机
   * ============================================================ */
  function updateAllies(dt) {
    if (!battle.allies.length) return;
    const p1 = battle.players[0];
    if (!p1 || !p1.alive) return;
    const fwd = forwardOf(p1);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(p1.root.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(p1.root.quaternion);

    for (const a of battle.allies) {
      const target = p1.root.position.clone()
        .addScaledVector(right, a.offset.x)
        .addScaledVector(up, a.offset.y)
        .addScaledVector(fwd, -a.offset.z);
      a.root.position.lerp(target, Math.min(1, dt * 3.2));
      a.root.quaternion.slerp(p1.root.quaternion, Math.min(1, dt * 4));
      a.body.rotation.z = p1.roll * 0.45;

      const flames = a.root.userData.flames || [];
      for (let i = 0; i < flames.length; i++) {
        flames[i].visible = true;
        flames[i].scale.set(1, 1.1 + Math.sin(battle.elapsed * 24 + i) * 0.2, 1);
      }

      a.fireCd -= dt;
      if (a.fireCd > 0) continue;
      let targetEnemy = null;
      let best = Infinity;
      for (const e of battle.enemies) {
        if (!e.alive) continue;
        const d = e.root.position.distanceToSquared(a.root.position);
        if (d < 400 * 400 && d < best) { best = d; targetEnemy = e; }
      }
      if (!targetEnemy) { a.fireCd = 0.2; continue; }
      const from = a.root.position.clone().addScaledVector(fwd, 5);
      const to = targetEnemy.root.position.clone().addScaledVector(targetEnemy.dir, targetEnemy.speed * 0.35);
      const dir = to.sub(from).normalize();
      dir.x += rand(-0.03, 0.03);
      dir.y += rand(-0.03, 0.03);
      dir.normalize();
      spawnBullet('ally', from, dir, p1.speed + 210, 8 + battle.level * 1.2);
      a.fireCd = rand(0.34, 0.58);
    }
  }

  /* ============================================================
   * 战斗：敌机与弹幕
   * ============================================================ */
  function spawnEnemy() {
    if (battle.spawned >= battle.cfg.total) return;
    const anchor = activeAnchor();
    if (!anchor) return;
    const fwd = forwardOf(anchor);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(anchor.root.quaternion);
    const isElite = battle.cfg.elite && battle.spawned === battle.cfg.total - 1;
    const dist = rand(170, 300);
    const side = rand(-200, 200);
    const pos = anchor.root.position.clone().addScaledVector(fwd, dist).addScaledVector(right, side);
    pos.y = clamp(anchor.root.position.y + rand(-45, 65), 45, 390);
    const scale = isElite ? 1.45 : 1;
    const bodyColor = isElite ? 0x5a1f2b : pick([0x4c3a41, 0x3e3f52, 0x503a35]);
    const model = buildJetModel(pick(['mig29', 'su27', 'f22', 'j20', 'f15', 'f35']), 'gray', {
      scale,
      bodyColor,
      metal: 0.4,
      accent: isElite ? 0xff2a3c : 0xff5a3c,
      mats: battle.ownedMats
    });
    model.position.copy(pos);
    const dir = anchor.root.position.clone().sub(pos).normalize();
    orientTo(model, dir);
    battle.dynamic.add(model);

    const hp = Math.round(battle.cfg.enemyHp * (isElite ? 6 : 1));
    battle.enemies.push({
      root: model,
      body: model.userData.body,
      dir,
      hp,
      maxHp: hp,
      speed: battle.cfg.enemySpeed * (isElite ? 0.85 : 1) * rand(0.92, 1.08),
      fireCd: rand(1.0, battle.cfg.fireGap + 0.8),
      radius: 7.2 * scale,
      scale,
      elite: isElite,
      alive: true,
      seed: Math.random() * 10
    });
    battle.spawned++;
    if (isElite) {
      hudNotice('警告：精英敌机进入空域！');
      Sound.warn();
    }
  }

  function updateEnemies(dt) {
    const alivePlayers = battle.players.filter((p) => p.alive);
    for (const e of battle.enemies) {
      if (!e.alive) continue;
      let target = null;
      let targetDist = Infinity;
      for (const p of alivePlayers) {
        const d = p.root.position.distanceToSquared(e.root.position);
        if (d < targetDist) { targetDist = d; target = p; }
      }
      const dist = Math.sqrt(targetDist);

      if (target && dist > 0.01) {
        const toT = target.root.position.clone().sub(e.root.position);
        const desired = toT.multiplyScalar(1 / dist);
        const steer = clamp(dt * (dist > 420 ? 2.4 : 1.25), 0, 1);
        e.dir.lerp(desired, steer).normalize();
      }
      orientTo(e.root, e.dir);
      e.body.rotation.z = Math.sin(battle.elapsed * 1.6 + e.seed) * 0.55;
      e.body.rotation.x = Math.sin(battle.elapsed * 1.1 + e.seed) * 0.08;
      e.root.position.addScaledVector(e.dir, e.speed * dt);
      e.root.position.y = clamp(e.root.position.y, 38, 400);

      // 飞得太远则绕回玩家前方，保持空战节奏
      if (target && dist > 700) {
        const fwd = forwardOf(target);
        const right = new THREE.Vector3(1, 0, 0).applyQuaternion(target.root.quaternion);
        e.root.position.copy(target.root.position)
          .addScaledVector(fwd, rand(160, 260))
          .addScaledVector(right, rand(-160, 160));
        e.root.position.y = clamp(target.root.position.y + rand(-40, 60), 45, 390);
        e.dir.copy(target.root.position).sub(e.root.position).normalize();
      }

      // 开火
      if (target && dist < 400 && dist > 30) {
        e.fireCd -= dt;
        if (e.fireCd <= 0) {
          e.fireCd = battle.cfg.fireGap * rand(0.75, 1.35) * (e.elite ? 0.65 : 1);
          const muzzle = e.root.position.clone().addScaledVector(e.dir, 6.5);
          const aim = target.root.position.clone().sub(muzzle).normalize();
          const err = e.elite ? 0.03 : 0.055;
          aim.x += rand(-err, err);
          aim.y += rand(-err, err);
          aim.normalize();
          spawnBullet('enemy', muzzle, aim, 135, 6 + battle.level * 0.22);
        }
      }

      // 撞机
      if (target) {
        for (const p of battle.players) {
          if (!p.alive || p.invuln > 0) continue;
          if (p.root.position.distanceToSquared(e.root.position) < 9 * 9) {
            // 先结算敌机击落，再结算玩家受伤，避免同归于尽时结算漏掉这次击落奖励
            killEnemy(e);
            damagePlayer(p, 22);
            break;
          }
        }
      }
    }
  }

  function damageEnemy(e, dmg) {
    if (!e.alive) return;
    e.hp -= dmg;
    if (e.hp <= 0) killEnemy(e);
  }

  function killEnemy(e) {
    if (!e.alive) return;
    e.alive = false;
    battle.dynamic.remove(e.root);
    const pos = e.root.position.clone();
    spawnExplosion(pos, e.elite ? 2.3 : 1.0);
    Sound.boom(e.elite ? 1.6 : 1.0);
    battle.killed++;
    const reward = 6 + battle.level * 2 + (e.elite ? 60 + battle.level * 5 : 0);
    battle.runCoins += reward;
    battle.shake = Math.min(1, battle.shake + (e.elite ? 0.5 : 0.15));
    if (e.elite) hudNotice('精英敌机已击落！+' + reward + ' 金币');
  }

  function damagePlayer(p, dmg) {
    if (!p.alive || p.invuln > 0 || battle.ended) return;
    p.hp -= dmg;
    battle.shake = Math.min(1, battle.shake + 0.25);
    flashDamage();
    Sound.hit();
    if (p.hp > 0) return;
    p.hp = 0;
    p.alive = false;
    spawnExplosion(p.root.position.clone(), 2.4);
    Sound.boom(1.6);
    battle.dynamic.remove(p.root);
    const anyAlive = battle.players.some((q) => q.alive);
    if (!anyAlive) {
      if (battle.reserveLeft > 0) {
        battle.reserveLeft--;
        battle.players.forEach((q) => { if (!q.alive) revivePlayer(q); });
        hudNotice('备用机出击！剩余 ' + battle.reserveLeft);
        Sound.revive();
      } else {
        finishBattle(false);
      }
    } else {
      hudNotice(p.isP2 ? 'P2 被击落！' : 'P1 被击落！');
    }
  }

  function revivePlayer(p) {
    p.alive = true;
    p.hp = p.maxHp;
    p.invuln = 3;
    p.pitch = 0;
    p.roll = 0;
    p.speed = p.stats.speed;
    const anchor = battle.players.find((q) => q !== p && q.alive) || p;
    p.yaw = anchor.yaw || 0;
    const fwd = forwardOf(anchor);
    p.root.position.copy(anchor.root.position)
      .addScaledVector(fwd, -18)
      .add(new THREE.Vector3(rand(-8, 8), rand(4, 10), 0));
    p.root.position.y = clamp(p.root.position.y, 60, 380);
    p.root.rotation.set(p.pitch, p.yaw, 0, 'YXZ');
    battle.dynamic.add(p.root);
  }

  function updateBullets(dt) {
    // 玩家 / 僚机子弹
    for (let i = battle.pBullets.length - 1; i >= 0; i--) {
      const b = battle.pBullets[i];
      b.mesh.position.addScaledVector(b.dir, b.speed * dt);
      b.life -= dt;
      let hit = false;
      for (const e of battle.enemies) {
        if (!e.alive) continue;
        if (b.mesh.position.distanceToSquared(e.root.position) < e.radius * e.radius) {
          damageEnemy(e, b.dmg);
          hit = true;
          break;
        }
      }
      if (hit || b.life <= 0) removeBullet(battle.pBullets, i);
    }
    // 敌方子弹
    for (let i = battle.eBullets.length - 1; i >= 0; i--) {
      const b = battle.eBullets[i];
      b.mesh.position.addScaledVector(b.dir, b.speed * dt);
      b.life -= dt;
      let hit = false;
      for (const p of battle.players) {
        if (!p.alive || p.invuln > 0) continue;
        if (b.mesh.position.distanceToSquared(p.root.position) < 6.5 * 6.5) {
          damagePlayer(p, b.dmg);
          hit = true;
          break;
        }
      }
      if (hit || b.life <= 0) removeBullet(battle.eBullets, i);
    }
  }

  function updateMissiles(dt) {
    for (let i = battle.missiles.length - 1; i >= 0; i--) {
      const m = battle.missiles[i];
      m.life -= dt;
      if (!m.target || !m.target.alive) {
        let nt = null;
        let nd = Infinity;
        for (const e of battle.enemies) {
          if (!e.alive) continue;
          const d = e.root.position.distanceToSquared(m.group.position);
          if (d < nd && d < 380 * 380) { nd = d; nt = e; }
        }
        m.target = nt;
      }
      if (m.target) {
        const to = m.target.root.position.clone().sub(m.group.position);
        const d = to.length();
        if (d > 0.01) {
          const desired = to.multiplyScalar(1 / d);
          const dot = clamp(m.dir.dot(desired), -1, 1);
          const angle = Math.acos(dot);
          if (angle > 0.0001) {
            const t = Math.min(1, (3.2 * dt) / angle);
            m.dir.lerp(desired, t).normalize();
          }
        }
      }
      m.speed = Math.min(190, m.speed + 160 * dt);
      m.group.position.addScaledVector(m.dir, m.speed * dt);
      orientTo(m.group, m.dir);

      let boom = false;
      for (const e of battle.enemies) {
        if (!e.alive) continue;
        const rr = e.radius + 3;
        if (m.group.position.distanceToSquared(e.root.position) < rr * rr) {
          const pos = m.group.position.clone();
          const dmg = m.dmg;
          damageEnemy(e, dmg);
          for (const o of battle.enemies) {
            if (o.alive && o !== e && o.root.position.distanceTo(pos) < 34) damageEnemy(o, dmg * 0.45);
          }
          spawnExplosion(pos, 1.7);
          Sound.boom(1.2);
          boom = true;
          break;
        }
      }
      if (boom || m.life <= 0) {
        if (!boom) spawnExplosion(m.group.position.clone(), 0.6);
        battle.dynamic.remove(m.group);
        battle.missiles.splice(i, 1);
      }
    }
  }

  function spawnExplosion(pos, scale) {
    scale = scale || 1;
    const mat = new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
    const mat2 = new THREE.MeshBasicMaterial({ color: 0xff5a2b, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
    battle.ownedMats.push(mat, mat2);
    const mesh = new THREE.Mesh(SHARED.explosionGeo, mat);
    mesh.position.copy(pos);
    mesh.scale.setScalar(0.6 * scale);
    battle.dynamic.add(mesh);
    const ring = new THREE.Mesh(SHARED.ringGeo, mat2);
    ring.position.copy(pos);
    ring.scale.setScalar(scale);
    ring.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
    battle.dynamic.add(ring);
    battle.explosions.push({ mesh, ring, mat, mat2, t: 0, dur: 0.55, scale });
  }

  function updateFx(dt) {
    for (let i = battle.explosions.length - 1; i >= 0; i--) {
      const ex = battle.explosions[i];
      ex.t += dt;
      const k = clamp(ex.t / ex.dur, 0, 1);
      ex.mesh.scale.setScalar((0.6 + k * 4.4) * ex.scale);
      ex.mat.opacity = 1 - k;
      ex.ring.scale.setScalar((1 + k * 6) * ex.scale);
      ex.mat2.opacity = (1 - k) * 0.8;
      if (k >= 1) {
        battle.dynamic.remove(ex.mesh);
        battle.dynamic.remove(ex.ring);
        try { ex.mat.dispose(); ex.mat2.dispose(); } catch (e) { /* 忽略 */ }
        battle.explosions.splice(i, 1);
      }
    }
  }

  function updateClouds() {
    const anchor = activeAnchor();
    if (!anchor) return;
    const cp = anchor.root.position;
    for (const c of battle.clouds) {
      const gp = c.group.position;
      const dx = gp.x - cp.x;
      const dz = gp.z - cp.z;
      if (dx * dx + dz * dz > 1700 * 1700) {
        const fwd = forwardOf(anchor);
        gp.copy(cp)
          .addScaledVector(fwd, rand(450, 1300))
          .add(new THREE.Vector3(rand(-950, 950), 0, rand(-950, 950)));
        gp.y = clamp(cp.y + rand(20, 300), 150, 460);
      }
    }
  }

  function updateCamera(dt) {
    const alive = battle.players.filter((p) => p.alive);
    const primary = alive[0] || battle.players[0];
    let center;
    if (alive.length >= 2) {
      center = alive[0].root.position.clone().add(alive[1].root.position).multiplyScalar(0.5);
    } else {
      center = primary.root.position.clone();
    }
    const fwd = forwardOf(primary);
    const off = new THREE.Vector3(0, 4.4, 19).applyQuaternion(primary.root.quaternion);
    const desired = center.clone().add(off);
    battle.camera.position.lerp(desired, 1 - Math.exp(-dt * 5.5));
    if (battle.shake > 0.001) {
      battle.camera.position.x += rand(-1, 1) * battle.shake * 1.1;
      battle.camera.position.y += rand(-1, 1) * battle.shake * 1.1;
      battle.shake = Math.max(0, battle.shake - dt * 2.2);
    }
    const look = center.clone().addScaledVector(fwd, 45);
    battle.camera.lookAt(look);
    const targetFov = primary.alive && primary.boost ? 71 : 62;
    battle.camera.fov = lerp(battle.camera.fov, targetFov, Math.min(1, dt * 4));
    battle.camera.updateProjectionMatrix();
  }

  function updateEndCamera(dt) {
    battle.endT += dt;
    const c = battle.endPos;
    const a = battle.endT * 0.28;
    const r = 40;
    const desired = new THREE.Vector3(c.x + Math.sin(a) * r, c.y + 13, c.z + Math.cos(a) * r);
    battle.camera.position.lerp(desired, 1 - Math.exp(-dt * 2.5));
    battle.camera.lookAt(c);
    battle.camera.fov = lerp(battle.camera.fov, 56, Math.min(1, dt * 2));
    battle.camera.updateProjectionMatrix();
  }

  function updateHud() {
    const p1 = battle.players[0];
    if (!p1) return;
    setText($('hud-kills'), String(battle.killed));
    setText($('hud-runcoins'), fmt(battle.runCoins));
    setText($('hud-timer'), fmtTime(battle.elapsed));

    const hpPct = p1.alive ? clamp(p1.hp / p1.maxHp, 0, 1) * 100 : 0;
    const fill = $('hud-hp-fill');
    fill.style.width = hpPct.toFixed(1) + '%';
    fill.parentElement.classList.toggle('low', hpPct < 30);
    setText($('hud-hp-text'), p1.alive ? String(Math.max(0, Math.ceil(p1.hp))) : '0');

    if (battle.players[1]) {
      const p2 = battle.players[1];
      const pct2 = p2.alive ? clamp(p2.hp / p2.maxHp, 0, 1) * 100 : 0;
      const f2 = $('hud-hp2-fill');
      f2.style.width = pct2.toFixed(1) + '%';
      f2.parentElement.classList.toggle('low', pct2 < 30);
      setText($('hud-hp2-text'), p2.alive ? String(Math.max(0, Math.ceil(p2.hp))) : '已被击落');
      $('hud-p2').classList.toggle('dead', !p2.alive);
    }

    setText($('hud-missiles'), `${p1.missileAmmo} / ${p1.stats.missileMax}`);
    setText($('hud-knife'), String(battle.knifeLeft));
    setText($('hud-reserves'), String(battle.reserveLeft));
    setText($('hud-speed'), String(Math.round(p1.alive ? p1.speed * 3.6 : 0)));
    setText($('hud-alt'), String(Math.round(p1.alive ? p1.root.position.y : 0)));
  }

  /* ============================================================
   * 战斗主循环与结算
   * ============================================================ */
  function updateBattle(dt) {
    updateFx(dt);
    if (battle.paused) return;
    if (battle.ended) {
      updateEndCamera(dt);
      return;
    }
    if (state.view !== 'battle') return;

    battle.elapsed += dt;
    for (const p of battle.players) {
      updatePlayer(p, dt);
      if (p.alive) applyRainbow(p.root, battle.elapsed);
    }
    updateAllies(dt);
    updateEnemies(dt);
    updateBullets(dt);
    updateMissiles(dt);
    updateClouds();

    if (battle.enemies.some((e) => !e.alive)) {
      battle.enemies = battle.enemies.filter((e) => e.alive);
    }

    // 刷怪
    battle.spawnTimer -= dt;
    if (battle.spawned < battle.cfg.total &&
        battle.enemies.length < battle.cfg.maxAlive &&
        battle.spawnTimer <= 0) {
      spawnEnemy();
      battle.spawnTimer = rand(0.5, 1.4);
    }

    // 胜利判定
    if (battle.killed >= battle.cfg.total) {
      finishBattle(true);
      return;
    }

    updateCamera(dt);
    updateHud();
  }

  function finishBattle(success) {
    if (battle.ended) return;
    battle.ended = true;
    battle.success = success;
    battle.paused = false;
    input.mouseLeft = false;
    input.keys = Object.create(null);
    const s = state.save;
    const level = battle.level;
    const cfg = battle.cfg;

    let clearBonus = 0;
    if (success) {
      clearBonus = 70 + level * 15;
      s.progress = Math.max(s.progress, Math.min(100, level + 1));
      s.cleared = Math.max(s.cleared, Math.min(100, level));
    }
    const earned = battle.runCoins + clearBonus;
    s.coins = Math.min(10000000, s.coins + earned);
    s.totalKills = Math.min(10000000, s.totalKills + battle.killed);
    s.reserves = battle.reserveLeft;
    s.knife = battle.knifeLeft;

    let ufoBonus = 0;
    if (success && s.cleared >= 10 && !s.eggs.ufo) {
      s.eggs.ufo = true;
      ufoBonus = 2000;
      s.coins = Math.min(10000000, s.coins + ufoBonus);
    }
    pushSave();

    const anchor = activeAnchor();
    battle.endPos.copy(anchor ? anchor.root.position : new THREE.Vector3(0, 120, 0));
    battle.endT = 0;
    if (battle.camera.position.distanceTo(battle.endPos) > 80) {
      battle.camera.position.copy(battle.endPos).add(new THREE.Vector3(0, 14, 40));
    }

    if (success) Sound.clear(); else Sound.fail();
    showResult(success, {
      level,
      kills: battle.killed,
      total: cfg.total,
      runCoins: battle.runCoins,
      clearBonus,
      earned,
      elapsed: battle.elapsed,
      ufoBonus
    });
    setView('result');
    $('result').classList.remove('hidden');
  }

  function showResult(success, data) {
    const badge = $('result-badge');
    badge.textContent = success ? 'MISSION CLEAR' : 'MISSION FAILED';
    badge.classList.toggle('fail', !success);
    setText($('result-title'), success ? (data.level >= 100 ? '全部关卡通关！' : '任务完成') : '任务失败');
    setText($('result-sub'), success
      ? `第 ${data.level} 关 · ${levelName(data.level)} · 用时 ${fmtTime(data.elapsed)}`
      : `第 ${data.level} 关 · 战机被击落，整备后再来一次`);

    const rows = [
      ['击落敌机', `${data.kills} / ${data.total}`],
      ['击落奖励', `+${fmt(data.runCoins)} 金币`],
      ['通关奖励', success ? `+${fmt(data.clearBonus)} 金币` : '—'],
      ['本次合计', `+${fmt(data.earned)} 金币`]
    ];
    if (data.ufoBonus) rows.push(['UFO 彩蛋', `+${fmt(data.ufoBonus)} 金币`]);
    $('result-grid').innerHTML = rows.map((r) => `<div class="res-row"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('');
    $('btn-next').classList.toggle('hidden', !success || data.level >= 100);
    setText($('btn-next'), `下一关（第 ${Math.min(100, data.level + 1)} 关）`);
    setText($('btn-retry'), success ? '再打一次' : '重新挑战');
    if (data.ufoBonus) showToast('彩蛋③ 触发：UFO 造访机库，金币 +2000！', 'ok');
  }

  function backToMenu() {
    clearBattleDynamic();
    battle.ended = true;
    battle.paused = false;
    battle.active = false;
    $('pause').classList.add('hidden');
    $('result').classList.add('hidden');
    input.mouseLeft = false;
    input.keys = Object.create(null);
    setView('menu');
    refreshHangarJet();
    refreshHangarEggs();
    renderMenu();
  }

  /* ============================================================
   * 渲染主循环
   * ============================================================ */
  let lastFrame = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    const t = now / 1000;
    if (state.view === 'battle' || state.view === 'result') {
      updateBattle(dt);
      renderer.render(battle.scene, battle.camera);
    } else {
      updateHangar(dt, t);
      renderer.render(hangar.scene, hangar.camera);
    }
  }

  function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    hangar.camera.aspect = w / h;
    hangar.camera.updateProjectionMatrix();
    battle.camera.aspect = w / h;
    battle.camera.updateProjectionMatrix();
  }

  /* ============================================================
   * 启动
   * ============================================================ */
  async function init() {
    if (typeof THREE === 'undefined') {
      const tip = document.querySelector('.boot-tip');
      if (tip) tip.textContent = '三维引擎加载失败：缺少 static/three.min.js';
      return;
    }
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    if (THREE.SRGBColorSpace && 'outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;

    initShared();
    initHangar();
    initBattleScene();
    onResize();
    bindEvents();
    setView('boot');
    requestAnimationFrame(tick);

    try {
      const r = await Net.me();
      if (r.data && r.data.ok && r.data.authenticated) {
        state.user = { callsign: r.data.callsign, guest: false };
        state.save = mergeSave(r.data.save);
        enterMenu();
        return;
      }
    } catch (e) {
      authOffline = true;
    }
    showAuth(authOffline ? '未连接到服务器，可先使用游客试玩' : '');
  }

  init();
})();
