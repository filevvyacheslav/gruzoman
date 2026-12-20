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

  function revealText(el) {
    if (!el) return;
    el.classList.add('is-revealed');
  }

  /**
   * SEO-friendly CSS clip-path reveal for all section headings and subheadings.
   * Keeps original HTML text intact (no DOM span splitting) and triggers on scroll.
   */
  function initTextRevealAnimations() {
    const heroManaged = new Set([
      heroTitle,
      heroDesc,
      heroBtnCatalog ? heroBtnCatalog.querySelector('.hero-btn__text') : null,
      heroBtnCheck ? heroBtnCheck.querySelector('.hero-btn__text') : null,
    ]);

    const targets = Array.from(document.querySelectorAll('.text-reveal')).filter(
      (el) => !heroManaged.has(el)
    );

    if (targets.length === 0) return;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      for (const el of targets) {
        revealText(el);
      }
      return;
    }

    const groups = new Map();
    for (const el of targets) {
      const trigger = el.parentElement || el;
      if (!groups.has(trigger)) groups.set(trigger, []);
      groups.get(trigger).push(el);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const list = groups.get(entry.target) || [];
            for (const el of list) {
              revealText(el);
            }
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.05, rootMargin: '0px 0px -20px 0px' }
    );

    for (const trigger of groups.keys()) {
      observer.observe(trigger);
    }
  }

  /**
   * Shared smooth sequential bottom-up reveal for card grids (Brands & Categories).
   * Uses threshold 0.01 so tall multi-row grids on tablet/mobile never stay hidden.
   */
  function initStaggeredCardsAnimation() {
    const grids = Array.from(document.querySelectorAll('.brands-grid, .categories-grid, .news-grid'));
    if (grids.length === 0) return;

    for (const grid of grids) {
      const cards = Array.from(grid.querySelectorAll('.brand-card, .category-card, .news-card'));
      if (cards.length === 0) continue;

      const stepMs = grid.classList.contains('categories-grid') ? 65 : 85;
      cards.forEach((card, idx) => {
        card.style.setProperty('--card-idx', String(idx));
      });

      const showCards = () => {
        cards.forEach((card, idx) => {
          card.classList.add('is-card-visible');
          setTimeout(() => {
            card.classList.add('is-card-ready');
          }, 660 + idx * stepMs);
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
              setTimeout(showCards, 160);
              observer.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.01, rootMargin: '0px 0px -20px 0px' }
      );

      observer.observe(grid);
    }
  }

  /**
   * Trigger inline SVG icon animations once when the Benefits section enters viewport,
   * and replay a card's icon animation whenever the user hovers over that card.
   */
  function initBenefitsIconAnimations() {
    const section = document.getElementById('benefitsSection');
    if (!section) return;

    const cards = Array.from(section.querySelectorAll('.benefit-card'));
    if (cards.length === 0) return;

    const activateAll = () => {
      section.classList.add('is-icons-visible');
      cards.forEach((card) => card.classList.add('is-icon-animated'));
    };

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      activateAll();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            activateAll();
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(section);

    // Replay individual card icon animation on hover
    cards.forEach((card) => {
      card.addEventListener('mouseenter', () => {
        if (!section.classList.contains('is-icons-visible')) return;
        card.classList.remove('is-icon-animated');
        card.classList.add('is-replaying');
        // Force reflow so CSS @keyframes restart cleanly from initial state
        void card.offsetWidth;
        card.classList.add('is-icon-animated');
      });
    });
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

  function initPopularProducts() {
    const section = document.getElementById('popularSection');
    if (!section) return;

    section.querySelectorAll('.product-card__fav').forEach((btn) => {
      btn.addEventListener('click', () => {
        const isActive = btn.classList.toggle('is-active');
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });
    });

    function copyTextFallback(text) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch (_) {}
      document.body.removeChild(ta);
    }

    section.querySelectorAll('.product-card__sku').forEach((btn) => {
      let timerId = null;
      btn.addEventListener('click', () => {
        const sku = btn.getAttribute('data-sku') || btn.textContent.trim();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(sku).catch(() => copyTextFallback(sku));
        } else {
          copyTextFallback(sku);
        }
        btn.classList.add('is-copied');
        if (timerId) clearTimeout(timerId);
        timerId = setTimeout(() => {
          btn.classList.remove('is-copied');
          timerId = null;
        }, 1500);
      });
    });
  }

  function clamp01(v) {
    return Math.min(1, Math.max(0, v));
  }

  function rangeProgress(p, start, end) {
    if (end <= start) return p >= end ? 1 : 0;
    return clamp01((p - start) / (end - start));
  }

  /**
   * Section 6 ("КАК ЗАКАЗАТЬ ЗАПЧАСТИ"):
   * Scroll-scrubbed choreography (scrolling down advances steps 0 -> 1,
   * scrolling up reverses smoothly 1 -> 0) with subtle lerp damping so
   * stepped mouse wheels glide effortlessly.
   */
  function initOrderProcessAnimation() {
    const section = document.getElementById('orderSection');
    const sticky = document.getElementById('orderSticky');
    const viewport = document.getElementById('orderTrackViewport');
    const canvas = document.getElementById('orderTrackCanvas');
    const actionBtn = document.getElementById('orderActionBtn');
    const roadBg = document.getElementById('orderRoadBg');
    const forklift = document.getElementById('orderForklift');
    const pallet = document.getElementById('orderPallet');
    const truck = document.getElementById('orderTruck');
    const truckOpenImg = truck ? truck.querySelector('.order-truck__img--open') : null;
    const truckClosedImg = truck ? truck.querySelector('.order-truck__img--closed') : null;
    const phone = document.getElementById('orderPhone');
    const phoneLines = phone ? Array.from(phone.querySelectorAll('.order-phone__line')) : [];
    const check = document.getElementById('orderCheck');
    const checkMark = check ? check.querySelector('.order-check__mark') : null;

    if (
      !section ||
      !sticky ||
      !viewport ||
      !canvas ||
      !forklift ||
      !pallet ||
      !truck ||
      !phone ||
      !check
    ) {
      return;
    }

    const cards = Array.from(section.querySelectorAll('.order-step-card'));
    if (cards.length < 4) return;

    let userInteractedWithTrack = false;
    let touchStartX = 0;
    let touchStartY = 0;
    viewport.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches && e.touches.length > 0) {
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
        }
      },
      { passive: true }
    );
    viewport.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches && e.touches.length > 0) {
          const dx = Math.abs(e.touches[0].clientX - touchStartX);
          const dy = Math.abs(e.touches[0].clientY - touchStartY);
          if (dx > 14 && dx > dy * 1.2) {
            userInteractedWithTrack = true;
          }
        }
      },
      { passive: true }
    );
    viewport.addEventListener(
      'wheel',
      (e) => {
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 6) {
          userInteractedWithTrack = true;
        }
      },
      { passive: true }
    );

    function setActorX(el, x) {
      el.style.transform = `translate3d(${x.toFixed(1)}px, -50%, 0)`;
    }

    function getMetrics() {
      const isDesktop = window.innerWidth >= 1025;
      const centers = cards.map((card) => card.offsetLeft + card.offsetWidth / 2);
      const palletW = pallet.offsetWidth || 72;
      const forkliftW = forklift.offsetWidth || 136;
      const truckW = truck.offsetWidth || 320;
      const phoneW = phone.offsetWidth || 54;
      const checkW = check.offsetWidth || 72;

      const truckCenterOffset = truckW * 0.54;
      const truckXAt = (cx) => cx - truckCenterOffset;

      const palletStartX = centers[0] - palletW / 2;
      const forkliftPickupX = palletStartX - forkliftW * 0.66;
      const truckStartX = truckXAt(centers[1]);
      const palletLoadX = truckStartX + truckW * 0.14;
      const forkliftLoadX = palletLoadX - forkliftW * 0.66;

      let forkliftHideX = -forkliftW - 72;
      if (isDesktop && actionBtn) {
        const canvasRect = canvas.getBoundingClientRect();
        const btnRect = actionBtn.getBoundingClientRect();
        const btnLeftRel = btnRect.left - canvasRect.left;
        const btnRightRel = btnRect.right - canvasRect.left;
        const btnMidRel = (btnLeftRel + btnRightRel) / 2;

        if (roadBg) {
          roadBg.style.left = `${Math.round(btnMidRel)}px`;
        }

        const idealHide = btnRightRel - forkliftW - 18;
        forkliftHideX = Math.max(btnLeftRel + 12, Math.min(idealHide, btnMidRel - forkliftW * 0.35));
      } else if (roadBg) {
        roadBg.style.left = '';
      }

      const canvasRight = Math.max(canvas.offsetWidth, window.innerWidth);
      const truckExitX = canvasRight + 160;

      return {
        isDesktop,
        centers,
        palletW,
        forkliftW,
        truckW,
        phoneW,
        checkW,
        palletStartX,
        forkliftHideX,
        forkliftPickupX,
        palletLoadX,
        forkliftLoadX,
        truckStartX,
        truckStep3X: truckXAt(centers[2]),
        truckStep4X: truckXAt(centers[3]),
        truckExitX,
      };
    }

    let metrics = getMetrics();
    let targetP = 0;
    let currentP = 0;
    let rafId = null;

    function renderProgress(p) {
      const m = metrics;

      // 1) Forklift X:
      // 0.00..0.14: emerge from button -> pickup at Step 01
      // 0.14..0.30: push pallet into open truck at Step 02
      // 0.30..0.43: reverse back behind button
      let fx = m.forkliftHideX;
      if (p <= 0.14) {
        const t = easeOutCubic(rangeProgress(p, 0.0, 0.14));
        fx = m.forkliftHideX + (m.forkliftPickupX - m.forkliftHideX) * t;
      } else if (p <= 0.3) {
        const t = easeInOutQuad(rangeProgress(p, 0.14, 0.3));
        fx = m.forkliftPickupX + (m.forkliftLoadX - m.forkliftPickupX) * t;
      } else if (p <= 0.43) {
        const t = easeInOutQuad(rangeProgress(p, 0.3, 0.43));
        fx = m.forkliftLoadX + (m.forkliftHideX - m.forkliftLoadX) * t;
      }
      setActorX(forklift, fx);

      // 2) Pallet X & Opacity:
      // 0.00..0.14: resting under Step 01
      // 0.14..0.30: carried into truck, fades out inside trailer during 0.24..0.30
      let px = m.palletStartX;
      let pOp = 1;
      if (p > 0.14 && p <= 0.3) {
        const t = easeInOutQuad(rangeProgress(p, 0.14, 0.3));
        px = m.palletStartX + (m.palletLoadX - m.palletStartX) * t;
        pOp = 1 - rangeProgress(p, 0.24, 0.3);
      } else if (p > 0.3) {
        px = m.palletLoadX;
        pOp = 0;
      }
      setActorX(pallet, px);
      pallet.style.opacity = pOp.toFixed(3);

      // 3) Truck rear doors (0.43..0.48) & Truck X:
      // 0.00..0.48: parked under Step 02
      // 0.48..0.58: drive Step 02 -> Step 03
      // 0.58..0.73: parked under Step 03 (Phone)
      // 0.73..0.81: drive Step 03 -> Step 04
      // 0.81..0.91: parked under Step 04 (Checkmark)
      // 0.91..1.00: drive off right edge
      const closeT = rangeProgress(p, 0.43, 0.48);
      if (truckOpenImg) truckOpenImg.style.opacity = (1 - closeT).toFixed(3);
      if (truckClosedImg) truckClosedImg.style.opacity = closeT.toFixed(3);

      let tx = m.truckStartX;
      if (p <= 0.48) {
        tx = m.truckStartX;
      } else if (p <= 0.58) {
        const t = easeInOutQuad(rangeProgress(p, 0.48, 0.58));
        tx = m.truckStartX + (m.truckStep3X - m.truckStartX) * t;
      } else if (p <= 0.73) {
        tx = m.truckStep3X;
      } else if (p <= 0.81) {
        const t = easeInOutQuad(rangeProgress(p, 0.73, 0.81));
        tx = m.truckStep3X + (m.truckStep4X - m.truckStep3X) * t;
      } else if (p <= 0.91) {
        tx = m.truckStep4X;
      } else {
        const t = rangeProgress(p, 0.91, 1.0);
        const e = t * t;
        tx = m.truckStep4X + (m.truckExitX - m.truckStep4X) * e;
      }
      setActorX(truck, tx);

      // 4) Step 03 Inline Phone SVG (0.58..0.73) + sequential 8 form lines (0.61..0.70)
      phone.style.left = `${Math.round(m.centers[2] - m.phoneW / 2)}px`;
      let phoneOp = 0;
      let phoneScale = 0.72;
      if (p >= 0.58 && p <= 0.73) {
        if (p < 0.61) {
          const t = easeOutCubic(rangeProgress(p, 0.58, 0.61));
          phoneOp = t;
          phoneScale = 0.72 + 0.28 * t;
        } else if (p <= 0.7) {
          phoneOp = 1;
          phoneScale = 1;
        } else {
          const t = rangeProgress(p, 0.7, 0.73);
          phoneOp = 1 - t;
          phoneScale = 1 - 0.16 * t;
        }
      }
      phone.style.opacity = phoneOp.toFixed(3);
      phone.style.transform = `translate3d(0, -50%, 0) scale(${phoneScale.toFixed(3)})`;

      const lineCount = phoneLines.length;
      for (let i = 0; i < lineCount; i++) {
        const lineStart = 0.61 + (i / lineCount) * 0.075;
        const lineEnd = lineStart + 0.016;
        const lt = easeOutCubic(rangeProgress(p, lineStart, lineEnd));
        phoneLines[i].style.transform = `scaleX(${lt.toFixed(3)})`;
        phoneLines[i].style.opacity = lt > 0.01 ? '1' : '0';
      }

      // 5) Step 04 Inline Green Checkmark Badge SVG (0.81..0.91)
      check.style.left = `${Math.round(m.centers[3] - m.checkW / 2)}px`;
      let checkOp = 0;
      let checkScale = 0.6;
      if (p >= 0.81 && p <= 0.91) {
        if (p < 0.835) {
          const t = easeOutCubic(rangeProgress(p, 0.81, 0.835));
          checkOp = t;
          checkScale = 0.6 + 0.46 * t;
        } else if (p < 0.85) {
          const t = rangeProgress(p, 0.835, 0.85);
          checkOp = 1;
          checkScale = 1.06 - 0.06 * t;
        } else if (p <= 0.885) {
          checkOp = 1;
          checkScale = 1;
        } else {
          const t = rangeProgress(p, 0.885, 0.91);
          checkOp = 1 - t;
          checkScale = 1 - 0.18 * t;
        }
      }
      check.style.opacity = checkOp.toFixed(3);
      check.style.transform = `translate3d(0, -50%, 0) scale(${checkScale.toFixed(3)})`;

      if (checkMark) {
        const drawT = easeOutCubic(rangeProgress(p, 0.83, 0.87));
        checkMark.style.strokeDashoffset = (48 * (1 - drawT)).toFixed(2);
      }

      // 6) On Tablet & Mobile, gently scrub horizontal strip along with active vehicle
      if (!m.isDesktop && !userInteractedWithTrack) {
        const maxScroll = viewport.scrollWidth - viewport.clientWidth;
        if (maxScroll > 0) {
          let focusX = m.centers[0];
          if (p <= 0.14) {
            focusX = m.centers[0];
          } else if (p <= 0.48) {
            const t = rangeProgress(p, 0.14, 0.3);
            focusX = m.centers[0] + (m.centers[1] - m.centers[0]) * t;
          } else if (p <= 0.73) {
            const t = rangeProgress(p, 0.48, 0.58);
            focusX = m.centers[1] + (m.centers[2] - m.centers[1]) * t;
          } else {
            const t = rangeProgress(p, 0.73, 0.81);
            focusX = m.centers[2] + (m.centers[3] - m.centers[2]) * t;
          }
          const padLeft = parseFloat(getComputedStyle(canvas).paddingLeft) || 0;
          const desired = Math.max(0, Math.min(maxScroll, focusX + padLeft - viewport.clientWidth / 2));
          viewport.scrollLeft = desired;
        }
      }
    }

    function computeTargetProgress() {
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight;
      const startY = vh * 0.48;
      const endY = -rect.height * 0.28;
      return clamp01((startY - rect.top) / Math.max(1, startY - endY));
    }

    function tick() {
      const diff = targetP - currentP;
      if (Math.abs(diff) < 0.0008) {
        currentP = targetP;
        renderProgress(currentP);
        rafId = null;
        return;
      }
      currentP += diff * 0.18;
      renderProgress(currentP);
      rafId = requestAnimationFrame(tick);
    }

    function onScroll() {
      targetP = computeTargetProgress();
      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    }

    // Initial static pose
    renderProgress(0);

    if (prefersReducedMotion) {
      return;
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => {
      metrics = getMetrics();
      targetP = computeTargetProgress();
      currentP = targetP;
      renderProgress(currentP);
    });

    // Sync immediately in case page loads already scrolled down
    targetP = computeTargetProgress();
    currentP = targetP;
    renderProgress(currentP);
  }

  /**
   * Section 7 ("ЗАПЧАСТИ ДЛЯ ВАШЕГО АВТОПАРКА"):
   * Scroll-scrubbed 3-vehicle echelon exit:
   * scrolling down smoothly reverses Van (front) -> Bus (middle) -> Truck (back)
   * off the left edge; scrolling up drives them back forward in reverse order.
   */
  function initFleetScrollAnimation() {
    const section = document.getElementById('fleetSection');
    const sticky = document.getElementById('fleetSticky');
    const van = document.getElementById('fleetVan');
    const bus = document.getElementById('fleetBus');
    const truck = document.getElementById('fleetTruck');

    if (!section || !sticky || !van || !bus || !truck) return;

    if (prefersReducedMotion) return;

    let exitDist = { van: 900, bus: 1300, truck: 1600 };

    function measureExitDistances() {
      // Measure each vehicle's resting right edge relative to sticky container left edge
      const stickyLeft = sticky.getBoundingClientRect().left;
      const measureOne = (el) => {
        const prev = el.style.transform;
        el.style.transform = 'translate3d(0, 0, 0)';
        const r = el.getBoundingClientRect();
        el.style.transform = prev;
        return Math.max(300, r.right - stickyLeft + 48);
      };
      exitDist = {
        van: measureOne(van),
        bus: measureOne(bus),
        truck: measureOne(truck),
      };
    }

    let targetP = 0;
    let currentP = 0;
    let rafId = null;

    function renderFleet(p) {
      // Sequential with subtle overlap: Van (0.00..0.36) -> Bus (0.30..0.68) -> Truck (0.62..1.00)
      const vanT = easeInOutQuad(rangeProgress(p, 0.0, 0.36));
      const busT = easeInOutQuad(rangeProgress(p, 0.3, 0.68));
      const truckT = easeInOutQuad(rangeProgress(p, 0.62, 1.0));

      van.style.transform = `translate3d(${(-exitDist.van * vanT).toFixed(1)}px, 0, 0)`;
      bus.style.transform = `translate3d(${(-exitDist.bus * busT).toFixed(1)}px, 0, 0)`;
      truck.style.transform = `translate3d(${(-exitDist.truck * truckT).toFixed(1)}px, 0, 0)`;
    }

    function computeTargetProgress() {
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight;
      const startY = vh * 0.48;
      const endY = -rect.height * 0.35;
      return clamp01((startY - rect.top) / Math.max(1, startY - endY));
    }

    function tick() {
      const diff = targetP - currentP;
      if (Math.abs(diff) < 0.0008) {
        currentP = targetP;
        renderFleet(currentP);
        rafId = null;
        return;
      }
      currentP += diff * 0.16;
      renderFleet(currentP);
      rafId = requestAnimationFrame(tick);
    }

    function onScroll() {
      targetP = computeTargetProgress();
      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    }

    measureExitDistances();
    targetP = computeTargetProgress();
    currentP = targetP;
    renderFleet(currentP);

    // Re-measure once lazy vehicle images finish decoding
    [van, bus, truck].forEach((img) => {
      if (!img.complete) {
        img.addEventListener(
          'load',
          () => {
            measureExitDistances();
            renderFleet(currentP);
          },
          { once: true }
        );
      }
    });

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => {
      measureExitDistances();
      targetP = computeTargetProgress();
      currentP = targetP;
      renderFleet(currentP);
    });
  }

  /**
   * Section 8 ("ПОЛУЧАЙТЕ ЗАКАЗЫ УДОБНЫМ СПОСОБОМ"):
   * 1) Looped truck animation along Russia map quadratic Bezier curve:
   *    scales up from Dot 1 -> cruises along dashed line -> scales down into Dot 2.
   * 2) Inline SVG icon reveal & hover replay on the 2 delivery info cards.
   */
  function initDeliveryMapAnimation() {
    const section = document.getElementById('deliverySection');
    const truck = document.getElementById('deliveryMapTruck');
    if (!section || !truck) return;

    // Animate inline SVG icons on the 2 delivery cards (scroll-in + hover replay)
    const infoCards = Array.from(section.querySelectorAll('.delivery-info-card'));
    const activateIcons = () => {
      infoCards.forEach((c) => c.classList.add('is-icon-animated'));
    };

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      activateIcons();
    } else {
      const iconObs = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              activateIcons();
              iconObs.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.2 }
      );
      iconObs.observe(section);

      infoCards.forEach((card) => {
        card.addEventListener('mouseenter', () => {
          card.classList.remove('is-icon-animated');
          card.classList.add('is-replaying');
          void card.offsetWidth;
          card.classList.add('is-icon-animated');
        });
      });
    }

    // Quadratic Bezier in 805x502 coordinate space: P0(140,315) -> P1(305,317) -> P2(449,245)
    const W = 805;
    const H = 502;
    const p0 = { x: 140, y: 315 };
    const p1 = { x: 305, y: 317 };
    const p2 = { x: 449, y: 245 };

    function evalBezier(u) {
      const inv = 1 - u;
      const x = inv * inv * p0.x + 2 * inv * u * p1.x + u * u * p2.x;
      const y = inv * inv * p0.y + 2 * inv * u * p1.y + u * u * p2.y;
      const dx = 2 * inv * (p1.x - p0.x) + 2 * u * (p2.x - p1.x);
      const dy = 2 * inv * (p1.y - p0.y) + 2 * u * (p2.y - p1.y);
      const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
      return { xPct: (x / W) * 100, yPct: (y / H) * 100, angleDeg };
    }

    function placeTruck(u, scale, opacity) {
      const pt = evalBezier(u);
      // Group 8.png has a slight built-in upward tilt (~-5.5deg); offset so wheels align cleanly with curve
      const rot = pt.angleDeg + 5.5;
      truck.style.left = `${pt.xPct.toFixed(2)}%`;
      truck.style.top = `${pt.yPct.toFixed(2)}%`;
      truck.style.transform = `translate(-50%, -82%) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      truck.style.opacity = opacity.toFixed(3);
    }

    if (prefersReducedMotion) {
      placeTruck(0.36, 1, 1);
      return;
    }

    const cycleMs = 5200;
    let rafId = null;
    let startTime = null;

    function frame(now) {
      if (startTime === null) startTime = now;
      const cycleT = ((now - startTime) % cycleMs) / cycleMs;

      // Active travel during 0.00..0.92; brief pause 0.92..1.00 before looping
      if (cycleT >= 0.92) {
        placeTruck(1, 0, 0);
      } else {
        const moveT = cycleT / 0.92;
        // Steady travel along the curve so scaling happens smoothly while moving
        const u = moveT;

        // Scale up while driving (0..0.30), full size (0.30..0.70), scale down while driving (0.70..1.0)
        let scale = 1;
        let op = 1;
        if (moveT < 0.3) {
          const s = easeOutCubic(moveT / 0.3);
          scale = s;
          op = Math.min(1, s * 1.5);
        } else if (moveT > 0.7) {
          const s = easeOutCubic((1 - moveT) / 0.3);
          scale = s;
          op = Math.min(1, s * 1.5);
        }
        placeTruck(u, scale, op);
      }

      rafId = requestAnimationFrame(frame);
    }

    function startLoop() {
      if (rafId !== null) return;
      startTime = null;
      rafId = requestAnimationFrame(frame);
    }

    function stopLoop() {
      if (rafId === null) return;
      cancelAnimationFrame(rafId);
      rafId = null;
    }

    if ('IntersectionObserver' in window) {
      const visObs = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              startLoop();
            } else {
              stopLoop();
            }
          }
        },
        { threshold: 0.05 }
      );
      visObs.observe(section);
    } else {
      startLoop();
    }
  }

  /**
   * Section 10 ("НЕ НАШЛИ НУЖНУЮ ЗАПЧАСТЬ?"):
   * Fast looped crossfade of 6 different engines (850ms interval)
   * to showcase catalog breadth without distracting from the CTA button.
   */
  function initCtaEngineShowcase() {
    const section = document.getElementById('ctaSection');
    const engines = Array.from(document.querySelectorAll('#ctaEngines .cta-engine'));
    if (!section || engines.length < 2) return;

    if (prefersReducedMotion) return;

    let currentIdx = 0;
    let timerId = null;

    function nextEngine() {
      engines[currentIdx].classList.remove('is-active');
      currentIdx = (currentIdx + 1) % engines.length;
      engines[currentIdx].classList.add('is-active');
    }

    function startCycle() {
      if (timerId !== null) return;
      timerId = setInterval(nextEngine, 420);
    }

    function stopCycle() {
      if (timerId === null) return;
      clearInterval(timerId);
      timerId = null;
    }

    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              startCycle();
            } else {
              stopCycle();
            }
          }
        },
        { threshold: 0.05 }
      );
      obs.observe(section);
    } else {
      startCycle();
    }
  }

  function runChoreography() {
    initTextRevealAnimations();
    initStaggeredCardsAnimation();
    initBenefitsIconAnimations();
    initPopularProducts();
    initOrderProcessAnimation();
    initFleetScrollAnimation();
    initDeliveryMapAnimation();
    initCtaEngineShowcase();

    const btnCatText = heroBtnCatalog.querySelector('.hero-btn__text');
    const btnChkText = heroBtnCheck.querySelector('.hero-btn__text');

    if (prefersReducedMotion) {
      revealText(heroTitle);
      revealText(heroDesc);
      heroBtnCatalog.classList.add('is-bg-visible');
      heroBtnCheck.classList.add('is-bg-visible');
      revealText(btnCatText);
      revealText(btnChkText);
      heroConcrete.classList.add('is-visible');
      heroLogo2.classList.add('is-hidden');
      heroTruck.style.display = 'none';
      for (const p of heroParts) p.classList.add('is-revealed');
      openCookieBanner();
      return;
    }

    // 1. Start H1 and Description CSS clip-path wipe left-to-right across all rows
    requestAnimationFrame(() => {
      revealText(heroTitle);
      setTimeout(() => revealText(heroDesc), 120);
    });

    // 2. Buttons simultaneously wipe background left-to-right, then reveal text
    setTimeout(() => {
      heroBtnCatalog.classList.add('is-bg-visible');
      heroBtnCheck.classList.add('is-bg-visible');

      setTimeout(() => {
        revealText(btnCatText);
        revealText(btnChkText);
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
