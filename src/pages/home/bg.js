/* Flux Homescreen — smooth, tasteful animated canvas backdrops */
'use strict';
(() => {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true }) || canvas.getContext('2d');
  let mode = null;
  let raf = 0;
  let w = 0; let h = 0; let dpr = 1;
  let particles = [];
  let t0 = performance.now();

  function resize() {
    // Cap DPR to 1 for ambient canvas backdrops (4x fewer pixels, huge GPU savings with silky motion!)
    dpr = 1;
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.max(1, Math.floor(w));
    canvas.height = Math.max(1, Math.floor(h));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    seedParticles();
  }
  window.addEventListener('resize', resize);

  function seedParticles() {
    particles = [];
    if (mode === 'stars') {
      const count = Math.min(180, Math.floor((w * h) / 7500));
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 0.45 + Math.random() * 1.35,
          vx: (Math.random() - 0.5) * 0.08,
          vy: -0.04 - Math.random() * 0.14,
          phase: Math.random() * Math.PI * 2,
          speed: 0.4 + Math.random() * 1.2,
        });
      }
    } else if (mode === 'drift') {
      const count = 26;
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 28 + Math.random() * 90,
          vx: (Math.random() - 0.5) * 0.22,
          vy: (Math.random() - 0.5) * 0.18,
          a: 0.025 + Math.random() * 0.045,
          hue: i % 3 === 0 ? '118,158,214' : i % 3 === 1 ? '148,163,184' : '180,150,130',
        });
      }
    } else if (mode === 'matrix') {
      const cols = Math.min(42, Math.max(18, Math.floor(w / 34)));
      for (let i = 0; i < cols; i++) {
        particles.push({
          x: (i + 0.5) * (w / cols),
          y: Math.random() * (h + 260) - 120,
          vy: 1.55 + Math.random() * 1.45,
          len: 8 + Math.floor(Math.random() * 6),
          seed: Math.floor(Math.random() * 999),
        });
      }
    } else if (mode === 'cybernet') {
      const count = Math.min(44, Math.max(24, Math.floor((w * h) / 28000)));
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.55,
          vy: (Math.random() - 0.5) * 0.55,
          r: 1.4 + Math.random() * 1.8,
        });
      }
    } else if (mode === 'warp') {
      for (let i = 0; i < 200; i++) {
        particles.push({
          x: (Math.random() - 0.5) * w * 1.6,
          y: (Math.random() - 0.5) * h * 1.6,
          z: 0.1 + Math.random() * 1.0,
        });
      }
    } else if (mode === 'lava') {
      for (let i = 0; i < 11; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.45,
          vy: (Math.random() - 0.5) * 0.45,
          r: 80 + Math.random() * 140,
          alt: i % 2 === 1,
          phase: Math.random() * Math.PI * 2,
        });
      }
    } else if (mode === 'sakura') {
      const count = Math.min(54, Math.max(26, Math.floor((w * h) / 24000)));
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: -0.35 - Math.random() * 0.65,
          vy: 0.45 + Math.random() * 0.75,
          sz: 5 + Math.random() * 7.5,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.035,
          sway: Math.random() * Math.PI * 2,
          pink: i % 3,
        });
      }
    } else if (mode === 'rain') {
      const count = Math.min(95, Math.max(48, Math.floor(w / 14)));
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          len: 14 + Math.random() * 24,
          vy: 6.5 + Math.random() * 7.5,
          a: 0.14 + Math.random() * 0.28,
        });
      }
    } else if (mode === 'bokeh') {
      for (let i = 0; i < 28; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.28,
          vy: -0.12 - Math.random() * 0.22,
          r: 22 + Math.random() * 78,
          phase: Math.random() * Math.PI * 2,
          tone: i % 3,
        });
      }
    } else if (mode === 'nebula') {
      for (let i = 0; i < 110; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 0.6 + Math.random() * 1.6,
          phase: Math.random() * Math.PI * 2,
          spd: 0.6 + Math.random() * 1.6,
        });
      }
    }
  }
  let mx = -9999; let my = -9999;
  window.addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
  window.addEventListener('pointerleave', () => { mx = -9999; my = -9999; });

  let cachedA1 = '10,132,255';
  let cachedA2 = '100,210,255';
  let cachedLight = false;
  let spriteCacheKey = '';
  let spriteA1 = null;
  let spriteA2 = null;

  function makeGlowSprite(rgb, alphaCenter, alphaMid) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, `rgba(${rgb},${alphaCenter})`);
    g.addColorStop(0.55, `rgba(${rgb},${alphaMid})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return c;
  }

  function hexToRgb(hex) {
    const s = String(hex || '#0a84ff').trim().replace('#', '');
    if (s.length !== 6) return '10,132,255';
    return `${parseInt(s.slice(0, 2), 16)},${parseInt(s.slice(2, 4), 16)},${parseInt(s.slice(4, 6), 16)}`;
  }

  function refreshThemeCache() {
    const cs = getComputedStyle(document.documentElement);
    cachedA1 = hexToRgb(cs.getPropertyValue('--accent') || '#0a84ff');
    cachedA2 = hexToRgb(cs.getPropertyValue('--accent-2') || '#64d2ff');
    cachedLight = document.body.classList.contains('light');
    const key = `${cachedA1}|${cachedA2}|${cachedLight ? 1 : 0}`;
    if (key !== spriteCacheKey) {
      spriteCacheKey = key;
      spriteA1 = makeGlowSprite(cachedA1, cachedLight ? 0.24 : 0.34, cachedLight ? 0.08 : 0.12);
      spriteA2 = makeGlowSprite(cachedA2, cachedLight ? 0.24 : 0.34, cachedLight ? 0.08 : 0.12);
    }
  }
  refreshThemeCache();
  try {
    const mo = new MutationObserver(refreshThemeCache);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class'] });
    mo.observe(document.body, { attributes: true, attributeFilter: ['class', 'style'] });
  } catch { /* ignore */ }

  function accentRgb() { return cachedA1; }
  function accent2Rgb() { return cachedA2; }
  function isLight() { return cachedLight; }

  function drawSilk(t) {
    const light = isLight();
    ctx.fillStyle = light ? '#f4f4f6' : '#0d0d0f';
    ctx.fillRect(0, 0, w, h);

    const g0 = ctx.createRadialGradient(w * 0.5, 0, 0, w * 0.5, 0, Math.max(w, h) * 0.85);
    g0.addColorStop(0, light ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.045)');
    g0.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g0;
    ctx.fillRect(0, 0, w, h);

    const ribbons = 5;
    for (let r = 0; r < ribbons; r++) {
      ctx.beginPath();
      const baseY = h * (0.28 + r * 0.12);
      const amp = 34 + r * 14;
      const freq = 0.0022 + r * 0.00045;
      const spd = 0.32 + r * 0.1;
      for (let x = -20; x <= w + 20; x += 24) {
        const y = baseY
          + Math.sin(x * freq + t * spd + r * 1.3) * amp
          + Math.cos(x * freq * 0.55 - t * spd * 0.7 + r) * (amp * 0.5);
        if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.lineTo(w + 20, h + 20);
      ctx.lineTo(-20, h + 20);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, baseY - amp, 0, h);
      if (light) {
        grad.addColorStop(0, `rgba(20,20,24,${0.035 - r * 0.004})`);
        grad.addColorStop(1, 'rgba(244,244,246,0)');
      } else {
        grad.addColorStop(0, `rgba(220,220,228,${0.045 - r * 0.006})`);
        grad.addColorStop(0.65, 'rgba(13,13,15,0)');
      }
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = light ? `rgba(20,20,24,${0.06 - r * 0.008})` : `rgba(255,255,255,${0.055 - r * 0.008})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function drawStars(t) {
    const light = isLight();
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    if (light) { bg.addColorStop(0, '#eef0f6'); bg.addColorStop(1, '#e4e7f0'); }
    else { bg.addColorStop(0, '#090a0f'); bg.addColorStop(1, '#0e1018'); }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    for (const p of particles) {
      p.x += p.vx; p.y += p.vy;
      if (p.y < -4) { p.y = h + 4; p.x = Math.random() * w; }
      if (p.x < -4) p.x = w + 4;
      if (p.x > w + 4) p.x = -4;
      const alpha = 0.22 + 0.55 * (0.5 + 0.5 * Math.sin(t * p.speed + p.phase));
      ctx.fillStyle = light ? `rgba(45,55,90,${alpha * 0.55})` : `rgba(226,232,250,${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawTide(t) {
    const light = isLight();
    ctx.fillStyle = light ? '#f3f5f8' : '#0a0d12';
    ctx.fillRect(0, 0, w, h);

    const lines = 16;
    ctx.lineWidth = 1.1;
    for (let i = 0; i < lines; i++) {
      const ratio = i / (lines - 1);
      const yBase = h * (0.15 + ratio * 0.78);
      ctx.beginPath();
      for (let x = 0; x <= w + 24; x += 24) {
        const y = yBase
          + Math.sin(x * 0.0032 + t * 0.45 + i * 0.42) * 22
          + Math.sin(x * 0.0014 - t * 0.25 + i * 0.2) * 14;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      const alpha = (0.04 + Math.sin(ratio * Math.PI) * 0.08);
      ctx.strokeStyle = light ? `rgba(70,95,160,${alpha})` : `rgba(148,175,235,${alpha})`;
      ctx.stroke();
    }
  }

  function drawDrift() {
    const light = isLight();
    ctx.fillStyle = light ? '#f4f4f6' : '#0b0c10';
    ctx.fillRect(0, 0, w, h);

    for (const p of particles) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < -p.r) p.x = w + p.r;
      if (p.x > w + p.r) p.x = -p.r;
      if (p.y < -p.r) p.y = h + p.r;
      if (p.y > h + p.r) p.y = -p.r;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      const a = light ? p.a * 1.4 : p.a;
      g.addColorStop(0, `rgba(${p.hue},${a})`);
      g.addColorStop(1, `rgba(${p.hue},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawAtmo(t) {
    const light = isLight();
    ctx.fillStyle = light ? '#f2f3f7' : '#0b0c10';
    ctx.fillRect(0, 0, w, h);
    const orbs = [
      { cx: 0.25 + Math.sin(t * 0.22) * 0.14, cy: 0.25 + Math.cos(t * 0.18) * 0.12, r: 0.55, c: '112,154,212', a: 0.13 },
      { cx: 0.78 + Math.cos(t * 0.19) * 0.13, cy: 0.35 + Math.sin(t * 0.24) * 0.14, r: 0.5, c: '86,160,176', a: 0.11 },
      { cx: 0.5 + Math.sin(t * 0.15 + 2) * 0.18, cy: 0.8 + Math.cos(t * 0.2) * 0.1, r: 0.55, c: '170,120,135', a: 0.09 },
    ];
    const maxD = Math.max(w, h);
    for (const o of orbs) {
      const x = o.cx * w; const y = o.cy * h; const r = o.r * maxD;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${o.c},${light ? o.a * 0.85 : o.a})`);
      g.addColorStop(1, `rgba(${o.c},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  }

  function drawWaves(t) {
    const light = isLight();
    const a1 = accentRgb();
    const a2 = accent2Rgb();
    ctx.fillStyle = light ? '#f2f4f8' : '#090a0f';
    ctx.fillRect(0, 0, w, h);

    const glow = ctx.createRadialGradient(w * 0.5, h * 0.15, 0, w * 0.5, h * 0.35, Math.max(w, h) * 0.78);
    glow.addColorStop(0, `rgba(${a1},${light ? 0.12 : 0.16})`);
    glow.addColorStop(0.55, `rgba(${a2},${light ? 0.05 : 0.07})`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    for (let r = 0; r < 6; r++) {
      ctx.beginPath();
      const baseY = h * (0.28 + r * 0.11);
      const amp = 26 + r * 11;
      for (let x = -20; x <= w + 20; x += 20) {
        const y = baseY
          + Math.sin(x * (0.0024 + r * 0.0004) + t * (0.55 + r * 0.1) + r) * amp
          + Math.cos(x * 0.0012 - t * 0.35 + r * 1.4) * (amp * 0.45);
        if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      const rgb = r % 2 === 0 ? a1 : a2;
      ctx.strokeStyle = `rgba(${rgb},${light ? (0.22 - r * 0.025) : (0.32 - r * 0.038)})`;
      ctx.lineWidth = r < 2 ? 1.8 : 1.1;
      ctx.stroke();
    }
  }

  function drawGrid(t) {
    const light = isLight();
    const a1 = accentRgb();
    const a2 = accent2Rgb();
    const horizon = h * 0.52;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    if (light) {
      sky.addColorStop(0, '#eef1f7'); sky.addColorStop(0.52, '#e4e8f2'); sky.addColorStop(1, '#dce2ee');
    } else {
      sky.addColorStop(0, '#07080d'); sky.addColorStop(0.52, '#0d0f18'); sky.addColorStop(1, '#07080c');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    const sun = ctx.createRadialGradient(w * 0.5, horizon, 0, w * 0.5, horizon, Math.max(w, h) * 0.45);
    sun.addColorStop(0, `rgba(${a1},${light ? 0.22 : 0.34})`);
    sun.addColorStop(0.5, `rgba(${a2},${light ? 0.08 : 0.12})`);
    sun.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = `rgba(${a1},${light ? 0.18 : 0.22})`;
    ctx.lineWidth = 1;
    for (let i = -14; i <= 14; i++) {
      const topX = w * 0.5 + i * (w * 0.035);
      const botX = w * 0.5 + i * (w * 0.16);
      ctx.beginPath();
      ctx.moveTo(topX, horizon);
      ctx.lineTo(botX, h + 10);
      ctx.stroke();
    }
    const rows = 14;
    const shift = (t * 0.42) % 1;
    for (let i = 0; i < rows; i++) {
      const p = (i + shift) / rows;
      const y = horizon + Math.pow(p, 2.15) * (h - horizon);
      ctx.strokeStyle = `rgba(${a1},${(light ? 0.24 : 0.32) * p})`;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }

  const GLYPHS = '01FRAY<>/{}[]#@+=*';
  function drawMatrix(t, dtScale = 1) {
    const light = isLight();
    const a1 = accentRgb();
    ctx.fillStyle = light ? '#f2f5f3' : '#050a07';
    ctx.fillRect(0, 0, w, h);
    ctx.font = '500 13px "SF Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    const step = 18;
    const tick = Math.floor(t * 2.2);
    for (const p of particles) {
      p.y += p.vy * dtScale;
      const tailH = p.len * step;
      if (p.y - tailH > h + 20) {
        p.y = -Math.random() * 160;
        p.vy = 1.55 + Math.random() * 1.45;
      }
      const headCell = Math.floor(p.y / step);
      const frac = p.y - headCell * step;
      for (let k = 0; k < p.len; k++) {
        const gy = (headCell - k) * step + frac;
        if (gy < -step || gy > h + step) continue;
        const fade = 1 - k / p.len;
        const ch = GLYPHS[Math.abs(headCell - k + p.seed + (k === 0 ? tick : 0)) % GLYPHS.length];
        if (k === 0) {
          ctx.fillStyle = light ? `rgba(${a1},0.92)` : 'rgba(210,255,226,0.92)';
        } else {
          const alpha = (fade * fade * (light ? 0.55 : 0.68)).toFixed(3);
          ctx.fillStyle = `rgba(${a1},${alpha})`;
        }
        ctx.fillText(ch, p.x, gy);
      }
    }
  }

  function drawAurora(t) {
    const light = isLight();
    const a1 = accentRgb();
    const a2 = accent2Rgb();
    ctx.fillStyle = light ? '#edf2f9' : '#060811';
    ctx.fillRect(0, 0, w, h);
    const bands = [
      { rgb: a1, y: 0.28, amp: 70, spd: 0.34, hgt: 240, a: light ? 0.18 : 0.26 },
      { rgb: a2, y: 0.44, amp: 85, spd: -0.26, hgt: 280, a: light ? 0.14 : 0.22 },
      { rgb: '120,255,214', y: 0.34, amp: 55, spd: 0.42, hgt: 200, a: light ? 0.11 : 0.17 },
    ];
    for (const b of bands) {
      ctx.beginPath();
      const baseY = h * b.y;
      for (let x = 0; x <= w + 32; x += 28) {
        const y = baseY + Math.sin(x * 0.0026 + t * b.spd) * b.amp + Math.cos(x * 0.0011 - t * b.spd * 0.8) * (b.amp * 0.6);
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.lineTo(w + 32, baseY + b.hgt);
      ctx.lineTo(0, baseY + b.hgt);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, baseY - b.amp, 0, baseY + b.hgt);
      g.addColorStop(0, `rgba(${b.rgb},0)`);
      g.addColorStop(0.35, `rgba(${b.rgb},${b.a})`);
      g.addColorStop(1, `rgba(${b.rgb},0)`);
      ctx.fillStyle = g;
      ctx.fill();
    }
  }

  function drawCybernet(dtScale) {
    const light = isLight();
    const a1 = accentRgb();
    const a2 = accent2Rgb();
    ctx.fillStyle = light ? '#f0f3f8' : '#080a10';
    ctx.fillRect(0, 0, w, h);
    const repR2 = 140 * 140;
    for (const p of particles) {
      const dx = p.x - mx; const dy = p.y - my;
      const d2 = dx * dx + dy * dy;
      if (d2 < repR2 && d2 > 1) {
        const inv = (1.1 * dtScale) / Math.sqrt(d2);
        p.x += dx * inv;
        p.y += dy * inv;
      }
      p.x += p.vx * dtScale; p.y += p.vy * dtScale;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
    }
    ctx.lineWidth = 1;
    const linkR2 = 145 * 145;
    const mouseR2 = 185 * 185;
    for (let i = 0; i < particles.length; i++) {
      const a = particles[i];
      for (let j = i + 1; j < particles.length; j++) {
        const b = particles[j];
        const dx = a.x - b.x; const dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < linkR2) {
          const d = Math.sqrt(d2);
          ctx.strokeStyle = `rgba(${a1},${((1 - d / 145) * (light ? 0.28 : 0.36)).toFixed(3)})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      const dmx = a.x - mx; const dmy = a.y - my;
      const dm2 = dmx * dmx + dmy * dmy;
      if (dm2 < mouseR2) {
        const dm = Math.sqrt(dm2);
        ctx.strokeStyle = `rgba(${a2},${((1 - dm / 185) * 0.55).toFixed(3)})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mx, my); ctx.stroke();
      }
    }
    ctx.fillStyle = `rgba(${a2},${light ? 0.65 : 0.8})`;
    ctx.beginPath();
    for (const a of particles) {
      ctx.moveTo(a.x + a.r, a.y);
      ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  function drawWarp(dtScale) {
    const light = isLight();
    const a1 = accentRgb();
    const a2 = accent2Rgb();
    ctx.fillStyle = light ? 'rgba(240,243,248,0.28)' : 'rgba(6,8,14,0.28)';
    ctx.fillRect(0, 0, w, h);
    const cx = w * 0.5; const cy = h * 0.5;
    for (const p of particles) {
      const oz = p.z;
      p.z -= 0.006 * dtScale;
      if (p.z <= 0.02) {
        p.x = (Math.random() - 0.5) * w * 1.6;
        p.y = (Math.random() - 0.5) * h * 1.6;
        p.z = 1.0;
        continue;
      }
      const sx = cx + (p.x / p.z) * 0.45;
      const sy = cy + (p.y / p.z) * 0.45;
      const px = cx + (p.x / oz) * 0.45;
      const py = cy + (p.y / oz) * 0.45;
      const bright = Math.min(1, (1 - p.z) * 1.3);
      ctx.strokeStyle = p.z < 0.4 ? `rgba(${a2},${bright.toFixed(2)})` : `rgba(${a1},${(bright * 0.7).toFixed(2)})`;
      ctx.lineWidth = Math.max(0.7, (1 - p.z) * 2.2);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(sx, sy); ctx.stroke();
    }
  }

  function drawLava(t, dtScale) {
    const light = isLight();
    ctx.fillStyle = light ? '#f2f3f7' : '#09090d';
    ctx.fillRect(0, 0, w, h);
    for (const p of particles) {
      p.x += (p.vx + Math.sin(t * 0.4 + p.phase) * 0.35) * dtScale;
      p.y += (p.vy + Math.cos(t * 0.35 + p.phase) * 0.35) * dtScale;
      if (p.x < -p.r) p.x = w + p.r;
      if (p.x > w + p.r) p.x = -p.r;
      if (p.y < -p.r) p.y = h + p.r;
      if (p.y > h + p.r) p.y = -p.r;
      const rad = p.r * (0.88 + 0.16 * Math.sin(t * 0.7 + p.phase));
      const sp = p.alt ? spriteA2 : spriteA1;
      if (sp) ctx.drawImage(sp, p.x - rad, p.y - rad, rad * 2, rad * 2);
    }
  }

  function drawHex(t) {
    const light = isLight();
    const a1 = accentRgb();
    ctx.fillStyle = light ? '#f0f3f7' : '#08090e';
    ctx.fillRect(0, 0, w, h);
    const sz = 36;
    const dx = sz * 1.5;
    const dy = sz * Math.sqrt(3);
    ctx.lineWidth = 1;
    for (let col = -1; col < w / dx + 2; col++) {
      for (let row = -1; row < h / dy + 2; row++) {
        const cx = col * dx;
        const cy = row * dy + (col % 2 === 0 ? 0 : dy / 2);
        const pulse = 0.5 + 0.5 * Math.sin(t * 1.4 - Math.hypot(cx - w * 0.5, cy - h * 0.5) * 0.012);
        const md = Math.hypot(cx - mx, cy - my);
        const boost = md < 160 ? (1 - md / 160) * 0.38 : 0;
        ctx.strokeStyle = `rgba(${a1},${(0.05 + pulse * 0.14 + boost).toFixed(3)})`;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI / 3) * k;
          const vx = cx + sz * 0.92 * Math.cos(ang);
          const vy = cy + sz * 0.92 * Math.sin(ang);
          if (k === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
  }

  function drawRadar(t) {
    const light = isLight();
    const a1 = accentRgb();
    const a2 = accent2Rgb();
    ctx.fillStyle = light ? '#eef2f6' : '#060a0d';
    ctx.fillRect(0, 0, w, h);
    const cx = w * 0.5; const cy = h * 0.5;
    const maxR = Math.min(w, h) * 0.52;
    ctx.lineWidth = 1;
    for (let i = 1; i <= 5; i++) {
      ctx.strokeStyle = `rgba(${a1},${light ? 0.14 : 0.16})`;
      ctx.beginPath(); ctx.arc(cx, cy, (maxR / 5) * i, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.strokeStyle = `rgba(${a1},${light ? 0.1 : 0.12})`;
    ctx.beginPath(); ctx.moveTo(cx - maxR, cy); ctx.lineTo(cx + maxR, cy); ctx.moveTo(cx, cy - maxR); ctx.lineTo(cx, cy + maxR); ctx.stroke();
    const ang = t * 0.85;
    for (let s = 0; s < 24; s++) {
      const a0 = ang - s * 0.032;
      ctx.strokeStyle = `rgba(${a2},${((1 - s / 24) * (light ? 0.22 : 0.3)).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a0) * maxR, cy + Math.sin(a0) * maxR); ctx.stroke();
    }
  }

  function drawSakura(t, dt) {
    const light = isLight();
    const g = ctx.createLinearGradient(0, 0, w * 0.35, h);
    if (light) {
      g.addColorStop(0, '#fff5f8');
      g.addColorStop(0.55, '#fce7f3');
      g.addColorStop(1, '#f5d0fe');
    } else {
      g.addColorStop(0, '#170d16');
      g.addColorStop(0.55, '#1e101d');
      g.addColorStop(1, '#0e0a14');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const cols = light
      ? ['rgba(244,114,182,.65)', 'rgba(251,182,206,.75)', 'rgba(236,72,153,.48)']
      : ['rgba(244,114,182,.55)', 'rgba(251,207,232,.42)', 'rgba(232,121,249,.45)'];
    for (const p of particles) {
      const breeze = mx > 0 ? ((mx / w) - 0.5) * 0.8 : 0;
      p.x += (p.vx + Math.sin(t * 1.1 + p.sway) * 0.45 + breeze) * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      if (p.y > h + 24) { p.y = -20; p.x = Math.random() * (w + 120); }
      if (p.x < -30) p.x = w + 24;
      if (p.x > w + 40) p.x = -24;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = cols[p.pink];
      ctx.beginPath();
      ctx.ellipse(0, 0, p.sz, p.sz * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawRain(t, dt) {
    const light = isLight();
    const a1 = accentRgb();
    const g = ctx.createLinearGradient(0, 0, 0, h);
    if (light) {
      g.addColorStop(0, '#dbe6f2');
      g.addColorStop(1, '#edf2f7');
    } else {
      g.addColorStop(0, '#0a1019');
      g.addColorStop(0.6, '#0d1522');
      g.addColorStop(1, '#080c14');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.lineCap = 'round';
    for (const p of particles) {
      p.y += p.vy * dt;
      p.x -= p.vy * 0.12 * dt;
      if (p.y > h + 30) { p.y = -30 - Math.random() * 80; p.x = Math.random() * (w + 160); }
      ctx.strokeStyle = light ? `rgba(${a1},${(p.a * 0.85).toFixed(3)})` : `rgba(186,214,255,${p.a.toFixed(3)})`;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.len * 0.12, p.y + p.len);
      ctx.stroke();
    }
    // Soft ambient glass mist glow
    const mg = ctx.createRadialGradient(w * 0.5, h * 0.25, 0, w * 0.5, h * 0.25, w * 0.55);
    mg.addColorStop(0, `rgba(${a1},${light ? 0.08 : 0.07})`);
    mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg;
    ctx.fillRect(0, 0, w, h);
  }

  function drawBokeh(t, dt) {
    const light = isLight();
    const a1 = accentRgb();
    const a2 = accent2Rgb();
    ctx.fillStyle = light ? '#f5f4f0' : '#0b0c12';
    ctx.fillRect(0, 0, w, h);
    for (const p of particles) {
      p.x += (p.vx + Math.sin(t * 0.35 + p.phase) * 0.15) * dt;
      p.y += p.vy * dt;
      if (p.y < -p.r) { p.y = h + p.r; p.x = Math.random() * w; }
      if (p.x < -p.r) p.x = w + p.r;
      if (p.x > w + p.r) p.x = -p.r;
      const pulse = 0.72 + 0.28 * Math.sin(t * 0.7 + p.phase);
      const col = p.tone === 0 ? a1 : p.tone === 1 ? a2 : (light ? '245,158,11' : '251,191,36');
      const g = ctx.createRadialGradient(p.x, p.y, p.r * 0.12, p.x, p.y, p.r);
      g.addColorStop(0, `rgba(${col},${(pulse * (light ? 0.18 : 0.15)).toFixed(3)})`);
      g.addColorStop(0.75, `rgba(${col},${(pulse * (light ? 0.09 : 0.07)).toFixed(3)})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawNebula(t) {
    const light = isLight();
    const a1 = accentRgb();
    const a2 = accent2Rgb();
    ctx.fillStyle = light ? '#eef2fb' : '#060711';
    ctx.fillRect(0, 0, w, h);
    const px = mx > 0 ? (mx / w - 0.5) * 32 : 0;
    const py = my > 0 ? (my / h - 0.5) * 24 : 0;
    const clouds = [
      { cx: w * 0.28 + Math.sin(t * 0.18) * 65 + px, cy: h * 0.35 + Math.cos(t * 0.14) * 45 + py, r: w * 0.42, c: a1, a: light ? 0.18 : 0.22 },
      { cx: w * 0.72 + Math.cos(t * 0.16) * 70 - px, cy: h * 0.62 + Math.sin(t * 0.15) * 50 - py, r: w * 0.44, c: a2, a: light ? 0.16 : 0.20 },
      { cx: w * 0.52 + Math.sin(t * 0.22 + 1) * 55, cy: h * 0.48 + Math.cos(t * 0.19) * 40, r: w * 0.34, c: '168,85,247', a: light ? 0.11 : 0.16 },
    ];
    for (const cl of clouds) {
      const g = ctx.createRadialGradient(cl.cx, cl.cy, 0, cl.cx, cl.cy, cl.r);
      g.addColorStop(0, `rgba(${cl.c},${cl.a})`);
      g.addColorStop(0.55, `rgba(${cl.c},${(cl.a * 0.35).toFixed(3)})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    for (const s of particles) {
      const tw = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * s.spd + s.phase));
      ctx.fillStyle = light ? `rgba(30,41,59,${(tw * 0.35).toFixed(3)})` : `rgba(241,245,255,${(tw * 0.75).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSynthsun(t) {
    const light = isLight();
    const a1 = accentRgb();
    const a2 = accent2Rgb();
    const horizon = h * 0.58;
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    if (light) {
      sky.addColorStop(0, '#eef2ff');
      sky.addColorStop(0.6, '#fce7f3');
      sky.addColorStop(1, '#fed7aa');
    } else {
      sky.addColorStop(0, '#090418');
      sky.addColorStop(0.55, '#1e0b36');
      sky.addColorStop(1, '#4c1444');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizon);

    // Sliced retro sun
    const sunR = Math.min(w, h) * 0.19;
    const sx = w * 0.5;
    const sy = horizon - sunR * 0.28;
    const sg = ctx.createLinearGradient(sx, sy - sunR, sx, sy + sunR);
    sg.addColorStop(0, '#fde047');
    sg.addColorStop(0.55, '#fb7185');
    sg.addColorStop(1, '#c026d3');
    ctx.save();
    ctx.beginPath();
    ctx.arc(sx, sy, sunR, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = sg;
    ctx.fillRect(sx - sunR, sy - sunR, sunR * 2, sunR * 2);
    ctx.fillStyle = light ? '#fed7aa' : '#2a0d3a';
    for (let i = 0; i < 6; i++) {
      const yy = sy + sunR * (0.12 + i * 0.145);
      ctx.fillRect(sx - sunR, yy, sunR * 2, 2.2 + i * 1.4);
    }
    ctx.restore();

    // Ground plane & perspective neon grid
    ctx.fillStyle = light ? '#f4effa' : '#090516';
    ctx.fillRect(0, horizon, w, h - horizon);
    ctx.strokeStyle = light ? `rgba(${a1},0.22)` : `rgba(${a2},0.28)`;
    ctx.lineWidth = 1;
    const speed = (t * 0.45) % 1;
    for (let i = 0; i < 14; i++) {
      const p = (i + speed) / 14;
      const y = horizon + Math.pow(p, 2.2) * (h - horizon);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    for (let i = -9; i <= 9; i++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + i * 26, horizon);
      ctx.lineTo(w * 0.5 + i * 190, h);
      ctx.stroke();
    }
  }

  function drawPrism(t) {
    const light = isLight();
    const a1 = accentRgb();
    const a2 = accent2Rgb();
    ctx.fillStyle = light ? '#f7f9fc' : '#090b12';
    ctx.fillRect(0, 0, w, h);
    const ribbons = [
      { col: a1, phase: 0, amp: h * 0.14, yBase: h * 0.34, width: h * 0.24 },
      { col: a2, phase: 1.7, amp: h * 0.12, yBase: h * 0.52, width: h * 0.22 },
      { col: '167,139,250', phase: 3.1, amp: h * 0.11, yBase: h * 0.66, width: h * 0.20 },
    ];
    for (const r of ribbons) {
      const g = ctx.createLinearGradient(0, r.yBase - r.width, w, r.yBase + r.width);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.35, `rgba(${r.col},${light ? 0.14 : 0.16})`);
      g.addColorStop(0.65, `rgba(${r.col},${light ? 0.19 : 0.21})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 28) {
        const y = r.yBase + Math.sin(x * 0.0032 + t * 0.42 + r.phase) * r.amp + Math.cos(x * 0.0018 - t * 0.25) * (r.amp * 0.45);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    }
  }

  let lastFrame = 0;
  let simTime = 0;
  let speedMult = 1;
  function loop(now) {
    if (!mode) return;
    raf = requestAnimationFrame(loop);
    // Smooth delta-timed 60fps cap (skips completely when tab is hidden)
    if (document.hidden) { lastFrame = now; return; }
    const elapsed = now - lastFrame;
    if (elapsed < 15.5) return;
    lastFrame = now;
    const rawDt = Math.min(2.2, elapsed / 16.67);
    const dtScale = rawDt * speedMult;
    simTime += (elapsed / 1000) * speedMult;
    const t = simTime;
    if (mode === 'silk') drawSilk(t);
    else if (mode === 'stars') drawStars(t);
    else if (mode === 'tide') drawTide(t);
    else if (mode === 'drift') drawDrift();
    else if (mode === 'atmo') drawAtmo(t);
    else if (mode === 'waves') drawWaves(t);
    else if (mode === 'grid') drawGrid(t);
    else if (mode === 'matrix') drawMatrix(t, dtScale);
    else if (mode === 'aurora') drawAurora(t);
    else if (mode === 'cybernet') drawCybernet(dtScale);
    else if (mode === 'warp') drawWarp(dtScale);
    else if (mode === 'lava') drawLava(t, dtScale);
    else if (mode === 'hex') drawHex(t);
    else if (mode === 'radar') drawRadar(t);
    else if (mode === 'sakura') drawSakura(t, dtScale);
    else if (mode === 'rain') drawRain(t, dtScale);
    else if (mode === 'bokeh') drawBokeh(t, dtScale);
    else if (mode === 'nebula') drawNebula(t);
    else if (mode === 'synthsun') drawSynthsun(t);
    else if (mode === 'prism') drawPrism(t);
  }

  window.fluxBg = {
    ANIMATED: ['silk', 'aurora', 'prism', 'sakura', 'rain', 'bokeh', 'nebula', 'synthsun', 'cybernet', 'warp', 'lava', 'hex', 'radar', 'waves', 'grid', 'matrix', 'stars', 'tide', 'drift', 'atmo'],
    setSpeed(mult) {
      const m = Number(mult);
      speedMult = Number.isFinite(m) ? Math.max(0, Math.min(2.5, m)) : 1;
    },
    set(next) {
      refreshThemeCache();
      const anim = this.ANIMATED.includes(next) ? next : null;
      if (anim === mode) return;
      cancelAnimationFrame(raf);
      mode = anim;
      canvas.hidden = !mode;
      if (mode) {
        resize();
        t0 = performance.now();
        lastFrame = t0;
        raf = requestAnimationFrame(loop);
      }
    },
  };
})();
