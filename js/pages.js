/* ==========================================================================
   EAGLE CROWN MEDIA — Page Interactive Data
   Web Design · Graphic Design · Video Editing & Color Grading · Digital Marketing
   ========================================================================== */

(function () {
  'use strict';

  let lastFocusedTrigger = null;

  function openModal(modal, triggerEl, queryKey, queryVal) {
    if (!modal) return;
    lastFocusedTrigger = triggerEl || document.activeElement;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    const dialog = modal.querySelector('.modal__dialog');
    if (dialog) dialog.scrollTop = 0;
    if (queryKey && queryVal && window.history && history.replaceState) {
      const url = new URL(window.location.href);
      url.searchParams.set(queryKey, queryVal);
      history.replaceState(null, '', url.toString());
    }
    const closeBtn = modal.querySelector('.modal__close');
    if (closeBtn) setTimeout(() => closeBtn.focus({ preventScroll: true }), 80);
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (window.history && history.replaceState) {
      const url = new URL(window.location.href);
      if (url.searchParams.has('project') || url.searchParams.has('article')) {
        url.searchParams.delete('project');
        url.searchParams.delete('article');
        history.replaceState(null, '', url.toString());
      }
    }
    if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === 'function') {
      lastFocusedTrigger.focus({ preventScroll: true });
      lastFocusedTrigger = null;
    }
  }

  function animateCardIn(card, idx) {
    card.classList.remove('is-filter-entering');
    void card.offsetWidth;
    card.style.animationDelay = `${Math.min(idx * 40, 200)}ms`;
    card.classList.add('is-filter-entering');
  }

  function bindCardActivation(selector, handler) {
    document.querySelectorAll(selector).forEach((el) => {
      el.addEventListener('click', () => handler(el));
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handler(el);
        }
      });
    });
  }

  function copyCurrentLink(label) {
    const url = window.location.href;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => {
        if (window.ECM_toast) window.ECM_toast(`${label} link copied`);
      }).catch(() => {
        if (window.ECM_toast) window.ECM_toast('Copy failed — use address bar');
      });
    } else if (window.ECM_toast) {
      window.ECM_toast('Link ready in address bar');
    }
  }

  document.querySelectorAll('.modal').forEach((modal) => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal || e.target.closest('.modal__close')) closeModal(modal);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') document.querySelectorAll('.modal.is-open').forEach(closeModal);
  });

  const PROJECTS = {
    'apex-web': {
      title: 'Apex Stays Responsive Website',
      category: 'Web Design',
      client: 'Apex Stays (Placeholder)',
      year: '2026',
      duration: '2 Weeks',
      location: 'Remote (Chennai / Global)',
      image: 'assets/images/project-arch.webp',
      summary: 'A fast, warm-ivory responsive hospitality website designed to load smoothly on mobile devices, rank for local stay searches, and convert visitors via WhatsApp.',
      challenge: 'Previous single-page brochure loaded sluggishly on mobile networks and lacked clear structured metadata or direct inquiry actions.',
      approach: 'Rebuilt clean semantic HTML/CSS/JS sections, converted all photos to compressed WebP, added FAQPage and Organization JSON-LD schema, and placed direct booking/WhatsApp CTAs.',
      deliverables: [
        'Mobile-first responsive multi-section website',
        'On-page SEO metadata, sitemap & JSON-LD schema',
        'Compressed WebP asset pipeline',
        'Direct WhatsApp & validated inquiry form'
      ],
      impact: 'Cleaner navigation, faster mobile load speed, and streamlined guest inquiry flow.'
    },
    'vespera-brand': {
      title: 'Vespera Brand & Social Kit',
      category: 'Graphic Design',
      client: 'Vespera Boutique (Placeholder)',
      year: '2026',
      duration: '5 Days',
      location: 'Remote (Drive)',
      image: 'assets/images/service-branding.webp',
      summary: 'Complete visual refresh uniting wordmark typography, neutral gold color palette, launch posters, and reusable social media templates.',
      challenge: 'Inconsistent fonts and mismatched Canva graphics across Instagram posts weakened brand recognition during seasonal promotions.',
      approach: 'Crafted a clean serif wordmark system, standardized spacing and color rules, designed high-contrast launch posters, and delivered editable feed/Story templates.',
      deliverables: [
        'Primary wordmark & circular social avatar',
        'Mini brand kit (palette, fonts & usage sheet)',
        '4 promotional posters & WhatsApp offer flyers',
        '18 editable Instagram post & Story templates'
      ],
      impact: 'Cohesive, recognizable social feed cutting weekly content preparation time in half.'
    },
    'chronos-edit': {
      title: 'Chronos Promo Cut & Grade',
      category: 'Video Editing & Color Grading',
      client: 'Chronos Watch Co. (Placeholder)',
      year: '2026',
      duration: '4 Days',
      location: 'Remote (Drive)',
      image: 'assets/images/project-watch.webp',
      summary: 'Sharp 60-second product launch edit transformed from raw macro timepiece footage using rhythmic cuts, subtle SFX, and warm tungsten contrast.',
      challenge: 'Client supplied 45 minutes of ungraded 4K macro clips with flat exposure and no locked soundtrack.',
      approach: 'Selected the cleanest specular sweeps, built pacing around a dark percussive track, layered subtle clock-tick SFX, and graded deep blacks with warm brass highlights in DaVinci Resolve.',
      deliverables: [
        '60s 16:9 widescreen 4K master',
        '20s 9:16 vertical Reel teaser',
        'Custom tungsten LUT matched across all shots',
        'Audio loudness balance (-14 LUFS)'
      ],
      impact: 'Ready-to-publish launch edit delivered in 4 business days with zero reshoot needed.'
    },
    'solstice-ads': {
      title: 'Solstice Ads & Local SEO',
      category: 'Digital Marketing',
      client: 'Solstice Wellness (Placeholder)',
      year: '2025',
      duration: 'Ongoing Monthly',
      location: 'Chennai, India',
      image: 'assets/images/blog-spatial.webp',
      summary: 'Local search visibility upgrade paired with custom Meta lead-generation ads designed to keep WhatsApp and form inquiries consistent.',
      challenge: 'Brand relied solely on referrals while competitors appeared higher on Google Maps and ran structured Instagram offer ads.',
      approach: 'Optimized Google Business Profile categories and updates, aligned landing page keywords, paired fresh static and Reel ad creatives, and monitored cost per inquiry weekly.',
      deliverables: [
        'Google Business Profile & local SEO cleanup',
        'Meta lead & WhatsApp campaign setup',
        '6 A/B tested static & vertical Reel ad creatives',
        'Monthly plain-English performance report'
      ],
      impact: 'Predictable digital inquiry channel anchored by unified local SEO and visual ad creative.'
    },
    'nocturne-recap': {
      title: 'Nocturne Live Event Aftermovie',
      category: 'Video Editing & Color Grading',
      client: 'Nocturne Events (Placeholder)',
      year: '2025',
      duration: '5 Days',
      location: 'Remote (WeTransfer)',
      image: 'assets/images/project-stage.webp',
      summary: 'Energetic 2-minute concert recap and three vertical 9:16 teaser reels assembled from supplied multi-camera stage footage.',
      challenge: 'Stage strobes and strong amber spotlights caused harsh clipping and color shifts across raw camera angles.',
      approach: 'Synced camera angles to live crowd peaks, cut clean tempo transitions, protected skin tones from amber spillover, and balanced audio cleanly.',
      deliverables: [
        '2-minute 16:9 event aftermovie',
        '3 vertical 9:16 Instagram Reels',
        'Balanced crowd ambience & riser transitions'
      ],
      impact: 'High-energy post-event recap ready immediately for social promo and sponsor decks.'
    },
    'aether-design': {
      title: 'Aether Poster & Thumbnail Pack',
      category: 'Graphic Design',
      client: 'Aether Creator Studio (Placeholder)',
      year: '2025',
      duration: '4 Days',
      location: 'Remote (Dropbox)',
      image: 'assets/images/blog-print.webp',
      summary: 'High-contrast launch posters, digital flyers, and 12 click-focused YouTube thumbnail templates crafted for quick mobile readability.',
      challenge: 'Crowded text-heavy thumbnails and inconsistent event flyers failed to stand out on YouTube and WhatsApp feeds.',
      approach: 'Stripped clutter down to one focal subject, bold 3–4 word hooks, clean hierarchy, and high-contrast gold/charcoal framing tested at small mobile widths.',
      deliverables: [
        '4 event & announcement posters (Web + Print PDF)',
        '12 reusable YouTube thumbnail layouts',
        'WhatsApp status & offer flyer exports'
      ],
      impact: 'Faster upload workflow and cleaner, higher-contrast visual presence across platforms.'
    }
  };

  const projectFilterBtns = document.querySelectorAll('[data-project-filter]');
  const projectCards = document.querySelectorAll('[data-project-category]');
  if (projectFilterBtns.length && projectCards.length) {
    projectFilterBtns.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.classList.contains('is-active')));
      btn.addEventListener('click', () => {
        const filter = btn.dataset.projectFilter;
        projectFilterBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        let idx = 0;
        projectCards.forEach((card) => {
          const match = filter === 'all' || card.dataset.projectCategory === filter;
          card.classList.toggle('is-hidden', !match);
          if (match) {
            card.classList.add('is-revealed');
            animateCardIn(card, idx++);
          }
        });
      });
    });
  }

  const projectModal = document.getElementById('project-modal');
  function showProjectByKey(key, triggerEl) {
    const p = PROJECTS[key];
    if (!projectModal || !p) return;
    const img = projectModal.querySelector('#pm-img');
    img.src = p.image;
    img.alt = p.title;
    projectModal.querySelector('#pm-category').textContent = p.category;
    projectModal.querySelector('#pm-title').textContent = p.title;
    projectModal.querySelector('#pm-client').textContent = p.client;
    projectModal.querySelector('#pm-year').textContent = p.year;
    projectModal.querySelector('#pm-duration').textContent = p.duration;
    projectModal.querySelector('#pm-location').textContent = p.location;
    projectModal.querySelector('#pm-summary').textContent = p.summary;
    projectModal.querySelector('#pm-challenge').textContent = p.challenge;
    projectModal.querySelector('#pm-approach').textContent = p.approach;
    projectModal.querySelector('#pm-impact').textContent = p.impact;
    const ul = projectModal.querySelector('#pm-deliverables');
    ul.innerHTML = '';
    p.deliverables.forEach((d) => {
      const li = document.createElement('li');
      li.textContent = d;
      ul.appendChild(li);
    });
    openModal(projectModal, triggerEl, 'project', key);
  }

  if (projectModal) {
    bindCardActivation('[data-open-project]', (el) => showProjectByKey(el.dataset.openProject, el));
    const copyBtn = projectModal.querySelector('[data-copy-link]');
    if (copyBtn) copyBtn.addEventListener('click', () => copyCurrentLink('Case study'));
    const initialProject = new URLSearchParams(window.location.search).get('project');
    if (initialProject && PROJECTS[initialProject]) setTimeout(() => showProjectByKey(initialProject, null), 120);
  }

  const ARTICLES = {
    'fast-seo-websites': {
      title: '7 Essentials for Fast, SEO-Ready Business Websites',
      category: 'Web Design',
      date: 'December 18, 2026',
      readTime: '5 min read',
      author: 'Eagle Crown Media',
      image: 'assets/images/service-web.webp',
      paragraphs: [
        'A sharp-looking website still loses leads if it stalls on mobile data or hides your services behind vague headings.',
        'Keep pages lightweight by compressing images into WebP, trimming unnecessary font weights, avoiding heavy blur layers, and writing clean semantic HTML with one clear H1 per page.',
        'Finish every launch with unique meta descriptions, Organization and FAQPage JSON-LD schema, XML sitemap indexing, and direct WhatsApp or inquiry buttons visible right away.'
      ],
      takeaways: [
        'Prioritize mobile load speed and readable contrast before flashy effects.',
        'Use one clear H1 and descriptive H2 sections matching real search queries.',
        'Keep a primary call-to-action accessible on every major scroll band.'
      ]
    },
    'social-brand-consistency': {
      title: 'How Visual Consistency Makes Small Brands Look Established',
      category: 'Graphic Design',
      date: 'December 04, 2026',
      readTime: '5 min read',
      author: 'Eagle Crown Media',
      image: 'assets/images/service-branding.webp',
      paragraphs: [
        'Random fonts, shifting colors, and crowded layouts make even great businesses look improvised on Instagram and LinkedIn.',
        'Locking in just two complementary typefaces, one disciplined color palette, and a repeatable spacing grid instantly signals care and professionalism across posters, carousels, and thumbnails.',
        'Reusable graphic templates also save hours every week while keeping your entire online presence aligned.'
      ],
      takeaways: [
        'Stick to 2–3 core brand colors and 2 crisp fonts everywhere.',
        'Leave generous breathing room around headlines and offers.',
        'Build reusable social templates instead of starting from scratch daily.'
      ]
    },
    'color-grading-basics': {
      title: 'How Clean Color Grading Turns Flat Log Clips Into Cinema',
      category: 'Video Editing',
      date: 'November 20, 2026',
      readTime: '6 min read',
      author: 'Eagle Crown Media',
      image: 'assets/images/studio-screening.webp',
      paragraphs: [
        'Dropping a creative LUT straight onto unadjusted Log footage almost always crushes shadows, shifts skin tones, and exaggerates mismatches between cameras.',
        'In DaVinci Resolve, reliable cinematic grading follows a clean order: proper Log-to-Rec.709 Color Space Transform first, exposure and contrast balancing second, white-balance matching third, skin-tone protection fourth, and creative mood styling last.',
        'When the base correction is clean, even subtle warm highlights and fine organic grain immediately give ordinary footage rich cinema depth.'
      ],
      takeaways: [
        'Fix exposure and white balance before applying any creative LUT.',
        'Verify human skin tones on the vectorscope under stylized looks.',
        'Check exports on ordinary phone screens for Rec.709 accuracy.'
      ]
    },
    'reels-retention-hooks': {
      title: 'Editing Instagram Reels That Hold Viewers Past 3 Seconds',
      category: 'Video Editing',
      date: 'November 06, 2026',
      readTime: '5 min read',
      author: 'Eagle Crown Media',
      image: 'assets/images/project-macro.webp',
      paragraphs: [
        'Mobile viewers decide whether to scroll past within the first two seconds. Starting with a slow fade-in or logo animation loses half your audience immediately.',
        'Open on your sharpest movement or clearest spoken hook, keep clean captions centered inside safe zones away from platform buttons, and pace cuts deliberately around sound hits and natural breath.'
      ],
      takeaways: [
        'Start directly on action or the strongest spoken sentence.',
        'Keep subtitles readable inside 9:16 safe margins.',
        'Match clean color tones across Reels so your grid feels cohesive.'
      ]
    },
    'local-seo-guide': {
      title: 'Local SEO Checklist for Service Businesses in India',
      category: 'Marketing',
      date: 'October 22, 2026',
      readTime: '6 min read',
      author: 'Eagle Crown Media',
      image: 'assets/images/blog-spatial.webp',
      paragraphs: [
        'When local customers search for services near them, Google evaluates your Business Profile completeness, genuine customer reviews, website clarity, and city/service relevance together.',
        'Updating photos regularly, matching NAP (Name, Address, Phone) details identically across listings, and publishing dedicated service pages covering common questions steadily builds organic inquiries.'
      ],
      takeaways: [
        'Complete every Google Business Profile category, service, and FAQ field.',
        'Keep business name, phone, and city consistent across site and profiles.',
        'Pair local SEO keywords naturally with real FAQ answers on your site.'
      ]
    },
    'meta-ads-creatives': {
      title: 'Why Ad Creative Matters More Than Tiny Targeting Tweaks',
      category: 'Marketing',
      date: 'October 08, 2026',
      readTime: '5 min read',
      author: 'Eagle Crown Media',
      image: 'assets/images/blog-optics.webp',
      paragraphs: [
        'Modern ad platforms optimize delivery around who actually pauses, watches, and clicks your creative — not just narrow manual interest toggles.',
        'Testing two or three distinct graphic posters and punchy 15-second edited video hooks side by side reveals quickly what resonates with buyers and lowers cost per lead.'
      ],
      takeaways: [
        'Lead every static ad and video hook with one unmistakable benefit.',
        'Match the ad offer directly to your landing page or WhatsApp greeting.',
        'Refresh fatigued creatives regularly rather than tweaking tiny settings.'
      ]
    }
  };

  const blogFilterBtns = document.querySelectorAll('[data-blog-filter]');
  const blogSearch = document.getElementById('blog-search');
  const blogCards = document.querySelectorAll('[data-blog-category]');
  const blogEmpty = document.getElementById('blog-empty');

  function updateBlogs(animate) {
    const activeBtn = document.querySelector('[data-blog-filter].is-active');
    const activeCat = activeBtn ? activeBtn.dataset.blogFilter : 'all';
    const query = blogSearch ? blogSearch.value.trim().toLowerCase() : '';
    let visibleCount = 0;
    blogCards.forEach((card) => {
      const catMatch = activeCat === 'all' || card.dataset.blogCategory === activeCat;
      const textMatch = !query || card.textContent.toLowerCase().includes(query);
      const show = catMatch && textMatch;
      card.classList.toggle('is-hidden', !show);
      if (show) {
        card.classList.add('is-revealed');
        if (animate) animateCardIn(card, visibleCount);
        visibleCount++;
      }
    });
    if (blogEmpty) blogEmpty.classList.toggle('is-hidden', visibleCount > 0);
  }

  if (blogFilterBtns.length) {
    blogFilterBtns.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.classList.contains('is-active')));
      btn.addEventListener('click', () => {
        blogFilterBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        updateBlogs(true);
      });
    });
  }
  if (blogSearch) blogSearch.addEventListener('input', () => updateBlogs(false));

  const blogModal = document.getElementById('blog-modal');
  function showArticleByKey(key, triggerEl) {
    const art = ARTICLES[key];
    if (!blogModal || !art) return;
    const img = blogModal.querySelector('#bm-img');
    img.src = art.image;
    img.alt = art.title;
    blogModal.querySelector('#bm-category').textContent = art.category;
    blogModal.querySelector('#bm-date').textContent = art.date;
    blogModal.querySelector('#bm-read').textContent = art.readTime;
    blogModal.querySelector('#bm-author').textContent = art.author;
    blogModal.querySelector('#bm-title').textContent = art.title;
    const body = blogModal.querySelector('#bm-content');
    body.innerHTML = '';
    art.paragraphs.forEach((text) => {
      const p = document.createElement('p');
      p.textContent = text;
      body.appendChild(p);
    });
    const h3 = document.createElement('h3');
    h3.textContent = 'Key Takeaways';
    body.appendChild(h3);
    const ul = document.createElement('ul');
    art.takeaways.forEach((t) => {
      const li = document.createElement('li');
      li.textContent = t;
      ul.appendChild(li);
    });
    body.appendChild(ul);
    openModal(blogModal, triggerEl, 'article', key);
  }

  if (blogModal) {
    bindCardActivation('[data-open-article]', (el) => showArticleByKey(el.dataset.openArticle, el));
    const copyBtn = blogModal.querySelector('[data-copy-link]');
    if (copyBtn) copyBtn.addEventListener('click', () => copyCurrentLink('Article'));
    const initialArticle = new URLSearchParams(window.location.search).get('article');
    if (initialArticle && ARTICLES[initialArticle]) setTimeout(() => showArticleByKey(initialArticle, null), 120);
  }

  const toggleBtns = document.querySelectorAll('[data-billing-mode]');
  if (toggleBtns.length) {
    toggleBtns.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.classList.contains('is-active')));
      btn.addEventListener('click', () => {
        const mode = btn.dataset.billingMode;
        toggleBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        document.querySelectorAll('[data-price-project]').forEach((el) => {
          const val = mode === 'retainer' ? el.dataset.priceRetainer : el.dataset.priceProject;
          const unit = mode === 'retainer' ? ' / month' : ' / project';
          el.textContent = val;
          const span = document.createElement('span');
          span.textContent = unit;
          el.appendChild(span);
        });
        document.querySelectorAll('[data-plan-note]').forEach((el) => {
          el.textContent = mode === 'retainer' ? el.dataset.noteRetainer : el.dataset.noteProject;
        });
      });
    });
  }

  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      let valid = true;
      let firstInvalid = null;
      const setError = (id, msg) => {
        const errEl = document.getElementById(`err-${id}`);
        const inputEl = contactForm.querySelector(`#${id}`);
        if (errEl) errEl.textContent = msg;
        if (inputEl) inputEl.setAttribute('aria-invalid', String(Boolean(msg)));
        if (msg) {
          valid = false;
          if (!firstInvalid && inputEl) firstInvalid = inputEl;
        }
      };
      const name = contactForm.querySelector('#name').value.trim();
      const email = contactForm.querySelector('#email').value.trim();
      const phoneInput = contactForm.querySelector('#phone');
      const phoneDigits = phoneInput ? phoneInput.value.replace(/\D/g, '') : '';
      const message = contactForm.querySelector('#message').value.trim();
      setError('name', name.length < 2 ? 'Please enter your name.' : '');
      setError('email', !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Please enter a valid email address.' : '');
      if (phoneInput) {
        setError('phone', phoneDigits.length < 7 ? 'Please enter a valid mobile number.' : '');
      }
      setError('message', message.length < 10 ? 'Please share brief project details or links (10+ characters).' : '');
      if (!valid) { if (firstInvalid) firstInvalid.focus(); return; }
      const refId = `ECM-${Math.floor(100000 + Math.random() * 900000)}`;
      const successBox = document.getElementById('contact-success');
      if (successBox) {
        const refSpan = successBox.querySelector('#contact-ref');
        if (refSpan) refSpan.textContent = refId;
        successBox.classList.add('is-visible');
        successBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      if (window.ECM_toast) window.ECM_toast(`Project brief received · ${refId}`);
      contactForm.reset();
    });
  }

  /* Play Instagram Reels or MP4 Videos Directly Inside the Site (lazy on click!) */
  const reelCards = document.querySelectorAll('.ig-reel-card');
  const stopOtherReels = (currentCard) => {
    reelCards.forEach((other) => {
      if (other === currentCard) return;
      const vid = other.querySelector('video');
      if (vid && !vid.paused) vid.pause();
    });
  };

  reelCards.forEach((card) => {
    const playBtn = card.querySelector('.ig-reel-card__play');
    const inlineLink = card.querySelector('.ig-reel-card__link');
    const media = card.querySelector('.ig-reel-card__media');
    const videoSrc = (card.dataset.videoSrc || '').trim();
    const rawUrl = (card.dataset.igUrl || '').trim();
    if (!media) return;

    const triggerInlinePlay = (e) => {
      if (card.classList.contains('is-playing')) return;

      // Option 1: Direct MP4 / WebM video file (plays natively right inside the site!)
      if (videoSrc) {
        e.preventDefault();
        stopOtherReels(card);
        const video = document.createElement('video');
        video.className = 'ig-reel-card__video';
        video.src = videoSrc;
        video.controls = true;
        video.playsInline = true;
        video.autoplay = true;
        video.loop = true;
        video.setAttribute('aria-label', playBtn ? playBtn.getAttribute('aria-label') || 'Video player' : 'Video player');
        media.innerHTML = '';
        media.appendChild(video);
        card.classList.add('is-playing');
        video.play().catch(() => {});
        return;
      }

      // Option 2: Real Instagram Reel URL (official embed iframe inside the card!)
      if (rawUrl && !rawUrl.includes('REPLACE_REEL_')) {
        const match = rawUrl.match(/instagram\.com\/(?:reel|p|tv)\/([A-Za-z0-9_-]+)/i);
        if (match && match[1]) {
          e.preventDefault();
          stopOtherReels(card);
          const iframe = document.createElement('iframe');
          iframe.className = 'ig-reel-card__iframe';
          iframe.src = `https://www.instagram.com/reel/${match[1]}/embed/`;
          iframe.title = playBtn ? playBtn.getAttribute('aria-label') || 'Instagram Reel' : 'Instagram Reel';
          iframe.allow = 'autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share';
          iframe.allowFullscreen = true;
          iframe.loading = 'lazy';
          media.innerHTML = '';
          media.appendChild(iframe);
          card.classList.add('is-playing');
          return;
        }
      }

      // Helpful reminder while placeholder link is still set
      e.preventDefault();
      if (window.ECM_toast) {
        window.ECM_toast('Add your MP4 (data-video-src) or Instagram Reel link (data-ig-url) in projects.html');
      }
    };

    if (playBtn) playBtn.addEventListener('click', triggerInlinePlay);
    if (inlineLink && inlineLink.hasAttribute('data-inline-play')) {
      inlineLink.addEventListener('click', triggerInlinePlay);
    }
  });
})();
