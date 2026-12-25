/* ==========================================================================
   EAGLE CROWN MEDIA — Core UI Interactions, 60/120fps Motion & UX Controller
   GPU-composited scroll progress, cursor ring, delta-time medallion tilt,
   on-demand RAF loops (0% idle CPU), smooth cross-page fallback transitions,
   toast notifications, and full keyboard/reduced-motion support.
   ========================================================================== */

(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const root = document.documentElement;

  /* 0. Lightweight Toast Helper (exposed globally for pages.js) */
  let toastTimer = null;
  window.ECM_toast = function (message) {
    let el = document.querySelector('.ecm-toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'ecm-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2400);
  };

  /* 0B. Day Light / Night Light Theme Toggle + System Theme Auto-Sync */
  const THEME_KEY = 'ecm-theme';
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const systemDarkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  const applyTheme = (mode, announce, persist) => {
    const isNight = mode === 'night';
    if (isNight) {
      root.setAttribute('data-theme', 'night');
    } else {
      root.removeAttribute('data-theme');
    }
    if (themeMeta) {
      themeMeta.setAttribute('content', isNight ? '#070913' : '#fbf9f5');
    }
    document.querySelectorAll('.theme-toggle').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(isNight));
      btn.setAttribute('aria-label', isNight ? 'Switch to Day Light mode' : 'Switch to Night Light mode');
      btn.setAttribute('title', isNight ? 'Day Light' : 'Night Light');
    });
    if (persist) {
      try {
        localStorage.setItem(THEME_KEY, isNight ? 'night' : 'day');
      } catch {
        // ignore storage errors
      }
    }
    if (announce && window.ECM_toast) {
      window.ECM_toast(isNight ? 'Night Light enabled' : 'Day Light enabled');
    }
  };

  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem(THEME_KEY);
  } catch {
    savedTheme = null;
  }

  // Respect manual override; otherwise follow visitor's system theme automatically
  const initialTheme = savedTheme === 'night' || savedTheme === 'day'
    ? savedTheme
    : (systemDarkQuery && systemDarkQuery.matches ? 'night' : 'day');
  applyTheme(initialTheme, false, false);

  // React live when user changes OS/browser theme (only if they haven't manually locked a choice)
  if (systemDarkQuery) {
    const onSystemChange = (e) => {
      let override = null;
      try { override = localStorage.getItem(THEME_KEY); } catch { override = null; }
      if (override !== 'night' && override !== 'day') {
        applyTheme(e.matches ? 'night' : 'day', false, false);
      }
    };
    if (systemDarkQuery.addEventListener) {
      systemDarkQuery.addEventListener('change', onSystemChange);
    } else if (systemDarkQuery.addListener) {
      systemDarkQuery.addListener(onSystemChange);
    }
  }

  document.querySelectorAll('.theme-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'night' ? 'day' : 'night';
      applyTheme(next, true, true);
    });
  });

  /* 1. Cinema Split-Curtain Aperture Loader & Page-to-Page Transitions (All Pages) */
  const legacyPreloader = document.querySelector('.preloader');
  if (legacyPreloader) {
    legacyPreloader.classList.add('is-done');
    setTimeout(() => legacyPreloader.remove(), 450);
  }

  const PAGE_LABELS = {
    'index.html': 'HOME · EXPERIENCE',
    '': 'HOME · EXPERIENCE',
    'about.html': 'ABOUT STUDIO',
    'services.html': '4 CORE SERVICES',
    'projects.html': 'PORTFOLIO ARCHIVE',
    'blogs.html': 'GUIDES & NOTES',
    'contact.html': 'START A PROJECT',
    'privacy-policy.html': 'PRIVACY POLICY',
    'terms-of-service.html': 'TERMS OF SERVICE',
    '404.html': 'PAGE NOT FOUND',
  };

  function getPageLabel(href) {
    const clean = (href || '').split('#')[0].split('?')[0].split('/').pop().toLowerCase();
    return PAGE_LABELS[clean] || 'EAGLE CROWN';
  }

  const ecmLoader = document.getElementById('ecm-loader');
  if (ecmLoader) {
    if (reducedMotion) {
      ecmLoader.classList.add('is-done');
    } else {
      const pctEl = ecmLoader.querySelector('.ecm-loader__pct');
      const pageEl = ecmLoader.querySelector('.ecm-loader__page');
      const innerEl = ecmLoader.querySelector('.ecm-loader__inner');
      const metaEl = ecmLoader.querySelector('.ecm-loader__meta');

      // Inject lightweight pure-GPU transform:scaleX() gold bar (zero clip-path repaints!)
      let barFillEl = ecmLoader.querySelector('.ecm-loader__bar-fill');
      if (!barFillEl && innerEl) {
        const bar = document.createElement('div');
        bar.className = 'ecm-loader__bar';
        barFillEl = document.createElement('span');
        barFillEl.className = 'ecm-loader__bar-fill';
        bar.appendChild(barFillEl);
        if (metaEl) innerEl.insertBefore(bar, metaEl);
        else innerEl.appendChild(bar);
      }

      const isHome = /\/?(index\.html)?$/i.test(window.location.pathname);
      const duration = isHome ? 420 : 320;
      let opened = false;
      let leaving = false;
      let enterRaf = null;
      let lastPct = -1;

      if (pageEl) pageEl.textContent = getPageLabel(window.location.pathname);

      const setProgress = (progress) => {
        const clamped = Math.max(0, Math.min(1, progress));
        const pct = Math.round(clamped * 100);
        if (barFillEl) {
          barFillEl.style.transform = `scaleX(${clamped.toFixed(3)})`;
        }
        if (pctEl && pct !== lastPct) {
          lastPct = pct;
          pctEl.textContent = `${String(pct).padStart(2, '0')}%`;
        }
      };

      const finishLoader = () => {
        if (opened || leaving) return;
        opened = true;
        if (enterRaf) cancelAnimationFrame(enterRaf);
        setProgress(1);
        ecmLoader.classList.add('is-opening');
        setTimeout(() => {
          if (!leaving) ecmLoader.classList.add('is-done');
        }, 380);
      };

      const runEnter = () => {
        const start = performance.now();
        const tick = (now) => {
          if (opened || leaving) return;
          const t = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - t, 3);
          setProgress(eased);
          if (t < 1) {
            enterRaf = requestAnimationFrame(tick);
          } else {
            finishLoader();
          }
        };
        enterRaf = requestAnimationFrame(tick);
        // Hard safety cap so loader never stalls
        setTimeout(finishLoader, duration + 260);
      };

      runEnter();

      // Snappy fade into loader on internal page navigation (zero forced layout reflow!)
      document.addEventListener('click', (e) => {
        const link = e.target.closest('a[href]');
        if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        const href = link.getAttribute('href');
        if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) return;
        if (/^https?:\/\//i.test(href) && !href.startsWith(window.location.origin)) return;

        try {
          const dest = new URL(href, window.location.href);
          if (dest.pathname === window.location.pathname && dest.search === window.location.search) return;
        } catch {
          return;
        }

        e.preventDefault();
        if (leaving) return;
        leaving = true;
        if (enterRaf) cancelAnimationFrame(enterRaf);
        if (pageEl) pageEl.textContent = `OPENING ${getPageLabel(href)}`;
        lastPct = -1;
        setProgress(0.4);
        ecmLoader.classList.remove('is-done', 'is-opening');
        requestAnimationFrame(() => ecmLoader.classList.add('is-leaving'));
        setTimeout(() => { window.location.href = href; }, 220);
      });

      window.addEventListener('pageshow', (e) => {
        if (e.persisted) {
          leaving = false;
          opened = false;
          lastPct = -1;
          ecmLoader.classList.remove('is-leaving', 'is-opening', 'is-done');
          runEnter();
        }
      });
    }
  }

  /* 2. Zero-Reflow Scroll Progress Bar, Sticky Header & Parallax */
  const header = document.querySelector('.site-header');
  const backTop = document.querySelector('.back-top');
  const quickDock = document.querySelector('.quick-dock');
  const ringCircle = backTop ? backTop.querySelector('.back-top__progress') : null;
  const heroBgImg = document.querySelector('.hero__bg-img');
  const heroContent = document.querySelector('.hero__content');
  const heroMedallion = document.querySelector('.medallion-stage');
  const RING_LEN = 144.51;

  // Dedicated GPU-composited hairline bar (avoids invalidating :root CSS variables on scroll!)
  let progressBar = null;
  if (header) {
    progressBar = document.createElement('div');
    progressBar.className = 'scroll-progress-bar';
    progressBar.setAttribute('aria-hidden', 'true');
    header.appendChild(progressBar);
  }

  let scrollTicking = false;
  let lastScrolled = null;
  let lastBackTop = null;

  function updateOnScroll() {
    scrollTicking = false;
    const y = window.scrollY || 0;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = Math.max(0, Math.min(1, y / maxScroll));

    if (progressBar) {
      progressBar.style.transform = `scaleX(${progress.toFixed(4)})`;
    }
    if (ringCircle) {
      ringCircle.style.strokeDashoffset = (RING_LEN * (1 - progress)).toFixed(2);
    }

    const scrolled = y > 28;
    if (header && scrolled !== lastScrolled) {
      lastScrolled = scrolled;
      header.classList.toggle('is-scrolled', scrolled);
    }

    const showFloating = y > 420;
    if (showFloating !== lastBackTop) {
      lastBackTop = showFloating;
      if (backTop) backTop.classList.toggle('is-visible', showFloating);
      if (quickDock) quickDock.classList.toggle('is-visible', showFloating);
    }

    if (!reducedMotion && y < window.innerHeight * 1.2) {
      if (heroBgImg) {
        heroBgImg.style.transform = y > 0 ? `translate3d(0, ${(y * 0.14).toFixed(1)}px, 0) scale(1.06)` : '';
      }
      if (heroContent) {
        if (y > 2) {
          heroContent.style.transform = `translate3d(0, ${(y * 0.08).toFixed(1)}px, 0)`;
          heroContent.style.opacity = String(Math.max(0.25, 1 - y / 760).toFixed(3));
        } else {
          heroContent.style.transform = '';
          heroContent.style.opacity = '';
        }
      }
      if (heroMedallion) {
        heroMedallion.style.transform = y > 2 ? `translate3d(0, ${(-y * 0.07).toFixed(1)}px, 0)` : '';
      }
    }
  }

  function requestScrollUpdate() {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(updateOnScroll);
    }
  }

  updateOnScroll();
  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', requestScrollUpdate, { passive: true });

  if (backTop) {
    backTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  }

  /* 3. Mobile Drawer Navigation with Escape & Body Scroll Lock */
  const menuToggle = document.querySelector('.menu-toggle');
  const navDrawer = document.querySelector('.nav-drawer');

  function setDrawer(open) {
    if (!menuToggle || !navDrawer) return;
    menuToggle.classList.toggle('is-open', open);
    navDrawer.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  }

  if (menuToggle && navDrawer) {
    menuToggle.addEventListener('click', () => {
      setDrawer(!navDrawer.classList.contains('is-open'));
    });
    navDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setDrawer(false));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navDrawer.classList.contains('is-open')) {
        setDrawer(false);
        menuToggle.focus();
      }
    });
  }

  /* 4. Cross-Page Navigation Transitions handled smoothly by Section 1 Split-Curtain Loader */

  /* 5. Interactive Hero Medallion Tilt (Zero-lag single GPU layer + direct transform glare) */
  const medallionRig = document.querySelector('.medallion-rig');
  const medallionGlare = document.querySelector('.medallion-glare');

  if (medallionRig && !reducedMotion && finePointer) {
    const heroSection = document.querySelector('.hero') || document;
    let targetRX = 0, targetRY = 0;
    let curRX = 0, curRY = 0;
    let targetGX = -14, targetGY = -16;
    let curGX = -14, curGY = -16;
    let medRaf = null;
    let medLast = 0;

    function tickMedallion(now) {
      if (!medLast) medLast = now;
      const dt = Math.min((now - medLast) / 1000, 0.05);
      medLast = now;
      const ease = 1 - Math.exp(-9 * dt);

      curRX += (targetRX - curRX) * ease;
      curRY += (targetRY - curRY) * ease;
      curGX += (targetGX - curGX) * ease;
      curGY += (targetGY - curGY) * ease;

      medallionRig.style.transform = `perspective(1200px) rotateX(${curRX.toFixed(2)}deg) rotateY(${curRY.toFixed(2)}deg)`;
      if (medallionGlare) {
        medallionGlare.style.transform = `translate3d(${curGX.toFixed(1)}%, ${curGY.toFixed(1)}%, 0)`;
      }

      if (
        Math.abs(targetRX - curRX) > 0.02 ||
        Math.abs(targetRY - curRY) > 0.02 ||
        Math.abs(targetGX - curGX) > 0.1
      ) {
        medRaf = requestAnimationFrame(tickMedallion);
      } else {
        medRaf = null;
        medLast = 0;
      }
    }

    function wakeMedallion() {
      if (!medRaf) medRaf = requestAnimationFrame(tickMedallion);
    }

    heroSection.addEventListener('mousemove', (e) => {
      const nx = (e.clientX / window.innerWidth) - 0.5;
      const ny = (e.clientY / window.innerHeight) - 0.5;
      targetRY = nx * 16;
      targetRX = -ny * 12;
      targetGX = nx * 36;
      targetGY = ny * 36;
      wakeMedallion();
    }, { passive: true });

    heroSection.addEventListener('mouseleave', () => {
      targetRX = 0;
      targetRY = 0;
      targetGX = -14;
      targetGY = -16;
      wakeMedallion();
    });
  }

  /* 6. Buttery 3D Perspective Tilt Cards (RAF-batched, zero CSS transition fight) */
  if (!reducedMotion && finePointer) {
    const bindTilt = (card) => {
      if (card.dataset.tiltBound) return;
      card.dataset.tiltBound = 'true';

      let raf = null;
      let latest = null;

      card.addEventListener('mouseenter', () => {
        card.classList.add('is-tilting');
      });

      card.addEventListener('mousemove', (e) => {
        latest = e;
        if (!raf) {
          raf = requestAnimationFrame(() => {
            raf = null;
            if (!latest) return;
            const rect = card.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const px = (latest.clientX - rect.left) / rect.width;
            const py = (latest.clientY - rect.top) / rect.height;
            const rotY = (px - 0.5) * 8.5;
            const rotX = -(py - 0.5) * 6.5;

            card.style.transform = `perspective(1050px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translate3d(0, -2px, 6px)`;
            card.style.setProperty('--mx', `${Math.round(px * 100)}%`);
            card.style.setProperty('--my', `${Math.round(py * 100)}%`);
          });
        }
      }, { passive: true });

      card.addEventListener('mouseleave', () => {
        latest = null;
        if (raf) {
          cancelAnimationFrame(raf);
          raf = null;
        }
        card.classList.remove('is-tilting');
        card.style.transform = '';
      });
    };

    document.querySelectorAll('.tilt-card').forEach(bindTilt);
    window.ECM_bindTilt = bindTilt;
  }

  /* 7. Dual-Layer Luxury Custom Cursor (GPU transform + auto-sleep at 0% idle CPU) */
  if (!reducedMotion && finePointer) {
    const dot = document.createElement('span');
    dot.className = 'ecm-cursor-dot';
    dot.setAttribute('aria-hidden', 'true');
    const ring = document.createElement('span');
    ring.className = 'ecm-cursor-ring';
    ring.setAttribute('aria-hidden', 'true');
    document.body.appendChild(dot);
    document.body.appendChild(ring);

    let cx = -100, cy = -100;
    let tx = -100, ty = -100;
    let curScale = 1, targetScale = 1;
    let cursorRaf = null;
    let cursorLast = 0;

    function tickCursor(now) {
      if (!cursorLast) cursorLast = now;
      const dt = Math.min((now - cursorLast) / 1000, 0.05);
      cursorLast = now;
      const ease = 1 - Math.exp(-14 * dt);

      cx += (tx - cx) * ease;
      cy += (ty - cy) * ease;
      curScale += (targetScale - curScale) * ease;

      ring.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) scale(${curScale.toFixed(3)})`;

      if (Math.abs(tx - cx) > 0.2 || Math.abs(ty - cy) > 0.2 || Math.abs(targetScale - curScale) > 0.005) {
        cursorRaf = requestAnimationFrame(tickCursor);
      } else {
        cursorRaf = null;
        cursorLast = 0;
      }
    }

    function wakeCursor() {
      if (!cursorRaf) cursorRaf = requestAnimationFrame(tickCursor);
    }

    document.addEventListener('mousemove', (e) => {
      if (cx < -50) {
        cx = e.clientX;
        cy = e.clientY;
      }
      tx = e.clientX;
      ty = e.clientY;
      dot.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
      dot.classList.add('is-visible');
      ring.classList.add('is-visible');
      wakeCursor();
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      dot.classList.remove('is-visible');
      ring.classList.remove('is-visible');
    });

    const interactiveSelector = 'a, button, .project-card, .blog-card, .blog-feature, .filter-btn, .seo-tab-btn, .stage3d-dot, .stage3d-nav, input, select, textarea, .service-chip';
    document.addEventListener('mouseover', (e) => {
      if (e.target.closest('.stage3d-viewport') && !e.target.closest('a, button')) {
        ring.classList.add('is-drag');
        ring.textContent = 'DRAG';
        targetScale = 1.9;
        dot.classList.add('is-hover');
        wakeCursor();
      } else if (e.target.closest(interactiveSelector)) {
        ring.classList.add('is-hover');
        ring.classList.remove('is-drag');
        ring.textContent = '';
        dot.classList.add('is-hover');
        targetScale = 1.55;
        wakeCursor();
      }
    });
    document.addEventListener('mouseout', (e) => {
      if (e.target.closest('.stage3d-viewport') || e.target.closest(interactiveSelector)) {
        ring.classList.remove('is-hover', 'is-drag');
        ring.textContent = '';
        dot.classList.remove('is-hover');
        targetScale = 1;
        wakeCursor();
      }
    });

    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return;
      targetScale = 0.8;
      wakeCursor();
      const ripple = document.createElement('span');
      ripple.className = 'ecm-click-ripple';
      ripple.style.left = `${e.clientX}px`;
      ripple.style.top = `${e.clientY}px`;
      document.body.appendChild(ripple);
      setTimeout(() => ripple.remove(), 560);
    }, { passive: true });

    document.addEventListener('pointerup', () => {
      targetScale = ring.classList.contains('is-drag') ? 1.9 : (ring.classList.contains('is-hover') ? 1.55 : 1);
      wakeCursor();
    }, { passive: true });
  }

  /* 8. Scroll Reveal Observer */
  const revealItems = document.querySelectorAll('[data-reveal]');
  if (revealItems.length) {
    if (reducedMotion || !('IntersectionObserver' in window)) {
      revealItems.forEach((el) => el.classList.add('is-revealed'));
    } else {
      const revealObserver = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-revealed');
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.04, rootMargin: '0px 0px -12px 0px' }
      );
      revealItems.forEach((el) => revealObserver.observe(el));
    }
  }

  /* 9. Animated Stat Counters */
  const counters = document.querySelectorAll('[data-counter]');
  if (counters.length) {
    const animateCounter = (el) => {
      const target = parseFloat(el.dataset.counter);
      const suffix = el.dataset.suffix || '';
      const prefix = el.dataset.prefix || '';
      const isDecimal = !Number.isInteger(target);
      const duration = 1350;
      const start = performance.now();

      function tick(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 4);
        const val = target * eased;
        el.textContent = `${prefix}${isDecimal ? val.toFixed(1) : Math.round(val)}${suffix}`;
        if (progress < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    };

    if (reducedMotion || !('IntersectionObserver' in window)) {
      counters.forEach((el) => {
        el.textContent = `${el.dataset.prefix || ''}${el.dataset.counter}${el.dataset.suffix || ''}`;
      });
    } else {
      const countObserver = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              animateCounter(entry.target);
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.3 }
      );
      counters.forEach((el) => countObserver.observe(el));
    }
  }

  /* 10. Smooth CSS-Grid FAQ Accordion (never clips on resize!) */
  document.querySelectorAll('.accordion-item').forEach((item) => {
    const trigger = item.querySelector('.accordion-trigger');
    if (!trigger) return;

    trigger.addEventListener('click', () => {
      const isOpen = item.classList.contains('is-open');
      const parent = item.parentElement;
      if (parent) {
        parent.querySelectorAll('.accordion-item.is-open').forEach((sib) => {
          if (sib !== item) {
            sib.classList.remove('is-open');
            const st = sib.querySelector('.accordion-trigger');
            if (st) st.setAttribute('aria-expanded', 'false');
          }
        });
      }
      item.classList.toggle('is-open', !isOpen);
      trigger.setAttribute('aria-expanded', String(!isOpen));
    });
  });

  /* 11. Footer Newsletter Handler */
  document.querySelectorAll('.newsletter-form').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = form.querySelector('input[type="email"]');
      const msg = form.nextElementSibling;
      if (!input || !msg) return;
      const val = input.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
        msg.textContent = 'Please enter a valid email address.';
        msg.style.color = '#a83226';
        input.focus();
        return;
      }
      msg.textContent = 'Thank you for subscribing to Eagle Crown Media dispatches.';
      msg.style.color = '#6d4f0f';
      input.value = '';
      if (window.ECM_toast) window.ECM_toast('Subscribed to Eagle Crown Media dispatches');
    });
  });

  /* 12. Dynamic Current Year */
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = new Date().getFullYear();
  });

  /* 13. Accessible Segmented Tabs (Capabilities, Tech Stack, Categorized FAQs) */
  document.querySelectorAll('[data-tabs]').forEach((group) => {
    const buttons = group.querySelectorAll('[data-tab-target]');
    const panels = group.querySelectorAll('[data-tab-panel]');
    if (!buttons.length || !panels.length) return;

    const activate = (target) => {
      buttons.forEach((btn) => {
        const active = btn.dataset.tabTarget === target;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
        btn.setAttribute('tabindex', active ? '0' : '-1');
      });
      panels.forEach((panel) => {
        const active = panel.dataset.tabPanel === target;
        panel.classList.toggle('is-active', active);
        panel.hidden = !active;
      });
    };

    buttons.forEach((btn, idx) => {
      btn.addEventListener('click', () => activate(btn.dataset.tabTarget));
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const dir = e.key === 'ArrowRight' ? 1 : -1;
          const next = buttons[(idx + dir + buttons.length) % buttons.length];
          activate(next.dataset.tabTarget);
          next.focus();
        }
      });
    });
  });

  /* 14. Homepage Quick Consultation Form */
  const quickForm = document.getElementById('quick-brief-form');
  if (quickForm) {
    quickForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const nameInput = quickForm.querySelector('#qb-name');
      const emailInput = quickForm.querySelector('#qb-email');
      const msgInput = quickForm.querySelector('#qb-message');
      const statusEl = document.getElementById('qb-status');
      if (!nameInput || !emailInput || !statusEl) return;

      const name = nameInput.value.trim();
      const email = emailInput.value.trim();
      const msg = msgInput ? msgInput.value.trim() : '';

      if (name.length < 2) {
        statusEl.textContent = 'Please enter your name.';
        statusEl.style.color = '#a83226';
        nameInput.focus();
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        statusEl.textContent = 'Please enter a valid email address.';
        statusEl.style.color = '#a83226';
        emailInput.focus();
        return;
      }
      if (msg.length < 8) {
        statusEl.textContent = 'Please share a quick note about your project.';
        statusEl.style.color = '#a83226';
        if (msgInput) msgInput.focus();
        return;
      }

      const refId = `ECM-${Math.floor(100000 + Math.random() * 900000)}`;
      statusEl.textContent = `Request received — Reference ${refId}. I will respond personally within 1 business day.`;
      statusEl.style.color = '#6d4f0f';
      if (window.ECM_toast) window.ECM_toast(`Inquiry received · ${refId}`);
      quickForm.reset();
    });
  }

  /* 15. Auto-Staggered Card Grid Reveals (GPU-only, 0% idle CPU after reveal) */
  if (!reducedMotion && 'IntersectionObserver' in window) {
    const staggerGroups = document.querySelectorAll(
      '.benefit-grid, .workflow-grid, .industry-grid, .metrics-strip, .pill-directory, .pricing-card, .seo-highlights-list'
    );
    const staggerObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          el.classList.add('is-in');
          const delayMs = parseInt(el.style.getPropertyValue('--stagger-delay') || '0', 10);
          setTimeout(() => el.classList.add('is-settled'), delayMs + 680);
          obs.unobserve(el);
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -16px 0px' }
    );

    staggerGroups.forEach((group) => {
      if (group.matches('.pricing-card')) {
        const parent = group.parentElement;
        const idx = parent ? Array.from(parent.children).indexOf(group) : 0;
        group.setAttribute('data-stagger', '');
        group.style.setProperty('--stagger-delay', `${Math.min(idx * 80, 320)}ms`);
        staggerObserver.observe(group);
        return;
      }
      const items = group.querySelectorAll(':scope > *');
      items.forEach((item, idx) => {
        if (item.hasAttribute('data-reveal')) return;
        item.setAttribute('data-stagger', '');
        item.style.setProperty('--stagger-delay', `${Math.min((idx % 6) * 55, 280)}ms`);
        staggerObserver.observe(item);
      });
    });
  }

  /* 16. Subtle Magnetic Pull on Primary CTAs (Desktop fine-pointer only) */
  if (!reducedMotion && finePointer) {
    document.querySelectorAll('.btn--primary').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 7;
        const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 5;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      }, { passive: true });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });
  }

  /* 17. Sliding Magic Underline on Desktop Navigation */
  const navDesktop = document.querySelector('.nav-desktop');
  if (navDesktop && !reducedMotion && finePointer) {
    const navLinks = Array.from(navDesktop.querySelectorAll('.nav-link'));
    if (navLinks.length) {
      const magicLine = document.createElement('span');
      magicLine.className = 'nav-magic-line';
      magicLine.setAttribute('aria-hidden', 'true');
      navDesktop.appendChild(magicLine);
      navDesktop.classList.add('has-magic-line');

      const activeLink = navDesktop.querySelector('.nav-link[aria-current="page"]') || navLinks[0];
      const moveMagicLine = (target) => {
        if (!target) return;
        const navRect = navDesktop.getBoundingClientRect();
        const linkRect = target.getBoundingClientRect();
        if (!navRect.width || !linkRect.width) return;
        const x = linkRect.left - navRect.left;
        magicLine.style.width = `${linkRect.width.toFixed(1)}px`;
        magicLine.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
        magicLine.classList.add('is-ready');
      };

      requestAnimationFrame(() => moveMagicLine(activeLink));
      navLinks.forEach((link) => {
        link.addEventListener('mouseenter', () => moveMagicLine(link));
        link.addEventListener('focus', () => moveMagicLine(link));
      });
      navDesktop.addEventListener('mouseleave', () => moveMagicLine(activeLink));
      window.addEventListener('resize', () => moveMagicLine(activeLink), { passive: true });
    }
  }

  /* 18. Sliding Gold Pill Indicator Inside Every Segmented Tab Bar */
  document.querySelectorAll('.seo-tabs').forEach((tabBar) => {
    const btns = Array.from(tabBar.querySelectorAll('.seo-tab-btn'));
    if (btns.length < 2) return;

    const pill = document.createElement('span');
    pill.className = 'seo-tab-pill';
    pill.setAttribute('aria-hidden', 'true');
    tabBar.classList.add('has-pill');
    tabBar.insertBefore(pill, tabBar.firstChild);

    const positionPill = (btn) => {
      if (!btn) return;
      pill.style.width = `${btn.offsetWidth}px`;
      pill.style.height = `${btn.offsetHeight}px`;
      pill.style.transform = `translate3d(${btn.offsetLeft}px, ${btn.offsetTop}px, 0)`;
      pill.classList.add('is-ready');
    };

    const getActive = () => tabBar.querySelector('.seo-tab-btn.is-active') || btns[0];
    requestAnimationFrame(() => positionPill(getActive()));
    window.addEventListener('load', () => positionPill(getActive()), { once: true });
    window.addEventListener('resize', () => positionPill(getActive()), { passive: true });

    btns.forEach((btn) => {
      btn.addEventListener('click', () => requestAnimationFrame(() => positionPill(btn)));
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          setTimeout(() => positionPill(getActive()), 0);
        }
      });
    });
  });

  /* 19. Cursor-Tracking Warm Gold Spotlight Sheen on Cards */
  if (!reducedMotion && finePointer) {
    const spotlightCards = document.querySelectorAll(
      '.benefit-card, .feature-item, .workflow-step, .industry-card, .pricing-card, .surface-card, .project-card'
    );
    spotlightCards.forEach((card) => {
      if (card.querySelector(':scope > .card-spotlight')) return;
      card.classList.add('has-spotlight');
      const spot = document.createElement('span');
      spot.className = 'card-spotlight';
      spot.setAttribute('aria-hidden', 'true');
      card.insertBefore(spot, card.firstChild);

      let raf = null;
      let latest = null;
      card.addEventListener('mousemove', (e) => {
        latest = e;
        if (!raf) {
          raf = requestAnimationFrame(() => {
            raf = null;
            if (!latest) return;
            const rect = card.getBoundingClientRect();
            const x = latest.clientX - rect.left - 120;
            const y = latest.clientY - rect.top - 120;
            spot.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
          });
        }
      }, { passive: true });
    });
  }

  /* 20. Interactive 3D Coverflow 4-Services Stage (Zero-Mirror, Pure GPU) */
  const stage3d = document.querySelector('[data-stage3d]');
  const ring3d = document.getElementById('stage3d-ring');
  const viewport3d = document.getElementById('stage3d-viewport');
  if (stage3d && ring3d && viewport3d) {
    const faces = Array.from(ring3d.querySelectorAll('.stage3d-card'));
    const dots = Array.from(stage3d.querySelectorAll('[data-stage3d-go]'));
    const prevBtn = stage3d.querySelector('[data-stage3d-prev]');
    const nextBtn = stage3d.querySelector('[data-stage3d-next]');
    const COUNT = faces.length || 4;
    let activeIdx = 0;
    let autoTimer = null;
    let isDragging = false;
    let startX = 0;
    let didDrag = false;

    const syncUI = () => {
      const prevIdx = (activeIdx - 1 + COUNT) % COUNT;
      const nextIdx = (activeIdx + 1) % COUNT;
      faces.forEach((f, i) => {
        f.classList.remove('is-front', 'is-prev', 'is-next', 'is-back');
        if (i === activeIdx) f.classList.add('is-front');
        else if (i === prevIdx) f.classList.add('is-prev');
        else if (i === nextIdx) f.classList.add('is-next');
        else f.classList.add('is-back');
      });
      dots.forEach((d, i) => {
        const on = i === activeIdx;
        d.classList.toggle('is-active', on);
        d.setAttribute('aria-selected', String(on));
      });
    };

    const goTo = (targetIdx) => {
      activeIdx = ((targetIdx % COUNT) + COUNT) % COUNT;
      syncUI();
    };

    const stopAuto = () => {
      if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = null;
      }
    };

    const startAuto = () => {
      if (reducedMotion || autoTimer) return;
      autoTimer = setInterval(() => goTo(activeIdx + 1), 1500);
    };

    if (prevBtn) prevBtn.addEventListener('click', () => { stopAuto(); goTo(activeIdx - 1); startAuto(); });
    if (nextBtn) nextBtn.addEventListener('click', () => { stopAuto(); goTo(activeIdx + 1); startAuto(); });
    dots.forEach((d) => {
      d.addEventListener('click', () => {
        stopAuto();
        goTo(parseInt(d.dataset.stage3dGo, 10) || 0);
        startAuto();
      });
    });

    // Pointer drag / touch swipe
    viewport3d.addEventListener('pointerdown', (e) => {
      isDragging = true;
      didDrag = false;
      startX = e.clientX;
      stopAuto();
    });

    window.addEventListener('pointerup', (e) => {
      if (!isDragging) return;
      isDragging = false;
      const dx = (e.clientX || startX) - startX;
      if (Math.abs(dx) > 36) {
        didDrag = true;
        goTo(dx < 0 ? activeIdx + 1 : activeIdx - 1);
      }
      startAuto();
    });
    window.addEventListener('pointercancel', () => { isDragging = false; startAuto(); });

    // Clicking a side 3D card smoothly brings it to front first
    faces.forEach((face, idx) => {
      face.addEventListener('click', (e) => {
        if (didDrag) {
          e.preventDefault();
          didDrag = false;
          return;
        }
        if (idx !== activeIdx) {
          e.preventDefault();
          stopAuto();
          goTo(idx);
          startAuto();
        }
      });
    });

    syncUI();
    startAuto();
  }

  /* 21. Theme-Aware Button Click Spark Burst (GPU-only, 0% idle CPU) */
  if (!reducedMotion) {
    const sparkSelector = 'button, .btn, .nav-link, .seo-tab-btn, .filter-btn, .stage3d-dot, .stage3d-nav, .theme-toggle, .back-top, .quick-dock a, .seo-hub-link, .accordion-trigger, .service-chip, .social-btn, .stage3d-card';
    let sparkLayer = null;
    const ensureSparkLayer = () => {
      if (!sparkLayer) {
        sparkLayer = document.createElement('div');
        sparkLayer.className = 'ecm-spark-layer';
        sparkLayer.setAttribute('aria-hidden', 'true');
        document.body.appendChild(sparkLayer);
      }
      return sparkLayer;
    };

    const DAY_COLORS = ['#b88826', '#dfc06f', '#996d18', '#f0d78d', '#7a5612'];
    const NIGHT_COLORS = ['#38e8ff', '#ff5ec4', '#a78bfa', '#ffd166', '#34f5c5'];

    document.addEventListener('pointerdown', (e) => {
      const target = e.target.closest(sparkSelector);
      if (!target) return;
      const layer = ensureSparkLayer();
      const isNight = root.getAttribute('data-theme') === 'night';
      const palette = isNight ? NIGHT_COLORS : DAY_COLORS;
      const count = 10;
      const frag = document.createDocumentFragment();
      const created = [];

      // Instant radial glow halo at exact click/tap point
      const glow = document.createElement('span');
      glow.className = 'ecm-click-glow';
      glow.style.setProperty('--gx', `${e.clientX}px`);
      glow.style.setProperty('--gy', `${e.clientY}px`);
      frag.appendChild(glow);
      created.push(glow);

      // Brief glowing halo directly around the clicked button/control
      target.classList.add('is-spark-glow');
      clearTimeout(target._ecmGlowTimer);
      target._ecmGlowTimer = setTimeout(() => target.classList.remove('is-spark-glow'), 420);

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.38;
        const dist = 26 + Math.random() * 28;
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist;
        const deg = (angle * 180) / Math.PI;
        const el = document.createElement('span');
        el.className = i % 2 === 0 ? 'ecm-spark' : 'ecm-spark ecm-spark--dot';
        const color = palette[i % palette.length];
        el.style.background = color;
        el.style.boxShadow = isNight ? `0 0 6px ${color}` : '0 0 3px rgba(184, 136, 38, 0.45)';
        el.style.setProperty('--sx', `${e.clientX}px`);
        el.style.setProperty('--sy', `${e.clientY}px`);
        el.style.setProperty('--dx', `${dx.toFixed(1)}px`);
        el.style.setProperty('--dy', `${dy.toFixed(1)}px`);
        el.style.setProperty('--sa', `${deg.toFixed(1)}deg`);
        frag.appendChild(el);
        created.push(el);
      }

      layer.appendChild(frag);
      setTimeout(() => {
        for (let j = 0; j < created.length; j++) created[j].remove();
      }, 540);
    }, { passive: true });
  }
})();
