/* =========================================================================
   KCG site behaviour: header, mobile menu, quote form.
   No dependencies. The page works without JavaScript; the form then posts
   straight to Formspree.
   ========================================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Footer year */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* Header shadow once the page scrolls */
  var header = document.getElementById('site-header');
  function onScroll() {
    if (header) header.classList.toggle('scrolled', window.scrollY > 40);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Mobile menu */
  var nav = document.getElementById('site-nav');
  var toggle = document.getElementById('nav-toggle');

  function closeNav() {
    if (!nav || !toggle) return;
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open menu');
  }
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') closeNav();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeNav();
    });
  }

  /* Underline the nav link for the section in view */
  var navLinks = nav ? Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]:not(.btn)')) : [];
  var sections = navLinks
    .map(function (a) { return document.querySelector(a.getAttribute('href')); })
    .filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var href = '#' + entry.target.id;
        navLinks.forEach(function (a) {
          if (entry.isIntersecting) a.classList.toggle('active', a.getAttribute('href') === href);
          else if (a.getAttribute('href') === href) a.classList.remove('active');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { navObserver.observe(s); });
  }

  /* ---------------------------------------------------------------------
     Quote form: check required fields, send with fetch, show the result
     --------------------------------------------------------------------- */
  var form = document.getElementById('quote-form');
  if (!form) return;

  var alertEl = document.getElementById('form-alert');
  var successEl = document.getElementById('form-success');
  var submitBtn = form.querySelector('.btn-submit');

  function showAlert(msg) {
    alertEl.textContent = msg;
    alertEl.hidden = false;
  }
  function setError(field, on) {
    var el = form.querySelector('[data-error-for="' + field.name + '"]');
    field.classList.toggle('invalid', on);
    field.setAttribute('aria-invalid', on ? 'true' : 'false');
    if (el) el.classList.toggle('show', on);
  }

  form.addEventListener('input', function (e) {
    if (e.target.hasAttribute('required')) setError(e.target, false);
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    alertEl.hidden = true;

    var firstBad = null;
    Array.prototype.forEach.call(form.querySelectorAll('[required]'), function (field) {
      var ok = field.value.trim() !== '' && field.checkValidity();
      setError(field, !ok);
      if (!ok && !firstBad) firstBad = field;
    });
    if (firstBad) {
      firstBad.focus();
      showAlert('Fill in the highlighted fields, then send your request again.');
      return;
    }

    var label = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';

    fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then(function (res) {
        if (res.ok) return;
        return res.json().catch(function () { return {}; }).then(function (data) {
          var msg = data && Array.isArray(data.errors) && data.errors.length
            ? data.errors.map(function (x) { return x.message; }).join(' ')
            : 'Your request was not sent.';
          throw new Error(msg);
        });
      })
      .then(function () {
        form.hidden = true;
        successEl.hidden = false;
        successEl.focus({ preventScroll: true });
        var top = successEl.getBoundingClientRect().top + window.scrollY - 140;
        window.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' });
      })
      .catch(function (err) {
        showAlert((err && err.message ? err.message : 'Your request was not sent.') +
          ' Try again, or email contact@k-c-g.net or call 717-549-3600.');
        submitBtn.disabled = false;
        submitBtn.textContent = label;
      });
  });
})();
