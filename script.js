/* =========================================================
   AM CONSTRUCTION — site script (standalone)
   No shared components are fetched; header/footer are inline.
   ========================================================= */
(function () {
  'use strict';

  /* ---------- Helpers ---------- */
  function normalisePath(path) {
    return path.replace(/index\.html$/, '').replace(/\/+$/, '') || '/';
  }

  function getHeaderOffset() {
    var header = document.getElementById('site-header');
    return header ? header.offsetHeight : 0;
  }

  /* ---------- Sticky header ---------- */
  function initHeader() {
    var header = document.getElementById('site-header');
    if (!header) return;
    var onScroll = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- Mobile menu ---------- */
  var menu = { open: function () {}, close: function () {} };

  function initMobileMenu() {
    var toggle = document.querySelector('.nav-toggle');
    var nav = document.getElementById('primary-nav');
    var backdrop = document.getElementById('nav-backdrop');
    if (!toggle || !nav) return;
    var label = toggle.querySelector('.visually-hidden');
    var desktop = window.matchMedia('(min-width: 1025px)');

    function setOpen(isOpen) {
      toggle.setAttribute('aria-expanded', String(isOpen));
      if (label) label.textContent = isOpen ? 'Close menu' : 'Open menu';
      nav.classList.toggle('is-open', isOpen);
      document.body.classList.toggle('nav-open', isOpen);
      if (backdrop) {
        if (isOpen) {
          backdrop.hidden = false;
          requestAnimationFrame(function () { backdrop.classList.add('is-visible'); });
        } else {
          backdrop.classList.remove('is-visible');
          setTimeout(function () { if (!nav.classList.contains('is-open')) backdrop.hidden = true; }, 400);
        }
      }
      if (isOpen) {
        var first = nav.querySelector('a');
        if (first) setTimeout(function () { first.focus(); }, 150);
      }
    }

    menu.open = function () { setOpen(true); };
    menu.close = function (returnFocus) {
      if (!nav.classList.contains('is-open')) return;
      setOpen(false);
      if (returnFocus) toggle.focus();
    };

    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    if (backdrop) backdrop.addEventListener('click', function () { menu.close(true); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') menu.close(true);
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) menu.close(false);
    });
    desktop.addEventListener('change', function (e) { if (e.matches) menu.close(false); });
  }

  /* ---------- Smooth scrolling for same-page links ---------- */
  function initSmoothLinks() {
    document.addEventListener('click', function (e) {
      var link = e.target.closest('a[href*="#"]');
      if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
      var url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (normalisePath(url.pathname) !== normalisePath(window.location.pathname)) return;
      var id = decodeURIComponent(url.hash.slice(1));
      var target = id && document.getElementById(id);
      if (!target) return;

      e.preventDefault();
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var top = id === 'home' ? 0 : target.getBoundingClientRect().top + window.scrollY - getHeaderOffset() + 1;
      window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
      history.pushState(null, '', url.hash);
    });
  }

  /* ---------- Active nav link ---------- */
  function initActiveNav() {
    var links = document.querySelectorAll('.primary-nav [data-section]');
    if (!links.length || !('IntersectionObserver' in window)) return;
    var byId = {};
    links.forEach(function (l) { byId[l.getAttribute('data-section')] = l; });
    var sections = Object.keys(byId)
      .map(function (id) { return document.getElementById(id); })
      .filter(Boolean);
    if (!sections.length) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (l) { l.classList.remove('is-active'); l.removeAttribute('aria-current'); });
        var active = byId[entry.target.id];
        if (active) { active.classList.add('is-active'); active.setAttribute('aria-current', 'true'); }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { observer.observe(s); });
  }

  /* ---------- Scroll reveal ---------- */
  function initReveal() {
    var items = document.querySelectorAll('[data-reveal]');
    if (!('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { observer.observe(el); });
  }

  /* ---------- Contact form (Web3Forms) ---------- */
  function initContactForm() {
    var form = document.getElementById('contact-form');
    if (!form) return;
    var status = document.getElementById('form-status');
    var success = document.getElementById('form-success');
    var resetBtn = document.getElementById('form-reset');
    var submitBtn = form.querySelector('.btn-submit');
    var submitLabel = form.querySelector('.btn-label');
    var CONTACT_EMAIL = 'info@am-internationalgroup.com';

    var rules = {
      name: function (v) { return v.length >= 2 ? '' : 'Please enter your full name.'; },
      email: function (v) {
        if (!v) return 'Please enter your email address.';
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Please enter a valid email address.';
      },
      phone: function (v) {
        if (!v) return '';
        return /^[+()\d\s.-]{7,20}$/.test(v) ? '' : 'Please enter a valid phone number, or leave this blank.';
      },
      subject: function (v) { return v ? '' : 'Please select an enquiry type.'; },
      message: function (v) {
        if (!v) return 'Please tell us about your enquiry.';
        return v.length >= 10 ? '' : 'Please add a little more detail (at least 10 characters).';
      }
    };

    function validateField(input) {
      var rule = rules[input.name];
      if (!rule) return true;
      var msg = rule(input.value.trim());
      var field = input.closest('.field');
      var error = document.getElementById(input.id + '-error');
      if (field) field.classList.toggle('has-error', !!msg);
      if (error) error.textContent = msg;
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      return !msg;
    }

    Object.keys(rules).forEach(function (name) {
      var input = form.elements[name];
      if (!input) return;
      input.addEventListener('blur', function () { if (input.value.trim()) validateField(input); });
      input.addEventListener('input', function () {
        if (input.getAttribute('aria-invalid') === 'true') validateField(input);
      });
      input.addEventListener('change', function () {
        if (input.getAttribute('aria-invalid') === 'true') validateField(input);
      });
    });

    function setStatus(html, isError) {
      status.innerHTML = html;
      status.classList.toggle('is-error', !!isError);
    }

    function setLoading(isLoading) {
      form.classList.toggle('is-loading', isLoading);
      submitBtn.disabled = isLoading;
      submitBtn.setAttribute('aria-busy', String(isLoading));
      submitLabel.textContent = isLoading ? 'Sending…' : 'Submit Enquiry';
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      setStatus('');

      var firstInvalid = null;
      Object.keys(rules).forEach(function (name) {
        var input = form.elements[name];
        if (input && !validateField(input) && !firstInvalid) firstInvalid = input;
      });
      if (firstInvalid) {
        firstInvalid.focus();
        setStatus('Please check the highlighted fields and try again.', true);
        return;
      }

      var data = {};
      new FormData(form).forEach(function (value, key) { data[key] = typeof value === 'string' ? value.trim() : value; });
      data.enquiry_type = data.subject;
      data.subject = 'New website enquiry: ' + data.subject;

      setLoading(true);
      var controller = 'AbortController' in window ? new AbortController() : null;
      var timer = controller ? setTimeout(function () { controller.abort(); }, 20000) : null;

      fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(data),
        signal: controller ? controller.signal : undefined
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (json) {
            if (!res.ok || !json.success) throw new Error(json.message || 'Request failed (' + res.status + ')');
            return json;
          });
        })
        .then(function () {
          form.reset();
          form.hidden = true;
          success.hidden = false;
          success.focus();
        })
        .catch(function (err) {
          var reason = err && err.name === 'AbortError' ? 'The request timed out.' : 'Your enquiry could not be sent.';
          setStatus(reason + ' Please try again, or email us directly at <a href="mailto:' + CONTACT_EMAIL + '">' + CONTACT_EMAIL + '</a>.', true);
        })
        .finally(function () {
          if (timer) clearTimeout(timer);
          setLoading(false);
        });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        success.hidden = true;
        form.hidden = false;
        setStatus('');
        form.elements.name.focus();
      });
    }
  }

  /* ---------- Start ---------- */
  initReveal();
  initContactForm();
  initHeader();
  initMobileMenu();
  initSmoothLinks();
  initActiveNav();
})();
