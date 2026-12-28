// @ts-check
// core interactive behaviors: adaptive header, rooms dropdown, vertical photo rail/lightbox, native dialogs

import {
  addDays,
  buildInquiryMessage,
  buildMailtoInquiryUrl,
  buildWhatsAppInquiryUrl,
  generateInquiryRef,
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

/** keeps desktop and mobile active nav links bolded cleanly across pages and in-page hashes */
function initActiveNavState() {
  const containers = Array.from(
    document.querySelectorAll('.site-nav, .mobile-nav__list')
  );
  if (containers.length === 0) return;

  /** @param {string} rawPath */
  const pageName = (rawPath) => {
    const last = rawPath.split('/').pop() || '';
    return last === '' ? 'index.html' : last;
  };

  const syncActiveNav = () => {
    const currentPage = pageName(window.location.pathname);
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
        const linkPage = pageName(resolved.pathname);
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

/** manages the full-screen native <dialog> mobile navigation overlay */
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

  openBtn.addEventListener('click', () => {
    dialog.showModal();
    openBtn.setAttribute('aria-expanded', 'true');
  });

  closeBtn.addEventListener('click', () => {
    dialog.close();
  });

  // close mobile menu automatically when user selects an in-page hash link like #house
  dialog.querySelectorAll('a[href*="#"]').forEach((link) => {
    link.addEventListener('click', () => {
      dialog.close();
    });
  });

  dialog.addEventListener('close', () => {
    openBtn.setAttribute('aria-expanded', 'false');
    openBtn.focus();
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });
}

/** manages the amangalla-inspired calm mixed-aspect slideshow (zero arrows, zero popup modal) */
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

  // clone edge slides before and after so left/right peeking slides always appear smoothly
  const cloneCount = Math.min(3, count);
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

  let activeIndex = 0;

  /** how many centered active photos sit fully opaque at the current viewport width */
  const getVisibleCount = () => {
    if (window.innerWidth >= 1024) return 4;
    if (window.innerWidth >= 672) return 2;
    return 1;
  };

  /**
   * scrolls the viewport so the active slice sits centered with left & right peeking slides
   * uses viewport.scrollTo instead of inline transform so strict style-src 'self' csp holds
   * @param {boolean} [instant]
   */
  const renderSlideshow = (instant = false) => {
    const visibleCount = getVisibleCount();
    const firstActiveDomIdx = cloneCount + activeIndex;
    const lastActiveDomIdx = firstActiveDomIdx + visibleCount - 1;

    const firstEl = allSlides[firstActiveDomIdx];
    const lastEl = allSlides[lastActiveDomIdx] || firstEl;
    if (!firstEl || !lastEl) return;

    const groupLeft = firstEl.offsetLeft;
    const groupRight = lastEl.offsetLeft + lastEl.offsetWidth;
    const groupCenter = (groupLeft + groupRight) / 2;
    const targetLeft = Math.max(0, groupCenter - viewport.clientWidth / 2);

    viewport.scrollTo({
      left: Math.round(targetLeft),
      behavior: instant ? 'instant' : 'smooth',
    });

    // only faded outer peeks act as slide controls; active center photos stay calm and non-interactive
    allSlides.forEach((slide, idx) => {
      if (idx < firstActiveDomIdx) {
        slide.dataset.role = 'peek-prev';
        slide.setAttribute('role', 'button');
        slide.setAttribute('tabindex', '0');
        slide.setAttribute('aria-label', 'Previous slide');
      } else if (idx > lastActiveDomIdx) {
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

    segments.forEach((seg, idx) => {
      seg.setAttribute('aria-current', idx === activeIndex ? 'true' : 'false');
    });
  };

  /** @param {number} nextIndex */
  const goTo = (nextIndex) => {
    activeIndex = (nextIndex + count) % count;
    renderSlideshow(false);
  };

  // clicking a faded outer peek glides left/right like amangalla; clicking an active photo does nothing
  allSlides.forEach((slide) => {
    slide.addEventListener('click', () => {
      if (slide.dataset.role === 'peek-prev') {
        goTo(activeIndex - 1);
      } else if (slide.dataset.role === 'peek-next') {
        goTo(activeIndex + 1);
      }
    });

    slide.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      if (slide.dataset.role === 'peek-prev') {
        event.preventDefault();
        goTo(activeIndex - 1);
      } else if (slide.dataset.role === 'peek-next') {
        event.preventDefault();
        goTo(activeIndex + 1);
      }
    });
  });

  segments.forEach((seg) => {
    seg.addEventListener('click', () => {
      goTo(Number(seg.dataset.slideGoto || '0'));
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
        goTo(delta < 0 ? activeIndex + 1 : activeIndex - 1);
      }
    },
    { passive: true }
  );

  window.addEventListener('resize', () => renderSlideshow(true));
  // wait one frame so layout dimensions settle before centering
  requestAnimationFrame(() => renderSlideshow(true));
}

/** manages the dedicated gallery page grid/single toggle and calm full-view lightbox */
function initGalleryPage() {
  const grid = document.getElementById('gallery-grid');
  if (!(grid instanceof HTMLElement)) return;

  const viewButtons = Array.from(document.querySelectorAll('[data-gallery-view]')).filter(
    /** @returns {el is HTMLButtonElement} */
    (el) => el instanceof HTMLButtonElement
  );

  viewButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextView = btn.dataset.galleryView === 'single' ? 'single' : 'grid';
      grid.dataset.view = nextView;
      viewButtons.forEach((other) => {
        other.setAttribute('aria-pressed', String(other === btn));
      });
    });
  });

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
  const titleEl = document.getElementById('lightbox-title');
  const captionEl = document.getElementById('lightbox-caption');
  const counterEl = document.getElementById('lightbox-counter');

  if (
    !(dialog instanceof HTMLDialogElement) ||
    !(closeBtn instanceof HTMLButtonElement) ||
    !(lbPrev instanceof HTMLButtonElement) ||
    !(lbNext instanceof HTMLButtonElement)
  ) {
    return;
  }

  let currentIndex = 0;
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
    if (titleEl) titleEl.textContent = tile.dataset.title || '';
    if (captionEl) captionEl.textContent = tile.dataset.caption || '';
    if (counterEl) {
      counterEl.textContent = `${String(currentIndex + 1).padStart(2, '0')} / ${String(count).padStart(2, '0')}`;
    }
  };

  tiles.forEach((tile) => {
    tile.addEventListener('click', () => {
      lastTrigger = tile;
      showSlide(Number(tile.dataset.galleryIndex || '0'));
      dialog.showModal();
    });
  });

  lbPrev.addEventListener('click', () => showSlide(currentIndex - 1));
  lbNext.addEventListener('click', () => showSlide(currentIndex + 1));
  closeBtn.addEventListener('click', () => dialog.close());

  dialog.addEventListener('close', () => {
    lastTrigger?.focus();
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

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

/** manages the native <dialog> cross-platform concierge (right drawer on desktop, bottom sheet on mobile) */
function initConciergeDialog() {
  const dialog = document.getElementById('concierge-dialog');
  const closeBtn = document.getElementById('concierge-close');
  const form = document.getElementById('concierge-form');
  const checkInEl = document.getElementById('concierge-checkin');
  const checkOutEl = document.getElementById('concierge-checkout');
  const guestsEl = document.getElementById('concierge-guests');
  const roomEl = document.getElementById('concierge-room');
  const noteEl = document.getElementById('concierge-note');
  const refCodeEl = document.getElementById('concierge-ref-code');
  const nightsEl = document.getElementById('concierge-nights');
  const previewEl = document.getElementById('concierge-preview');
  const errorEl = document.getElementById('concierge-error');
  const emailBtn = document.getElementById('concierge-email-btn');

  if (
    !(dialog instanceof HTMLDialogElement) ||
    !(closeBtn instanceof HTMLButtonElement) ||
    !(form instanceof HTMLFormElement) ||
    !(checkInEl instanceof HTMLInputElement) ||
    !(checkOutEl instanceof HTMLInputElement) ||
    !(guestsEl instanceof HTMLSelectElement) ||
    !(roomEl instanceof HTMLSelectElement) ||
    !(noteEl instanceof HTMLTextAreaElement)
  ) {
    return;
  }

  let activeRef = generateInquiryRef();
  /** @type {HTMLElement | null} */
  let lastTrigger = null;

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
    referenceId: activeRef,
  });

  const syncPreview = () => {
    const input = readInput();
    const validation = validateStayDates(input.checkIn, input.checkOut);

    if (refCodeEl) {
      refCodeEl.textContent = activeRef;
    }

    if (nightsEl) {
      nightsEl.textContent = validation.ok
        ? `${validation.nights} ${validation.nights === 1 ? 'night' : 'nights'}`
        : 'select dates';
    }

    if (previewEl) {
      previewEl.textContent = buildInquiryMessage(input).body;
    }

    if (errorEl && validation.ok) {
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

  /**
   * opens the concierge overlay with a fresh standardized inquiry reference
   * @param {string} [preselectedRoom]
   * @param {HTMLElement | null} [trigger]
   */
  const openConcierge = (preselectedRoom, trigger = null) => {
    lastTrigger = trigger;
    activeRef = generateInquiryRef();

    if (preselectedRoom) {
      const match = Array.from(roomEl.options).find((opt) => opt.value === preselectedRoom);
      if (match) roomEl.value = match.value;
    }

    syncPreview();
    dialog.showModal();
  };

  document.querySelectorAll('[data-open-concierge]').forEach((node) => {
    if (!(node instanceof HTMLElement)) return;
    node.addEventListener('click', () => {
      openConcierge(node.dataset.openConcierge || undefined, node);
    });
  });

  closeBtn.addEventListener('click', () => {
    dialog.close();
  });

  dialog.addEventListener('close', () => {
    lastTrigger?.focus();
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });

  /** @param {'whatsapp' | 'email'} channel */
  const submitInquiry = (channel) => {
    const input = readInput();
    const validation = validateStayDates(input.checkIn, input.checkOut);

    if (!validation.ok) {
      if (errorEl) {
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
initScrollReveal();
initCurrentYear();
