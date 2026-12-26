/**
 * SolarQube lead forms -> Google Apps Script (Google Sheet + Gmail)
 * Paste your Apps Script Web app URL (ends with /exec) below.
 */
(function () {
  'use strict';

  var LEAD_ENDPOINT = 'https://script.google.com/macros/s/AKfycbx-xMAlZCUy090KGFfA74LHx4vWe2mG_97cesrjQysyncgZc2mB9VVEpZ4kvJo7Bn7Spg/exec';

  function showInlineSuccess() {
    var msg = document.getElementById('form-success-msg');
    if (!msg) return;
    msg.classList.remove('hidden');
    if (msg.scrollIntoView) msg.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  var SUCCESS = {
    'contact-enquiry-form': function () { window.location.href = 'thank-you.html'; },
    'home-enquiry-form': function () { window.location.href = 'thank-you.html'; },
    'open-access-form': function () { showInlineSuccess(); },
    'town-enquiry-form': function () { showInlineSuccess(); },
    'carport-assessment-form': function () { showInlineSuccess(); }
  };

  function configured() {
    return /^https:\/\/script\.google\.com\/.+\/exec/.test(LEAD_ENDPOINT);
  }

  function collect(form) {
    var params = new URLSearchParams();
    var locationEl = form.querySelector('[name="location"]');
    var billEl = form.querySelector('[name="monthly_bill"]');
    var location = locationEl ? (locationEl.value || '').trim() : '';
    var monthlyBill = billEl ? (billEl.value || '').trim() : '';
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || el.type === 'submit' || el.type === 'button') return;
      var val = el.value;
      if (el.tagName === 'SELECT' && el.selectedIndex >= 0) val = el.options[el.selectedIndex].text;
      val = (val || '').trim();
      // Keep the original message field useful for the existing sheet/backend
      // even though location and monthly bill are now separate inputs.
      if (el.name === 'message' && (location || monthlyBill)) {
        var details = [];
        if (location) details.push('Location: ' + location);
        if (monthlyBill) details.push('Monthly electricity bill: \u20B9' + monthlyBill);
        val = details.join(' | ') + (val ? ' | ' + val : '');
      }
      params.append(el.name, val);
    });
    if (location || monthlyBill) {
      params.append('location_or_monthly_bill', [location, monthlyBill ? ('\u20B9' + monthlyBill) : ''].filter(Boolean).join(' / '));
    }
    params.append('source', form.getAttribute('data-lead-form') || 'Website');
    params.append('page', window.location.pathname.replace(/^\//, '') || 'index.html');
    return params;
  }

  function bind(form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = form.querySelector('button[type="submit"]');
      var original = btn ? btn.innerHTML : '';
      var done = SUCCESS[form.id] || function () {};

      // Honeypot: bots fill the hidden field; pretend success and drop it.
      var trap = form.querySelector('input[name="website"]');
      if (trap && trap.value) { done(form); return; }

      if (!configured()) {
        console.warn('SolarQube lead form: LEAD_ENDPOINT is not set in assets/lead-form.js - lead was NOT sent.');
        done(form); form.reset(); return;
      }

      if (btn) { btn.disabled = true; btn.innerHTML = 'Sending...'; }
      fetch(LEAD_ENDPOINT, { method: 'POST', mode: 'no-cors', body: collect(form) })
        .then(function () { form.reset(); done(form); })
        .catch(function () {
          alert('Sorry, we could not send your request. Please call +91 8883663001 or WhatsApp us.');
        })
        .finally(function () { if (btn) { btn.disabled = false; btn.innerHTML = original; } });
    });
  }

  function init() { document.querySelectorAll('form[data-lead-form]').forEach(bind); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
