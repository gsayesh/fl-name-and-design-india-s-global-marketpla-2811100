/* NAAVAI — page behaviour: navigation, smooth scroll, scroll choreography, bag, currency, forms. */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desktop = () => window.matchMedia('(min-width: 1080px)').matches;

  /* ---------- currency (demo rates, clearly labelled as such in the top bar) ---------- */
  const RATES = { USD: 1, EUR: 0.92, GBP: 0.79, INR: 84, AED: 3.67 };
  const LOCALE = { USD: 'en-US', EUR: 'de-DE', GBP: 'en-GB', INR: 'en-IN', AED: 'en-AE' };
  let cur = 'USD';
  try { cur = sessionStorage.getItem('naavai-cur') || 'USD'; } catch (e) { /* private mode */ }
  function fmt(usd) {
    const v = usd * (RATES[cur] || 1);
    try { return new Intl.NumberFormat(LOCALE[cur], { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(cur === 'INR' ? Math.round(v / 10) * 10 : Math.round(v)); }
    catch (e) { return cur + ' ' + Math.round(v); }
  }
  function refreshPrices() { $$('.price[data-usd]').forEach(el => { el.textContent = fmt(parseFloat(el.dataset.usd)); }); }
  window.NaavaiPrice = { format: fmt, refresh: refreshPrices };
  const sel = $('#currency');
  if (sel) {
    sel.value = cur;
    sel.addEventListener('change', () => { cur = sel.value; try { sessionStorage.setItem('naavai-cur', cur); } catch (e) {} refreshPrices(); toast('Prices shown in <b>' + cur + '</b> · demo rates'); });
  }
  refreshPrices();

  /* ---------- toast ---------- */
  const toastEl = $('#toast');
  let toastT;
  function toast(html) {
    if (!toastEl) return;
    toastEl.innerHTML = html; toastEl.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }
  window.NaavaiToast = toast;

  /* ---------- bag ---------- */
  let bag = 0;
  try { bag = parseInt(sessionStorage.getItem('naavai-bag') || '0', 10) || 0; } catch (e) {}
  const bagN = $('#bagCount');
  function setBag(n) { bag = n; if (bagN) { bagN.textContent = String(bag); bagN.classList.remove('bump'); void bagN.offsetWidth; bagN.classList.add('bump'); } try { sessionStorage.setItem('naavai-bag', String(bag)); } catch (e) {} }
  if (bagN) bagN.textContent = String(bag);
  window.NaavaiBag = { add(name, q) { setBag(bag + (q || 1)); toast('Added to bag · <b>' + name + '</b>'); } };
  $$('[data-add]').forEach(b => b.addEventListener('click', () => window.NaavaiBag.add(b.dataset.add, 1)));
  const bagBtn = $('[data-bag]');
  if (bagBtn) bagBtn.addEventListener('click', () => toast(bag ? 'Your bag · <b>' + bag + (bag === 1 ? ' piece' : ' pieces') + '</b> · checkout is part of the next build' : 'Your bag is empty — start with the <b>featured pieces</b>'));

  /* ---------- navigation ---------- */
  const nav = $('#nav');
  const hero = $('.hero');
  function onScroll() {
    const y = window.scrollY || 0;
    const lim = hero ? hero.offsetHeight - 90 : 80;
    if (nav) nav.classList.toggle('is-solid', y > lim);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  // also poll once per frame: some embedded and headless browsers coalesce scroll events
  let lastY = -1;
  (function poll() { const y = window.scrollY || 0; if (y !== lastY) { lastY = y; onScroll(); } requestAnimationFrame(poll); })();

  const burger = $('.burger'), drawer = $('#drawer');
  function setDrawer(open) {
    if (!burger || !drawer) return;
    burger.setAttribute('aria-expanded', String(open));
    drawer.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    document.body.style.overflow = open ? 'hidden' : '';
    if (nav) nav.classList.toggle('is-solid', open || (window.scrollY > (hero ? hero.offsetHeight - 90 : 80)));
  }
  if (burger) burger.addEventListener('click', () => setDrawer(burger.getAttribute('aria-expanded') !== 'true'));
  if (drawer) drawer.addEventListener('click', e => { if (e.target.closest('a')) setDrawer(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { setDrawer(false); closeSearch(); } });

  /* ---------- search popover ---------- */
  let searchEl = null;
  function closeSearch() { if (searchEl) { searchEl.remove(); searchEl = null; } }
  const searchBtn = $('[data-search]');
  if (searchBtn) searchBtn.addEventListener('click', () => {
    if (searchEl) return closeSearch();
    searchEl = document.createElement('div');
    searchEl.className = 'search';
    searchEl.innerHTML = '<label class="sr" for="q">Search NAAVAI</label><input id="q" type="search" placeholder="Search lamps, silk, temple jewellery…" autocomplete="off">' +
      '<p>Popular</p><div class="search__chips"><a href="#featured" data-go="lamp">Brass lamps</a><a href="#looms">Kanchipuram silk</a><a href="#jewellery">Temple jewellery</a><a href="#handmade">Terracotta</a><a href="#stories">Bronze casting</a></div>';
    document.body.appendChild(searchEl);
    const q = searchEl.querySelector('input'); q.focus();
    q.addEventListener('keydown', e => { if (e.key === 'Enter') { closeSearch(); go('#featured'); } });
    searchEl.addEventListener('click', e => { const a = e.target.closest('a'); if (a) { e.preventDefault(); if (a.dataset.go) view(a.dataset.go); closeSearch(); go(a.getAttribute('href')); } });
  });

  /* ---------- reveals ---------- */
  const reveals = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const sibs = Array.from(e.target.parentElement.children).filter(n => n.hasAttribute('data-reveal'));
      e.target.style.transitionDelay = Math.min(0.24, sibs.indexOf(e.target) * 0.06) + 's';
      e.target.classList.add('in'); io.unobserve(e.target);
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(el => io.observe(el));
  } else reveals.forEach(el => el.classList.add('in'));

  /* ---------- smooth scroll + scroll choreography ---------- */
  let lenis = null;
  function go(hash) {
    const t = hash && hash.length > 1 ? document.querySelector(hash) : null;
    if (!t) return;
    if (lenis) lenis.scrollTo(t, { offset: -72, duration: 1.4 });
    else t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const h = a.getAttribute('href');
    if (h.length < 2 || !document.querySelector(h)) return;
    e.preventDefault();
    if (a.dataset.view) view(a.dataset.view);
    go(h);
    history.replaceState(null, '', h);
  });
  function view(model) { document.dispatchEvent(new CustomEvent('naavai:view', { detail: model })); }

  function initMotion() {
    const gsap = window.gsap, ST = window.ScrollTrigger;
    if (!gsap || !ST) return;
    gsap.registerPlugin(ST);
    if (window.Lenis && !reduce) {
      lenis = new window.Lenis({ lerp: 0.11, smoothWheel: true, wheelMultiplier: 1 });
      lenis.on('scroll', ST.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
    if (reduce) return;
    const mm = gsap.matchMedia();
    mm.add('(min-width: 1080px)', () => {
      const hz = $('#hz'), track = $('.hz__track');
      if (hz && track) {
        hz.classList.add('hz--pin');
        const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
        gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: hz, start: 'top top+=84', end: () => '+=' + dist(), pin: true, scrub: 0.7, invalidateOnRefresh: true } });
        return () => hz.classList.remove('hz--pin');
      }
    });
    gsap.to('.looms__bg', { yPercent: -12, ease: 'none', scrollTrigger: { trigger: '.looms', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.to('.hero__in', { yPercent: -18, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom 30%', scrub: true } });
    $$('.cat img, .story figure img').forEach(img => {
      gsap.fromTo(img, { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    window.addEventListener('load', () => ST.refresh());
  }
  initMotion();

  /* ---------- forms ---------- */
  const form = $('#contactForm');
  if (form) {
    const fields = $$('input[required], select[required], textarea[required]', form);
    function check(el) {
      const box = el.closest('.fld, .chk');
      let ok = el.type === 'checkbox' ? el.checked : el.value.trim().length >= (parseInt(el.getAttribute('minlength') || '1', 10));
      if (ok && el.type === 'email') ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(el.value.trim());
      if (box) box.classList.toggle('invalid', !ok);
      el.setAttribute('aria-invalid', String(!ok));
      return ok;
    }
    fields.forEach(el => el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'blur', () => check(el)));
    form.addEventListener('submit', e => {
      e.preventDefault();
      const bad = fields.filter(el => !check(el));
      const ok = $('.form__ok', form);
      if (bad.length) { bad[0].focus(); if (ok) ok.hidden = true; return; }
      if (ok) { ok.hidden = false; }
      form.reset();
      toast('Message received · <b>thank you</b>');
    });
  }
  const news = $('#newsForm');
  if (news) news.addEventListener('submit', e => {
    e.preventDefault();
    const inp = $('input', news), msg = $('.news__msg', news);
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(inp.value.trim());
    msg.textContent = ok ? 'Thank you — the first letter arrives next month.' : 'Please enter a valid email address.';
    if (ok) inp.value = '';
  });
})();
