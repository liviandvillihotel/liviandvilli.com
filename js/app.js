// @ts-check
// core interactive behaviors: adaptive header, rooms dropdown, native dialogs, standardized inquiry builder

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

  dialog.addEventListener('close', () => {
    openBtn.setAttribute('aria-expanded', 'false');
    openBtn.focus();
  });

  // close cleanly if user taps the backdrop outside the inner container
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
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

  // initialize sensible default dates (2 nights starting 2 days from today)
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
initConciergeDialog();
initScrollReveal();
initCurrentYear();
