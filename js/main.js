/* ============================================
   MaxDigital.lv - Main JavaScript
   ============================================ */

(function () {
  'use strict';

  // --- Sticky header shadow ---
  const header = document.querySelector('.header');
  if (header) {
    window.addEventListener('scroll', function () {
      header.classList.toggle('scrolled', window.scrollY > 10);
    }, { passive: true });
  }

  // --- Mobile menu toggle ---
  const menuToggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.nav');
  if (menuToggle && nav) {
    menuToggle.addEventListener('click', function () {
      const isOpen = nav.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', isOpen);
      document.body.style.overflow = isOpen ? 'hidden' : '';
    });

    // Close on link click
    nav.querySelectorAll('a:not(.nav-dropdown > a)').forEach(function (link) {
      link.addEventListener('click', function () {
        nav.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });

    // Mobile dropdown toggle
    nav.querySelectorAll('.nav-dropdown > a').forEach(function (toggle) {
      toggle.addEventListener('click', function (e) {
        if (window.innerWidth <= 768) {
          e.preventDefault();
          toggle.parentElement.classList.toggle('open');
        }
      });
    });
  }

  // --- Scroll animations ---
  var animatedElements = document.querySelectorAll('.fade-in');
  if (animatedElements.length > 0 && 'IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    animatedElements.forEach(function (el) {
      observer.observe(el);
    });
  }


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

  function leadPage() {
    try {
      var ref = new URL(document.referrer);
      if (ref.hostname === location.hostname && ref.pathname !== location.pathname) return ref.pathname;
    } catch (e) {}
    return location.pathname;
  }
  function prefillLeadFields(form) {
    var slug = new URLSearchParams(location.search).get('pakalpojums');
    var select = form.querySelector('select[name="service"]');
    if (slug && select) {
      var opt = select.querySelector('option[value="' + slug.replace(/[^a-z0-9-]/g, '') + '"]');
      if (opt) opt.selected = true;
    }
    form.querySelector('[name="lapa"]').value = leadPage();
    form.querySelector('[name="avots"]').value = leadSource();
    form.querySelector('[name="pakalpojums"]').value = slug || '';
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
    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = contactForm.querySelector('.btn');
      var originalText = btn.textContent;
      btn.textContent = 'Sūta...';
      btn.disabled = true;

      var data = leadData(contactForm);
      fetch(contactForm.action, {
        method: 'POST',
        body: data,
        headers: { 'Accept': 'application/json' }
      }).then(function (response) {
        if (response.ok) {
          track('generate_lead', { form_page: location.pathname, lead_source: data.get('avots') || '' });
          btn.textContent = 'Nosūtīts!';
          btn.style.background = '#10b981';
          contactForm.reset();
          setTimeout(function () {
            btn.textContent = originalText;
            btn.style.background = '';
            btn.disabled = false;
          }, 3000);
        } else {
          btn.textContent = 'Kļūda. Mēģiniet vēlreiz.';
          btn.style.background = '#ef4444';
          setTimeout(function () {
            btn.textContent = originalText;
            btn.style.background = '';
            btn.disabled = false;
          }, 3000);
        }
      }).catch(function () {
        btn.textContent = 'Kļūda. Mēģiniet vēlreiz.';
        btn.style.background = '#ef4444';
        setTimeout(function () {
          btn.textContent = originalText;
          btn.style.background = '';
          btn.disabled = false;
        }, 3000);
      });
    });
  }

  // --- Current year in footer ---
  var yearSpans = document.querySelectorAll('.current-year');
  yearSpans.forEach(function (span) {
    span.textContent = new Date().getFullYear();
  });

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
  // The banner markup comes after this script in the HTML, so wait for the DOM.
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
