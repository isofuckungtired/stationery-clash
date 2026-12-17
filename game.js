(() => {
  if (element.dataset.sgReady) return;
  element.dataset.sgReady = "1";

  const q = (sel) => element.querySelector(sel);
  const arena = q("#sg-arena");
  if (!arena) return;
  const towersLayer = q("#sg-towers");
  const unitsLayer = q("#sg-units");
  const fxLayer = q("#sg-fx");
  const handEl = q("#sg-hand");
  const nextEl = q("#sg-next");
  const hintEl = q("#sg-hint");
  const timerEl = q("#sg-timer");
  const winsEl = q("#sg-wins");
  const fillEl = q("#sg-elixir-fill");
  const elixirTextEl = q("#sg-elixir-text");
  const overlay = q("#sg-overlay");
  const resultEmoji = q("#sg-result-emoji");
  const resultTitle = q("#sg-result-title");
  const resultSub = q("#sg-result-sub");

  const CARDS = [
    { id: "pencil",  name: "鉛筆兵",   emoji: "✏️", cost: 2, hp: 90,  dmg: 18, range: 3.8, speed: 9,   atk: 0.8, count: 1, color: "#fde68a",
      trait: "三連突刺", desc: "每第三次攻擊造成兩倍傷害", combo: true },
    { id: "clip",    name: "迴紋針群", emoji: "📎", cost: 2, hp: 55,  dmg: 12, range: 3.2, speed: 10,  atk: 0.7, count: 4, color: "#bfdbfe",
      trait: "糾纏減速", desc: "一次四隻，攻擊讓敵人變慢", slow: 1.6, slowPct: 0.5 },
    { id: "pen",     name: "原子筆",   emoji: "🖊️", cost: 3, hp: 95,  dmg: 20, range: 8,   speed: 7,   atk: 1.0, count: 1, color: "#bbf7d0",
      ranged: true, trait: "筆尖穿透", desc: "子彈貫穿多名敵人", pierce: 2 },
    { id: "eraser",  name: "橡皮擦",   emoji: "🧽", cost: 3, hp: 230, dmg: 14, range: 3.5, speed: 6,   atk: 1.1, count: 1, color: "#fbcfe8",
      trait: "自我修補", desc: "擦掉傷害，每秒回復生命", regen: 14 },
    { id: "ruler",   name: "尺劍客",   emoji: "📏", cost: 4, hp: 100, dmg: 27, range: 13,  speed: 5,   atk: 1.2, count: 1, color: "#a7f3d0",
      ranged: true, trait: "超長射程", desc: "射程極遠並貫穿三名敵人", pierce: 3 },
    { id: "scissor", name: "剪刀手",   emoji: "✂️", cost: 4, hp: 110, dmg: 42, range: 3.5, speed: 11,  atk: 0.9, count: 1, color: "#e2e8f0",
      trait: "剪刀斬殺", desc: "對低血量目標造成兩倍傷害", execute: 0.3 },
    { id: "crayon",  name: "蠟筆炮",   emoji: "🖍️", cost: 5, hp: 150, dmg: 30, range: 10,  speed: 4,   atk: 1.4, count: 1, color: "#fed7aa",
      ranged: true, trait: "塗鴉轟炸", desc: "範圍傷害並減慢敵人", splash: 4.5, slow: 2, slowPct: 0.65 },
    { id: "stapler", name: "訂書機",   emoji: "🗜️", cost: 6, hp: 430, dmg: 38, range: 3.2, speed: 4.5, atk: 1.3, count: 1, color: "#e9d5ff",
      trait: "訂書釘住", desc: "攻擊時短暫定身目標", stun: 0.7 },
  ];

  const X_SCALE = 0.62;
  const dist = (a, b) => Math.hypot((a.x - b.x) * X_SCALE, a.y - b.y);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  let state;
  let last = performance.now();
  let hintToken = 0;

  // ---------- 音效：WebAudio 合成，不需要外部音效檔 ----------
  const soundBtn = q("#sg-sound");
  let soundOn = true;
  try { soundOn = localStorage.getItem("sg_sound") !== "off"; } catch (e) {}
  let audioCtx = null;
  const lastSfx = Object.create(null);
  const SFX = {
    select: [{ f: 660, t: 0, d: 0.06, type: "sine", v: 0.05 }, { f: 990, t: 0.05, d: 0.07, type: "sine", v: 0.04 }],
    deny: [{ f: 200, to: 130, t: 0, d: 0.16, type: "square", v: 0.04 }],
    deploy: [{ f: 240, to: 520, t: 0, d: 0.13, type: "triangle", v: 0.07 }, { f: 780, t: 0.08, d: 0.09, type: "sine", v: 0.04 }],
    shoot: [{ f: 900, to: 500, t: 0, d: 0.05, type: "square", v: 0.022 }],
    hit: [{ f: 260, to: 150, t: 0, d: 0.055, type: "triangle", v: 0.045 }],
    crit: [{ f: 170, to: 80, t: 0, d: 0.14, type: "sawtooth", v: 0.07 }, { f: 880, t: 0.02, d: 0.1, type: "square", v: 0.03 }],
    boom: [{ f: 140, to: 45, t: 0, d: 0.3, type: "sawtooth", v: 0.09 }, { f: 70, to: 35, t: 0.03, d: 0.32, type: "triangle", v: 0.06 }],
    win: [523, 659, 784, 1047].map((f, i) => ({ f, t: i * 0.12, d: 0.16, type: "sine", v: 0.06 })),
    lose: [392, 330, 262].map((f, i) => ({ f, t: i * 0.16, d: 0.22, type: "triangle", v: 0.05 })),
  };

  function ensureAudio() {
    if (!soundOn) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      return audioCtx;
    } catch (e) { return null; }
  }

  function sfx(name) {
    if (!soundOn) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const nowMs = performance.now();
    const gap = name === "hit" ? 60 : name === "shoot" ? 90 : 25;
    if (nowMs - (lastSfx[name] || 0) < gap) return;
    lastSfx[name] = nowMs;
    const notes = SFX[name];
    if (!notes) return;
    const t0 = ctx.currentTime;
    for (const n of notes) {
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = n.type || "sine";
        osc.frequency.setValueAtTime(n.f, t0 + n.t);
        if (n.to) osc.frequency.exponentialRampToValueAtTime(n.to, t0 + n.t + n.d);
        gain.gain.setValueAtTime(0.0001, t0 + n.t);
        gain.gain.exponentialRampToValueAtTime(n.v, t0 + n.t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + n.t + n.d);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t0 + n.t);
        osc.stop(t0 + n.t + n.d + 0.02);
      } catch (e) {}
    }
  }

  function initSoundButton() {
    if (!soundBtn) return;
    const paint = () => {
      soundBtn.textContent = soundOn ? "🔊" : "🔇";
      soundBtn.classList.toggle("muted", !soundOn);
      soundBtn.title = soundOn ? "關閉音效" : "開啟音效";
    };
    paint();
    soundBtn.addEventListener("click", () => {
      soundOn = !soundOn;
      try { localStorage.setItem("sg_sound", soundOn ? "on" : "off"); } catch (e) {}
      paint();
      if (soundOn) { ensureAudio(); sfx("select"); }
    });
  }

  // ---------- 視覺回饋：漣漪、火花、震屏、碎片 ----------
  function fxEl(cls, x, y, color, life) {
    // 叢集時避免特效堆太多光圈
    if (fxLayer.childElementCount > 90 && !/sg-floater|sg-slash|sg-cut|sg-ink|sg-staple/.test(cls)) return null;
    const el = document.createElement("div");
    el.className = cls;
    el.style.left = x + "%";
    el.style.top = y + "%";
    if (color) el.style.setProperty("--fx", color);
    fxLayer.appendChild(el);
    setTimeout(() => el.remove(), life);
    return el;
  }
  function ripple(x, y, color) { fxEl("sg-ripple", x, y, color, 650); }
  function dust(x, y, color) { fxEl("sg-dust", x, y, color, 600); }
  function sparks(x, y, color, count) {
    const n = count || 5;
    for (let i = 0; i < n; i++) {
      const el = fxEl("sg-spark", x, y, color, 560);
      if (!el) break;
      const ang = Math.random() * Math.PI * 2;
      const r = 18 + Math.random() * 28;
      el.style.setProperty("--sx", Math.cos(ang) * r + "px");
      el.style.setProperty("--sy", Math.sin(ang) * r + "px");
      el.style.animationDelay = (Math.random() * 40) + "ms";
    }
  }

  // 依文具種類顯示不同攻擊特效（避免一律光圈）
  function attackFx(x, y, card, opts) {
    const o = opts || {};
    const id = (card && card.id) || (o.tower ? "tower" : "pencil");
    const crit = !!o.crit;
    const n = crit ? 2 : 1;

    if (id === "scissor") {
      for (let i = 0; i < n; i++) {
        const el = fxEl("sg-slash cut", x + (Math.random() - 0.5) * 2, y + (Math.random() - 0.5) * 2, "#e2e8f0", 420);
        if (el) el.style.setProperty("--ang", (Math.random() * 120 - 60) + "deg");
      }
      sparks(x, y, "#f8fafc", crit ? 8 : 4);
      return;
    }
    if (id === "pencil") {
      for (let i = 0; i < n; i++) {
        const el = fxEl("sg-slash stab", x, y, "#facc15", 360);
        if (el) el.style.setProperty("--ang", (Math.random() * 50 - 25) + "deg");
      }
      sparks(x, y, "#fde68a", crit ? 8 : 4);
      return;
    }
    if (id === "ruler") {
      const el = fxEl("sg-slash ruler", x, y, "#67e8f9", 420);
      if (el) el.style.setProperty("--ang", (Math.random() * 40 - 20) + "deg");
      sparks(x, y, "#a7f3d0", crit ? 7 : 4);
      return;
    }
    if (id === "pen") {
      for (let i = 0; i < 3; i++) {
        const el = fxEl("sg-ink", x + (Math.random() - 0.5) * 3, y + (Math.random() - 0.5) * 3, "#60a5fa", 520);
        if (el) {
          el.style.setProperty("--sx", (Math.random() - 0.5) * 18 + "px");
          el.style.setProperty("--sy", (Math.random() - 0.5) * 18 + "px");
        }
      }
      sparks(x, y, "#93c5fd", crit ? 6 : 3);
      return;
    }
    if (id === "crayon") {
      const colors = ["#fb7185", "#f59e0b", "#4ade80", "#60a5fa", "#c084fc"];
      for (let i = 0; i < (crit ? 7 : 5); i++) {
        const el = fxEl("sg-ink splat", x + (Math.random() - 0.5) * 5, y + (Math.random() - 0.5) * 5, colors[i % colors.length], 620);
        if (el) {
          el.style.setProperty("--sx", (Math.random() - 0.5) * 26 + "px");
          el.style.setProperty("--sy", (Math.random() - 0.5) * 26 + "px");
        }
      }
      return;
    }
    if (id === "clip") {
      for (let i = 0; i < 4; i++) {
        const el = fxEl("sg-spark", x, y, "#93c5fd", 520);
        if (!el) break;
        const ang = Math.random() * Math.PI * 2;
        const r = 10 + Math.random() * 18;
        el.style.setProperty("--sx", Math.cos(ang) * r + "px");
        el.style.setProperty("--sy", Math.sin(ang) * r + "px");
      }
      const el = fxEl("sg-chip", x, y, "#bfdbfe", 360);
      if (el) el.style.setProperty("--ang", Math.random() * 180 + "deg");
      return;
    }
    if (id === "eraser") {
      dust(x, y, "#fbcfe8");
      sparks(x, y, "#fce7f3", crit ? 6 : 3);
      return;
    }
    if (id === "stapler") {
      const el = fxEl("sg-staple", x, y, "#c4b5fd", 420);
      if (el) el.style.setProperty("--ang", (Math.random() * 40 - 20) + "deg");
      sparks(x, y, "#ddd6fe", crit ? 8 : 5);
      return;
    }
    // tower / fallback
    const el = fxEl("sg-slash tower", x, y, "#fbbf24", 340);
    if (el) el.style.setProperty("--ang", (Math.random() * 60 - 30) + "deg");
    sparks(x, y, "#fde68a", crit ? 7 : 4);
  }
  // 全畫面特效已移除：只保留點擊位置 / 互動單位附近的局部特效

  function getWins() {
    try { return parseInt(localStorage.getItem("sg_wins") || "0", 10) || 0; }
    catch (e) { return 0; }
  }
  function setWins(v) {
    try { localStorage.setItem("sg_wins", String(v)); } catch (e) {}
  }

  function makeTower(team, type, x, y, hp, dmg, range, atk, lane) {
    const t = {
      isTower: true, team, type, x, y, lane,
      hp, maxHp: hp, dmg, range, atk, cd: 0, alive: true, el: null,
    };
    const el = document.createElement("div");
    el.className = "sg-tower " + team + " " + type;
    el.innerHTML =
      '<span class="sg-tower-icon">' + (type === "king" ? "🏰" : "🗼") + "</span>" +
      '<div class="sg-hpbar"><div class="sg-hpfill"></div></div>';
    towersLayer.appendChild(el);
    t.el = el;
    return t;
  }

  function reset() {
    towersLayer.innerHTML = "";
    unitsLayer.innerHTML = "";
    fxLayer.innerHTML = "";
    // no-op: kept for compatibility
    overlay.classList.add("hidden");

    state = {
      running: true,
      time: 180,
      elixir: 6,
      enemyElixir: 6,
      deck: [],
      hand: [],
      selected: -1,
      units: [],
      projectiles: [],
      aiTimer: 3,
      wins: getWins(),
    };
    const all = shuffle(CARDS);
    state.hand = all.slice(0, 4);
    state.deck = all.slice(4);

    state.towers = [
      makeTower("player", "king",    50, 90, 1100, 32, 16, 1.1, null),
      makeTower("player", "princess", 20, 82, 650,  26, 18, 0.9, "left"),
      makeTower("player", "princess", 80, 82, 650,  26, 18, 0.9, "right"),
      makeTower("enemy",  "king",    50, 10, 1100, 32, 16, 1.1, null),
      makeTower("enemy",  "princess", 20, 18, 650,  26, 18, 0.9, "left"),
      makeTower("enemy",  "princess", 80, 18, 650,  26, 18, 0.9, "right"),
    ];

    winsEl.textContent = "🏆 " + state.wins;
    renderHand();
    render();
  }

  function renderHand() {
    handEl.innerHTML = "";
    state.hand.forEach((card, i) => {
      const btn = document.createElement("button");
      btn.className = "sg-card" + (state.selected === i ? " selected" : "") + (card.cost > state.elixir ? " poor" : "");
      btn.style.setProperty("--sg-card", card.color);
      btn.title = card.name + "（" + card.cost + " ⚡）— " + card.desc;
      btn.innerHTML =
        '<span class="sg-cost">' + card.cost + "</span>" +
        '<div class="sg-card-emoji">' + card.emoji + "</div>" +
        '<div class="sg-card-name">' + card.name + "</div>" +
        '<div class="sg-card-trait">' + card.trait + "</div>";
      btn.addEventListener("click", () => {
        if (!state.running) return;
        if (card.cost > state.elixir) {
          flashHint("⚡ 能量不足");
          btn.classList.add("deny");
          setTimeout(() => btn.classList.remove("deny"), 300);
          sfx("deny");
          return;
        }
        state.selected = state.selected === i ? -1 : i;
        btn.classList.add("tap");
        setTimeout(() => btn.classList.remove("tap"), 140);
        sfx("select");
        render();
      });
      handEl.appendChild(btn);
    });
    const nxt = state.deck[0];
    nextEl.textContent = "下一張：" + nxt.emoji + " " + nxt.name + "（" + nxt.cost + " ⚡）";
  }

  function flashHint(text) {
    const token = ++hintToken;
    hintEl.textContent = text;
    hintEl.classList.add("error");
    setTimeout(() => {
      if (hintToken === token) {
        hintEl.textContent = "選一張卡片，再點擊我方半場（下半場）出兵";
        hintEl.classList.remove("error");
      }
    }, 1200);
  }

  function spawn(team, card, x, y) {
    for (let i = 0; i < card.count; i++) {
      const offset = card.count > 1 ? (i - (card.count - 1) / 2) * 4 : 0;
      const u = {
        isTower: false, team, card,
        x: clamp(x + offset, 3, 97),
        y: clamp(y + (card.count > 1 ? (i % 2) * 2 : 0), 3, 97),
        hp: card.hp, maxHp: card.hp, cd: Math.random() * 0.3, alive: true, el: null,
        hits: 0, slowUntil: 0, slowPct: 1, stunUntil: 0,
      };
      const faces = team === "player"
        ? ["😤", "😎", "🫡", "😄"]
        : ["😈", "😠", "👿", "😤"];
      const face = faces[Math.floor(Math.random() * faces.length)];
      const el = document.createElement("div");
      el.className = "sg-unit " + team + " unit-" + card.id + (card.count > 1 ? " count3" : "");
      el.innerHTML =
        '<span class="sg-body">' +
          '<span class="sg-emoji" aria-label="' + card.name + '">' + card.emoji + "</span>" +
          '<span class="sg-face">' + face + "</span>" +
        "</span>" +
        '<div class="sg-hpbar small"><div class="sg-hpfill"></div></div>';
      unitsLayer.appendChild(el);
      u.el = el;
      state.units.push(u);
    }
    const ring = team === "player" ? "#a855f7" : "#ef4444";
    ripple(x, y, ring);
    dust(x, y, card.color);
    sparks(x, y, card.color, card.count > 1 ? 8 : 5);
    if (team === "player") {
      floater("出兵！", { x, y }, "info big");
      sfx("deploy");
    }
  }

  function burst(x, y, color, text) {
    const el = document.createElement("div");
    el.className = "sg-floater";
    el.textContent = text;
    el.style.left = x + "%";
    el.style.top = y + "%";
    el.style.color = color;
    fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 700);
  }

  function floater(text, ent, cls) {
    const el = document.createElement("div");
    el.className = "sg-floater" + (cls ? " " + cls : "");
    el.textContent = text;
    el.style.left = ent.x + "%";
    el.style.top = ent.y + "%";
    fxLayer.appendChild(el);
    setTimeout(() => el.remove(), cls === "crit" ? 950 : 750);
  }

  function pickTarget(u) {
    let best = null, bestD = Infinity;
    for (const e of state.units) {
      if (e.team === u.team || !e.alive) continue;
      const d = dist(u, e);
      if (d < bestD && d < 16) { bestD = d; best = e; }
    }
    if (best) return best;
    let towerBest = null, td = Infinity;
    for (const t of state.towers) {
      if (t.team === u.team || !t.alive) continue;
      let d = dist(u, t);
      if (t.type === "king") d += 5;
      if (d < td) { td = d; towerBest = t; }
    }
    return towerBest;
  }

  function applyDamage(target, dmg, attackerTeam, effects, sourceCard) {
    if (!target || !target.alive) return;
    const now = performance.now();
    let final = dmg;
    let crit = false;
    if (effects && effects.execute && target.hp / target.maxHp <= effects.execute) {
      final *= 2;
      crit = true;
      floater("斬殺!", target, "crit big");
    }
    if (final >= 38) crit = true;
    target.hp -= final;
    if (effects && effects.slow) {
      target.slowUntil = now + effects.slow * 1000;
      target.slowPct = effects.slowPct || 0.5;
    }
    if (effects && effects.stun) target.stunUntil = now + effects.stun * 1000;
    if (target.el) {
      target.el.classList.add("hit");
      setTimeout(() => { if (target.el) target.el.classList.remove("hit"); }, 110);
    }
    floater("-" + final, target, crit ? "crit" : "dmg");
    // 只在受擊單位附近顯示對應文具特效（不使用大範圍光圈）
    attackFx(target.x, target.y, sourceCard, { crit, tower: !sourceCard });
    sfx(crit ? "crit" : "hit");

    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      const tx = target.x, ty = target.y;
      if (target.el) target.el.remove();
      target.el = null;
      burst(tx, ty, "#f87171", "💥");
      sparks(tx, ty, "#f87171", 10);
      dust(tx, ty, "#fca5a5");
      if (target.isTower) {
        sparks(tx, ty, "#fde68a", 12);
        dust(tx, ty, "#fde68a");
      }
      sfx("boom");
    }
  }

  function dealDamage(target, dmg, splash, attackerTeam, effects, pierce, sourceCard) {
    if (!target) return;
    if (!splash && !pierce) { applyDamage(target, dmg, attackerTeam, effects, sourceCard); return; }
    if (pierce) {
      applyDamage(target, dmg, attackerTeam, effects, sourceCard);
      const others = state.units
        .filter((e) => e.team !== attackerTeam && e.alive && e !== target && dist(e, target) <= 6)
        .slice(0, pierce);
      for (const e of others) applyDamage(e, dmg, attackerTeam, effects, sourceCard);
      return;
    }
    const victims = state.units.concat(state.towers);
    for (const e of victims) {
      if (e.team === attackerTeam || !e.alive) continue;
      if (dist(e, target) <= splash) applyDamage(e, dmg, attackerTeam, effects, sourceCard);
    }
  }

  function shoot(source, target, dmg, splash, team, color, towerShot, pierce, effects, sourceCard) {
    const bulletColor = color || "#fbbf24";
    const el = document.createElement("div");
    el.className = "sg-bullet" + (splash ? " splash" : "") + (towerShot ? " tower" : "") +
      (target.x < source.x ? " trail-left" : " trail-right");
    el.style.setProperty("--sg-bullet", bulletColor);
    fxLayer.appendChild(el);
    state.projectiles.push({
      x: source.x, y: source.y,
      target, tx: target.x, ty: target.y,
      dmg, splash, team, el, color: bulletColor,
      pierce: pierce || 0, effects: effects || null,
      sourceCard: sourceCard || null,
    });
    sparks(source.x, source.y, bulletColor, 2);
    sfx("shoot");
  }

  function updateUnits(dt) {
    const now = performance.now();
    for (const u of state.units) {
      if (!u.alive) continue;
      if (u.card.regen) u.hp = Math.min(u.maxHp, u.hp + u.card.regen * dt);
      if (now < u.stunUntil) continue;

      const target = pickTarget(u);
      if (!target) continue;
      const d = dist(u, target);
      const slowFactor = now < u.slowUntil ? u.slowPct : 1;
      if (d > u.card.range) {
        const dx = (target.x - u.x) * X_SCALE;
        const dy = target.y - u.y;
        const len = Math.hypot(dx, dy) || 1;
        const step = u.card.speed * dt * slowFactor;
        u.x = clamp(u.x + (dx / len) / X_SCALE * step, 2, 98);
        u.y = clamp(u.y + (dy / len) * step, 2, 98);
      }
      u.cd -= dt * slowFactor;
      if (u.cd <= 0 && d <= u.card.range) {
        u.cd = u.card.atk;
        let dmg = u.card.dmg;
        const effects = {};
        if (u.card.combo) {
          u.hits++;
          if (u.hits % 3 === 0) { dmg *= 2; floater("突刺!", u, "crit big"); }
        }
        if (u.card.execute) effects.execute = u.card.execute;
        if (u.card.slow) { effects.slow = u.card.slow; effects.slowPct = u.card.slowPct; }
        if (u.card.stun) effects.stun = u.card.stun;
        if (u.card.ranged) {
          shoot(u, target, dmg, u.card.splash || 0, u.team, u.card.color, false, u.card.pierce || 0, effects, u.card);
        } else {
          dealDamage(target, dmg, 0, u.team, effects, 0, u.card);
        }
      }
    }
    state.units = state.units.filter((u) => u.alive);
  }

  function updateTowers(dt) {
    for (const t of state.towers) {
      if (!t.alive || performance.now() < (t.stunUntil || 0)) continue;
      t.cd -= dt;
      if (t.cd > 0) continue;
      let best = null, bestD = Infinity;
      for (const u of state.units) {
        if (u.team === t.team || !u.alive) continue;
        const d = dist(t, u);
        if (d < bestD && d <= t.range) { bestD = d; best = u; }
      }
      if (best) {
        t.cd = t.atk;
        shoot(t, best, t.dmg, 0, t.team, "#fbbf24", true, 0, null, null);
      }
    }
  }

  function updateProjectiles(dt) {
    for (const p of state.projectiles) {
      if (p.target && p.target.alive) { p.tx = p.target.x; p.ty = p.target.y; }
      const dx = (p.tx - p.x) * X_SCALE;
      const dy = p.ty - p.y;
      const len = Math.hypot(dx, dy);
      const step = 75 * dt;
      if (len <= step || len < 0.6) {
        // 落點小特效（局部），實際命中特效由 attackFx 依文具種類顯示
        if (p.splash) {
          dust(p.tx, p.ty, p.color);
          sparks(p.tx, p.ty, p.color, 8);
        } else {
          sparks(p.tx, p.ty, p.color, 3);
        }
        dealDamage(p.target, p.dmg, p.splash, p.team, p.effects, p.pierce, p.sourceCard);
        p.el.remove();
        p.done = true;
      } else {
        p.x += (dx / len) / X_SCALE * step;
        p.y += (dy / len) * step;
        p.el.style.left = p.x + "%";
        p.el.style.top = p.y + "%";
      }
    }
    state.projectiles = state.projectiles.filter((p) => !p.done);
  }

  function render() {
    const m = Math.floor(Math.max(0, state.time) / 60);
    const s = Math.floor(Math.max(0, state.time) % 60);
    timerEl.textContent = String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
    fillEl.style.width = (state.elixir / 10 * 100) + "%";
    elixirTextEl.textContent = Math.floor(state.elixir) + " / 10";
    const now = performance.now();
    for (const t of state.towers) {
      if (!t.el) continue;
      t.el.style.left = t.x + "%";
      t.el.style.top = t.y + "%";
      t.el.classList.toggle("low", t.hp / t.maxHp <= 0.35);
      const fill = t.el.querySelector(".sg-hpfill");
      if (fill) fill.style.width = (t.hp / t.maxHp * 100) + "%";
    }
    for (const u of state.units) {
      if (!u.el) continue;
      u.el.style.left = u.x + "%";
      u.el.style.top = u.y + "%";
      u.el.classList.toggle("slow", now < u.slowUntil);
      u.el.classList.toggle("stun", now < u.stunUntil);
      u.el.classList.toggle("regen", !!u.card.regen && u.hp < u.maxHp);
      u.el.classList.toggle("low", u.hp / u.maxHp <= 0.35);
      const fill = u.el.querySelector(".sg-hpfill");
      if (fill) fill.style.width = (u.hp / u.maxHp * 100) + "%";
    }
    for (const btn of handEl.children) {
      const idx = Array.prototype.indexOf.call(handEl.children, btn);
      const card = state.hand[idx];
      if (card) btn.classList.toggle("poor", card.cost > state.elixir);
      btn.classList.toggle("selected", state.selected === idx);
    }
  }

  function score(team) {
    let total = 0;
    for (const t of state.towers) {
      if (t.team !== team || !t.alive) continue;
      total += t.type === "king" ? 3 : 1;
    }
    return total;
  }

  function endGame(win, draw) {
    if (!state.running) return;
    state.running = false;
    if (win) {
      state.wins += 1;
      setWins(state.wins);
      winsEl.textContent = "🏆 " + state.wins;
    }
    resultEmoji.textContent = draw ? "🤝" : (win ? "🏆" : "💔");
    resultTitle.textContent = draw ? "平手！" : (win ? "你贏了！" : "再接再厲！");
    resultSub.textContent = draw
      ? "雙方塔數相同，實力不分上下"
      : (win ? "成功拆掉敵方國王塔 🎉" : "敵方國王塔還站著，再試一次吧");
    overlay.classList.remove("hidden");
    if (win) { sfx("win"); }
    else if (!draw) { sfx("lose"); }
  }

  function loop(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (state && state.running) {
      state.time -= dt;
      state.elixir = Math.min(10, state.elixir + dt / 2.6);
      state.enemyElixir = Math.min(10, state.enemyElixir + dt / 3.2);

      state.aiTimer -= dt;
      if (state.aiTimer <= 0) {
        state.aiTimer = 2 + Math.random() * 2;
        const affordable = CARDS.filter((c) => c.cost <= state.enemyElixir);
        if (affordable.length) {
          const c = affordable[Math.floor(Math.random() * affordable.length)];
          state.enemyElixir -= c.cost;
          spawn("enemy", c, 15 + Math.random() * 70, 16 + Math.random() * 12);
        }
      }

      updateUnits(dt);
      updateTowers(dt);
      updateProjectiles(dt);

      const playerKing = state.towers[0];
      const enemyKing = state.towers[3];
      if (!playerKing.alive) endGame(false, false);
      else if (!enemyKing.alive) endGame(true, false);
      else if (state.time <= 0) {
        const a = score("player"), b = score("enemy");
        endGame(a > b, a === b);
      }
      render();
    }
    requestAnimationFrame(loop);
  }

  arena.addEventListener("click", (e) => {
    if (!state.running) return;
    const rect = arena.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width * 100;
    const y = (e.clientY - rect.top) / rect.height * 100;
    if (state.selected < 0) {
      flashHint("先選一張卡片再出兵");
      ripple(x, y, "#94a3b8");
      sfx("deny");
      return;
    }
    if (y < 56) {
      flashHint("請點我方半場（下半場）出兵");
      ripple(x, y, "#ef4444");
      sfx("deny");
      return;
    }
    const slot = state.selected;
    const card = state.hand[slot];
    if (!card || card.cost > state.elixir) return;
    state.elixir -= card.cost;
    spawn("player", card, x, y);
    state.deck.push(card);
    state.hand[slot] = state.deck.shift();
    state.selected = -1;
    renderHand();
    const newBtn = handEl.children[slot];
    if (newBtn) {
      newBtn.classList.add("deployed");
      setTimeout(() => newBtn.classList.remove("deployed"), 380);
    }
    render();
  });

  q("#sg-restart").addEventListener("click", reset);
  q("#sg-again").addEventListener("click", reset);
  initSoundButton();

  reset();
  requestAnimationFrame(loop);
})();
