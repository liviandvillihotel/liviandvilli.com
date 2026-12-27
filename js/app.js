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

/** toggles transparent header into frosted ivory once the page scrolls past the hero edge */
function initAdaptiveHeader() {
  const header = document.getElementById('site-header');
  if (!header || header.dataset.transparent !== 'true') return;

  const sync = () => {
    header.dataset.scrolled = window.scrollY > 44 ? 'true' : 'false';
  };

  sync();
  window.addEventListener('scroll', sync, { passive: true });
}

/** supports click, keyboard escape, and outside-click closing on the desktop guest rooms dropdown */
function initRoomsDropdown() {
  const dropdown = document.querySelector('[data-nav-dropdown]');
  if (!(dropdown instanceof HTMLElement)) return;

  const trigger = dropdown.querySelector('[data-nav-dropdown-trigger]');
  if (!(trigger instanceof HTMLButtonElement)) return;

  /** @param {boolean} open */
  const setOpen = (open) => {
    dropdown.dataset.open = String(open);
    trigger.setAttribute('aria-expanded', String(open));
  };

  trigger.addEventListener('click', () => {
    setOpen(dropdown.dataset.open !== 'true');
  });

  document.addEventListener('click', (event) => {
    if (event.target instanceof Node && !dropdown.contains(event.target)) {
      setOpen(false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && dropdown.dataset.open === 'true') {
      setOpen(false);
      trigger.focus();
    }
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

/** manages the amangalla-inspired vertical portrait rail and left/right photo viewer dialog */
function initHouseGallery() {
  const rail = document.getElementById('house-portrait-rail');
  const railPrev = document.querySelector('[data-rail-prev]');
  const railNext = document.querySelector('[data-rail-next]');
  const dialog = document.getElementById('photo-lightbox');
  const closeBtn = document.getElementById('lightbox-close');
  const prevBtn = document.getElementById('lightbox-prev');
  const nextBtn = document.getElementById('lightbox-next');
  const imgEl = document.getElementById('lightbox-img');
  const titleEl = document.getElementById('lightbox-title');
  const captionEl = document.getElementById('lightbox-caption');
  const counterEl = document.getElementById('lightbox-counter');

  if (!(rail instanceof HTMLElement)) return;

  const cards = Array.from(rail.querySelectorAll('.portrait-card')).filter(
    /** @returns {el is HTMLButtonElement} */
    (el) => el instanceof HTMLButtonElement
  );

  if (cards.length === 0) return;

  // scroll the horizontal rail by one card width when prev/next rail arrows are clicked
  /** @param {-1 | 1} direction */
  const scrollRail = (direction) => {
    const firstCard = cards[0];
    const step = (firstCard ? firstCard.getBoundingClientRect().width : 320) + 24;
    rail.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  if (railPrev instanceof HTMLButtonElement) {
    railPrev.addEventListener('click', () => scrollRail(-1));
  }
  if (railNext instanceof HTMLButtonElement) {
    railNext.addEventListener('click', () => scrollRail(1));
  }

  if (
    !(dialog instanceof HTMLDialogElement) ||
    !(closeBtn instanceof HTMLButtonElement) ||
    !(prevBtn instanceof HTMLButtonElement) ||
    !(nextBtn instanceof HTMLButtonElement) ||
    !(imgEl instanceof HTMLImageElement)
  ) {
    return;
  }

  let currentIndex = 0;
  /** @type {HTMLElement | null} */
  let lastCard = null;

  /** @param {number} nextIndex */
  const showSlide = (nextIndex) => {
    currentIndex = (nextIndex + cards.length) % cards.length;
    const card = cards[currentIndex];
    const cardImg = card.querySelector('img');
    const src = card.dataset.fullSrc || cardImg?.getAttribute('src') || '';
    const alt = cardImg?.getAttribute('alt') || '';
    const title = card.dataset.title || '';
    const caption = card.dataset.caption || '';

    imgEl.src = src;
    imgEl.alt = alt;
    if (titleEl) titleEl.textContent = title;
    if (captionEl) captionEl.textContent = caption;
    if (counterEl) {
      const num = String(currentIndex + 1).padStart(2, '0');
      const total = String(cards.length).padStart(2, '0');
      counterEl.textContent = `${num} / ${total}`;
    }
  };

  cards.forEach((card, index) => {
    card.addEventListener('click', () => {
      lastCard = card;
      showSlide(index);
      dialog.showModal();
    });
  });

  prevBtn.addEventListener('click', () => showSlide(currentIndex - 1));
  nextBtn.addEventListener('click', () => showSlide(currentIndex + 1));
  closeBtn.addEventListener('click', () => dialog.close());

  dialog.addEventListener('close', () => {
    lastCard?.focus();
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });

  // allow left and right keyboard arrows to step between photographs while lightbox is open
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
initRoomsDropdown();
initMobileNavDialog();
initHouseGallery();
initConciergeDialog();
initScrollReveal();
initCurrentYear();
