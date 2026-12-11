/* Device X — space background: twinkling stars, the odd shooting star and
   four Device X tiles drifting behind the page. One fixed canvas.
   Respects prefers-reduced-motion (draws a single still frame). */
(() => {
  'use strict';
  const canvas = document.getElementById('space');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const root = document.documentElement;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const TAU = Math.PI * 2;

  const TILES = [
    { glow: '#ff416c', rot: -0.18 },
    { glow: '#6366f1', rot: 0.22 },
    { glow: '#ff9a5a', rot: -0.1 },
    { glow: '#22d3ee', rot: 0.3 }
  ];

  let w = 0, h = 0, dpr = 1, time = 0, last = 0, raf = 0, running = false;
  let isLight = root.dataset.theme === 'light';
  let stars = [], flyers = [], margin = 0, shooter = null, nextShooter = 2.5;
  let aScale = 1;   // narrow screens get fainter tiles so text stays readable

  const rand = (a, b) => a + Math.random() * (b - a);
  function rgba(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  }

  function seedStars() {
    const count = Math.min(240, Math.round((w * h) / 7200));
    stars = Array.from({ length: count }, () => {
      const s = Math.random();
      const r = s > 0.93 ? 1.6 : s > 0.62 ? 1.1 : 0.65;
      return { x: rand(0, w), y: rand(0, h), r, a: rand(0.3, 0.9), v: 1 + r * 4, tw: rand(0.7, 2.6), ph: rand(0, TAU) };
    });
  }

  function tileSize() { return w < 620 ? 38 : Math.min(76, Math.max(56, w * 0.055)); }

  function makeSprite(glow, rot, size) {
    const pad = size * 0.5, total = size + pad * 2;
    const c = document.createElement('canvas');
    c.width = Math.ceil(total * dpr); c.height = Math.ceil(total * dpr);
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    const mid = total / 2;

    const halo = g.createRadialGradient(mid, mid, size * 0.2, mid, mid, total / 2);
    halo.addColorStop(0, rgba(glow, (isLight ? 0.08 : 0.10) * aScale));
    halo.addColorStop(1, rgba(glow, 0));
    g.fillStyle = halo; g.fillRect(0, 0, total, total);

    g.save();
    g.translate(mid, mid);
    g.rotate(rot);
    const half = size / 2, r = size * 0.28;
    g.beginPath();
    g.moveTo(-half + r, -half);
    g.arcTo(half, -half, half, half, r);
    g.arcTo(half, half, -half, half, r);
    g.arcTo(-half, half, -half, -half, r);
    g.arcTo(-half, -half, half, -half, r);
    g.closePath();
    g.fillStyle = rgba(glow, 0.05 * aScale);
    g.fill();
    g.strokeStyle = rgba(glow, (isLight ? 0.17 : 0.18) * aScale);
    g.lineWidth = Math.max(1, size * 0.035);
    g.stroke();

    // the X
    const q = size * 0.26;
    g.strokeStyle = rgba('#ffffff', (isLight ? 0.18 : 0.21) * aScale);
    g.lineWidth = size * 0.1;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-q, -q); g.lineTo(q, q);
    g.moveTo(q, -q); g.lineTo(-q, q);
    g.stroke();
    g.restore();

    return { canvas: c, size: total };
  }

  function seedFlyers() {
    const size = tileSize();
    aScale = w < 620 ? 0.4 : 1;
    margin = size * 1.6;
    flyers = TILES.map((t, i) => {
      const angle = rand(0, TAU), speed = rand(11, 24);
      return {
        sprite: makeSprite(t.glow, t.rot, size),
        x: ((i + 0.5) / TILES.length) * w,
        y: h * rand(0.18, 0.82),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.55,
        ph: rand(0, TAU)
      };
    });
  }

  function step(dt) {
    for (const s of stars) {
      s.x -= s.v * dt;
      if (s.x < -2) { s.x = w + 2; s.y = rand(0, h); }
    }
    for (const f of flyers) {
      f.x += f.vx * dt; f.y += f.vy * dt;
      if (f.x < -margin) f.x = w + margin; else if (f.x > w + margin) f.x = -margin;
      if (f.y < -margin) f.y = h + margin; else if (f.y > h + margin) f.y = -margin;
    }
    if (shooter) {
      shooter.x += shooter.vx * dt; shooter.y += shooter.vy * dt; shooter.life -= dt;
      if (shooter.life <= 0) shooter = null;
    } else {
      nextShooter -= dt;
      if (nextShooter <= 0) {
        nextShooter = rand(6, 12);
        shooter = { x: rand(w * 0.35, w), y: rand(0, h * 0.35), vx: -620, vy: 320, life: 0.95, max: 0.95 };
      }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);

    for (const s of stars) {
      const tw = 0.55 + 0.45 * Math.sin(time * s.tw + s.ph);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, TAU);
      ctx.fillStyle = isLight ? `rgba(51,65,85,${s.a * tw * 0.5})` : `rgba(255,255,255,${s.a * tw})`;
      ctx.fill();
    }

    for (const f of flyers) {
      const bob = Math.sin(time * 0.5 + f.ph) * 5;
      ctx.drawImage(f.sprite.canvas, f.x - f.sprite.size / 2, f.y + bob - f.sprite.size / 2, f.sprite.size, f.sprite.size);
    }

    if (shooter) {
      const k = shooter.life / shooter.max;
      const tail = 130;
      const g = ctx.createLinearGradient(shooter.x, shooter.y, shooter.x - shooter.vx * 0.16, shooter.y - shooter.vy * 0.16);
      g.addColorStop(0, `rgba(255,255,255,${0.85 * k})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(shooter.x, shooter.y);
      ctx.lineTo(shooter.x - shooter.vx * 0.16, shooter.y - shooter.vy * 0.16);
      ctx.stroke();
    }
  }

  function loop(t) {
    if (!running) return;
    const now = t / 1000;
    const dt = Math.min(0.05, last ? now - last : 0.016);
    last = now; time += dt;
    step(dt); draw();
    raf = requestAnimationFrame(loop);
  }

  function start() {
    if (running || motion.matches) return;
    running = true; last = 0; raf = requestAnimationFrame(loop);
  }
  function stop() {
    running = false; if (raf) cancelAnimationFrame(raf); raf = 0;
  }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seedStars(); seedFlyers(); draw();
  }

  resize();
  window.addEventListener('resize', () => { resize(); });
  motion.addEventListener('change', () => { motion.matches ? (stop(), draw()) : start(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop(); else start();
  });
  new MutationObserver(() => {
    const light = root.dataset.theme === 'light';
    if (light !== isLight) { isLight = light; seedFlyers(); draw(); }
  }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  start();
})();
