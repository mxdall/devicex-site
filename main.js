/* Device X — theme toggle, greeting cycle, scroll reveal, honest download toast. */
(() => {
  'use strict';
  const root = document.documentElement;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Theme ------------------------------------------------------------------ */
  const toggle = document.getElementById('themeToggle');
  const meta = document.querySelector('meta[name="theme-color"]');
  function paintTheme(t) {
    root.dataset.theme = t;
    if (meta) meta.content = t === 'light' ? '#f8fafc' : '#08090d';
    if (toggle) toggle.setAttribute('aria-label', t === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
  }
  paintTheme(root.dataset.theme || 'dark');
  if (toggle) {
    toggle.addEventListener('click', () => {
      const next = root.dataset.theme === 'light' ? 'dark' : 'light';
      paintTheme(next);
      try { localStorage.setItem('dx-theme', next); } catch (e) {}
    });
  }

  /* Header hairline on scroll ------------------------------------------------- */
  const header = document.querySelector('header');
  const onScroll = () => header && header.classList.toggle('scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Greeting cycle ------------------------------------------------------------ */
  const words = ['Hello', 'مرحبا', 'Bonjour', 'Hola', 'Ciao', 'Hallo', 'Привет', 'Olá', 'こんにちは', '안녕', 'Salut'];
  const slot = document.getElementById('welcomeWord');
  if (slot && !motion.matches) {
    let i = 0;
    setInterval(() => {
      slot.classList.add('out');
      setTimeout(() => {
        i = (i + 1) % words.length;
        slot.textContent = words[i];
        slot.classList.remove('out');
      }, 400);
    }, 2600);
  }

  /* Scroll reveal ------------------------------------------------------------- */
  const items = [...document.querySelectorAll('.reveal')];
  const cards = [...document.querySelectorAll('.cards .card, .shots .shot')];
  if ('IntersectionObserver' in window && !motion.matches) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        io.unobserve(e.target);
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });
    items.forEach((el) => io.observe(el));
    cards.forEach((el, idx) => { el.style.transitionDelay = (idx % 3) * 90 + 'ms'; io.observe(el); });
  } else {
    items.forEach((el) => el.classList.add('in'));
    cards.forEach((el) => el.classList.add('in'));
  }

  /* In-page links: scrollIntoView rather than a #hash jump, so the links also
     work when the page sits in a frame that is as tall as its content --------- */
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (ev) => {
      if (a.classList.contains('js-download')) return;
      const id = (a.getAttribute('href') || '').slice(1);
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      ev.preventDefault();
      try { target.scrollIntoView({ behavior: motion.matches ? 'auto' : 'smooth', block: 'start' }); }
      catch (e) { target.scrollIntoView(); }
      try { history.replaceState(null, '', '#' + id); } catch (e) {}
    });
  });

  /* Safety net: anything still hidden after the intro should never stay hidden. */
  setTimeout(() => {
    document.querySelectorAll('.reveal:not(.in), .card:not(.in), .shot:not(.in)').forEach((el) => el.classList.add('in'));
  }, 1500);

  /* Download button: nothing is linked yet, and the page says so -------------- */
  const toast = document.getElementById('toast');
  let toastTimer = 0;
  document.querySelectorAll('.js-download').forEach((el) => {
    el.addEventListener('click', (ev) => {
      ev.preventDefault();
      if (!toast) return;
      const vw = document.documentElement.clientWidth || window.innerWidth;
      const w = Math.min(340, Math.max(200, vw - 32));
      toast.style.width = w + 'px';
      let left = 16, top = 16;
      const r = el.getBoundingClientRect();
      left = Math.min(Math.max(16, r.left + r.width / 2 - w / 2), Math.max(16, vw - w - 16));
      top = r.bottom + (window.scrollY || 0) + 12;
      const docH = document.documentElement.scrollHeight || 0;
      if (docH && top + 90 > docH) top = Math.max(16, r.top + (window.scrollY || 0) - 78);
      toast.style.left = Math.round(left) + 'px';
      toast.style.top = Math.round(top) + 'px';
      toast.classList.add('show');
      try { toast.scrollIntoView({ block: 'nearest', behavior: motion.matches ? 'auto' : 'smooth' }); } catch (e) {}
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('show'), 4200);
    });
  });
})();
