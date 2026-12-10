/* Silvano landing pages: short consult form first, questions after.
   Every element with [data-sv-lead] becomes a form (one under the hero, one at the end of the page).
   1. Name, mobile, email (and occasion on the business page). Submitting is the Lead:
      browser pixel + n8n sv-lead (sheet row, store alert, CAPI with the same event_id).
   2. Thank-you step: two optional one-tap questions ("Details" post updates the sheet row)
      and "Show Available Times", which opens Acuity with everything filled in.
   VALUES must match the Acuity dropdown options exactly. */
(function () {
  var boxes = [].slice.call(document.querySelectorAll('[data-sv-lead]'));
  if (!boxes.length) return;

  var BASE = 'https://app.acuityscheduling.com/schedule.php?owner=39154382&appointmentType=92374666&ref=embedded_csp';
  var PHONE = '905-588-9389';
  var story = document.body.dataset.story || 'consult';

  var OCCASION = { key: 'occasion', field: '19476108', options: [
    ['Wedding Suit (groom or wedding party)', 'Wedding'],
    ['Business', 'Business'],
    ['Everyday', 'Everyday']
  ] };
  var AFTER = [
    { key: 'timeline', field: '19480533', title: 'When do you need it ready?', options: [
      ['Within 4 Weeks', 'Within 4 weeks'],
      ['1 to 3 months', '1 to 3 months'],
      ['3+ months', '3 months or more'],
      ['No Date yet', 'No date yet']
    ] },
    { key: 'pieces', field: '19480545', title: 'What are you looking for?', options: [
      ['One Suit', 'One suit'],
      ['2 to 3 suits', '2 to 3 suits'],
      ['A group order (3+ people)', 'Group order (3+)'],
      ['A Full wardrobe', 'A full wardrobe']
    ] }
  ];

  var state = { stage: 'form', answers: {}, d: null, leadId: '', calendarIn: null };
  var preset = boxes[0].dataset.occasion || '';
  if (preset) state.answers.occasion = preset;

  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var send = function (name, params) {
    try { if (window.fbq) fbq('trackCustom', name, params); } catch (e) {}
    try { if (window.gtag) gtag('event', name.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase(), params); } catch (e) {}
  };
  var chips = function (q, small) {
    return '<div class="q-options' + (small ? ' q-options--row q-n' + q.options.length : '') + '" role="group">' + q.options.map(function (o) {
      var on = state.answers[q.key] === o[0];
      return '<button type="button" class="q-opt' + (on ? ' is-on' : '') + '" aria-pressed="' + on + '" data-k="' + q.key + '" data-v="' + esc(o[0]) + '">' + esc(o[1]) + '</button>';
    }).join('') + '</div>';
  };
  var field = function (name, label, type, ac, val, extra) {
    return '<label class="q-field"><span>' + label + '</span><input name="' + name + '" type="' + type + '" autocomplete="' + ac + '"' + (extra || '') +
      ' required maxlength="80" value="' + esc(val) + '"></label>';
  };

  function formHtml(box) {
    var d = state.d || {};
    var uid = box.id || 'f';
    return '<form class="q-form" novalidate>' +
      '<div class="q-fields q-fields--stack">' +
      field('full_name', 'Full name', 'text', 'name', d.full_name) +
      field('phone', 'Mobile', 'tel', 'tel', d.phone, ' inputmode="tel"') +
      field('email', 'Email', 'email', 'email', d.email) +
      '</div>' +
      (preset ? '' : '<p class="q-label" id="' + uid + '-occ">Occasion</p>' + chips(OCCASION, true)) +
      '<label class="q-check q-consent"><input type="checkbox" name="consent" value="yes"' + (d.consent ? ' checked' : '') + '> <span>I agree to be contacted by Silvano by phone, text or email about my consultation.</span></label>' +
      '<label class="q-hp" aria-hidden="true">Website <input type="text" name="website" tabindex="-1" autocomplete="off"></label>' +
      '<p class="q-err" role="alert"></p>' +
      '<button type="submit" class="sv-btn q-go">Book Your Consult</button>' +
      '<p class="q-privacy">We&rsquo;ll call to arrange a time at our Brampton showroom. Your details are used only for your consultation.</p>' +
      '</form>';
  }

  function thanksHtml() {
    var a = state.answers;
    return '<div class="q-thanks">' +
      '<p class="q-title" tabindex="-1">Thank you, ' + esc(state.d.first_name) + '.</p>' +
      '<p class="q-lead">We&rsquo;ll call you shortly from ' + PHONE + ' to arrange your private consultation, about 90 minutes at our Brampton showroom. Prefer to choose a time yourself?</p>' +
      '<button type="button" class="sv-btn q-cal">Show Available Times</button>' +
      '<div class="q-prep"><p class="q-label">Help us prepare (optional)</p>' +
      AFTER.map(function (q) { return '<p class="q-sub">' + esc(q.title) + '</p>' + chips(q, true); }).join('') +
      (a.timeline === 'Within 4 Weeks' ? '<p class="q-note">Short timeline? Please <a href="tel:+19055889389">call us at ' + PHONE + '</a>, so we can confirm what is achievable.</p>' : '') +
      '<p class="q-saved" aria-live="polite">' + (a.timeline || a.pieces ? 'Thank you, noted.' : '') + '</p>' +
      '</div></div>';
  }

  function render() {
    boxes.forEach(function (box) {
      if (state.stage === 'calendar' && box === state.calendarIn) return;
      box.innerHTML = state.stage === 'form' ? formHtml(box) : thanksHtml();
      wire(box);
    });
  }

  function wire(box) {
    box.querySelectorAll('.q-opt').forEach(function (b) {
      b.addEventListener('click', function () { pick(b.dataset.k, b.dataset.v, box); });
    });
    var form = box.querySelector('.q-form');
    if (form) {
      form.addEventListener('change', function (e) {
        if (e.target.name === 'consent' && e.target.checked) form.querySelector('.q-err').textContent = '';
      });
      form.addEventListener('input', function (e) {
        if (e.target.getAttribute('aria-invalid')) { e.target.removeAttribute('aria-invalid'); form.querySelector('.q-err').textContent = ''; }
      });
      form.addEventListener('submit', function (e) { e.preventDefault(); submitLead(form, box); });
    }
    var cal = box.querySelector('.q-cal');
    if (cal) cal.addEventListener('click', function () { openCalendar(box); });
  }

  function pick(key, value, box) {
    // Keep typed values when re-rendering the form for an occasion tap.
    if (state.stage === 'form') { var f = box.querySelector('.q-form'); if (f) state.d = readForm(f); }
    state.answers[key] = state.answers[key] === value && key === 'occasion' ? '' : value;
    send('QualifyAnswer', { question: key, answer: value, page_type: story });
    if (state.stage === 'thanks' && window.svPost) {
      window.svPost({
        event_name: 'Details', lead_id: state.leadId, email: state.d.email, page_type: story,
        occasion: state.answers.occasion || '', timeline: state.answers.timeline || '', pieces: state.answers.pieces || ''
      });
    }
    render();
  }

  function val(form, n) { var el = form.querySelector('[name="' + n + '"]'); return el ? String(el.value || '').trim() : ''; }
  function readForm(form) {
    var full = val(form, 'full_name').replace(/\s+/g, ' ');
    var cut = full.indexOf(' ');
    return {
      full_name: full,
      first_name: cut > 0 ? full.slice(0, cut) : full,
      last_name: cut > 0 ? full.slice(cut + 1) : '',
      phone: val(form, 'phone'),
      email: val(form, 'email').toLowerCase(),
      consent: !!(form.querySelector('[name="consent"]') || {}).checked
    };
  }

  function submitLead(form, box) {
    var err = form.querySelector('.q-err');
    var d = readForm(form);
    var bad = null;
    if (!d.first_name) bad = ['full_name', 'Please add your name.'];
    else if (d.phone.replace(/[^0-9]/g, '').length < 10) bad = ['phone', 'Please add a mobile number we can reach you on.'];
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) bad = ['email', 'Please check your email address.'];
    else if (!d.consent) bad = ['consent', 'Please tick the box so we can contact you about your consultation.'];
    if (bad) {
      var el = form.querySelector('[name="' + bad[0] + '"]');
      if (el.type !== 'checkbox') el.setAttribute('aria-invalid', 'true');
      el.focus();
      err.textContent = bad[1];
      return;
    }
    if (val(form, 'website')) return; // bots only

    state.d = d;
    state.leadId = uuid();
    var eventId = 'lead-' + state.leadId;
    var digits = d.phone.replace(/[^0-9]/g, '');
    var ids = window.svClickIds ? window.svClickIds() : {};
    var qp = new URLSearchParams(location.search);
    var a = state.answers;

    try { localStorage.setItem('sv_lead', JSON.stringify({ id: state.leadId, fn: d.first_name, ln: d.last_name, ph: d.phone, em: d.email, t: Date.now() })); } catch (e) {}

    /* Browser pixel with advanced matching. The same event_id goes server side, so Meta counts one Lead. */
    try {
      if (window.fbq && window.svPixel) {
        var match = { em: d.email, ph: digits.length === 10 ? '1' + digits : digits, fn: d.first_name.toLowerCase(), st: 'on', country: 'ca' };
        if (d.last_name) match.ln = d.last_name.toLowerCase();
        fbq('init', window.svPixel, match);
        fbq('track', 'Lead', { content_name: 'Consult Lead ' + story, content_category: story }, { eventID: eventId });
      }
    } catch (e) {}
    try { if (window.gtag) gtag('event', 'generate_lead', { method: 'lead_form', page_type: story, occasion: a.occasion || '' }); } catch (e) {}
    // Kept so ad sets still optimising on QualifyComplete keep receiving it.
    send('QualifyComplete', { occasion: a.occasion || '', page_type: story });

    if (window.svPost) window.svPost({
      event_name: 'Lead', event_id: eventId, lead_id: state.leadId,
      first_name: d.first_name, last_name: d.last_name, phone: d.phone, email: d.email,
      occasion: a.occasion || '', timeline: '', pieces: '',
      page_type: story, page_url: location.href,
      utm_source: qp.get('utm_source') || '', utm_medium: qp.get('utm_medium') || '', utm_campaign: qp.get('utm_campaign') || '',
      utm_content: qp.get('utm_content') || '', utm_term: qp.get('utm_term') || '',
      fbclid: ids.fbclid || '', fbc: ids.fbc || '', fbp: ids.fbp || '',
      consent: 'yes', website: ''
    });

    state.stage = 'thanks';
    render();
    var t = box.querySelector('.q-title');
    if (t) t.focus({ preventScroll: true });
    var r = box.getBoundingClientRect();
    if (r.top < 0 || r.top > window.innerHeight * 0.5) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function uuid() {
    try { if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) {}
    return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  }

  function openCalendar(box) {
    var d = state.d, a = state.answers;
    var url = BASE +
      '&firstName=' + encodeURIComponent(d.first_name) +
      '&lastName=' + encodeURIComponent(d.last_name) +
      '&phone=' + encodeURIComponent(d.phone) +
      '&email=' + encodeURIComponent(d.email);
    [OCCASION].concat(AFTER).forEach(function (q) {
      if (a[q.key]) url += '&field:' + q.field + '=' + encodeURIComponent(a[q.key]);
    });
    send('CalendarOpen', { page_type: story });
    state.stage = 'calendar';
    state.calendarIn = box;
    box.classList.add('is-calendar');
    box.innerHTML = '<div class="acuity"><iframe title="Book your Silvano consult" src="' + esc(url) + '" width="100%" height="800" frameborder="0" allow="payment"></iframe></div>';
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  render();
})();
