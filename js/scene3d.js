/* ==========================================================================
   EAGLE CROWN MEDIA — Zero-Dependency 3D Sculpted Canvas Engine (v2)
   Delta-time normalized for consistent silky speed on 60Hz / 120Hz / 144Hz.
   Uses pre-rendered offscreen bokeh sprite & pauses automatically when
   scrolled past the hero or when the tab is hidden (0% idle GPU usage).
   ========================================================================== */

(function () {
  'use strict';

  const canvas = document.getElementById('hero-3d-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hero = canvas.parentElement;

  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 1.25);
  let rafId = null;
  let lastFrame = 0;
  let time = 0;
  let isHeroVisible = true;
  let isDocVisible = !document.hidden;
  let isScrolling = false;
  let scrollTimer = null;

  // Smooth inertial pointer & scroll state
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let scrollY = window.scrollY || 0;

  // Pre-rendered radial antique gold bokeh sprite tuned for light ivory canvas
  const spriteSize = 48;
  const bokehSprite = document.createElement('canvas');
  bokehSprite.width = spriteSize;
  bokehSprite.height = spriteSize;
  const sCtx = bokehSprite.getContext('2d');
  const half = spriteSize / 2;
  const grad = sCtx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(184, 136, 38, 0.72)');
  grad.addColorStop(0.45, 'rgba(184, 136, 38, 0.22)');
  grad.addColorStop(1, 'rgba(184, 136, 38, 0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, spriteSize, spriteSize);

  function resize() {
    const rect = hero.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reducedMotion) renderFrame(0);
  }

  // Faceted floating gold-leaf prisms (octahedral diamonds in 3D space)
  const shardCount = 10;
  const shards = Array.from({ length: shardCount }, (_, i) => {
    const angle = (i / shardCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
    const radius = 260 + Math.random() * 290;
    return {
      baseAngle: angle,
      radius,
      yOffset: (Math.random() - 0.5) * 320,
      zOffset: (Math.random() - 0.5) * 240,
      size: 6 + Math.random() * 12,
      speed: 0.06 + Math.random() * 0.14,
      rotX: Math.random() * Math.PI * 2,
      rotY: Math.random() * Math.PI * 2,
      spinY: (Math.random() - 0.5) * 0.014,
      alpha: 0.2 + Math.random() * 0.34,
    };
  });

  // Soft warm tungsten bokeh dust motes
  const moteCount = 14;
  const motes = Array.from({ length: moteCount }, () => ({
    x: Math.random(),
    y: Math.random(),
    z: 0.35 + Math.random() * 0.9,
    r: 1.3 + Math.random() * 3.4,
    vy: 0.0085 + Math.random() * 0.018,
    drift: Math.random() * Math.PI * 2,
    alpha: 0.18 + Math.random() * 0.28,
  }));

  function project(x, y, z, cx, cy, fov) {
    const scale = fov / (fov + z);
    return { sx: cx + x * scale, sy: cy + y * scale, scale };
  }

  function rotateY(x, z, a) {
    const c = Math.cos(a);
    const s = Math.sin(a);
    return { x: x * c - z * s, z: x * s + z * c };
  }

  function rotateX(y, z, a) {
    const c = Math.cos(a);
    const s = Math.sin(a);
    return { y: y * c - z * s, z: y * s + z * c };
  }

  // Sculpted 3D ribbon ellipse rendered with lightweight smooth path segments
  function drawSculptedArc(cx, cy, fov, rx, ry, tiltX, tiltZ, spin, opacityBase) {
    const segments = 48;
    const cz = Math.cos(tiltZ);
    const sz = Math.sin(tiltZ);
    const camYaw = pointer.x * 0.22;
    const camY = pointer.y * 18;
    const step = (Math.PI * 2) / segments;

    ctx.lineCap = 'butt';
    ctx.beginPath();
    for (let i = 0; i <= segments; i++) {
      const a0 = i * step + spin;
      const r0x = rotateX(Math.sin(a0) * ry, 0, tiltX);
      const x0 = Math.cos(a0) * rx;
      const q0x = x0 * cz - r0x.y * sz;
      const q0y = x0 * sz + r0x.y * cz;
      const ry0 = rotateY(q0x, r0x.z, camYaw);
      const s0 = project(ry0.x, q0y + camY, ry0.z + 180, cx, cy, fov);
      if (i === 0) ctx.moveTo(s0.sx, s0.sy);
      else ctx.lineTo(s0.sx, s0.sy);
    }
    ctx.strokeStyle = `rgba(153, 109, 24, ${(opacityBase * 1.15).toFixed(3)})`;
    ctx.lineWidth = 1.15;
    ctx.stroke();
  }

  function drawShard(shard, cx, cy, fov) {
    const orbitAngle = shard.baseAngle + time * shard.speed * 0.22;
    const x0 = Math.cos(orbitAngle) * shard.radius;
    const z0 = Math.sin(orbitAngle) * shard.radius * 0.65 + shard.zOffset;
    const y0 = shard.yOffset + Math.sin(time * 0.7 + shard.baseAngle * 2) * 14 - scrollY * 0.08 * (shard.size / 14);

    const rot = rotateY(x0, z0, pointer.x * 0.25);
    const p = project(rot.x, y0 + pointer.y * 24, rot.z + 240, cx, cy, fov);
    if (p.scale <= 0.1 || p.scale > 2.4) return;

    const r = shard.size * p.scale;
    const shimmer = 0.5 + 0.5 * Math.sin(time * 1.3 + shard.rotX * 3);
    const tilt = shard.rotY + time * shard.spinY * 45;
    const scaleClamped = Math.min(1, p.scale);

    ctx.save();
    ctx.translate(p.sx, p.sy);
    ctx.rotate(tilt);

    ctx.beginPath();
    ctx.moveTo(0, -r * 1.35);
    ctx.lineTo(-r * 0.65, 0);
    ctx.lineTo(0, r * 1.35);
    ctx.closePath();
    ctx.fillStyle = `rgba(214, 174, 84, ${(shard.alpha * (0.55 + 0.45 * shimmer) * scaleClamped).toFixed(3)})`;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, -r * 1.35);
    ctx.lineTo(r * 0.65, 0);
    ctx.lineTo(0, r * 1.35);
    ctx.closePath();
    ctx.fillStyle = `rgba(140, 100, 24, ${(shard.alpha * 0.62 * scaleClamped).toFixed(3)})`;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, -r * 1.35);
    ctx.lineTo(r * 0.65, 0);
    ctx.lineTo(0, r * 1.35);
    ctx.lineTo(-r * 0.65, 0);
    ctx.closePath();
    ctx.strokeStyle = `rgba(153, 109, 24, ${(shard.alpha * 0.35).toFixed(3)})`;
    ctx.lineWidth = 0.6;
    ctx.stroke();

    ctx.restore();
  }

  function renderFrame(dt) {
    if (!width || !height) return;

    ctx.clearRect(0, 0, width, height);

    // Frame-rate independent smooth damping
    const damp = 1 - Math.exp(-3.4 * dt);
    pointer.x += (pointer.tx - pointer.x) * (dt > 0 ? damp : 1);
    pointer.y += (pointer.ty - pointer.y) * (dt > 0 ? damp : 1);

    const isMobile = width < 980;
    const cx = isMobile ? width * 0.5 : width * 0.72;
    const cy = isMobile ? height * 0.68 : height * 0.49 - scrollY * 0.06;
    const fov = isMobile ? 560 : 760;

    // Fast sprite-blitted tungsten bokeh motes
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      if (!reducedMotion && dt > 0) {
        m.y -= m.vy * dt;
        if (m.y < -0.06) {
          m.y = 1.06;
          m.x = Math.random();
        }
      }
      const radius = m.r * 3.4;
      const mx = m.x * width + Math.sin(time * 0.45 + m.drift) * 14 + pointer.x * -24 * m.z;
      const my = m.y * height + pointer.y * -18 * m.z - (scrollY * 0.05 * m.z);
      ctx.globalAlpha = m.alpha;
      ctx.drawImage(bokehSprite, mx - radius, my - radius, radius * 2, radius * 2);
    }
    ctx.globalAlpha = 1;

    // Two graceful sculpted 3D orbital gold rings sweeping behind/around the emblem
    const scaleBase = isMobile ? Math.min(width, 460) * 0.52 : Math.min(width * 0.25, 360);
    drawSculptedArc(cx, cy, fov, scaleBase * 1.18, scaleBase * 1.12, 1.08 + pointer.y * 0.14, 0.28, time * 0.18, 0.22);
    drawSculptedArc(cx, cy, fov, scaleBase * 1.42, scaleBase * 1.36, -0.92 + pointer.y * 0.12, -0.34, -time * 0.12, 0.15);

    for (let i = 0; i < shards.length; i++) {
      drawShard(shards[i], cx, cy, fov);
    }
  }

  function loop(now) {
    if (!isHeroVisible || !isDocVisible || reducedMotion) {
      rafId = null;
      return;
    }
    if (!lastFrame) lastFrame = now;
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    time += dt;

    if (!isScrolling) {
      renderFrame(dt);
    }
    rafId = requestAnimationFrame(loop);
  }

  function ensureRunning() {
    if (!reducedMotion && isHeroVisible && isDocVisible && !rafId) {
      lastFrame = 0;
      rafId = requestAnimationFrame(loop);
    }
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('mousemove', (e) => {
    pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
    pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });
  window.addEventListener('scroll', () => {
    scrollY = window.scrollY || 0;
    isScrolling = true;
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => { isScrolling = false; }, 110);
  }, { passive: true });

  // Pause completely when hero leaves viewport
  if ('IntersectionObserver' in window) {
    const heroObserver = new IntersectionObserver((entries) => {
      isHeroVisible = entries[0].isIntersecting;
      if (isHeroVisible) ensureRunning();
      else stopLoop();
    }, { threshold: 0 });
    heroObserver.observe(hero);
  }

  document.addEventListener('visibilitychange', () => {
    isDocVisible = !document.hidden;
    if (isDocVisible) ensureRunning();
    else stopLoop();
  });

  resize();
  if (reducedMotion) {
    renderFrame(0);
  } else {
    ensureRunning();
  }
})();
