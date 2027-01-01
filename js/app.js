// @ts-check
// core interactive behaviors: header shadow, nav state, availability bar, gallery lightbox, native dialogs

import {
  addDays,
  buildInquiryMessage,
  buildMailtoInquiryUrl,
  buildWhatsAppInquiryUrl,
  toIsoDate,
  validateStayDates,
} from './hotel-data.js';

/** toggles a subtle bottom shadow on the sticky white header once scrolled */
function initAdaptiveHeader() {
  const header = document.getElementById('site-header');
  if (!header) return;

  let isScrolled = false;
  let ticking = false;

  const apply = () => {
    ticking = false;
    if (document.querySelector('dialog[open]')) return;
    const next = window.scrollY > 12;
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

  apply();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('pageshow', apply);
}

/** normalizes pathnames so /gallery, /gallery/, and /gallery/index.html match identically */
/** @param {string} rawPath */
function normalizePath(rawPath) {
  const clean = rawPath.replace(/\/index\.html$/i, '/');
  return clean.endsWith('/') ? clean : `${clean}/`;
}

/** keeps desktop and mobile active nav pills synced cleanly across pages */
function initActiveNavState() {
  const containers = Array.from(
    document.querySelectorAll('.site-nav, .mobile-nav__list')
  );
  if (containers.length === 0) return;

  const syncActiveNav = () => {
    const currentPage = normalizePath(window.location.pathname);

    containers.forEach((container) => {
      const links = Array.from(container.querySelectorAll('a[href]')).filter(
        /** @returns {el is HTMLAnchorElement} */
        (el) => el instanceof HTMLAnchorElement
      );

      for (const link of links) {
        let resolved;
        try {
          resolved = new URL(link.getAttribute('href') || '', window.location.href);
        } catch {
          continue;
        }
        const match = normalizePath(resolved.pathname) === currentPage && !resolved.hash;
        if (match) {
          link.setAttribute('aria-current', 'page');
        } else {
          link.removeAttribute('aria-current');
        }
      }
    });
  };

  syncActiveNav();
}

/** manages the clean white mobile navigation drawer with smooth slide transitions */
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
    }, 280);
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

      if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') return;
      if (resolved.origin !== window.location.origin) return;

      const samePage = normalizePath(resolved.pathname) === normalizePath(window.location.pathname);
      if (samePage) {
        if (!resolved.hash || resolved.hash === window.location.hash) {
          event.preventDefault();
        }
        closeWithTransition();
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

/** wires the compact homepage direct availability bar straight into whatsapp */
function initAvailabilityBar() {
  const form = document.querySelector('[data-avail-bar]');
  if (!(form instanceof HTMLFormElement)) return;

  const checkInEl = form.querySelector('[data-avail-checkin]');
  const checkOutEl = form.querySelector('[data-avail-checkout]');
  const comboEl = form.querySelector('[data-avail-combo]');
  const errorEl = document.querySelector('[data-avail-error]');
  const emailLink = document.querySelector('[data-avail-email]');

  if (
    !(checkInEl instanceof HTMLInputElement) ||
    !(checkOutEl instanceof HTMLInputElement) ||
    !(comboEl instanceof HTMLSelectElement)
  ) {
    return;
  }

  const today = toIsoDate(new Date());
  checkInEl.min = today;
  checkInEl.value = addDays(today, 2);
  checkOutEl.min = addDays(checkInEl.value, 1);
  checkOutEl.value = addDays(today, 4);

  const syncEmailHref = () => {
    if (!(emailLink instanceof HTMLAnchorElement)) return;
    const validation = validateStayDates(checkInEl.value, checkOutEl.value);
    if (!validation.ok) return;
    const [room = '1 private room', guests = '2 guests'] = comboEl.value.split('|');
    emailLink.href = buildMailtoInquiryUrl({
      checkIn: checkInEl.value,
      checkOut: checkOutEl.value,
      room,
      guests,
    });
  };

  const clearError = () => {
    if (errorEl instanceof HTMLElement) {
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
    clearError();
    syncEmailHref();
  });

  checkOutEl.addEventListener('change', () => {
    clearError();
    syncEmailHref();
  });

  comboEl.addEventListener('change', syncEmailHref);

  syncEmailHref();

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const validation = validateStayDates(checkInEl.value, checkOutEl.value);
    if (!validation.ok) {
      if (errorEl instanceof HTMLElement) {
        errorEl.textContent = validation.error || 'Please verify your dates.';
        errorEl.hidden = false;
      }
      checkOutEl.focus();
      return;
    }

    const [room = '1 private room', guests = '2 guests'] = comboEl.value.split('|');
    const url = buildWhatsAppInquiryUrl({
      checkIn: checkInEl.value,
      checkOut: checkOutEl.value,
      room,
      guests,
    });
    window.open(url, '_blank', 'noopener,noreferrer');
  });
}

/** manages the gallery page full-screen zero-caption photo viewer */
function initGalleryPage() {
  const grid = document.getElementById('gallery-grid');
  if (!(grid instanceof HTMLElement)) return;

  const tiles = Array.from(grid.querySelectorAll('.gallery-tile')).filter(
    /** @returns {el is HTMLButtonElement} */
    (el) => el instanceof HTMLButtonElement
  );
  const count = tiles.length;
  if (count === 0) return;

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
    }, 200);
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

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog || event.target === stageEl) {
      closeWithTransition();
    }
  });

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
 * wires shared stay-date validation, 2-guests-per-room guard, and live preview onto an inquiry form
 * @param {HTMLFormElement} form
 */
function bindInquiryForm(form) {
  const checkInEl = form.querySelector('[data-inquiry-checkin]');
  const checkOutEl = form.querySelector('[data-inquiry-checkout]');
  const guestsEl = form.querySelector('[data-inquiry-guests]');
  const roomEl = form.querySelector('[data-inquiry-room]');
  const noteEl = form.querySelector('[data-inquiry-note]');
  const nightsEl = form.querySelector('[data-inquiry-nights]');
  const previewEl = form.querySelector('[data-inquiry-preview]');
  const errorEl = form.querySelector('[data-inquiry-error]');
  const emailBtn = form.querySelector('[data-inquiry-email]');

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

  // keep guest count aligned with the actual 2-guests-per-room house capacity
  guestsEl.addEventListener('change', () => {
    const guestCount = Number.parseInt(guestsEl.value, 10) || 1;
    if (guestCount > 2 && roomEl.value === '1 private room') {
      roomEl.value = '2 private rooms';
    }
    syncPreview();
  });

  roomEl.addEventListener('change', () => {
    const guestCount = Number.parseInt(guestsEl.value, 10) || 1;
    if (roomEl.value === '1 private room' && guestCount > 2) {
      guestsEl.value = '2 guests';
    }
    syncPreview();
  });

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

  [checkOutEl, noteEl].forEach((el) => {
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
      window.open(buildWhatsAppInquiryUrl(input), '_blank', 'noopener,noreferrer');
    } else {
      window.location.href = buildMailtoInquiryUrl(input);
    }
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submitInquiry('whatsapp');
  });

  if (emailBtn instanceof HTMLButtonElement) {
    emailBtn.addEventListener('click', () => submitInquiry('email'));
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

/** manages the native <dialog> direct inquiry sheet (bottom sheet mobile / right drawer desktop) */
function initInquiryDialog() {
  const dialog = document.getElementById('inquiry-dialog');
  const closeBtn = document.getElementById('inquiry-close');
  const form = document.getElementById('inquiry-dialog-form');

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

  const closeDialog = () => {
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
    }, 260);
  };

  /**
   * opens the inquiry overlay with an optional preselected room
   * @param {string} [preselectedRoom]
   * @param {HTMLElement | null} [trigger]
   */
  const openDialog = (preselectedRoom, trigger = null) => {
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

  document.querySelectorAll('[data-open-inquiry]').forEach((node) => {
    if (!(node instanceof HTMLElement)) return;
    node.addEventListener('click', () => {
      openDialog(node.dataset.openInquiry || undefined, node);
    });
  });

  closeBtn.addEventListener('click', closeDialog);

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeDialog();
  });

  dialog.addEventListener('close', () => {
    window.clearTimeout(closingTimer);
    delete dialog.dataset.open;
    lastTrigger?.focus();
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      closeDialog();
    }
  });
}

/** binds inline stay inquiry forms outside the modal dialog and smooth-focuses inline anchor links */
function initInlineInquiryForms() {
  document.querySelectorAll('[data-inquiry-form]').forEach((node) => {
    if (!(node instanceof HTMLFormElement)) return;
    if (node.closest('#inquiry-dialog')) return;
    bindInquiryForm(node);
  });

  document.querySelectorAll('a[href="#contact-inquiry-form"]').forEach((link) => {
    if (!(link instanceof HTMLAnchorElement)) return;
    link.addEventListener('click', (event) => {
      const target = document.getElementById('contact-inquiry-form');
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const firstInput = document.getElementById('contact-checkin');
      if (firstInput instanceof HTMLInputElement) {
        window.setTimeout(() => firstInput.focus({ preventScroll: true }), 260);
      }
    });
  });
}

/** adds a calm top loading bar and smooth exit fade for internal page links */
function initPageTransitions() {
  const clearTransitionState = () => {
    document.documentElement.classList.remove('is-navigating', 'is-leaving');
    document.querySelectorAll('dialog').forEach((node) => {
      if (node instanceof HTMLDialogElement && !node.open) {
        delete node.dataset.open;
      }
    });
  };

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
      }, 130);
    }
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
initAvailabilityBar();
initGalleryPage();
initInquiryDialog();
initInlineInquiryForms();
initScrollReveal();
initPageTransitions();
initCurrentYear();
