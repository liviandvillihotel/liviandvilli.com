// @ts-check
// core interactive behaviors: adaptive header, rooms dropdown, vertical photo rail/lightbox, native dialogs

import {
  addDays,
  buildInquiryMessage,
  buildMailtoInquiryUrl,
  buildWhatsAppInquiryUrl,
  toIsoDate,
  validateStayDates,
} from './hotel-data.js';

/** compacts the fixed header smoothly using hysteresis and raf throttling */
function initAdaptiveHeader() {
  const header = document.getElementById('site-header');
  if (!header) return;

  const enterY = 56;
  const exitY = 16;
  let isScrolled = header.dataset.scrolled === 'true';
  let ticking = false;

  const apply = () => {
    ticking = false;
    // avoid toggling header state while a modal dialog locks scroll
    if (document.querySelector('dialog[open]')) return;
    const y = window.scrollY;
    const next = isScrolled ? y > exitY : y >= enterY;
    if (next !== isScrolled) {
      isScrolled = next;
      header.dataset.scrolled = String(isScrolled);
    }
  };

  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(apply);
    }
  };

  // initialize cleanly even on hash navigation or browser back/forward restore
  isScrolled = window.scrollY >= enterY;
  header.dataset.scrolled = String(isScrolled);

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('pageshow', apply);
  window.addEventListener('resize', onScroll, { passive: true });
}

/** normalizes pathnames so /gallery, /gallery/, and /gallery/index.html match identically */
/** @param {string} rawPath */
function normalizePath(rawPath) {
  const clean = rawPath.replace(/\/index\.html$/i, '/');
  return clean.endsWith('/') ? clean : `${clean}/`;
}

/** keeps desktop and mobile active nav links bolded cleanly across pages and in-page hashes */
function initActiveNavState() {
  const containers = Array.from(
    document.querySelectorAll('.site-nav, .mobile-nav__list')
  );
  if (containers.length === 0) return;

  const syncActiveNav = () => {
    const currentPage = normalizePath(window.location.pathname);
    const currentHash = window.location.hash;

    containers.forEach((container) => {
      const links = Array.from(container.querySelectorAll('a[href]')).filter(
        /** @returns {el is HTMLAnchorElement} */
        (el) => el instanceof HTMLAnchorElement
      );

      /** @type {HTMLAnchorElement | null} */
      let hashMatch = null;
      /** @type {HTMLAnchorElement | null} */
      let pageMatch = null;

      for (const link of links) {
        let resolved;
        try {
          resolved = new URL(link.getAttribute('href') || '', window.location.href);
        } catch {
          continue;
        }
        const linkPage = normalizePath(resolved.pathname);
        if (linkPage !== currentPage) continue;

        if (currentHash && resolved.hash === currentHash) {
          hashMatch = link;
        } else if (!resolved.hash) {
          pageMatch = link;
        }
      }

      const active = hashMatch || pageMatch;
      links.forEach((link) => {
        if (link === active) {
          link.setAttribute('aria-current', 'page');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    });
  };

  syncActiveNav();
  window.addEventListener('hashchange', syncActiveNav);

  // handle clicks on same-page links (e.g. clicking Gallery or Contact again or Home with a hash)
  containers.forEach((container) => {
    container.querySelectorAll('a[href]').forEach((el) => {
      if (!(el instanceof HTMLAnchorElement)) return;
      el.addEventListener('click', () => {
        window.requestAnimationFrame(syncActiveNav);
      });
    });
  });
}

/** manages the full-screen native <dialog> mobile navigation drawer with smooth slide open/close */
function initMobileNavDialog() {
  const dialog = document.getElementById('mobile-nav-dialog');
  const openBtn = document.getElementById('mobile-menu-open');
  const closeBtn = document.getElementById('mobile-menu-close');

  if (
    !(dialog instanceof HTMLDialogElement) ||
    !(openBtn instanceof HTMLButtonElement) ||
    !(closeBtn instanceof HTMLButtonElement)
  ) {
    return;
  }

  const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let closingTimer = 0;
  let openFrame = 0;

  const cancelOpenFrames = () => {
    if (openFrame) {
      window.cancelAnimationFrame(openFrame);
      openFrame = 0;
    }
  };

  /** @param {() => void} [onClosed] */
  const closeWithTransition = (onClosed) => {
    cancelOpenFrames();
    if (!dialog.open) {
      onClosed?.();
      return;
    }
    window.clearTimeout(closingTimer);
    delete dialog.dataset.open;
    openBtn.setAttribute('aria-expanded', 'false');

    if (prefersReducedMotion()) {
      if (dialog.open) dialog.close();
      onClosed?.();
      return;
    }

    closingTimer = window.setTimeout(() => {
      if (dialog.open) dialog.close();
      onClosed?.();
    }, 320);
  };

  const openMenu = () => {
    cancelOpenFrames();
    window.clearTimeout(closingTimer);
    delete dialog.dataset.open;
    if (!dialog.open) dialog.showModal();
    openBtn.setAttribute('aria-expanded', 'true');

    if (prefersReducedMotion()) {
      dialog.dataset.open = 'true';
      return;
    }

    openFrame = window.requestAnimationFrame(() => {
      openFrame = window.requestAnimationFrame(() => {
        openFrame = 0;
        if (dialog.open) dialog.dataset.open = 'true';
      });
    });
  };

  openBtn.addEventListener('click', openMenu);
  closeBtn.addEventListener('click', () => closeWithTransition());

  // handle every link inside the mobile drawer so it slides shut smoothly before redirecting
  dialog.querySelectorAll('a[href]').forEach((el) => {
    if (!(el instanceof HTMLAnchorElement)) return;
    el.addEventListener('click', (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        el.target === '_blank'
      ) {
        return;
      }

      let resolved;
      try {
        resolved = new URL(el.href, window.location.href);
      } catch {
        return;
      }

      if (resolved.origin !== window.location.origin) return;

      const samePage = normalizePath(resolved.pathname) === normalizePath(window.location.pathname);
      if (samePage) {
        if (!resolved.hash || resolved.hash === window.location.hash) {
          event.preventDefault();
          closeWithTransition();
        } else {
          closeWithTransition();
        }
        return;
      }

      event.preventDefault();
      document.documentElement.classList.add('is-navigating');
      closeWithTransition(() => {
        window.location.href = resolved.href;
      });
    });
  });

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeWithTransition();
  });

  dialog.addEventListener('close', () => {
    window.clearTimeout(closingTimer);
    delete dialog.dataset.open;
    openBtn.setAttribute('aria-expanded', 'false');
    openBtn.focus();
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      closeWithTransition();
    }
  });
}

/** manages the amangalla-inspired calm mixed-aspect slideshow with seamless circular looping */
function initHouseGallery() {
  const root = document.getElementById('house-slideshow');
  const viewport = root?.querySelector('.aman-gallery__viewport');
  const track = document.getElementById('house-slideshow-track');
  const segments = Array.from(document.querySelectorAll('[data-slide-goto]')).filter(
    /** @returns {el is HTMLButtonElement} */
    (el) => el instanceof HTMLButtonElement
  );

  if (
    !(root instanceof HTMLElement) ||
    !(viewport instanceof HTMLElement) ||
    !(track instanceof HTMLElement)
  ) {
    return;
  }

  const originalSlides = Array.from(track.querySelectorAll('.aman-slide')).filter(
    /** @returns {el is HTMLElement} */
    (el) => el instanceof HTMLElement
  );
  const count = originalSlides.length;
  if (count === 0) return;

  // clone a full viewport + peek buffer on both edges so end-to-start wraps never rewind or gap
  const cloneCount = Math.min(5, count);
  for (let i = count - cloneCount; i < count; i++) {
    const clone = /** @type {HTMLElement} */ (originalSlides[i].cloneNode(true));
    clone.dataset.clone = 'before';
    track.insertBefore(clone, track.firstChild);
  }
  for (let i = 0; i < cloneCount; i++) {
    const clone = /** @type {HTMLElement} */ (originalSlides[i].cloneNode(true));
    clone.dataset.clone = 'after';
    track.appendChild(clone);
  }

  const allSlides = Array.from(track.querySelectorAll('.aman-slide')).filter(
    /** @returns {el is HTMLElement} */
    (el) => el instanceof HTMLElement
  );

  let domIndex = cloneCount;
  let snapTimer = 0;
  let pendingWrap = false;

  /** how many centered active photos sit fully opaque at the current viewport width */
  const getVisibleCount = () => {
    if (window.innerWidth >= 1024) return 4;
    if (window.innerWidth >= 672) return 2;
    return 1;
  };

  /** @param {number} idx */
  const realIndexOf = (idx) => (((idx - cloneCount) % count) + count) % count;

  /** @param {number} idx */
  const getTargetLeft = (idx) => {
    const visibleCount = getVisibleCount();
    const firstEl = allSlides[idx];
    const lastEl = allSlides[idx + visibleCount - 1] || firstEl;
    if (!firstEl || !lastEl) return 0;
    const groupCenter = (firstEl.offsetLeft + lastEl.offsetLeft + lastEl.offsetWidth) / 2;
    return Math.round(Math.max(0, groupCenter - viewport.clientWidth / 2));
  };

  /** @param {number} idx */
  const updateRoles = (idx) => {
    const lastActive = idx + getVisibleCount() - 1;
    allSlides.forEach((slide, i) => {
      if (i < idx) {
        slide.dataset.role = 'peek-prev';
        slide.setAttribute('role', 'button');
        slide.setAttribute('tabindex', '0');
        slide.setAttribute('aria-label', 'Previous slide');
      } else if (i > lastActive) {
        slide.dataset.role = 'peek-next';
        slide.setAttribute('role', 'button');
        slide.setAttribute('tabindex', '0');
        slide.setAttribute('aria-label', 'Next slide');
      } else {
        slide.dataset.role = 'active';
        slide.removeAttribute('role');
        slide.removeAttribute('tabindex');
        slide.removeAttribute('aria-label');
      }
    });

    const activeReal = realIndexOf(idx);
    segments.forEach((seg, i) => {
      seg.setAttribute('aria-current', i === activeReal ? 'true' : 'false');
    });
  };

  const clearSnap = () => {
    window.clearTimeout(snapTimer);
    pendingWrap = false;
  };

  /** silently jumps from a cloned edge slide onto its pixel-identical real slide with zero opacity blink */
  const commitWrap = () => {
    if (!pendingWrap) return;
    clearSnap();
    const wrapped = cloneCount + realIndexOf(domIndex);
    if (wrapped !== domIndex) {
      track.dataset.snapping = 'true';
      domIndex = wrapped;
      updateRoles(domIndex);
      viewport.scrollTo({ left: getTargetLeft(domIndex), behavior: 'instant' });
      // flush style/layout synchronously while transitions are disabled so opacity never fades 0.34 -> 1
      void track.offsetWidth;
      delete track.dataset.snapping;
    }
  };

  /** @param {number} delta */
  const step = (delta) => {
    // if user clicks rapidly while a wrap snap is pending, normalize first so clones never run out
    commitWrap();
    domIndex += delta;
    updateRoles(domIndex);
    viewport.scrollTo({ left: getTargetLeft(domIndex), behavior: 'smooth' });

    if (domIndex >= cloneCount + count || domIndex < cloneCount) {
      pendingWrap = true;
      viewport.addEventListener('scrollend', commitWrap, { once: true });
      snapTimer = window.setTimeout(commitWrap, 480);
    }
  };

  /** @param {number} targetReal */
  const goToSegment = (targetReal) => {
    clearSnap();
    domIndex = cloneCount + (((targetReal % count) + count) % count);
    updateRoles(domIndex);
    viewport.scrollTo({ left: getTargetLeft(domIndex), behavior: 'smooth' });
  };

  // clicking a faded outer peek glides left/right seamlessly; clicking an active photo does nothing
  allSlides.forEach((slide) => {
    slide.addEventListener('click', () => {
      if (slide.dataset.role === 'peek-prev') {
        step(-1);
      } else if (slide.dataset.role === 'peek-next') {
        step(1);
      }
    });

    slide.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      if (slide.dataset.role === 'peek-prev') {
        event.preventDefault();
        step(-1);
      } else if (slide.dataset.role === 'peek-next') {
        event.preventDefault();
        step(1);
      }
    });
  });

  segments.forEach((seg) => {
    seg.addEventListener('click', () => {
      goToSegment(Number(seg.dataset.slideGoto || '0'));
    });
  });

  // touch swipe support on mobile/tablet
  let touchStartX = 0;
  viewport.addEventListener(
    'touchstart',
    (event) => {
      touchStartX = event.touches[0]?.clientX ?? 0;
    },
    { passive: true }
  );
  viewport.addEventListener(
    'touchend',
    (event) => {
      const endX = event.changedTouches[0]?.clientX ?? touchStartX;
      const delta = endX - touchStartX;
      if (Math.abs(delta) > 40) {
        step(delta < 0 ? 1 : -1);
      }
    },
    { passive: true }
  );

  window.addEventListener('resize', () => {
    clearSnap();
    domIndex = cloneCount + realIndexOf(domIndex);
    updateRoles(domIndex);
    viewport.scrollTo({ left: getTargetLeft(domIndex), behavior: 'instant' });
  });

  // wait one frame so layout dimensions settle before centering
  requestAnimationFrame(() => {
    updateRoles(domIndex);
    viewport.scrollTo({ left: getTargetLeft(domIndex), behavior: 'instant' });
  });
}

/** manages the grid-only gallery page load-more pagination and pure amangalla-style photo viewer */
function initGalleryPage() {
  const grid = document.getElementById('gallery-grid');
  if (!(grid instanceof HTMLElement)) return;

  const tiles = Array.from(grid.querySelectorAll('.gallery-tile')).filter(
    /** @returns {el is HTMLButtonElement} */
    (el) => el instanceof HTMLButtonElement
  );
  const count = tiles.length;
  if (count === 0) return;

  const loadMoreBtn = document.getElementById('gallery-load-more');
  const loadMoreWrap = loadMoreBtn?.parentElement;

  const syncLoadMore = () => {
    if (!(loadMoreBtn instanceof HTMLButtonElement)) return;
    const remaining = tiles.filter((tile) => tile.hidden).length;
    if (remaining <= 0) {
      if (loadMoreWrap) loadMoreWrap.hidden = true;
      return;
    }
    const batchSize = Math.max(1, Number(loadMoreBtn.dataset.batchSize || '10'));
    loadMoreBtn.textContent = `Load ${Math.min(batchSize, remaining)} more`;
  };

  if (loadMoreBtn instanceof HTMLButtonElement) {
    loadMoreBtn.addEventListener('click', () => {
      const batchSize = Math.max(1, Number(loadMoreBtn.dataset.batchSize || '10'));
      const hiddenTiles = tiles.filter((tile) => tile.hidden).slice(0, batchSize);
      hiddenTiles.forEach((tile) => {
        tile.hidden = false;
        tile.classList.add('gallery-tile--revealed');
      });
      syncLoadMore();
    });
    syncLoadMore();
  }

  const dialog = document.getElementById('photo-lightbox');
  const closeBtn = document.getElementById('lightbox-close');
  const lbPrev = document.getElementById('lightbox-prev');
  const lbNext = document.getElementById('lightbox-next');
  const imgEl = document.getElementById('lightbox-img');
  const stageEl = dialog?.querySelector('.lightbox__stage');

  if (
    !(dialog instanceof HTMLDialogElement) ||
    !(closeBtn instanceof HTMLButtonElement) ||
    !(lbPrev instanceof HTMLButtonElement) ||
    !(lbNext instanceof HTMLButtonElement)
  ) {
    return;
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let currentIndex = 0;
  let closingTimer = 0;
  /** @type {HTMLElement | null} */
  let lastTrigger = null;

  /** @param {number} idx */
  const showSlide = (idx) => {
    if (!(imgEl instanceof HTMLImageElement)) return;
    currentIndex = (idx + count) % count;
    const tile = tiles[currentIndex];
    const tileImg = tile.querySelector('img');
    imgEl.src = tile.dataset.fullSrc || tileImg?.getAttribute('src') || '';
    imgEl.alt = tileImg?.getAttribute('alt') || '';
  };

  const closeWithTransition = () => {
    if (!dialog.open || dialog.dataset.closing === 'true') return;
    if (reducedMotion) {
      dialog.close();
      return;
    }
    dialog.dataset.closing = 'true';
    window.clearTimeout(closingTimer);
    closingTimer = window.setTimeout(() => {
      delete dialog.dataset.closing;
      if (dialog.open) dialog.close();
    }, 220);
  };

  tiles.forEach((tile) => {
    tile.addEventListener('click', () => {
      lastTrigger = tile;
      window.clearTimeout(closingTimer);
      delete dialog.dataset.closing;
      showSlide(Number(tile.dataset.galleryIndex || '0'));
      dialog.showModal();
    });
  });

  lbPrev.addEventListener('click', () => showSlide(currentIndex - 1));
  lbNext.addEventListener('click', () => showSlide(currentIndex + 1));
  closeBtn.addEventListener('click', closeWithTransition);

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeWithTransition();
  });

  dialog.addEventListener('close', () => {
    window.clearTimeout(closingTimer);
    delete dialog.dataset.closing;
    lastTrigger?.focus();
  });

  // close when tapping dark backdrop outside the photo
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog || event.target === stageEl) {
      closeWithTransition();
    }
  });

  // swipe left/right inside the full-screen viewer on mobile
  let lbTouchStartX = 0;
  dialog.addEventListener(
    'touchstart',
    (event) => {
      lbTouchStartX = event.touches[0]?.clientX ?? 0;
    },
    { passive: true }
  );
  dialog.addEventListener(
    'touchend',
    (event) => {
      const endX = event.changedTouches[0]?.clientX ?? lbTouchStartX;
      const delta = endX - lbTouchStartX;
      if (Math.abs(delta) > 40) {
        showSlide(delta < 0 ? currentIndex + 1 : currentIndex - 1);
      }
    },
    { passive: true }
  );

  document.addEventListener('keydown', (event) => {
    if (!dialog.open) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      showSlide(currentIndex - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      showSlide(currentIndex + 1);
    }
  });
}

/**
 * wires shared stay-date validation and live preview onto any inquiry form
 * @param {HTMLFormElement} form
 */
function bindInquiryForm(form) {
  const checkInEl =
    form.querySelector('[data-inquiry-checkin]') ||
    form.querySelector('#concierge-checkin');
  const checkOutEl =
    form.querySelector('[data-inquiry-checkout]') ||
    form.querySelector('#concierge-checkout');
  const guestsEl =
    form.querySelector('[data-inquiry-guests]') ||
    form.querySelector('#concierge-guests');
  const roomEl =
    form.querySelector('[data-inquiry-room]') ||
    form.querySelector('#concierge-room');
  const noteEl =
    form.querySelector('[data-inquiry-note]') ||
    form.querySelector('#concierge-note');
  const nightsEl =
    form.querySelector('[data-inquiry-nights]') ||
    form.querySelector('#concierge-nights');
  const previewEl =
    form.querySelector('[data-inquiry-preview]') ||
    form.querySelector('#concierge-preview');
  const errorEl =
    form.querySelector('[data-inquiry-error]') ||
    form.querySelector('#concierge-error');
  const emailBtn =
    form.querySelector('[data-inquiry-email]') ||
    form.querySelector('#concierge-email-btn');

  if (
    !(checkInEl instanceof HTMLInputElement) ||
    !(checkOutEl instanceof HTMLInputElement) ||
    !(guestsEl instanceof HTMLSelectElement) ||
    !(roomEl instanceof HTMLSelectElement) ||
    !(noteEl instanceof HTMLTextAreaElement)
  ) {
    return null;
  }

  const today = toIsoDate(new Date());
  checkInEl.min = today;
  checkInEl.value = addDays(today, 2);
  checkOutEl.min = addDays(checkInEl.value, 1);
  checkOutEl.value = addDays(today, 4);

  const readInput = () => ({
    checkIn: checkInEl.value,
    checkOut: checkOutEl.value,
    guests: guestsEl.value,
    room: roomEl.value,
    note: noteEl.value,
  });

  const syncPreview = () => {
    const input = readInput();
    const validation = validateStayDates(input.checkIn, input.checkOut);

    if (nightsEl) {
      nightsEl.textContent = validation.ok
        ? `${validation.nights} ${validation.nights === 1 ? 'night' : 'nights'}`
        : 'select dates';
    }

    if (previewEl) {
      previewEl.textContent = buildInquiryMessage(input).body;
    }

    if (errorEl instanceof HTMLElement && validation.ok) {
      errorEl.hidden = true;
      errorEl.textContent = '';
    }
  };

  checkInEl.addEventListener('change', () => {
    if (checkInEl.value) {
      const minOut = addDays(checkInEl.value, 1);
      checkOutEl.min = minOut;
      if (!checkOutEl.value || checkOutEl.value <= checkInEl.value) {
        checkOutEl.value = minOut;
      }
    }
    syncPreview();
  });

  [checkOutEl, guestsEl, roomEl, noteEl].forEach((el) => {
    el.addEventListener('input', syncPreview);
    el.addEventListener('change', syncPreview);
  });

  /** @param {'whatsapp' | 'email'} channel */
  const submitInquiry = (channel) => {
    const input = readInput();
    const validation = validateStayDates(input.checkIn, input.checkOut);

    if (!validation.ok) {
      if (errorEl instanceof HTMLElement) {
        errorEl.textContent = validation.error || 'Please verify your dates.';
        errorEl.hidden = false;
      }
      checkOutEl.focus();
      return;
    }

    if (channel === 'whatsapp') {
      const url = buildWhatsAppInquiryUrl(input);
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      window.location.href = buildMailtoInquiryUrl(input);
    }
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submitInquiry('whatsapp');
  });

  if (emailBtn instanceof HTMLButtonElement) {
    emailBtn.addEventListener('click', () => {
      submitInquiry('email');
    });
  }

  syncPreview();

  return {
    /**
     * optionally selects a room option and refreshes the preview message
     * @param {string} [preselectedRoom]
     */
    selectRoom(preselectedRoom) {
      if (preselectedRoom) {
        const match = Array.from(roomEl.options).find((opt) => opt.value === preselectedRoom);
        if (match) roomEl.value = match.value;
      }
      syncPreview();
    },
  };
}

/** manages the native <dialog> cross-platform concierge (right drawer on desktop, bottom sheet on mobile) */
function initConciergeDialog() {
  const dialog = document.getElementById('concierge-dialog');
  const closeBtn = document.getElementById('concierge-close');
  const form = document.getElementById('concierge-form');

  if (
    !(dialog instanceof HTMLDialogElement) ||
    !(closeBtn instanceof HTMLButtonElement) ||
    !(form instanceof HTMLFormElement)
  ) {
    return;
  }

  const formController = bindInquiryForm(form);
  if (!formController) return;

  const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let closingTimer = 0;
  let openFrame = 0;

  const cancelOpenFrames = () => {
    if (openFrame) {
      window.cancelAnimationFrame(openFrame);
      openFrame = 0;
    }
  };

  /** @type {HTMLElement | null} */
  let lastTrigger = null;

  const closeConcierge = () => {
    cancelOpenFrames();
    if (!dialog.open) return;
    window.clearTimeout(closingTimer);
    delete dialog.dataset.open;

    if (prefersReducedMotion()) {
      dialog.close();
      return;
    }

    closingTimer = window.setTimeout(() => {
      if (dialog.open) dialog.close();
    }, 300);
  };

  /**
   * opens the concierge overlay with an optional preselected room
   * @param {string} [preselectedRoom]
   * @param {HTMLElement | null} [trigger]
   */
  const openConcierge = (preselectedRoom, trigger = null) => {
    cancelOpenFrames();
    window.clearTimeout(closingTimer);
    delete dialog.dataset.open;
    lastTrigger = trigger;
    formController.selectRoom(preselectedRoom);
    if (!dialog.open) dialog.showModal();

    if (prefersReducedMotion()) {
      dialog.dataset.open = 'true';
      return;
    }

    openFrame = window.requestAnimationFrame(() => {
      openFrame = window.requestAnimationFrame(() => {
        openFrame = 0;
        if (dialog.open) dialog.dataset.open = 'true';
      });
    });
  };

  document.querySelectorAll('[data-open-concierge]').forEach((node) => {
    if (!(node instanceof HTMLElement)) return;
    node.addEventListener('click', () => {
      openConcierge(node.dataset.openConcierge || undefined, node);
    });
  });

  closeBtn.addEventListener('click', closeConcierge);

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeConcierge();
  });

  dialog.addEventListener('close', () => {
    window.clearTimeout(closingTimer);
    delete dialog.dataset.open;
    lastTrigger?.focus();
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      closeConcierge();
    }
  });
}

/** adds a top loading indicator and smooth exit fade for internal page redirects */
function initPageTransitions() {
  const clearTransitionState = () => {
    document.documentElement.classList.remove('is-navigating', 'is-leaving');
    document.querySelectorAll('dialog').forEach((node) => {
      if (node instanceof HTMLDialogElement && !node.open) {
        delete node.dataset.open;
      }
    });
  };

  // reset transition classes when restored from browser back/forward cache
  window.addEventListener('pageshow', clearTransitionState);
  clearTransitionState();

  const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.addEventListener('click', (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const target = event.target;
    if (!(target instanceof Element)) return;
    const link = target.closest('a[href]');
    if (!(link instanceof HTMLAnchorElement)) return;
    if (link.closest('#mobile-nav-dialog')) return;
    if (link.target === '_blank' || link.hasAttribute('download')) return;

    let resolved;
    try {
      resolved = new URL(link.href, window.location.href);
    } catch {
      return;
    }

    if (resolved.origin !== window.location.origin) return;
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') return;

    const samePage = normalizePath(resolved.pathname) === normalizePath(window.location.pathname);
    if (samePage) return;

    document.documentElement.classList.add('is-navigating');

    if (!prefersReducedMotion()) {
      event.preventDefault();
      document.documentElement.classList.add('is-leaving');
      window.setTimeout(() => {
        window.location.href = resolved.href;
      }, 140);
    }
  });
}

/** binds inline stay inquiry forms outside the concierge dialog */
function initInlineInquiryForms() {
  document.querySelectorAll('[data-inquiry-form]').forEach((node) => {
    if (!(node instanceof HTMLFormElement)) return;
    if (node.closest('#concierge-dialog')) return;
    bindInquiryForm(node);
  });
}

/** progressively reveals sections as the guest scrolls without hiding content if js fails */
function initScrollReveal() {
  document.documentElement.classList.add('js-ready');
  const elements = document.querySelectorAll('.reveal');
  if (elements.length === 0) return;

  if (!('IntersectionObserver' in window)) {
    elements.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0.05 }
  );

  elements.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.95) {
      el.classList.add('is-visible');
    } else {
      observer.observe(el);
    }
  });
}

/** keeps footer copyright year accurate automatically */
function initCurrentYear() {
  const year = String(new Date().getFullYear());
  document.querySelectorAll('[data-current-year]').forEach((el) => {
    el.textContent = year;
  });
}

initAdaptiveHeader();
initActiveNavState();
initMobileNavDialog();
initHouseGallery();
initGalleryPage();
initConciergeDialog();
initInlineInquiryForms();
initScrollReveal();
initPageTransitions();
initCurrentYear();
