/* UniStart Pathways — shared interactions */
(function () {
  'use strict';

  /* ---- Mobile nav toggle ---- */
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      links.classList.toggle('open');
      const open = links.classList.contains('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    links.querySelectorAll('a').forEach(a =>
      a.addEventListener('click', () => links.classList.remove('open'))
    );
  }

  /* ---- Shrink the sticky header once the page is scrolled ---- */
  // The compact state changes the header height (~24px), which shifts the
  // document and — via the browser's scroll anchoring — nudges scrollY back.
  // With a single threshold that nudge re-crosses it and the header flickers.
  // Hysteresis (separate add/remove thresholds, gap > the height change) keeps
  // it stable.
  const siteHeader = document.querySelector('.site-header');
  if (siteHeader) {
    let compact = false;
    const onScroll = () => {
      const y = window.scrollY;
      if (!compact && y > 80) {
        compact = true;
        siteHeader.classList.add('is-scrolled');
      } else if (compact && y < 30) {
        compact = false;
        siteHeader.classList.remove('is-scrolled');
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---- Active nav link by filename ---- */
  const here = (location.pathname.split('/').pop() || 'index.html');
  document.querySelectorAll('.nav-links a').forEach(a => {
    const href = a.getAttribute('href');
    if (href === here || (here === '' && href === 'index.html')) a.classList.add('active');
  });

  /* ---- FAQ accordion (single-open) ---- */
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach(item => {
    const btn = item.querySelector('.faq-q');
    const ans = item.querySelector('.faq-a');
    btn.addEventListener('click', () => {
      const willOpen = !item.classList.contains('open');
      // close all
      faqItems.forEach(other => {
        other.classList.remove('open');
        const oa = other.querySelector('.faq-a');
        const ob = other.querySelector('.faq-q');
        if (oa) oa.style.maxHeight = '0';
        if (ob) ob.setAttribute('aria-expanded', 'false');
      });
      // open the clicked one if it was closed
      if (willOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        ans.style.maxHeight = ans.scrollHeight + 'px';
      }
    });
  });

  /* ---- University tabs + live search ---- */
  const portal = document.querySelector('[data-uni-portal]');
  if (portal) {
    const tabs = portal.querySelectorAll('.tab');
    const searchInput = portal.querySelector('[data-uni-search]');
    const grid = portal.querySelector('[data-uni-grid]');
    const countEl = portal.querySelector('[data-uni-count]');
    let activeCountry = 'UK';

    function render() {
      const q = (searchInput.value || '').trim().toLowerCase();
      const all = grid.querySelectorAll('.uni-row');
      let shown = 0;
      all.forEach(u => {
        const country = u.getAttribute('data-country');
        const name = u.getAttribute('data-name').toLowerCase();
        const match = country === activeCountry && (q === '' || name.includes(q));
        u.style.display = match ? '' : 'none';
        if (match) shown++;
      });
      let empty = grid.querySelector('.uni-empty');
      if (shown === 0) {
        if (!empty) {
          empty = document.createElement('div');
          empty.className = 'uni-empty';
          grid.appendChild(empty);
        }
        empty.textContent = q
          ? `No universities match “${searchInput.value}” in ${activeCountry}.`
          : `University list for ${activeCountry} coming soon.`;
        empty.style.display = '';
      } else if (empty) {
        empty.style.display = 'none';
      }
      if (countEl) countEl.textContent = `${shown} ${shown === 1 ? 'university' : 'universities'} in ${activeCountry}`;
    }

    tabs.forEach(t => t.addEventListener('click', () => {
      tabs.forEach(x => x.classList.remove('active'));
      t.classList.add('active');
      activeCountry = t.getAttribute('data-country');
      render();
    }));
    searchInput.addEventListener('input', render);
    render();
  }

  /* ---- Application / contact form (placeholder submit) ---- */
  document.querySelectorAll('[data-app-form]').forEach(form => {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const ok = form.querySelector('.form-success');
      if (ok) {
        ok.classList.add('show');
        ok.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      form.reset();
      // NOTE: wire this to a backend / form service later.
    });
  });

  /* ---- Parent testimonials slider ---- */
  // Advances ONE card at a time and loops forever: after the last card it
  // continues straight into clones of the first cards, then snaps back to the
  // real start without animation, so the flow is continuous instead of
  // rewinding. The cards (and dots — one per card) are exactly the client's
  // content; the clones are runtime-only and never touch the HTML. The
  // cards-per-view is responsive and written to --tmt-per-view so the CSS card
  // width and the JS offset maths always agree.
  document.querySelectorAll('[data-tmt-slider]').forEach(slider => {
    const viewport = slider.querySelector('.tmt-viewport');
    const track = slider.querySelector('.tmt-track');
    const realSlides = track ? Array.from(track.children) : [];
    const prev = slider.querySelector('.tmt-prev');
    const next = slider.querySelector('.tmt-next');
    const dotsWrap = slider.querySelector('.tmt-dots');
    if (!viewport || !realSlides.length) return;

    const total = realSlides.length;
    let pv = 3;
    let index = 0;        // current leading card (0 .. total, where `total` is a clone)
    let clones = [];      // runtime-only clones of the leading cards, for the loop
    let timer = null;
    let animating = false;

    function perView() {
      const w = window.innerWidth;
      if (w <= 600) return 1;
      if (w <= 900) return 2;
      return 3;
    }

    // Append clones of the first `pv` cards so stepping past the last card
    // reveals copies of the start, letting us snap back invisibly. Runtime
    // only — the real card count is untouched.
    function setupClones() {
      clones.forEach(c => c.remove());
      clones = [];
      for (let i = 0; i < pv; i++) {
        const c = realSlides[i].cloneNode(true);
        c.setAttribute('aria-hidden', 'true');
        track.appendChild(c);
        clones.push(c);
      }
    }

    function buildDots() {
      if (!dotsWrap) return;
      dotsWrap.innerHTML = '';
      for (let i = 0; i < total; i++) {
        const d = document.createElement('button');
        d.type = 'button';
        d.setAttribute('aria-label', `Go to testimonial ${i + 1}`);
        d.addEventListener('click', () => { if (!animating) { index = i; render(true); } });
        dotsWrap.appendChild(d);
      }
    }

    function render(useTransition) {
      // One card advances by (card width + one gap).
      const viewportW = viewport.getBoundingClientRect().width;
      const gap = parseFloat(getComputedStyle(track).gap) || 0;
      const cardW = (viewportW - (pv - 1) * gap) / pv;
      track.style.transition = useTransition ? '' : 'none';
      track.style.transform = `translateX(-${index * (cardW + gap)}px)`;
      if (dotsWrap) {
        const active = ((index % total) + total) % total;
        Array.from(dotsWrap.children).forEach((d, i) => d.classList.toggle('on', i === active));
      }
    }

    // Normalise after a move lands: if we stepped onto the clones, snap back to
    // the matching real card without animation. Driven by a timer (not
    // transitionend) so it still fires when transitions are disabled, e.g.
    // under prefers-reduced-motion.
    function settle() {
      animating = false;
      if (index >= total) { index -= total; render(false); }
      else if (index < 0) { index += total; render(false); }
    }

    function go(dir) {
      if (animating) return;
      // Going back from the first card: jump (no animation) to the clones at
      // the end, which look identical, then animate one card left.
      if (dir < 0 && index === 0) {
        index = total;
        render(false);
        void track.offsetWidth; // force reflow so the next move animates
      }
      animating = true;
      index += dir;
      render(true);
      setTimeout(settle, 480); // just past the 0.45s CSS transition
    }

    // Rebuild clones when the responsive card count changes.
    function layout() {
      pv = perView();
      slider.style.setProperty('--tmt-per-view', pv);
      if (index > total) index = 0;
      setupClones();
      buildDots();
      render(false);
    }

    function startAuto() {
      stopAuto();
      timer = setInterval(() => go(1), 6000);
    }
    function stopAuto() {
      if (timer) clearInterval(timer);
      timer = null;
    }

    if (prev) prev.addEventListener('click', () => go(-1));
    if (next) next.addEventListener('click', () => go(1));

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(layout, 150);
    });

    // Autoplay, paused while hovered.
    slider.addEventListener('mouseenter', stopAuto);
    slider.addEventListener('mouseleave', startAuto);

    layout();
    startAuto();
  });

  /* ---- University detail modal ---- */
  // Opened from a .uni-row; populated from the row's data-* attributes.
  const uniModal = document.querySelector('[data-uni-modal]');
  if (uniModal) {
    const heroEl = uniModal.querySelector('[data-m-hero]');
    let lastFocused = null;

    const set = (sel, val) => {
      const el = uniModal.querySelector(sel);
      if (el) el.textContent = val || '—';
    };

    function openModal(card) {
      lastFocused = card;
      set('[data-m-name]', card.dataset.name);
      set('[data-m-loc]', card.dataset.loc);
      set('[data-m-desc]', card.dataset.desc);
      set('[data-m-ielts]', card.dataset.ielts);
      set('[data-m-acad]', card.dataset.acad);
      set('[data-m-start]', card.dataset.start);
      set('[data-m-fee]', card.dataset.fee);
      set('[data-m-ini]', card.dataset.ini);
      set('[data-m-flag]', card.dataset.flag);
      // Carry the row's brand gradient onto the modal hero strip.
      if (heroEl && card.dataset.grad) heroEl.style.background = card.dataset.grad;
      uniModal.hidden = false;
      document.body.style.overflow = 'hidden';
      const closeBtn = uniModal.querySelector('.uni-modal__close');
      if (closeBtn) closeBtn.focus();
    }

    function closeModal() {
      uniModal.hidden = true;
      document.body.style.overflow = '';
      if (lastFocused) lastFocused.focus();
    }

    document.querySelectorAll('.uni-row').forEach(card => {
      card.addEventListener('click', () => openModal(card));
    });
    uniModal.querySelectorAll('[data-uni-close]').forEach(el =>
      el.addEventListener('click', closeModal)
    );
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !uniModal.hidden) closeModal();
    });
  }
})();
