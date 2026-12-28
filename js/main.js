/* MaxDigital.lv. After editing run: python3 scripts/build.py */
(function () {
  'use strict';

  // --- Menu ---
  var toggle = document.querySelector('.menu-toggle');
  var nav = document.querySelector('.nav');
  var group = document.querySelector('.nav-group');
  if (toggle && nav && group) {
    var groupButton = group.querySelector('button');
    var setMenu = function (open) {
      nav.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open);
      document.body.style.overflow = open ? 'hidden' : '';
    };
    var setGroup = function (open) {
      group.classList.toggle('open', open);
      groupButton.setAttribute('aria-expanded', open);
    };
    toggle.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    groupButton.addEventListener('click', function () { setGroup(!group.classList.contains('open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) { setMenu(false); setGroup(false); } });
    document.addEventListener('click', function (e) { if (!group.contains(e.target)) setGroup(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (group.classList.contains('open')) { setGroup(false); groupButton.focus(); }
      else if (nav.classList.contains('open')) { setMenu(false); toggle.focus(); }
    });
    matchMedia('(max-width: 960px)').addEventListener('change', function () { setMenu(false); setGroup(false); });
  }

  // --- "See your ad": the visitor's words go into the mock screens. Nothing is sent anywhere. ---
  document.querySelectorAll('[data-try]').forEach(function (box) {
    var inputs = box.querySelectorAll('[data-in]');
    var state = {};
    inputs.forEach(function (i) { state[i.dataset.in] = i.placeholder; });
    if (!state.company) state.company = 'Jūsu uzņēmums';
    function slugify(s) {
      return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^(sia|as|ik)\s+/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'jusu-uznemums';
    }
    function render() {
      inputs.forEach(function (i) { state[i.dataset.in] = i.value.trim() || i.placeholder; });
      var values = {
        offer: state.offer.charAt(0).toUpperCase() + state.offer.slice(1),
        query: state.offer.charAt(0).toLowerCase() + state.offer.slice(1),
        company: state.company,
        initial: state.company.replace(/^(SIA|AS|IK)\s+/i, '').replace(/[^\p{L}\p{N}]/gu, '').charAt(0).toUpperCase() || 'J',
        domain: slugify(state.company) + '.lv'
      };
      if ('photo' in box.dataset) {
        // Example photos only where they fit the offer; anything else gets a neutral layout
        var o = values.query;
        box.dataset.photo = /zob/.test(o) ? 'zobi' : /apav|zābak|kurp/.test(o) ? 'apavi' : /tort/.test(o) ? 'tortes' : 'nav';
      }
      box.querySelectorAll('[data-b]').forEach(function (el) { el.textContent = values[el.dataset.b]; });
    }
    inputs.forEach(function (i) {
      i.addEventListener('input', render);
      if (i.value) render(); // the browser restored a typed value
    });

    var tabs = box.querySelectorAll('[data-tab]');
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        tabs.forEach(function (t) { t.setAttribute('aria-pressed', t === tab); });
        box.querySelectorAll('[data-for]').forEach(function (el) { el.hidden = el.dataset.for !== tab.dataset.tab; });
        track('ad_preview', { platform: tab.dataset.tab });
      });
    });

    // The button under the path carries what was typed into the form below
    box.querySelectorAll('[data-to-form]').forEach(function (go) { go.addEventListener('click', function () {
      var form = document.querySelector('.contact-form');
      var active = box.querySelector('[data-tab][aria-pressed="true"]');
      if (!form) return;
      var typed = [];
      inputs.forEach(function (i) { if (i.value.trim()) typed.push((i.dataset.in === 'company' ? 'Uzņēmums: ' : 'Piedāvājums: ') + i.value.trim()); });
      var message = form.elements.message;
      if (box.dataset.calc) typed.push(box.dataset.calc);
      if (typed.length && (!message.value || message.value === message.dataset.auto)) {
        message.value = message.dataset.auto = typed.join('\n');
      }
      if (active) form.elements.service.value = active.dataset.service;
    }); });

    // Homepage: ready-made examples, and Enter or the button scrolls to the ads
    box.querySelectorAll('[data-fill]').forEach(function (b) {
      b.addEventListener('click', function () { inputs[0].value = b.dataset.fill; render(); showAds(); });
    });
    var tryForm = box.querySelector('[data-try-form]');
    if (tryForm) tryForm.addEventListener('submit', function (e) { e.preventDefault(); showAds(); });
    function showAds() {
      document.activeElement.blur();
      document.querySelector(tryForm.getAttribute('action')).scrollIntoView();
      track('ad_preview', { platform: 'all' });
    }
  });

  // --- Homepage calculator: plain arithmetic on the visitor's own numbers ---
  document.querySelectorAll('.k-money').forEach(function (calc) {
    var el = function (id) { return calc.querySelector('#c-' + id); };
    var dots = calc.querySelectorAll('.k-dots i');
    var FEE = 450; // monthly management price, see #cenas
    function eur(n) { return n.toLocaleString('lv-LV', { minimumFractionDigits: n % 1 && n < 100 ? 2 : 0, maximumFractionDigits: n < 100 ? 2 : 0 }) + ' €'; }
    function put(key, value) { calc.querySelector('[data-c="' + key + '"]').textContent = value; }
    function update(e) {
      var budget = +el('budget').value, cpc = +el('cpc').value, rate = +el('rate').value;
      var clicks = Math.round(budget / cpc), leads = Math.round(clicks * rate / 100), more = Math.round(clicks * (rate + 1) / 100);
      put('budget', eur(budget)); put('cpc', eur(cpc)); put('rate', rate);
      put('clicks', clicks); put('leads', leads); put('leads2', more);
      put('cpl', leads ? eur(budget / leads) : '-'); put('cplall', leads ? eur((budget + FEE) / leads) : '-'); put('cpl2', more ? eur(budget / more) : '-');
      dots.forEach(function (d, i) { d.className = i < rate ? 'on' : i === rate ? 'next' : ''; });
      calc.querySelectorAll('input').forEach(function (i) { i.style.setProperty('--p', (i.value - i.min) / (i.max - i.min) * 100 + '%'); });
      var box = calc.closest('[data-try]');
      if (e && box) box.dataset.calc = 'Budžets mēnesī: ' + eur(budget) + ', klikšķis: ' + eur(cpc) + ', piesakās no 100: ' + rate;
    }
    calc.addEventListener('input', update);
    update();
  });

  // Table of contents in articles: open on wide screens, folded on phones
  var toc = document.querySelector('.toc details');
  if (toc && matchMedia('(max-width: 1240px)').matches) toc.open = false;

  // --- Lead source without cookies (same scheme as maxweb.lv) ---
  // Lapa: the page the visitor came to the form from (CTA links carry ?pakalpojums=<slug>).
  // Avots: utm_source, else the external referring domain, else "direct"; kept for the tab only
  // (sessionStorage, no cookie), so the form on /kontakti/ still knows where the visit came from.
  // Pakalpojums: ?pakalpojums=<slug> from the CTA link, else the select.
  function referrerSource() {
    var utm = new URLSearchParams(location.search).get('utm_source');
    if (utm) return utm.toLowerCase();
    var host = '';
    try { host = new URL(document.referrer).hostname.replace(/^www\./, ''); } catch (e) { return null; }
    if (!host || host === location.hostname.replace(/^www\./, '')) return null;
    if (/(^|\.)google\./.test(host)) return 'google';
    if (/(^|\.)bing\.com$/.test(host)) return 'bing';
    if (/(^|\.)facebook\.com$/.test(host)) return 'facebook';
    if (/(^|\.)instagram\.com$/.test(host)) return 'instagram';
    return host;
  }
  function leadSource() {
    try { return sessionStorage.getItem('md_source') || referrerSource() || 'direct'; }
    catch (e) { return referrerSource() || 'direct'; }
  }
  // A new external source (utm or another site) replaces the stored one; internal clicks keep it.
  try {
    var fresh = referrerSource();
    if (fresh) sessionStorage.setItem('md_source', fresh);
    else if (!sessionStorage.getItem('md_source')) sessionStorage.setItem('md_source', 'direct');
  } catch (e) {}

  // On /kontakti/ the interesting page is the one before it; everywhere else the form sits on the page itself.
  function leadPage() {
    if (location.pathname.indexOf('/kontakti') !== 0) return location.pathname;
    try {
      var ref = new URL(document.referrer);
      if (ref.hostname === location.hostname && ref.pathname !== location.pathname) return ref.pathname;
    } catch (e) {}
    return location.pathname;
  }
  function prefillLeadFields(form) {
    var box = form.closest('[data-service]');
    var slug = new URLSearchParams(location.search).get('pakalpojums') || (box && box.dataset.service) || '';
    var select = form.querySelector('select[name="service"]');
    if (slug && select) {
      var opt = select.querySelector('option[value="' + slug.replace(/[^a-z0-9-]/g, '') + '"]');
      if (opt) opt.selected = true;
    }
    form.querySelector('[name="lapa"]').value = leadPage();
    form.querySelector('[name="avots"]').value = leadSource();
    form.querySelector('[name="pakalpojums"]').value = slug;
  }
  function leadData(form) {
    var data = new FormData(form);
    var select = form.querySelector('select[name="service"]');
    var service = (select && select.value) || data.get('pakalpojums') || '';
    data.set('pakalpojums', service);
    data.set('page', location.href); // cross-origin requests send only the origin as referer
    // One summary line in the message, so it reaches the email even if the CRM ignores extra fields
    var line = 'Lapa: ' + data.get('lapa') + ' · Avots: ' + data.get('avots') + (service ? ' · Pakalpojums: ' + service : '');
    var message = (data.get('message') || '').trim();
    data.set('message', message ? message + '\n\n' + line : line);
    return data;
  }

  // --- Contact form ---
  var contactForm = document.querySelector('.contact-form');
  if (contactForm) {
    prefillLeadFields(contactForm);
    var error = contactForm.querySelector('.lead-error');
    var done = contactForm.parentElement.querySelector('.lead-done');
    var button = contactForm.querySelector('button[type="submit"]');
    var label = button.textContent;
    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      button.textContent = 'Sūta...';
      button.disabled = true;
      error.hidden = true;
      var data = leadData(contactForm);
      fetch(contactForm.action, { method: 'POST', body: data, headers: { 'Accept': 'application/json' } })
        .then(function (response) {
          if (!response.ok) throw new Error(response.status);
          track('generate_lead', { form_page: location.pathname, lead_source: data.get('avots') || '' });
          contactForm.hidden = true;
          done.hidden = false;
          done.focus({ preventScroll: true });
          done.scrollIntoView({ block: 'center' });
        })
        .catch(function () {
          error.hidden = false;
          button.textContent = label;
          button.disabled = false;
        });
    });
  }

  document.querySelectorAll('.current-year').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // --- Analytics (GA4) only after consent ---
  // "Basic" Consent Mode: gtag.js is not loaded at all until the visitor clicks "Piekrist".
  // Ads signals stay denied: this site runs no ads, it only measures visits and leads.
  var GA_ID = 'G-BFJ8418G84';
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  var gaLoaded = false;
  function loadAnalytics() {
    if (gaLoaded || !GA_ID) return;
    gaLoaded = true;
    gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    gtag('js', new Date());
    gtag('config', GA_ID);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
  }
  function track(name, params) {
    if (gaLoaded) gtag('event', name, params || {});
  }
  window.mdTrack = track;

  // Phone, email and WhatsApp clicks
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href');
    if (href.indexOf('tel:') === 0) track('click_phone', { link_url: href });
    else if (href.indexOf('mailto:') === 0) track('click_email', { link_url: href });
    else if (href.indexOf('wa.me') !== -1) track('click_whatsapp', { link_url: href });
  });

  // --- Cookie Banner ---
  function initConsent() {
    var cookieBanner = document.getElementById('cookieBanner');
    function setConsent(value) {
      try { localStorage.setItem('cookieConsent', value); } catch (e) {}
      if (cookieBanner) cookieBanner.classList.remove('visible');
      if (value === 'accepted') {
        loadAnalytics();
        return;
      }
      // Declined: remove any Google Analytics cookies left from an earlier "Piekrist"
      document.cookie.split(';').forEach(function (c) {
        var name = c.split('=')[0].trim();
        if (name.indexOf('_ga') === 0) {
          var host = location.hostname.replace(/^www\./, '');
          document.cookie = name + '=; Max-Age=0; path=/';
          document.cookie = name + '=; Max-Age=0; path=/; domain=.' + host;
        }
      });
      if (gaLoaded) {
        // Withdrawn after accepting: stop storage now, reload to drop the script
        gtag('consent', 'update', { analytics_storage: 'denied' });
        location.reload();
      }
    }
    var consent = null;
    try { consent = localStorage.getItem('cookieConsent'); } catch (e) {}
    if (consent === 'accepted') loadAnalytics();
    if (cookieBanner) {
      document.getElementById('cookieAccept').addEventListener('click', function () { setConsent('accepted'); });
      document.getElementById('cookieDecline').addEventListener('click', function () { setConsent('declined'); });
      if (!consent) {
        setTimeout(function () { cookieBanner.classList.add('visible'); }, 800);
      }
    }
    // Footer link: change the choice at any time
    document.querySelectorAll('.cookie-settings').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        if (cookieBanner) cookieBanner.classList.add('visible');
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initConsent);
  else initConsent();

})();
