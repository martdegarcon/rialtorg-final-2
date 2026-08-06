(() => {
  const prefersReducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersReducedMotion = prefersReducedMotionQuery.matches;
  const menuButton = document.querySelector('.nav__toggle');
  const menu = document.querySelector('.nav__items');

  const closeMenu = () => {
    menu?.classList.remove('open');
    menu?.querySelectorAll('.nav__item.is-open').forEach((item) => item.classList.remove('is-open'));
    menuButton?.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('nav-open');
  };

  menuButton?.addEventListener('click', () => {
    if (!isMobileNav()) return;

    const isOpen = menu?.classList.toggle('open') ?? false;
    menuButton.setAttribute('aria-expanded', String(isOpen));
    document.body.classList.toggle('nav-open', isOpen);
    if (!isOpen) {
      menu?.querySelectorAll('.nav__item.is-open').forEach((item) => item.classList.remove('is-open'));
    }
  });

  const isMobileNav = () => window.matchMedia('(max-width: 1023px)').matches;

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMenu();
  });

  window.addEventListener('resize', () => {
    if (!isMobileNav()) closeMenu();
  }, { passive: true });

  document.querySelectorAll('.nav__item > .nav__link').forEach((link) => {
    link.addEventListener('click', (event) => {
      const item = link.closest('.nav__item');

      if (!item || !menu?.classList.contains('open') || !isMobileNav()) return;

      event.preventDefault();
      event.stopPropagation();

      const shouldOpen = !item.classList.contains('is-open');
      menu.querySelectorAll('.nav__item.is-open').forEach((opened) => {
        if (opened !== item) opened.classList.remove('is-open');
      });
      item.classList.toggle('is-open', shouldOpen);
    }, true);
  });

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const hash = link.getAttribute('href');

      if (!hash || hash === '#') {
        event.preventDefault();
        closeMenu();
        return;
      }

      const target = document.querySelector(hash);

      if (!target) return;

      event.preventDefault();
      closeMenu();
      target.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
      history.pushState(null, '', hash);
    });
  });

  document.querySelectorAll('.accordion article').forEach((item) => {
    const button = item.querySelector('button');
    const answer = item.querySelector('.accordion__answer');

    if (answer && !answer.querySelector('.accordion__answer-inner')) {
      const inner = document.createElement('div');
      inner.className = 'accordion__answer-inner';
      while (answer.firstChild) {
        inner.appendChild(answer.firstChild);
      }
      answer.appendChild(inner);
    }

    button?.setAttribute('aria-expanded', 'false');
    button?.addEventListener('click', () => {
      item.closest('.accordion')?.querySelectorAll('article.open').forEach((opened) => {
        if (opened === item) return;
        opened.classList.remove('open');
        opened.querySelector('button')?.setAttribute('aria-expanded', 'false');
      });

      const isOpen = item.classList.toggle('open');
      button.setAttribute('aria-expanded', String(isOpen));

      window.requestAnimationFrame(() => {
        window.ScrollTrigger?.refresh();
      });
    });
  });

  document.querySelectorAll('.request-form, .hero__form').forEach((form) => {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const button = event.currentTarget.querySelector('button[type="submit"], button:not([type])');
      const label = button?.querySelector('[data-roll-fill-label]');
      if (!label) return;

      const originalLabel = label.textContent;
      label.textContent = 'Заявка отправлена';
      setTimeout(() => {
        label.textContent = originalLabel;
        if (event.currentTarget.closest('.lead-modal')) {
          document.querySelector('#lead-modal')?.dispatchEvent(new CustomEvent('lead-modal:close'));
        }
      }, 2400);
    });
  });

  document.querySelectorAll('[data-hero-file]').forEach((input) => {
    const label = input.closest('label')?.querySelector('[data-hero-file-label]');
    if (!label) return;
    const defaultText = label.textContent;
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      label.textContent = file ? file.name : defaultText;
    });
  });

  const initLeadModal = () => {
    const modal = document.querySelector('#lead-modal');
    if (!modal) return;

    const open = () => {
      modal.hidden = false;
      document.body.classList.add('lead-modal-open');
      window.setTimeout(() => {
        modal.querySelector('input[name="name"], input')?.focus();
      }, 20);
    };

    const close = () => {
      modal.hidden = true;
      document.body.classList.remove('lead-modal-open');
    };

    modal.addEventListener('lead-modal:close', close);

    document.querySelectorAll('[data-lead-open]').forEach((trigger) => {
      trigger.addEventListener('click', (event) => {
        event.preventDefault();
        open();
      });
    });

    modal.querySelectorAll('[data-lead-close]').forEach((el) => {
      el.addEventListener('click', close);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !modal.hidden) close();
    });

    if (window.location.hash === '#lead-modal') {
      open();
    }
  };

  initLeadModal();

  const initCalculatorQuiz = () => {
    const root = document.querySelector('#calculator');
    if (!root) return;

    const steps = Array.from(root.querySelectorAll('[data-calc-step]'));
    const priceEl = root.querySelector('[data-calc-price]');
    const noteEl = root.querySelector('[data-calc-note]');
    const progressEl = root.querySelector('[data-calc-progress]');
    const stepIndexEl = root.querySelector('[data-calc-step-index]');
    const prevBtn = root.querySelector('[data-calc-prev]');
    const nextBtn = root.querySelector('[data-calc-next]');
    const finishBtn = root.querySelector('[data-calc-finish]');
    const mediaEl = root.querySelector('[data-calc-media]');

    /* База по объёму — от меньшего к большему */
    const scopeBase = {
      items: 320000,
      one: 380000,
      several: 720000,
      full: 1100000,
    };

    /* Объект только поднимает цену (≥ 1) */
    const objectRate = {
      kindergarten: 1,
      social: 1.08,
      school: 1.15,
      campus: 1.28,
    };

    /* Состав поставки только поднимает цену (≥ 1) */
    const packRate = {
      furniture: 1,
      equip: 1.22,
      turnkey: 1.4,
      docs: 1.52,
    };

    const mediaByScope = {
      one: 'assets/images/9b4e9d63f04aae80f91df27e6404b7b8bbda1512.png',
      several: 'assets/images/3c81018acd0c51dfd0be05d5588f8b1859d5c9c7.png',
      full: 'assets/images/turnkey.png',
      items: 'assets/images/45fef591586256c3174435922ff64f88886a1f43.png',
    };

    const mediaByObject = {
      kindergarten: 'assets/images/789c93dc3d9f7b0ab2b071963c11ca5751a5e36b.png',
      school: 'assets/images/9b4e9d63f04aae80f91df27e6404b7b8bbda1512.png',
      social: 'assets/images/wellness-zone-1.png',
      campus: 'assets/images/b055c3457b302522f96d80714689c112ca2af80c.png',
    };

    const mediaByPack = {
      furniture: 'assets/images/ba0db067d0d76aacc69e847d65b28faee42ab5c2.png',
      equip: 'assets/images/f9a4c21191c6ce317461f1132a8856eaeb16674c.png',
      turnkey: 'assets/images/turnkey.png',
      docs: 'assets/images/process-6-documents.png',
    };

    const notes = [
      'Стартовый ориентир по\u00A0объёму работ',
      'Уточняем тип объекта — сумма только растёт',
      'Финальный ориентир «от». Точная смета — после ТХ',
    ];
    let step = 0;
    let shownPrice = scopeBase.one;
    let currentMedia = '';

    const formatPrice = (value) => {
      const rounded = Math.round(value / 10000) * 10000;
      return `от\u00A0${rounded.toLocaleString('ru-RU')} ₽`;
    };

    const selected = (name) => root.querySelector(`input[name="${name}"]:checked`)?.value;

    const calcPrice = () => {
      const scope = selected('calc-scope') || 'one';
      let total = scopeBase[scope] || scopeBase.one;

      if (step >= 1) {
        const object = selected('calc-object') || 'kindergarten';
        total *= objectRate[object] || 1;
      }
      if (step >= 2) {
        const pack = selected('calc-pack') || 'furniture';
        total *= packRate[pack] || 1;
      }

      /* При движении вперёд цена не падает из‑за дефолтов */
      return Math.max(shownPrice, total);
    };

    const resolveMedia = () => {
      if (step >= 2) {
        return mediaByPack[selected('calc-pack') || 'furniture'] || mediaByPack.furniture;
      }
      if (step >= 1) {
        return mediaByObject[selected('calc-object') || 'kindergarten'] || mediaByObject.kindergarten;
      }
      return mediaByScope[selected('calc-scope') || 'one'] || mediaByScope.one;
    };

    const updateMedia = () => {
      if (!mediaEl) return;
      const next = resolveMedia();
      if (!next || next === currentMedia) return;
      currentMedia = next;
      mediaEl.style.backgroundImage = `url("${next}")`;
    };

    const updatePrice = () => {
      const price = calcPrice();
      shownPrice = price;
      if (priceEl) {
        priceEl.style.opacity = '0.45';
        window.setTimeout(() => {
          priceEl.textContent = formatPrice(price);
          priceEl.style.opacity = '1';
        }, 120);
      }
      if (noteEl) noteEl.textContent = notes[step] || notes[notes.length - 1];
      updateMedia();
    };

    const setNavVisible = (el, visible) => {
      if (!el) return;
      el.hidden = !visible;
      el.setAttribute('aria-hidden', visible ? 'false' : 'true');
      if (visible) {
        el.style.removeProperty('display');
      } else {
        el.style.display = 'none';
      }
    };

    const renderStep = () => {
      const isLast = step >= steps.length - 1;
      steps.forEach((fieldset, index) => {
        const active = index === step;
        fieldset.hidden = !active;
        fieldset.classList.toggle('is-active', active);
      });
      if (stepIndexEl) stepIndexEl.textContent = String(step + 1);
      if (progressEl) progressEl.style.width = `${((step + 1) / steps.length) * 100}%`;
      /* Шаги 1–2: только «Далее». Шаг 3: только «Получить точный расчёт» */
      setNavVisible(prevBtn, step > 0);
      setNavVisible(nextBtn, !isLast);
      setNavVisible(finishBtn, isLast);
      updatePrice();
      window.ScrollTrigger?.refresh();
    };

    prevBtn?.addEventListener('click', () => {
      step = Math.max(0, step - 1);
      /* При возврате назад пересчитываем без «пола» предыдущего шага */
      shownPrice = 0;
      renderStep();
    });

    nextBtn?.addEventListener('click', () => {
      step = Math.min(steps.length - 1, step + 1);
      renderStep();
    });

    root.querySelectorAll('input[type="radio"]').forEach((input) => {
      input.addEventListener('change', () => {
        /* Смена ответа на текущем шаге — честный пересчёт */
        shownPrice = 0;
        updatePrice();
      });
    });

    renderStep();
  };

  initCalculatorQuiz();

  const initDirectionsHover = () => {
    const root = document.querySelector('[data-directions-hover]');
    const media = root?.querySelector('[data-directions-media]');
    const layers = media ? Array.from(media.querySelectorAll('[data-directions-layer]')) : [];
    const links = root ? Array.from(root.querySelectorAll('[data-directions-image]')) : [];
    if (!root || !media || layers.length < 2 || !links.length) return;

    const defaultImage = links[0].dataset.directionsImage || 'assets/images/turnkey.png';
    let activeIndex = 0;
    let currentImage = defaultImage;

    const showImage = (src) => {
      if (!src || src === currentImage) return;
      const nextIndex = activeIndex === 0 ? 1 : 0;
      const nextLayer = layers[nextIndex];
      const currentLayer = layers[activeIndex];
      nextLayer.style.backgroundImage = `url("${src}")`;
      nextLayer.classList.add('is-active');
      currentLayer.classList.remove('is-active');
      activeIndex = nextIndex;
      currentImage = src;
    };

    links.forEach((link) => {
      const src = link.dataset.directionsImage;
      if (!src) return;
      const activate = () => showImage(src);
      link.addEventListener('mouseenter', activate);
      link.addEventListener('focus', activate);
    });

    root.addEventListener('mouseleave', () => showImage(defaultImage));
    root.addEventListener('focusout', (event) => {
      if (!root.contains(event.relatedTarget)) showImage(defaultImage);
    });
  };

  initDirectionsHover();

  const dragScrollMediaQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
  const dragScrollThreshold = 8;

  const getGap = (element) => {
    const gap = parseFloat(getComputedStyle(element).columnGap || getComputedStyle(element).gap || '16');
    return Number.isFinite(gap) ? gap : 16;
  };

  const canScrollX = (element) => element.scrollWidth > element.clientWidth + 4;
  // Shared DOM-based distance calculation so every horizontal scene uses the same overflow width.
  const getHorizontalDistance = (track) => Math.max(0, track.scrollWidth - track.clientWidth);

  const isEditableTarget = (target) => target instanceof HTMLElement
    && Boolean(target.closest('input, textarea, select, option, [contenteditable="true"]'));

  // Mouse drag is opt-in per track and only activates after horizontal intent is confirmed.
  const initDragScroll = (track, options = {}) => {
    const isLocked = options.isLocked ?? (() => track.classList.contains('is-horizontal-scroll-active'));
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let startScroll = 0;
    let dragActivated = false;
    let suppressClick = false;
    let pointerCaptured = false;

    const resetState = () => {
      if (pointerCaptured && pointerId !== null && track.hasPointerCapture?.(pointerId)) {
        track.releasePointerCapture(pointerId);
      }

      pointerId = null;
      dragActivated = false;
      pointerCaptured = false;
      track.classList.remove('is-dragging');
    };

    const cancelPendingDrag = () => {
      if (!dragActivated) {
        pointerId = null;
      }
    };

    const onPointerDown = (event) => {
      if (!dragScrollMediaQuery.matches || isLocked() || !canScrollX(track)) return;
      if (!event.isPrimary || event.pointerType !== 'mouse' || event.button !== 0) return;
      if (isEditableTarget(event.target)) return;

      pointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      startScroll = track.scrollLeft;
      dragActivated = false;
      suppressClick = false;
    };

    const onPointerMove = (event) => {
      if (pointerId !== event.pointerId) return;

      const deltaX = event.clientX - startX;
      const deltaY = event.clientY - startY;
      const absX = Math.abs(deltaX);
      const absY = Math.abs(deltaY);

      if (!dragActivated) {
        if (absX < dragScrollThreshold && absY < dragScrollThreshold) return;

        if (absX >= dragScrollThreshold && absX > absY * 1.15) {
          dragActivated = true;
          track.classList.add('is-dragging');
          track.setPointerCapture?.(event.pointerId);
          pointerCaptured = true;
        } else if (absY >= dragScrollThreshold && absY >= absX) {
          cancelPendingDrag();
        }

        if (!dragActivated) return;
      }

      event.preventDefault();
      track.scrollLeft = startScroll - deltaX;
      suppressClick = true;
    };

    const endDrag = (event) => {
      if (pointerId !== event.pointerId) return;
      resetState();
    };

    const onLostPointerCapture = (event) => {
      if (pointerId !== event.pointerId) return;
      resetState();
    };

    const onClick = (event) => {
      if (!suppressClick) return;
      event.preventDefault();
      event.stopPropagation();
      suppressClick = false;
    };

    track.addEventListener('pointerdown', onPointerDown);
    track.addEventListener('pointermove', onPointerMove);
    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);
    track.addEventListener('lostpointercapture', onLostPointerCapture);
    track.addEventListener('click', onClick, true);

    return () => {
      resetState();
      track.removeEventListener('pointerdown', onPointerDown);
      track.removeEventListener('pointermove', onPointerMove);
      track.removeEventListener('pointerup', endDrag);
      track.removeEventListener('pointercancel', endDrag);
      track.removeEventListener('lostpointercapture', onLostPointerCapture);
      track.removeEventListener('click', onClick, true);
    };
  };

  const scrollableTracks = Array.from(document.querySelectorAll('[data-drag-scroll]'));
  scrollableTracks.forEach((track) => initDragScroll(track));

  // Large-desktop layouts absolutely position `main > section`; reserve pin scroll via CSS vars.
  const isAbsoluteDesktopLayout = (section) => {
    const main = section.closest('main');
    if (!main) return false;

    return getComputedStyle(main).position === 'relative' && getComputedStyle(section).position === 'absolute';
  };

  // Sections below `.process` get a CSS top offset during the horizontal pin — skip y-scrub on them.
  const isProcessPinCompensatedSection = (section) => {
    if (!isAbsoluteDesktopLayout(section)) return false;

    return !section.classList.contains('process') && !section.classList.contains('stage');
  };

  const syncProcessPinOffset = (main, progress, pinDistance) => {
    if (!main || pinDistance <= 0) return;
    const offset = Math.max(0, Math.min(1, progress)) * pinDistance;
    main.style.setProperty('--process-pin-offset', `${offset}px`);
  };

  const clearProcessPinOffset = (main) => {
    if (!main) return;
    main.style.removeProperty('--process-pin-offset');
    main.style.removeProperty('--process-pin-max');
  };

  // Restore the track to its normal scrollable state when the media query or ScrollTrigger scene is torn down.
  const clearProcessHorizontalState = (section, track, rail, gsap) => {
    section.classList.remove('is-horizontal-scroll-active');
    track.classList.remove('is-horizontal-scroll-active');
    track.scrollLeft = 0;
    gsap.set(rail, { clearProps: 'transform' });
  };

  // Pin `.process` and translate the rail horizontally so vertical page progress drives the desktop timeline.
  const createProcessHorizontalScroll = (section, track, rail, gsap) => {
    const main = section.closest('main');
    const horizontalDistance = () => getHorizontalDistance(track);
    const usesAbsoluteDesktopLayout = isAbsoluteDesktopLayout(section);
    const pinDistance = horizontalDistance();

    section.classList.add('is-horizontal-scroll-active');
    track.classList.add('is-horizontal-scroll-active');
    track.scrollLeft = 0;

    if (usesAbsoluteDesktopLayout && main && pinDistance > 0) {
      main.style.setProperty('--process-pin-max', `${pinDistance}px`);
    }

    const syncPinLayout = (progress = 0) => {
      track.scrollLeft = 0;
      if (usesAbsoluteDesktopLayout) {
        syncProcessPinOffset(main, progress, pinDistance);
      }
    };

    let tween;
    const context = gsap.context(() => {
      tween = gsap.to(rail, {
        x: () => -horizontalDistance(),
        ease: 'none',
        overwrite: 'auto',
        scrollTrigger: {
          id: 'process-horizontal-scroll',
          trigger: track,
          start: 'center center',
          end: () => `+=${horizontalDistance()}`,
          pin: section,
          pinSpacing: !usesAbsoluteDesktopLayout,
          scrub: true,
          anticipatePin: 0,
          invalidateOnRefresh: false,
          onUpdate: (self) => syncPinLayout(self.progress),
        },
      });
    }, section);

    syncPinLayout(0);

    return () => {
      tween?.scrollTrigger?.kill();
      tween?.kill();
      clearProcessPinOffset(main);
      clearProcessHorizontalState(section, track, rail, gsap);
      context.revert();
    };
  };

  // MatchMedia keeps the pinned desktop version opt-in, with a no-pin fallback for reduced motion and smaller screens.
  const initProcessScroll = (gsap, ScrollTrigger) => {
    const section = document.querySelector('.process');
    const track = section?.querySelector('.process__track');
    const rail = track?.querySelector('.process__rail');

    if (!section || !track || !rail || !ScrollTrigger) return () => {};

    const media = gsap.matchMedia();
    media.add('(min-width: 1025px) and (prefers-reduced-motion: no-preference)', () => {
      if (getHorizontalDistance(track) <= 0) {
        clearProcessHorizontalState(section, track, rail, gsap);
        return () => {};
      }

      return createProcessHorizontalScroll(section, track, rail, gsap);
    });

    return () => {
      media.revert();
      clearProcessHorizontalState(section, track, rail, gsap);
    };
  };

  const initCardTrackSlider = ({
    section,
    trackSelector,
    cardSelector,
  }) => {
    const track = section?.querySelector(trackSelector);
    const sliderUi = section?.querySelector('.slider-ui');
    const sliderDotsContainer = sliderUi?.querySelector('.slider-ui__dots');
    const sliderButtons = sliderUi ? Array.from(sliderUi.querySelectorAll('.slider-ui__actions button')) : [];
    const state = {
      dotButtons: [],
      positions: [],
      scrollFrame: 0,
      resizeFrame: 0,
    };

    if (!section || !track || !sliderUi || !sliderDotsContainer) return;

    const roundPosition = (value) => Math.round(value * 100) / 100;

    const getCards = () => Array.from(track.querySelectorAll(cardSelector));

    const getCardScrollLeft = (card) => {
      if (!card) return 0;
      const trackStyles = getComputedStyle(track);
      const paddingLeft = Number.parseFloat(trackStyles.paddingLeft) || 0;
      return Math.max(0, card.offsetLeft - paddingLeft);
    };

    const scrollCardIntoView = (card) => {
      if (!card) return;

      const targetLeft = getCardScrollLeft(card);
      if (typeof track.scrollTo === 'function') {
        track.scrollTo({
          left: targetLeft,
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
        });
        return;
      }

      track.scrollLeft = targetLeft;
    };

    const getClosestCardIndex = () => {
      const cards = getCards();
      if (!cards.length) return 0;

      const trackRect = track.getBoundingClientRect();
      const trackStyles = getComputedStyle(track);
      const paddingLeft = Number.parseFloat(trackStyles.paddingLeft) || 0;
      const origin = trackRect.left + paddingLeft + 1;

      return cards.reduce((closestIndex, card, index, list) => {
        const cardLeft = card.getBoundingClientRect().left;
        const closestLeft = list[closestIndex].getBoundingClientRect().left;
        return Math.abs(cardLeft - origin) < Math.abs(closestLeft - origin)
          ? index
          : closestIndex;
      }, 0);
    };

    const scrollByDirection = (direction) => {
      const cards = getCards();
      if (!cards.length) return;

      const activeIndex = getClosestCardIndex();
      const nextIndex = direction > 0
        ? Math.min(cards.length - 1, activeIndex + 1)
        : Math.max(0, activeIndex - 1);

      if (nextIndex === activeIndex) {
        const maxScrollLeft = Math.max(0, track.scrollWidth - track.clientWidth);
        const targetLeft = direction > 0 ? maxScrollLeft : 0;
        if (typeof track.scrollTo === 'function') {
          track.scrollTo({
            left: targetLeft,
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
          });
        } else {
          track.scrollLeft = targetLeft;
        }
        return;
      }

      scrollCardIntoView(cards[nextIndex]);
    };

    const getScrollPositions = () => {
      const cards = getCards();
      const maxScrollLeft = Math.max(0, track.scrollWidth - track.clientWidth);
      if (!cards.length || maxScrollLeft <= 1) return [0];

      const positions = cards
        .map((card) => roundPosition(getCardScrollLeft(card)))
        .filter((position, index, list) => position <= maxScrollLeft + 1 && (index === 0 || position > list[index - 1] + 0.5));

      if (!positions.length) return [0];

      const lastPosition = roundPosition(maxScrollLeft);
      if (Math.abs(positions[positions.length - 1] - lastPosition) > 0.5) {
        positions.push(lastPosition);
      }

      return positions;
    };

    const getClosestPositionIndex = () => {
      if (!state.positions.length) return 0;

      return state.positions.reduce((closestIndex, position, index, positions) => {
        const currentDistance = Math.abs(position - track.scrollLeft);
        const closestDistance = Math.abs(positions[closestIndex] - track.scrollLeft);
        return currentDistance < closestDistance ? index : closestIndex;
      }, 0);
    };

    const updatePagination = () => {
      if (!state.dotButtons.length) return;

      const activeIndex = getClosestPositionIndex();
      state.dotButtons.forEach((dot, index) => {
        const isActive = index === activeIndex;
        dot.classList.toggle('slider-ui__dot--active', isActive);
        dot.setAttribute('aria-current', isActive ? 'true' : 'false');
      });

      sliderButtons.forEach((button, index) => {
        const isPreviousButton = index === 0;
        button.disabled = isPreviousButton
          ? activeIndex === 0
          : activeIndex === state.positions.length - 1;
      });
    };

    const scrollToIndex = (index) => {
      if (!state.positions.length) return;

      const targetIndex = Math.max(0, Math.min(state.positions.length - 1, index));
      const targetLeft = state.positions[targetIndex];

      if (typeof track.scrollTo === 'function') {
        track.scrollTo({
          left: targetLeft,
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
        });
        return;
      }

      track.scrollLeft = targetLeft;
    };

    const rebuildPagination = () => {
      state.positions = getScrollPositions();
      state.dotButtons = state.positions.map((_, index) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'slider-ui__dot';
        dot.setAttribute('aria-label', `Перейти к позиции ${index + 1}`);
        dot.addEventListener('click', () => {
          scrollToIndex(index);
        });
        return dot;
      });

      sliderDotsContainer.replaceChildren(...state.dotButtons);
      sliderUi.classList.toggle('slider-ui--single', state.positions.length <= 1);
      updatePagination();
    };

    const queuePaginationUpdate = () => {
      if (state.scrollFrame) return;

      state.scrollFrame = window.requestAnimationFrame(() => {
        state.scrollFrame = 0;
        updatePagination();
      });
    };

    const queuePaginationRebuild = () => {
      if (state.resizeFrame) {
        window.cancelAnimationFrame(state.resizeFrame);
      }

      state.resizeFrame = window.requestAnimationFrame(() => {
        state.resizeFrame = 0;
        rebuildPagination();
      });
    };

    sliderButtons.forEach((button, index) => {
      button.addEventListener('click', () => {
        scrollByDirection(index === 0 ? -1 : 1);
      });
    });

    track.addEventListener('scroll', queuePaginationUpdate, { passive: true });
    window.addEventListener('resize', queuePaginationRebuild, { passive: true });
    window.addEventListener('load', () => {
      queuePaginationRebuild();
    }, { once: true });
    rebuildPagination();
  };

  initCardTrackSlider({
    section: document.querySelector('#projects'),
    trackSelector: '.projects__track',
    cardSelector: '.project-card',
  });

  initCardTrackSlider({
    section: document.querySelector('#wellness'),
    trackSelector: '.wellness__track',
    cardSelector: '.wellness-card',
  });

  const nav = document.querySelector('.nav');
  const darkNavSelectors = '.hero, .image-cta';

  const updateNavTheme = () => {
    if (!nav) return;

    const probeY = Math.min(window.innerHeight - 1, Math.max(1, (nav.getBoundingClientRect().bottom || 80) - 8));
    const probeX = Math.min(window.innerWidth - 1, Math.max(1, window.innerWidth / 2));
    const sample = document.elementFromPoint(probeX, probeY);
    const onDark = Boolean(sample?.closest(darkNavSelectors));

    nav.classList.toggle('nav--dark', onDark);
    nav.classList.toggle('nav--light', !onDark);
  };

  updateNavTheme();
  window.addEventListener('scroll', updateNavTheme, { passive: true });
  window.addEventListener('resize', updateNavTheme, { passive: true });
  window.addEventListener('load', updateNavTheme, { once: true });

  const initNavCollapse = () => {
    const navItems = nav?.querySelector('.nav__items');
    if (!nav || !navItems) return () => {};

    const desktopQuery = window.matchMedia('(min-width: 1024px)');
    let lastScrollY = window.scrollY;
    let scrollTick = 0;
    let scrollAccumulator = 0;

    const isActive = () => desktopQuery.matches && !prefersReducedMotion && !document.body.classList.contains('nav-open');

    const setCollapsed = (value) => {
      const next = Boolean(value);
      if (nav.classList.contains('nav--collapsed') === next) return;
      nav.classList.toggle('nav--collapsed', next);
      if (next) nav.classList.remove('nav--menu-open');
    };

    const setMenuOpen = (value) => {
      nav.classList.toggle('nav--menu-open', Boolean(value));
    };

    const resetNavState = () => {
      nav.classList.remove('nav--collapsed', 'nav--menu-open');
      scrollAccumulator = 0;
    };

    const onScroll = () => {
      if (scrollTick) return;
      scrollTick = window.requestAnimationFrame(() => {
        scrollTick = 0;
        if (!isActive()) {
          resetNavState();
          lastScrollY = window.scrollY;
          return;
        }

        const currentY = window.scrollY;
        const delta = currentY - lastScrollY;

        if (currentY <= 96) {
          setCollapsed(false);
          setMenuOpen(false);
          scrollAccumulator = 0;
        } else if (delta > 0) {
          scrollAccumulator = scrollAccumulator > 0 ? scrollAccumulator + delta : delta;
          if (scrollAccumulator > 48) {
            setMenuOpen(false);
            setCollapsed(true);
            scrollAccumulator = 0;
          }
        } else if (delta < 0) {
          scrollAccumulator = scrollAccumulator < 0 ? scrollAccumulator + delta : delta;
          if (scrollAccumulator < -48) {
            setCollapsed(false);
            setMenuOpen(false);
            scrollAccumulator = 0;
          }
        }

        lastScrollY = currentY;
      });
    };

    const onMenuClick = (event) => {
      if (!desktopQuery.matches || !nav.classList.contains('nav--collapsed')) return;
      event.preventDefault();
      event.stopPropagation();
      setMenuOpen(!nav.classList.contains('nav--menu-open'));
    };

    const onDocumentClick = (event) => {
      if (!nav.classList.contains('nav--menu-open')) return;
      if (nav.contains(event.target)) return;
      setMenuOpen(false);
    };

    const onDesktopChange = () => {
      if (!desktopQuery.matches) resetNavState();
    };

    menuButton?.addEventListener('click', onMenuClick);
    document.addEventListener('click', onDocumentClick);
    window.addEventListener('scroll', onScroll, { passive: true });
    desktopQuery.addEventListener('change', onDesktopChange);

    return () => {
      menuButton?.removeEventListener('click', onMenuClick);
      document.removeEventListener('click', onDocumentClick);
      window.removeEventListener('scroll', onScroll);
      desktopQuery.removeEventListener('change', onDesktopChange);
      if (scrollTick) window.cancelAnimationFrame(scrollTick);
      resetNavState();
    };
  };

  // Keep the header permanently visible on desktop (no scroll-collapse).
  nav?.classList.remove('nav--collapsed', 'nav--menu-open');

  const rollFillResizeCallbacks = new Set();
  let hasRollFillResizeFallback = false;
  const registerRollFillResizeFallback = (callback) => {
    rollFillResizeCallbacks.add(callback);
    if (hasRollFillResizeFallback) {
      return;
    }

    hasRollFillResizeFallback = true;
    window.addEventListener('resize', () => {
      rollFillResizeCallbacks.forEach((resizeCallback) => {
        resizeCallback();
      });
    }, { passive: true });
  };

  const initRollFillButton = (button, gsap) => {
    if (button.dataset.rollFillInitialized === 'true') {
      return;
    }

    const label = button.querySelector('[data-roll-fill-label]');
    if (!label) {
      return;
    }

    const icon = button.querySelector('[data-roll-fill-icon]');
    const labelMarkup = label.innerHTML.trim();
    const labelText = label.textContent?.trim() ?? '';
    if (!labelMarkup && !labelText) {
      return;
    }

    const fill = document.createElement('span');
    fill.className = 'roll-fill-button__fill';
    fill.dataset.rollFillBackground = '';
    fill.setAttribute('aria-hidden', 'true');

    const viewport = document.createElement('span');
    viewport.className = 'roll-fill-button__viewport';

    const buildLabel = (sourceLabel) => {
      const rowLabel = sourceLabel ?? document.createElement('span');
      rowLabel.classList.add('roll-fill-button__label');
      if (!sourceLabel) {
        rowLabel.innerHTML = labelMarkup || labelText;
      }
      return rowLabel;
    };

    const buildIcon = (sourceIcon) => {
      if (sourceIcon) {
        sourceIcon.classList.add('roll-fill-button__icon');
        return sourceIcon;
      }

      if (!icon) {
        return null;
      }

      const clonedIcon = icon.cloneNode(true);
      clonedIcon.removeAttribute('data-roll-fill-icon');
      clonedIcon.classList.add('roll-fill-button__icon');
      clonedIcon.setAttribute('aria-hidden', 'true');
      return clonedIcon;
    };

    const buildRow = ({ labelNode, iconNode, className, isHidden }) => {
      const row = document.createElement('span');
      row.className = className;
      if (isHidden) {
        row.setAttribute('aria-hidden', 'true');
      }

      row.append(buildLabel(labelNode));

      const rowIcon = buildIcon(iconNode);
      if (rowIcon) {
        row.append(rowIcon);
      }

      return row;
    };

    const currentRow = buildRow({
      labelNode: label,
      iconNode: icon,
      className: 'roll-fill-button__row roll-fill-button__row--current',
      isHidden: false,
    });
    const nextRow = buildRow({
      labelNode: null,
      iconNode: null,
      className: 'roll-fill-button__row roll-fill-button__row--next',
      isHidden: true,
    });
    const sizingRow = buildRow({
      labelNode: null,
      iconNode: null,
      className: 'roll-fill-button__track',
      isHidden: true,
    });

    viewport.append(sizingRow, currentRow, nextRow);
    button.replaceChildren(fill, viewport);
    button.dataset.rollFillInitialized = 'true';

    let travelDistance = 0;
    let timeline;
    let currentTextColor = '';
    let targetTextColor = '';
    let textDuration = 0;
    let textDelay = 0;

    const getStyles = () => window.getComputedStyle(button);
    const getCssNumber = (styles, name, fallback) => {
      const value = Number.parseFloat(styles.getPropertyValue(name));
      return Number.isFinite(value) ? value : fallback;
    };
    const getCssValue = (styles, name, fallback) => {
      const value = styles.getPropertyValue(name).trim();
      return value || fallback;
    };
    const getGapValue = (styles) => {
      const gap = styles.columnGap || styles.gap;
      return gap && gap !== 'normal' ? gap : '0px';
    };
    const syncRowLayout = (styles) => {
      const justifyContent = styles.justifyContent || 'center';
      const alignItems = styles.alignItems || 'center';
      const gap = getGapValue(styles);
      [sizingRow, currentRow, nextRow].forEach((row) => {
        row.style.justifyContent = justifyContent;
        row.style.alignItems = alignItems;
        row.style.gap = gap;
      });
    };
    const getTextProgress = (time) => {
      if (textDuration <= 0) {
        return time >= textDelay ? 1 : 0;
      }

      return Math.max(0, Math.min(1, (time - textDelay) / textDuration));
    };
    const applyRowPositions = (time = 0) => {
      const textProgress = getTextProgress(time);
      gsap.set([currentRow, nextRow], {
        top: '50%',
        yPercent: -50,
      });
      gsap.set(currentRow, {
        y: -travelDistance * textProgress,
      });
      gsap.set(nextRow, {
        y: travelDistance * (1 - textProgress),
      });
    };
    const syncButtonMetrics = () => {
      const styles = getStyles();
      syncRowLayout(styles);
      currentTextColor = styles.color;
      targetTextColor = getCssValue(styles, '--roll-fill-foreground', styles.color);
      textDuration = getCssNumber(styles, '--roll-fill-text-duration', 0.5);
      textDelay = getCssNumber(styles, '--roll-fill-text-delay', 0.04);

      const viewportHeight = viewport.getBoundingClientRect().height;
      const rowHeight = currentRow.getBoundingClientRect().height;
      if (!viewportHeight || !rowHeight) {
        return;
      }

      const exitOffset = getCssNumber(styles, '--roll-fill-exit-offset', 4);
      travelDistance = viewportHeight / 2 + rowHeight / 2 + exitOffset;

      if (!timeline) {
        gsap.set([currentRow, nextRow], { color: currentTextColor });
        gsap.set(nextRow, { autoAlpha: 0 });
        applyRowPositions(0);
        return;
      }

      const currentTime = timeline.time();
      applyRowPositions(currentTime);
      timeline.invalidate();
      timeline.time(currentTime, false);
    };

    syncButtonMetrics();

    const styles = getStyles();
    const revealOrigin = getCssValue(styles, '--roll-fill-reveal-origin', '50% 120%');
    const revealEnd = getCssValue(styles, '--roll-fill-reveal-end', '160%');
    const fillDuration = getCssNumber(styles, '--roll-fill-duration', 0.65);

    gsap.set(fill, { clipPath: `circle(0% at ${revealOrigin})` });
    gsap.set([currentRow, nextRow], { color: currentTextColor });
    gsap.set(nextRow, { autoAlpha: 0 });
    applyRowPositions(0);

    timeline = gsap.timeline({
      paused: true,
      defaults: {
        ease: 'power3.inOut',
      },
    });

    timeline
      .to(fill, {
        clipPath: `circle(${revealEnd} at ${revealOrigin})`,
        duration: fillDuration,
      }, 0)
      .to(currentRow, {
        y: () => -travelDistance,
        duration: textDuration,
      }, textDelay)
      .to(nextRow, {
        y: 0,
        duration: textDuration,
      }, textDelay)
      .to([currentRow, nextRow], {
        color: () => targetTextColor,
        duration: textDuration,
      }, textDelay);

    timeline.eventCallback('onReverseComplete', () => {
      gsap.set(nextRow, { autoAlpha: 0 });
      applyRowPositions(0);
    });

    if ('ResizeObserver' in window) {
      const resizeObserver = new ResizeObserver(() => {
        syncButtonMetrics();
      });
      resizeObserver.observe(button);
    } else {
      registerRollFillResizeFallback(syncButtonMetrics);
    }

    const hoverMedia = window.matchMedia('(hover: hover) and (pointer: fine)');
    let isHovered = false;
    let isFocused = false;
    const syncState = () => {
      if (isHovered || isFocused) {
        gsap.set(nextRow, { autoAlpha: 1 });
        timeline.play();
        return;
      }

      timeline.reverse();
    };

    if (hoverMedia.matches) {
      button.addEventListener('pointerenter', () => {
        isHovered = true;
        syncState();
      });

      button.addEventListener('pointerleave', () => {
        isHovered = false;
        syncState();
      });
    }

    button.addEventListener('focusin', () => {
      isFocused = true;
      syncState();
    });

    button.addEventListener('focusout', (event) => {
      if (event.relatedTarget instanceof Node && button.contains(event.relatedTarget)) {
        return;
      }

      isFocused = false;
      syncState();
    });
  };

  const initRollFillButtons = (gsap) => {
    document
      .querySelectorAll('[data-roll-fill-button]')
      .forEach((button) => {
        initRollFillButton(button, gsap);
      });
  };

  const rotatorInstances = new WeakMap();

  const buildBackgroundImageValue = (url) => {
    if (!url) return '';
    return `url("${String(url).replace(/"/g, '\\"')}")`;
  };

  const clearAnimatedProps = (gsap, element) => {
    if (!element) return;
    gsap.set(element, {
      clearProps: 'y,opacity,visibility,filter,willChange',
    });
  };

  const clearButtonAnimatedProps = (gsap, element) => {
    if (!element) return;
    gsap.set(element, {
      clearProps: 'transform,opacity,visibility,filter,willChange',
    });
  };

  const setStackedState = (gsap, state, isActive) => {
    clearAnimatedProps(gsap, state.element);
    state.items.forEach((item) => {
      clearAnimatedProps(gsap, item);
    });

    if (isActive) {
      state.element.removeAttribute('aria-hidden');
      gsap.set(state.element, { autoAlpha: 1 });
      return;
    }

    state.element.setAttribute('aria-hidden', 'true');
    gsap.set(state.element, { autoAlpha: 0 });
  };

  const createTextSetTransition = ({
    gsap,
    settings,
    activeState,
    nextState,
    timeline,
    prefersReducedMotion,
  }) => {
    if (prefersReducedMotion) {
      gsap.set(nextState.element, {
        autoAlpha: 0,
        willChange: 'opacity',
      });
      gsap.set(activeState.element, {
        willChange: 'opacity',
      });

      timeline
        .to(activeState.element, {
          autoAlpha: 0,
          duration: settings.reducedFadeDuration,
          ease: 'none',
        }, 0)
        .to(nextState.element, {
          autoAlpha: 1,
          duration: settings.reducedFadeDuration,
          ease: 'none',
        }, 0);

      return;
    }

    const nextItemBlur = Math.max(settings.blurAmount - 2, 2);

    gsap.set(activeState.element, {
      willChange: 'transform,opacity,filter',
    });
    gsap.set(nextState.element, {
      autoAlpha: 1,
    });
    gsap.set(nextState.items, {
      y: settings.yOffset,
      autoAlpha: 0,
      filter: `blur(${nextItemBlur}px)`,
      willChange: 'transform,opacity,filter',
    });

    timeline
      .to(activeState.element, {
        y: -settings.yOffset,
        autoAlpha: 0,
        filter: `blur(${settings.blurAmount}px)`,
        duration: settings.exitDuration,
        ease: 'power2.inOut',
      }, 0)
      .to(nextState.items, {
        y: 0,
        autoAlpha: 1,
        filter: 'blur(0px)',
        duration: settings.itemDuration,
        stagger: settings.itemStagger,
        ease: 'expo.out',
      }, settings.enterDelay + 0.06);
  };

  const initAutoRotator = (root, gsap, config) => {
    rotatorInstances.get(root)?.destroy();

    const states = config.getStates(root);
    if (!states.length) return;

    const settings = {
      cycleDelay: 5000,
      reducedFadeDuration: 0.18,
      intersectionThreshold: 0.35,
      ...config.settings,
    };

    let activeIndex = config.getActiveIndex?.(states) ?? states.findIndex((state) => state.element.getAttribute('aria-hidden') !== 'true');
    let rotationTimer = 0;
    let isHovered = false;
    let isIntersecting = !('IntersectionObserver' in window);
    let isAnimating = false;
    let activeTimeline = null;
    let intersectionObserver;

    if (activeIndex < 0) activeIndex = 0;

    const clearRotationTimer = () => {
      if (!rotationTimer) return;
      window.clearTimeout(rotationTimer);
      rotationTimer = 0;
    };

    const shouldAutoRotate = () => states.length > 1
      && !isAnimating
      && !isHovered
      && isIntersecting
      && document.visibilityState === 'visible';

    const scheduleNextRotation = () => {
      clearRotationTimer();
      if (!shouldAutoRotate()) return;

      rotationTimer = window.setTimeout(() => {
        rotationTimer = 0;
        rotateToNextState();
      }, settings.cycleDelay);
    };

    const syncStates = () => {
      config.syncStates({
        root,
        states,
        activeIndex,
        gsap,
        settings,
      });
    };

    const finalizeRotation = (nextIndex) => {
      activeIndex = nextIndex;
      syncStates();
      isAnimating = false;
      activeTimeline = null;
      scheduleNextRotation();
    };

    const finishTransitionImmediately = () => {
      if (!activeTimeline) return;
      activeTimeline.progress(1);
    };

    const rotateToNextState = () => {
      if (!shouldAutoRotate()) return;

      const nextIndex = (activeIndex + 1) % states.length;
      if (nextIndex === activeIndex) {
        scheduleNextRotation();
        return;
      }

      clearRotationTimer();
      isAnimating = true;

      const activeState = states[activeIndex];
      const nextState = states[nextIndex];

      activeTimeline = config.createTransition({
        root,
        states,
        activeIndex,
        nextIndex,
        activeState,
        nextState,
        gsap,
        settings,
        prefersReducedMotion: prefersReducedMotionQuery.matches,
        onComplete: () => {
          finalizeRotation(nextIndex);
        },
      });

      if (!activeTimeline) {
        finalizeRotation(nextIndex);
      }
    };

    const syncRotationAvailability = () => {
      clearRotationTimer();

      if (document.visibilityState !== 'visible' || !isIntersecting) {
        finishTransitionImmediately();
      }

      scheduleNextRotation();
    };

    const handleVisibilityChange = () => {
      syncRotationAvailability();
    };

    const handlePointerEnter = () => {
      isHovered = true;
      clearRotationTimer();
    };

    const handlePointerLeave = () => {
      isHovered = false;
      scheduleNextRotation();
    };

    const handleReducedMotionChange = () => {
      clearRotationTimer();
      finishTransitionImmediately();
      scheduleNextRotation();
    };

    syncStates();
    config.onInit?.({
      root,
      states,
      activeIndex,
      gsap,
      settings,
    });

    const intersectionTarget = config.getIntersectionTarget?.(root) ?? root;
    const hoverTarget = config.getHoverTarget?.(root) ?? root;

    if ('IntersectionObserver' in window && intersectionTarget) {
      intersectionObserver = new IntersectionObserver((entries) => {
        const entry = entries.find((observerEntry) => observerEntry.target === intersectionTarget);
        if (!entry) return;

        isIntersecting = entry.isIntersecting;
        syncRotationAvailability();
      }, {
        threshold: settings.intersectionThreshold,
      });
      intersectionObserver.observe(intersectionTarget);
    }

    hoverTarget?.addEventListener('pointerenter', handlePointerEnter);
    hoverTarget?.addEventListener('pointerleave', handlePointerLeave);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    prefersReducedMotionQuery.addEventListener('change', handleReducedMotionChange);

    if (!intersectionObserver) {
      scheduleNextRotation();
    }

    const destroy = () => {
      clearRotationTimer();
      isIntersecting = false;
      finishTransitionImmediately();
      clearRotationTimer();
      activeTimeline?.kill();
      activeTimeline = null;
      isAnimating = false;

      intersectionObserver?.disconnect();

      hoverTarget?.removeEventListener('pointerenter', handlePointerEnter);
      hoverTarget?.removeEventListener('pointerleave', handlePointerLeave);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      prefersReducedMotionQuery.removeEventListener('change', handleReducedMotionChange);
      config.onDestroy?.({ root, states, gsap });
      rotatorInstances.delete(root);
    };

    rotatorInstances.set(root, { destroy });
  };

  const initHeroFactsRotator = (card, gsap) => {
    initAutoRotator(card, gsap, {
      settings: {
        yOffset: 18,
        blurAmount: 12,
        exitDuration: 0.48,
        enterDelay: 0.28,
        itemDuration: 0.58,
        itemStagger: 0.1,
        cycleDelay: Number(card.dataset.cycleDelay) || 5000,
      },
      getStates: () => {
        const viewport = card.querySelector('[data-hero-facts-viewport]');
        return Array.from(viewport?.querySelectorAll(':scope > [data-hero-facts-set]') ?? []).map((element) => ({
          element,
          items: Array.from(element.children),
        }));
      },
      syncStates: ({ states, activeIndex, gsap: activeGsap }) => {
        states.forEach((state, index) => {
          setStackedState(activeGsap, state, index === activeIndex);
        });
      },
      createTransition: ({
        gsap: activeGsap,
        settings,
        activeState,
        nextState,
        prefersReducedMotion,
        onComplete,
      }) => {
        activeState.element.removeAttribute('aria-hidden');
        nextState.element.setAttribute('aria-hidden', 'true');
        setStackedState(activeGsap, activeState, true);
        setStackedState(activeGsap, nextState, false);

        const timeline = activeGsap.timeline({
          defaults: {
            ease: prefersReducedMotion ? 'none' : 'power2.out',
          },
          onComplete,
        });

        createTextSetTransition({
          gsap: activeGsap,
          settings,
          activeState,
          nextState,
          timeline,
          prefersReducedMotion,
        });

        return timeline;
      },
    });
  };

  const initTurnkeyRotator = (section, gsap) => {
    const media = section.querySelector('[data-turnkey-rotator-media]');
    const mediaLayers = Array.from(section.querySelectorAll('[data-turnkey-rotator-media-layer]'));

    if (!media || mediaLayers.length < 2) return;

    let visibleLayerIndex = 0;

    const applyLayerState = (layer, { image, isVisible, clearProps: clearLayerProps = false }) => {
      if (image) {
        layer.style.backgroundImage = buildBackgroundImageValue(image);
      }

      if (clearLayerProps) {
        clearAnimatedProps(gsap, layer);
      }

      layer.setAttribute('aria-hidden', isVisible ? 'false' : 'true');
      gsap.set(layer, { autoAlpha: isVisible ? 1 : 0 });
    };

    initAutoRotator(section, gsap, {
      settings: {
        yOffset: 18,
        blurAmount: 12,
        exitDuration: 0.48,
        enterDelay: 0.28,
        itemDuration: 0.58,
        itemStagger: 0.1,
        mediaFadeDuration: 0.7,
      },
      getHoverTarget: () => section.querySelector('[data-turnkey-rotator-hover]'),
      getIntersectionTarget: () => section,
      getStates: () => {
        const viewport = section.querySelector('[data-turnkey-rotator-viewport]');
        return Array.from(viewport?.querySelectorAll(':scope > [data-turnkey-rotator-set]') ?? []).map((element) => ({
          element,
          items: Array.from(element.children),
          image: element.dataset.rotatorBgImage ?? '',
        }));
      },
      syncStates: ({ root, states, activeIndex, gsap: activeGsap }) => {
        states.forEach((state, index) => {
          setStackedState(activeGsap, state, index === activeIndex);
        });

        visibleLayerIndex = visibleLayerIndex % mediaLayers.length;
        mediaLayers.forEach((layer, index) => {
          applyLayerState(layer, {
            image: index === visibleLayerIndex ? states[activeIndex].image : '',
            isVisible: index === visibleLayerIndex,
            clearProps: true,
          });
        });

        root.setAttribute('data-turnkey-rotator-ready', 'true');
        media.style.backgroundImage = 'none';
      },
      createTransition: ({
        gsap: activeGsap,
        settings,
        activeState,
        nextState,
        prefersReducedMotion,
        onComplete,
      }) => {
        activeState.element.removeAttribute('aria-hidden');
        nextState.element.setAttribute('aria-hidden', 'true');
        setStackedState(activeGsap, activeState, true);
        setStackedState(activeGsap, nextState, false);

        const incomingLayerIndex = (visibleLayerIndex + 1) % mediaLayers.length;
        const activeLayer = mediaLayers[visibleLayerIndex];
        const nextLayer = mediaLayers[incomingLayerIndex];

        applyLayerState(nextLayer, {
          image: nextState.image,
          isVisible: false,
          clearProps: true,
        });
        activeGsap.set(activeLayer, {
          willChange: 'opacity',
        });
        activeGsap.set(nextLayer, {
          willChange: 'opacity',
        });

        const timeline = activeGsap.timeline({
          defaults: {
            ease: prefersReducedMotion ? 'none' : 'power2.out',
          },
          onComplete: () => {
            visibleLayerIndex = incomingLayerIndex;
            onComplete();
          },
        });

        createTextSetTransition({
          gsap: activeGsap,
          settings,
          activeState,
          nextState,
          timeline,
          prefersReducedMotion,
        });

        timeline
          .to(activeLayer, {
            autoAlpha: 0,
            duration: prefersReducedMotion ? settings.reducedFadeDuration : settings.mediaFadeDuration,
            ease: prefersReducedMotion ? 'none' : 'power2.inOut',
          }, 0)
          .to(nextLayer, {
            autoAlpha: 1,
            duration: prefersReducedMotion ? settings.reducedFadeDuration : settings.mediaFadeDuration,
            ease: prefersReducedMotion ? 'none' : 'power2.inOut',
          }, 0);

        return timeline;
      },
      onDestroy: ({ root, gsap: activeGsap }) => {
        root.removeAttribute('data-turnkey-rotator-ready');
        media.style.backgroundImage = '';
        mediaLayers.forEach((layer) => {
          clearAnimatedProps(activeGsap, layer);
          layer.style.backgroundImage = '';
          layer.setAttribute('aria-hidden', 'true');
        });
      },
    });
  };

  const initHeroFactsRotators = (gsap) => {
    document
      .querySelectorAll('[data-hero-facts-rotator]')
      .forEach((card) => {
        initHeroFactsRotator(card, gsap);
      });
  };

  const initTurnkeyRotators = (gsap) => {
    document
      .querySelectorAll('[data-turnkey-rotator]')
      .forEach((section) => {
        initTurnkeyRotator(section, gsap);
      });
  };

  // Recompute ScrollTrigger measurements after the final page and font metrics settle.
  const refreshScrollTriggers = () => {
    window.ScrollTrigger?.refresh();
    const st = window.ScrollTrigger?.getById('process-horizontal-scroll');
    const main = document.querySelector('main');
    const pinMax = parseFloat(getComputedStyle(main).getPropertyValue('--process-pin-max')) || 0;
    if (st && main && pinMax > 0) {
      syncProcessPinOffset(main, st.progress, pinMax);
    }
  };

  const SECTION_CARD_SELECTOR = [
    '.feature-tile',
    '.process-card',
    '.product-card',
    '.room-card',
    '.project-card',
    '.news-card',
    '.documents__grid article',
    '.testimonials__grid article',
    '.benefit',
    '.directions__content > a',
  ].join(',');

  const getSectionContentRoot = (section) => (
    section.querySelector(':scope > .shell, :scope > .image-cta__inner, :scope > .team__inner')
  );

  const getSectionBlurRevealTargets = (section) => {
    const selectors = [
      '.section-intro h2',
      '.section-intro > p',
      '.production__content h2',
      '.production__content > p:not(.eyebrow)',
      '.expert__content h2',
      '.expert__content > p:not(.eyebrow)',
      '.compliance__content h2',
      '.compliance__content > p',
      '.advantages .section-intro h2',
      '.advantages .section-intro > p',
      '.wellness .section-intro h2',
      '.wellness .section-intro > p',
      '.wellness__copy h3',
      '.wellness__copy > p',
      '.directions__side h2',
      '.directions__content > p',
      '.faq__side h2',
      '.faq__intro h2',
      '.faq__content > p',
      '.faq__intro > p',
      '.request__side h2',
      '.request__content > p',
      '.calculator__side h2',
      '.calculator__side > p:not(.eyebrow)',
    ];
    const nodes = new Set();
    selectors.forEach((selector) => {
      section.querySelectorAll(selector).forEach((node) => nodes.add(node));
    });
    return Array.from(nodes);
  };

  const initSectionBlurReveal = (section, gsap, { start = 'top bottom', end = 'top 58%' } = {}) => {
    const targets = getSectionBlurRevealTargets(section);
    if (!targets.length) return;

    gsap.fromTo(targets, {
      y: 24,
      filter: `blur(${PREMIUM_MOTION.blurSoft}px)`,
      autoAlpha: 0.45,
    }, {
      y: 0,
      filter: 'blur(0px)',
      autoAlpha: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start,
        end,
        scrub: PREMIUM_MOTION.scrub,
      },
    });
  };

  const PREMIUM_MOTION = {
    easeOut: 'expo.out',
    easeSoft: 'power4.out',
    easeMedia: 'power3.inOut',
    scrub: 1.2,
    blur: 12,
    blurSoft: 8,
  };

  const initSectionButtonReveal = (section, gsap) => {
    section.querySelectorAll('.button:not([data-roll-fill-button])').forEach((button) => {
      const finalizeButtonReveal = () => {
        clearButtonAnimatedProps(gsap, button);
      };

      gsap.fromTo(button, {
        autoAlpha: 0,
        y: 20,
        willChange: 'transform, opacity',
      }, {
        autoAlpha: 1,
        y: 0,
        duration: 0.9,
        ease: PREMIUM_MOTION.easeSoft,
        immediateRender: false,
        overwrite: 'auto',
        onComplete: finalizeButtonReveal,
        onInterrupt: finalizeButtonReveal,
        scrollTrigger: {
          trigger: button,
          start: 'top 90%',
          once: true,
        },
      });
    });
  };

  const initContentSectionScroll = (gsap) => {
    const mobileMedia = gsap.matchMedia();
    mobileMedia.add('(max-width: 767px)', () => () => {});

    mobileMedia.add('(min-width: 768px)', () => {
    gsap.utils.toArray('main > section.section').forEach((section) => {
      const isProcessSection = section.classList.contains('process');
      const contentRoot = getSectionContentRoot(section);
      const eyebrow = section.querySelector('.section-head .eyebrow, .production__content > .eyebrow, .expert__content > .eyebrow, .directions__side > .eyebrow, .faq__side > .eyebrow, .request__side > .eyebrow');
      const headline = section.querySelector('.section-head h2, .section-intro h2, .production__content h2, .expert__content h2, .compliance__content h2, .directions__side h2, .faq__side h2, .faq__intro h2, .faq__content h2, .request__side h2, .calculator__side h2');
      const intro = section.querySelector('.section-intro > p, .production__content > p:not(.eyebrow), .expert__content > p:not(.eyebrow), .compliance__content > p, .directions__content > p, .faq__content > p, .faq__intro > p, .request__content > p, .calculator__side > p:not(.eyebrow)');
      const cards = section.querySelectorAll(SECTION_CARD_SELECTOR);
      const requestForm = section.querySelector('.request-form, .calculator__content');
      const containedMedia = section.querySelector('.production__media, .expert__media, .compliance__media, .directions__media, .wellness__media');

      if (contentRoot && !isProcessSection && !isProcessPinCompensatedSection(section)) {
        // Parallax on shell only — filter stays on text nodes so roll-fill buttons keep working.
        gsap.fromTo(contentRoot, {
          y: 24,
        }, {
          y: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'top 58%',
            scrub: PREMIUM_MOTION.scrub,
          },
        });
      }

      if (!isProcessSection) {
        initSectionBlurReveal(section, gsap);
      } else {
        initSectionBlurReveal(section, gsap, { start: 'top 88%', end: 'top 55%' });
      }

      const revealTimeline = gsap.timeline({
        defaults: {
          ease: PREMIUM_MOTION.easeOut,
        },
        scrollTrigger: {
          trigger: section,
          start: 'top 78%',
          once: true,
        },
      });

      if (eyebrow) {
        revealTimeline.from(eyebrow, {
          x: -18,
          autoAlpha: 0,
          filter: `blur(${PREMIUM_MOTION.blurSoft}px)`,
          duration: 0.85,
          clearProps: 'filter,transform,opacity,visibility',
        }, 0);
      }

      if (headline) {
        revealTimeline.from(headline, {
          y: 28,
          autoAlpha: 0,
          filter: `blur(${PREMIUM_MOTION.blur}px)`,
          duration: 1.05,
          clearProps: 'filter,transform',
        }, eyebrow ? 0.08 : 0);
      }

      if (intro) {
        revealTimeline.from(intro, {
          y: 18,
          autoAlpha: 0,
          filter: `blur(${PREMIUM_MOTION.blurSoft}px)`,
          duration: 0.95,
          ease: PREMIUM_MOTION.easeSoft,
          clearProps: 'filter',
        }, headline ? 0.18 : 0.08);
      }

      if (cards.length) {
        revealTimeline.from(cards, {
          autoAlpha: 0,
          filter: `blur(${PREMIUM_MOTION.blurSoft}px)`,
          duration: 0.8,
          ease: 'power2.out',
          clearProps: 'opacity,visibility,filter',
        }, headline ? 0.16 : 0.06);
      }

      if (requestForm) {
        revealTimeline.from(requestForm, {
          y: 28,
          autoAlpha: 0,
          filter: `blur(${PREMIUM_MOTION.blurSoft}px)`,
          duration: 1.05,
          ease: PREMIUM_MOTION.easeSoft,
          clearProps: 'transform,opacity,visibility,filter',
        }, 0.36);
      }

      if (containedMedia) {
        gsap.fromTo(containedMedia, {
          scale: 1.06,
          autoAlpha: 0.55,
          clipPath: 'inset(8% 6% 8% 6% round 32px)',
          filter: `blur(${PREMIUM_MOTION.blurSoft}px)`,
        }, {
          scale: 1,
          autoAlpha: 1,
          clipPath: 'inset(0% 0% 0% 0% round 40px)',
          filter: 'blur(0px)',
          duration: 1.35,
          ease: PREMIUM_MOTION.easeMedia,
          clearProps: 'clipPath,filter,opacity,visibility,transform',
          scrollTrigger: {
            trigger: containedMedia,
            start: 'top 84%',
            once: true,
          },
        });

        // Skip continuous parallax on production — it fights equal top/bottom section padding.
        if (!section.classList.contains('production') && !isProcessPinCompensatedSection(section)) {
          gsap.fromTo(containedMedia, {
            y: -12,
          }, {
            y: 12,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: PREMIUM_MOTION.scrub,
            },
          });
        }
      }

      initSectionButtonReveal(section, gsap);
    });
    });
  };

  const initImageCtaScroll = (gsap) => {
    const mobileMedia = gsap.matchMedia();
    mobileMedia.add('(max-width: 767px)', () => () => {});

    mobileMedia.add('(min-width: 768px)', () => {
    gsap.utils.toArray('.hero, .image-cta').forEach((section) => {
      const media = section.querySelector('.hero__media, .image-cta__media');
      const content = section.querySelectorAll([
        '.hero__copy > *',
        '.hero__form',
        '.hero__facts',
        '.image-cta__copy > *',
        '.image-cta__note',
        '.team__stats',
        '.team__copy > *',
        '.team__quote',
        '.team__help',
      ].join(','));

      if (!media) return;

      const isHero = section.classList.contains('hero');

      if (!isProcessPinCompensatedSection(section)) {
        gsap.fromTo(media, {
          backgroundPosition: '50% 42%',
        }, {
          backgroundPosition: '50% 58%',
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'bottom top',
            scrub: PREMIUM_MOTION.scrub,
          },
        });
      }

      if (!isHero) {
        gsap.fromTo(media, {
          scale: 1.12,
          autoAlpha: 0.35,
          clipPath: 'inset(18% 0 0 0)',
          filter: `blur(${PREMIUM_MOTION.blurSoft}px)`,
        }, {
          scale: 1,
          autoAlpha: 1,
          clipPath: 'inset(0% 0% 0% 0%)',
          filter: 'blur(0px)',
          duration: 1.45,
          ease: PREMIUM_MOTION.easeMedia,
          clearProps: 'clipPath,opacity,visibility,transform,filter',
          scrollTrigger: {
            trigger: section,
            start: 'top 86%',
            once: true,
          },
        });
      }

      const contentRoot = getSectionContentRoot(section);
      if (contentRoot && !isHero && !isProcessPinCompensatedSection(section)) {
        // Do not animate filter/opacity on the content root: both break
        // backdrop-filter on nested .glass-card (hero cards stay intact for the same reason).
        gsap.fromTo(contentRoot, {
          y: 28,
        }, {
          y: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'top 55%',
            scrub: PREMIUM_MOTION.scrub,
          },
        });
      }

      if (content.length && !isHero) {
        const contentEls = gsap.utils.toArray(content);
        const glassEls = contentEls.filter((el) => el.classList.contains('glass-card') || el.matches('.team__stats, .team__quote, .team__help, .image-cta__note'));
        const textEls = contentEls.filter((el) => (
          !el.matches('.button, [data-roll-fill-button]')
          && !glassEls.includes(el)
        ));
        const buttonEls = contentEls.filter((el) => el.matches('.button, [data-roll-fill-button]'));

        if (textEls.length) {
          gsap.from(textEls, {
            y: 28,
            autoAlpha: 0,
            filter: `blur(${PREMIUM_MOTION.blur}px)`,
            duration: 1.15,
            stagger: 0.11,
            ease: PREMIUM_MOTION.easeOut,
            clearProps: 'transform,opacity,visibility,filter',
            scrollTrigger: {
              trigger: section,
              start: 'top 74%',
              once: true,
            },
          });
        }

        // Glass cards: fade/slide only — never filter (kills frosted glass)
        if (glassEls.length) {
          gsap.from(glassEls, {
            y: 24,
            autoAlpha: 0,
            duration: 1.05,
            stagger: 0.1,
            ease: PREMIUM_MOTION.easeOut,
            clearProps: 'transform,opacity,visibility',
            scrollTrigger: {
              trigger: section,
              start: 'top 74%',
              once: true,
            },
          });
        }

        if (buttonEls.length) {
          gsap.from(buttonEls, {
            y: 18,
            autoAlpha: 0,
            duration: 0.95,
            delay: 0.18,
            ease: PREMIUM_MOTION.easeSoft,
            clearProps: 'transform,opacity,visibility',
            onComplete: () => {
              buttonEls.forEach((button) => clearButtonAnimatedProps(gsap, button));
            },
            scrollTrigger: {
              trigger: section,
              start: 'top 74%',
              once: true,
            },
          });
        }
      }

      initSectionButtonReveal(section, gsap);
    });
    });
  };

  const initGsap = () => {
    if (!window.gsap) {
      document.documentElement.dataset.gsap = 'missing';
      return;
    }

    const { gsap } = window;
    initHeroFactsRotators(gsap);
    initTurnkeyRotators(gsap);

    if (prefersReducedMotion) {
      document.documentElement.dataset.gsap = 'reduced-motion';
      return;
    }

    document.documentElement.dataset.gsap = 'ready';
    if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);

    initRollFillButtons(gsap);
    initProcessScroll(gsap, window.ScrollTrigger);

    const heroIntroMedia = gsap.matchMedia();
    heroIntroMedia.add('(min-width: 768px)', () => {
      const heroIntro = gsap.timeline({
        defaults: {
          ease: PREMIUM_MOTION.easeOut,
        },
      });

      heroIntro
        .from('.nav', {
          autoAlpha: 0,
          y: -14,
          duration: 1,
        }, 0)
        .from(['.hero__copy > *', '.hero__form', '.hero__facts'], {
          autoAlpha: 0,
          y: 28,
          filter: `blur(${PREMIUM_MOTION.blur}px)`,
          duration: 1.2,
          stagger: 0.12,
          clearProps: 'filter',
        }, 0.18);

      return () => {};
    });

    if (window.ScrollTrigger) {
      initContentSectionScroll(gsap);
      initImageCtaScroll(gsap);
    }

    document.querySelectorAll('.button:not([data-roll-fill-button])').forEach((button) => {
      button.addEventListener('mouseenter', () => {
        gsap.to(button, {
          scale: 1.02,
          duration: 0.35,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      });
      button.addEventListener('mouseleave', () => {
        gsap.to(button, {
          scale: 1,
          duration: 0.4,
          ease: 'power3.out',
          overwrite: 'auto',
          onComplete: () => {
            gsap.set(button, { clearProps: 'transform' });
          },
        });
      });
    });
  };

  const initCardCursor = () => {
    const hoverMedia = window.matchMedia('(hover: hover) and (pointer: fine)');
    const cardSelector = [
      '.feature-tile',
      '.process-card',
      '.product-card',
      '.room-card',
      '.project-card',
      '.news-card',
      '.wellness-card',
      '.documents__grid > article',
      '.testimonials__grid > article',
    ].join(',');

    const cursor = document.createElement('div');
    cursor.className = 'card-cursor';
    cursor.setAttribute('aria-hidden', 'true');
    cursor.innerHTML = '<i class="arrow"></i>';
    document.body.appendChild(cursor);

    let activeCard = null;
    let visible = false;

    const setPosition = (x, y) => {
      cursor.style.left = `${x}px`;
      cursor.style.top = `${y}px`;
    };

    const show = () => {
      if (visible) return;
      visible = true;
      document.body.classList.add('is-card-cursor-active');
      cursor.classList.add('is-visible');
    };

    const hide = () => {
      if (!visible) return;
      visible = false;
      activeCard = null;
      document.body.classList.remove('is-card-cursor-active');
      cursor.classList.remove('is-visible');
    };

    const isUsableTarget = (card) => {
      if (!card || !hoverMedia.matches) return false;
      if (card.closest('.is-dragging')) return false;
      return true;
    };

    const onPointerMove = (event) => {
      if (event.pointerType && event.pointerType !== 'mouse') return;

      setPosition(event.clientX, event.clientY);

      const card = event.target instanceof Element
        ? event.target.closest(cardSelector)
        : null;

      if (!isUsableTarget(card)) {
        if (activeCard) hide();
        return;
      }

      if (activeCard !== card) {
        activeCard = card;
        show();
      }
    };

    const onPointerLeaveWindow = () => {
      hide();
    };

    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onPointerLeaveWindow);

    const syncMedia = () => {
      if (!hoverMedia.matches) hide();
    };

    if (typeof hoverMedia.addEventListener === 'function') {
      hoverMedia.addEventListener('change', syncMedia);
    } else {
      hoverMedia.addListener(syncMedia);
    }
  };

  const refreshScrollTriggersAfterFonts = () => {
    refreshScrollTriggers();
    if (typeof updateNavTheme === 'function') updateNavTheme();
  };

  window.addEventListener('load', refreshScrollTriggers, { once: true });
  document.fonts?.ready?.then(refreshScrollTriggersAfterFonts);
  initGsap();
  initCardCursor();

  if (window.lucide?.createIcons) {
    window.lucide.createIcons({
      attrs: {
        'aria-hidden': 'true',
        focusable: 'false',
        width: '22',
        height: '22',
        'stroke-width': '1.75',
      },
    });
  }

  document.documentElement.dataset.interactive = 'ready';
})();
