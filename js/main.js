(() => {
  'use strict';

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const heroTitle = document.getElementById('heroTitle');
  const heroDesc = document.getElementById('heroDesc');
  const heroBtnCatalog = document.getElementById('heroBtnCatalog');
  const heroBtnCheck = document.getElementById('heroBtnCheck');
  const heroConcrete = document.getElementById('heroConcrete');
  const heroLogo2 = document.getElementById('heroLogo2');
  const heroTruck = document.getElementById('heroTruck');
  const heroStage = document.getElementById('heroStage');
  const heroParts = Array.from(document.querySelectorAll('.hero-part'));

  const cookieBanner = document.getElementById('cookieBanner');
  const cookieShell = document.getElementById('cookieShell');
  const cookieCard = document.getElementById('cookieCard');
  const cookieInner = document.getElementById('cookieInner');
  const cookieTruck = document.getElementById('cookieTruck');
  const cookieAcceptBtn = document.getElementById('cookieAcceptBtn');

  const typingRegistry = [];

  /**
   * Wrap characters inside inline word spans so text-wrap: balance works natively,
   * then assign each character a delay proportional to its horizontal X offset.
   * All wrapped lines reveal left-to-right simultaneously regardless of row count.
   */
  function prepareHorizontalTyping(el, durationMs) {
    if (!el || el.dataset.typingPrepared === '1') return;
    el.dataset.typingPrepared = '1';

    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    const textNodes = [];
    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue && node.nodeValue.trim().length > 0) {
        textNodes.push(node);
      }
    }

    const charSpans = [];
    for (const tn of textNodes) {
      const normalized = tn.nodeValue.replace(/\s+/g, ' ');
      const parts = normalized.split(/( )/);
      const frag = document.createDocumentFragment();

      for (const part of parts) {
        if (part === '') continue;
        if (part === ' ') {
          frag.appendChild(document.createTextNode(' '));
        } else {
          const wordSpan = document.createElement('span');
          wordSpan.className = 't-word';
          for (const ch of part) {
            const chSpan = document.createElement('span');
            chSpan.className = 't-char';
            chSpan.textContent = ch;
            wordSpan.appendChild(chSpan);
            charSpans.push(chSpan);
          }
          frag.appendChild(wordSpan);
        }
      }
      tn.parentNode.replaceChild(frag, tn);
    }

    const entry = { el, charSpans, durationMs };
    typingRegistry.push(entry);
    updateTypingDelays(entry);
    el.classList.remove('typing-pending');
  }

  function updateTypingDelays(entry) {
    const box = entry.el.getBoundingClientRect();
    const minLeft = box.left;
    const spanWidth = Math.max(1, box.width - 14);

    for (const ch of entry.charSpans) {
      const r = ch.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, (r.left - minLeft) / spanWidth));
      ch.style.setProperty('--char-delay', `${Math.round(progress * entry.durationMs)}ms`);
    }
  }

  if (document.fonts && document.fonts.addEventListener) {
    document.fonts.addEventListener('loadingdone', () => {
      for (const entry of typingRegistry) {
        updateTypingDelays(entry);
      }
    });
  }

  function revealTyping(el) {
    if (!el) return;
    el.classList.add('is-typing');
  }

  /**
   * Apply the same left-to-right simultaneous multi-row heading animation
   * to all headings on the page (h1, h2, .h1, .h2) triggered on scroll/visibility.
   */
  function initSectionHeadingAnimations() {
    const seen = new Set();
    const headings = Array.from(document.querySelectorAll('h1, h2, .h1, .h2')).filter((el) => {
      if (el === heroTitle || seen.has(el)) return false;
      seen.add(el);
      return true;
    });

    if (headings.length === 0) return;

    if (prefersReducedMotion) {
      for (const h of headings) {
        h.classList.remove('typing-pending');
      }
      return;
    }

    for (const h of headings) {
      prepareHorizontalTyping(h, 950);
    }

    if (!('IntersectionObserver' in window)) {
      for (const h of headings) {
        revealTyping(h);
      }
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const target = entry.target;
            const reg = typingRegistry.find((r) => r.el === target);
            if (reg) updateTypingDelays(reg);
            revealTyping(target);
            observer.unobserve(target);
          }
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -30px 0px' }
    );

    for (const h of headings) {
      observer.observe(h);
    }
  }

  /**
   * Smooth sequential bottom-up reveal for brand cards in the Brands section.
   */
  function initBrandsCardsAnimation() {
    const grids = Array.from(document.querySelectorAll('.brands-grid'));
    if (grids.length === 0) return;

    for (const grid of grids) {
      const cards = Array.from(grid.querySelectorAll('.brand-card'));
      cards.forEach((card, idx) => {
        card.style.setProperty('--card-idx', String(idx));
      });

      const showCards = () => {
        cards.forEach((card, idx) => {
          card.classList.add('is-card-visible');
          setTimeout(() => {
            card.classList.add('is-card-ready');
          }, 660 + idx * 85);
        });
      };

      if (prefersReducedMotion || !('IntersectionObserver' in window)) {
        cards.forEach((card) => {
          card.classList.add('is-card-visible', 'is-card-ready');
        });
        continue;
      }

      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              setTimeout(showCards, 180);
              observer.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
      );

      observer.observe(grid);
    }
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeInOutQuad(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function animateValue(durationMs, onFrame, onDone) {
    let cancelled = false;
    const start = performance.now();
    function tick(now) {
      if (cancelled) return;
      const t = Math.min(1, (now - start) / durationMs);
      onFrame(t);
      if (t < 1) {
        requestAnimationFrame(tick);
      } else if (onDone) {
        onDone();
      }
    }
    requestAnimationFrame(tick);
    return () => {
      cancelled = true;
    };
  }

  function getTruckRestingTranslateX() {
    return -heroTruck.offsetWidth;
  }

  function updatePartsRevealAndLogo() {
    const stageRect = heroStage.getBoundingClientRect();
    const truckRect = heroTruck.getBoundingClientRect();
    const logoRect = heroLogo2.getBoundingClientRect();

    // Open container door hinge sits ~15.5% from left edge of truck.webp
    const doorX = truckRect.left + truckRect.width * 0.155;
    if (!heroLogo2.classList.contains('is-hidden') && truckRect.right >= logoRect.left + logoRect.width * 0.12) {
      heroLogo2.classList.add('is-hidden');
    }

    for (const part of heroParts) {
      if (getComputedStyle(part).display === 'none') continue;
      if (part.classList.contains('is-revealed')) continue;

      const pr = part.getBoundingClientRect();
      if (doorX >= pr.left) {
        part.classList.add('is-revealing');
        const revealedFraction = Math.min(1, Math.max(0, (doorX - pr.left) / Math.max(1, pr.width)));
        const rightInsetPct = Math.max(0, (1 - revealedFraction) * 100);
        part.style.clipPath = `inset(0 ${rightInsetPct.toFixed(2)}% 0 0)`;
        if (revealedFraction >= 0.995 || doorX >= stageRect.right) {
          part.classList.add('is-revealed');
          part.style.clipPath = '';
        }
      }
    }
  }

  /* ========================================================================
     Cookie Banner Mechanics (progress p in [0..1])
     p = 0.00 : hidden offscreen right
     p = 0.25 : compact pill + truck parked on right covering button
     p = 0.62 : pill expanded halfway, button open, text half covered
     p = 1.00 : full pill open, truck parked on left, text & button open
     ======================================================================== */
  let cookieProgress = 0;
  let cookieClosing = false;
  let cancelCookieAnim = null;

  function getCookieMetrics() {
    const vw = window.innerWidth;
    const isMobile = vw < 640;
    const isTablet = vw >= 640 && vw < 1200;
    const margin = isMobile ? 46 : 50;
    const maxFull = isMobile ? 420 : isTablet ? 680 : 914;
    const fullWidth = Math.min(maxFull, Math.max(250, vw - margin));
    const compactWidth = isMobile
      ? Math.min(fullWidth * 0.56, 178)
      : isTablet
      ? 200
      : 228;
    const truckOverhang = isMobile ? 26 : isTablet ? 52 : 72;
    return { fullWidth, compactWidth, truckOverhang };
  }

  function applyCookieState(p) {
    cookieProgress = p;
    const { fullWidth, compactWidth, truckOverhang } = getCookieMetrics();
    cookieInner.style.width = `${fullWidth}px`;

    const slidePhaseEnd = 0.25;
    if (p <= slidePhaseEnd) {
      const slideT = easeOutCubic(p / slidePhaseEnd);
      const tx = (1 - slideT) * (compactWidth + truckOverhang + 48);
      cookieShell.style.transform = `translate3d(${tx.toFixed(1)}px, 0, 0)`;
      cookieShell.style.opacity = `${Math.min(1, slideT * 1.4).toFixed(3)}`;
      cookieCard.style.width = `${compactWidth.toFixed(1)}px`;
      const restRight = compactWidth - cookieTruck.offsetWidth + 32;
      cookieTruck.style.left = `${Math.max(-truckOverhang, restRight).toFixed(1)}px`;
    } else {
      const expandT = easeInOutQuad((p - slidePhaseEnd) / (1 - slidePhaseEnd));
      const curWidth = compactWidth + (fullWidth - compactWidth) * expandT;
      cookieShell.style.transform = 'translate3d(0, 0, 0)';
      cookieShell.style.opacity = '1';
      cookieCard.style.width = `${curWidth.toFixed(1)}px`;

      const startLeft = Math.max(-truckOverhang, compactWidth - cookieTruck.offsetWidth + 32);
      const endLeft = -truckOverhang;
      const curTruckLeft = startLeft + (endLeft - startLeft) * expandT;
      cookieTruck.style.left = `${curTruckLeft.toFixed(1)}px`;
    }
  }

  function openCookieBanner() {
    if (!cookieBanner) return;
    cookieClosing = false;
    cookieBanner.classList.add('is-active');
    cookieBanner.setAttribute('aria-hidden', 'false');

    if (prefersReducedMotion) {
      applyCookieState(1);
      return;
    }

    if (cancelCookieAnim) cancelCookieAnim();
    applyCookieState(0);
    cancelCookieAnim = animateValue(1800, (t) => applyCookieState(t), () => {
      cancelCookieAnim = null;
      applyCookieState(1);
    });
  }

  function closeCookieBanner() {
    if (!cookieBanner || cookieClosing) return;
    cookieClosing = true;

    if (cancelCookieAnim) {
      cancelCookieAnim();
      cancelCookieAnim = null;
    }

    if (prefersReducedMotion) {
      cookieBanner.classList.remove('is-active');
      cookieBanner.setAttribute('aria-hidden', 'true');
      return;
    }

    const startP = cookieProgress;
    cancelCookieAnim = animateValue(1550, (t) => applyCookieState(startP * (1 - t)), () => {
      cancelCookieAnim = null;
      cookieClosing = false;
      cookieBanner.classList.remove('is-active');
      cookieBanner.setAttribute('aria-hidden', 'true');
    });
  }

  if (cookieAcceptBtn) {
    cookieAcceptBtn.addEventListener('click', closeCookieBanner);
  }

  window.addEventListener('resize', () => {
    if (cookieBanner && cookieBanner.classList.contains('is-active') && !cancelCookieAnim) {
      applyCookieState(cookieProgress);
    }
  });

  function runChoreography() {
    initSectionHeadingAnimations();
    initBrandsCardsAnimation();

    if (prefersReducedMotion) {
      heroTitle.classList.remove('typing-pending');
      heroDesc.classList.remove('typing-pending');
      heroBtnCatalog.classList.add('is-bg-visible');
      heroBtnCheck.classList.add('is-bg-visible');
      heroBtnCatalog.querySelector('.hero-btn__text').classList.remove('typing-pending');
      heroBtnCheck.querySelector('.hero-btn__text').classList.remove('typing-pending');
      heroConcrete.classList.add('is-visible');
      heroLogo2.classList.add('is-hidden');
      heroTruck.style.display = 'none';
      for (const p of heroParts) p.classList.add('is-revealed');
      openCookieBanner();
      return;
    }

    // 1. Prepare left-to-right simultaneous multi-row letter spans
    prepareHorizontalTyping(heroTitle, 1050);
    prepareHorizontalTyping(heroDesc, 1100);

    const btnCatText = heroBtnCatalog.querySelector('.hero-btn__text');
    const btnChkText = heroBtnCheck.querySelector('.hero-btn__text');
    prepareHorizontalTyping(btnCatText, 550);
    prepareHorizontalTyping(btnChkText, 550);

    // 2. Start H1 and Description typing simultaneously
    requestAnimationFrame(() => {
      revealTyping(heroTitle);
      setTimeout(() => revealTyping(heroDesc), 120);
    });

    // 3. Buttons simultaneously wipe background left-to-right, then reveal text
    setTimeout(() => {
      heroBtnCatalog.classList.add('is-bg-visible');
      heroBtnCheck.classList.add('is-bg-visible');

      setTimeout(() => {
        revealTyping(btnCatText);
        revealTyping(btnChkText);
      }, 620);
    }, 450);

    // 4. Concrete overpass rises from bottom
    setTimeout(() => {
      heroConcrete.classList.add('is-visible');
    }, 320);

    // 5. Truck drives in from left & Logo 2 slides in from right
    const restingX = getTruckRestingTranslateX();
    const startOffLeftX = restingX - window.innerWidth * 0.65;
    heroTruck.style.transform = `translate3d(${startOffLeftX}px, 0, 0)`;

    setTimeout(() => {
      heroTruck.classList.add('is-mounted');
      heroLogo2.classList.add('is-visible');

      animateValue(1300, (t) => {
        const e = easeOutCubic(t);
        const curX = startOffLeftX + (restingX - startOffLeftX) * e;
        heroTruck.style.transform = `translate3d(${curX}px, 0, 0)`;
      }, () => {
        heroTruck.style.transform = `translate3d(${restingX}px, 0, 0)`;

        // 6. Wait 1 second after truck stops before turning on headlights
        setTimeout(() => {
          heroTruck.classList.add('is-lights-on');

          // 7. Pause with headlights beaming, then drive off right revealing parts & hiding logo 2
          setTimeout(() => {
            const stageWidth = heroStage.clientWidth;
            const currentRect = heroTruck.getBoundingClientRect();
            const distanceToExit = stageWidth - currentRect.left + heroTruck.offsetWidth * 0.25 + 60;
            const exitTargetX = restingX + distanceToExit;

            animateValue(3000, (t) => {
              const e = easeInOutQuad(t);
              const curX = restingX + (exitTargetX - restingX) * e;
              heroTruck.style.transform = `translate3d(${curX}px, 0, 0)`;
              updatePartsRevealAndLogo();
            }, () => {
              heroLogo2.classList.add('is-hidden');
              for (const part of heroParts) {
                if (getComputedStyle(part).display !== 'none') {
                  part.classList.add('is-revealed');
                  part.style.clipPath = '';
                }
              }
              heroTruck.style.display = 'none';

              // 8. Show animated Cookie Banner after truck exits
              setTimeout(openCookieBanner, 280);
            });
          }, 850);
        }, 1000);
      });
    }, 800);
  }

  let started = false;
  function startOnce() {
    if (started) return;
    started = true;
    runChoreography();
  }

  document.addEventListener('DOMContentLoaded', () => {
    const fontWait = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.race([fontWait, new Promise((r) => setTimeout(r, 1200))]).then(startOnce);
  });
})();
