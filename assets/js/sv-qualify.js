/* Silvano landing pages: three short questions and a contact step before the booking calendar opens.
   The contact step is the Lead: it fires the pixel, posts to n8n (sheet, store alert, CAPI),
   then opens Acuity with the name, phone, email and answers already filled in, so nobody answers twice.
   The VALUES below must match the Acuity dropdown options exactly. */
(function () {
  var box = document.getElementById('qualify');
  var cal = document.getElementById('acuity');
  if (!box || !cal) return;

  var BASE = 'https://app.acuityscheduling.com/schedule.php?owner=39154382&appointmentType=92374666&ref=embedded_csp';
  var story = document.body.dataset.story || 'consult';

  var QUESTIONS = [
    { key: 'occasion', field: '19476108', title: 'What is the occasion?',
      options: [
        ['Wedding Suit (groom or wedding party)', 'A wedding, for the groom or his party'],
        ['Business', 'Business'],
        ['Everyday', 'Everyday'],
        ['Just Exploring', 'Just exploring']
      ] },
    { key: 'timeline', field: '19480533', title: 'When do you need it ready?',
      options: [
        ['Within 4 Weeks', 'Within 4 weeks'],
        ['1 to 3 months', '1 to 3 months'],
        ['3+ months', '3 months or more'],
        ['No Date yet', 'No date yet']
      ] },
    { key: 'pieces', field: '19480545', title: 'What are you looking for?',
      options: [
        ['One Suit', 'One suit'],
        ['2 to 3 suits', '2 to 3 suits'],
        ['A group order (3+ people)', 'A group order (3 or more people)'],
        ['A Full wardrobe', 'A full wardrobe']
      ] }
  ];

  var answers = {};
  var contact = { first_name: '', last_name: '', phone: '', email: '' };
  var sent = false;
  if (box.dataset.occasion) answers.occasion = box.dataset.occasion;
  var steps = QUESTIONS.filter(function (q) { return !answers[q.key]; });
  var total = steps.length + 1;
  var i = 0;

  var send = function (name, params) {
    try { if (window.fbq) fbq('trackCustom', name, params); } catch (e) {}
    try { if (window.gtag) gtag('event', name.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase(), params); } catch (e) {}
  };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  function head(n) {
    return '<p class="q-count">Step ' + n + ' of ' + total + '</p>' +
      '<div class="q-bar" aria-hidden="true"><span style="width:' + Math.round(n / total * 100) + '%"></span></div>';
  }
  function back() {
    return i > 0 ? '<button type="button" class="q-back">Back</button>' : '';
  }

  function render() {
    var html;
    if (i < steps.length) {
      var q = steps[i];
      html = head(i + 1) +
        '<fieldset class="q-step"><legend class="q-title">' + esc(q.title) + '</legend><div class="q-options">' +
        q.options.map(function (o) {
          var on = answers[q.key] === o[0] ? ' is-on' : '';
          return '<button type="button" class="q-opt' + on + '" data-v="' + esc(o[0]) + '">' + esc(o[1]) + '</button>';
        }).join('') + '</div></fieldset>' +
        (answers.timeline === 'Within 4 Weeks' && q.key !== 'timeline' ? rushNote() : '') + back();
    } else {
      var c = contact;
      html = head(total) +
        '<form class="q-form" novalidate><fieldset class="q-step"><legend class="q-title">Where should we confirm your consultation?</legend>' +
        '<p class="q-lead">Your calendar opens next, with these details already filled in.</p>' +
        (answers.timeline === 'Within 4 Weeks' ? rushNote() : '') +
        '<div class="q-fields">' +
        field('first_name', 'First name', 'text', 'given-name', c.first_name) +
        field('last_name', 'Last name', 'text', 'family-name', c.last_name) +
        field('phone', 'Mobile', 'tel', 'tel', c.phone) +
        field('email', 'Email', 'email', 'email', c.email) +
        '</div>' +
        '<label class="q-hp" aria-hidden="true">Website <input type="text" name="website" tabindex="-1" autocomplete="off"></label>' +
        '<label class="q-check"><input type="checkbox" id="q-agree"> <span>I understand this is a private 90-minute consultation at our Brampton showroom, and I&rsquo;ll let you know if I need to reschedule.</span></label>' +
        '<p class="q-err" role="alert"></p>' +
        '<button type="submit" class="sv-btn q-go" disabled>Show Available Times</button>' +
        '<p class="q-privacy">We use these details only to arrange your consultation.</p>' +
        '</fieldset></form>' + back();
    }
    box.innerHTML = html;
    wire();
  }

  function field(name, label, type, ac, val) {
    var extra = type === 'tel' ? ' inputmode="tel"' : '';
    return '<label class="q-field"><span>' + label + '</span><input name="' + name + '" type="' + type + '" autocomplete="' + ac + '"' + extra +
      ' required maxlength="80" value="' + esc(val || '') + '"></label>';
  }

  function rushNote() {
    return '<p class="q-note">Short timeline? Please <a href="tel:+19055889389">call us at 905-588-9389</a> before booking, so we can confirm what is achievable.</p>';
  }

  function wire() {
    box.querySelectorAll('.q-opt').forEach(function (b) {
      b.addEventListener('click', function () {
        var q = steps[i];
        answers[q.key] = b.dataset.v;
        send('QualifyAnswer', { question: q.key, answer: b.dataset.v, page_type: story });
        i++;
        render();
        focusTitle();
      });
    });
    var bk = box.querySelector('.q-back');
    if (bk) bk.addEventListener('click', function () { i--; render(); focusTitle(); });
    var form = box.querySelector('.q-form');
    if (form) {
      var agree = form.querySelector('#q-agree');
      var go = form.querySelector('.q-go');
      agree.addEventListener('change', function () { go.disabled = !agree.checked; });
      form.addEventListener('input', function (e) {
        if (e.target.name && contact.hasOwnProperty(e.target.name)) contact[e.target.name] = e.target.value;
        if (e.target.getAttribute('aria-invalid')) { e.target.removeAttribute('aria-invalid'); form.querySelector('.q-err').textContent = ''; }
      });
      form.addEventListener('submit', function (e) { e.preventDefault(); submitLead(form); });
    }
  }
  function focusTitle() {
    var t = box.querySelector('.q-title');
    if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
    var r = box.getBoundingClientRect();
    if (r.top < 0 || r.top > window.innerHeight * 0.6) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function val(form, n) { var el = form.querySelector('[name="' + n + '"]'); return el ? String(el.value || '').trim() : ''; }

  function submitLead(form) {
    var err = form.querySelector('.q-err');
    var d = { first_name: val(form, 'first_name'), last_name: val(form, 'last_name'), phone: val(form, 'phone'), email: val(form, 'email').toLowerCase() };
    var bad = null;
    if (!d.first_name) bad = ['first_name', 'Please add your first name.'];
    else if (!d.last_name) bad = ['last_name', 'Please add your last name.'];
    else if (d.phone.replace(/[^0-9]/g, '').length < 10) bad = ['phone', 'Please add a mobile number we can reach you on.'];
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) bad = ['email', 'Please check your email address.'];
    if (bad) {
      var el = form.querySelector('[name="' + bad[0] + '"]');
      el.setAttribute('aria-invalid', 'true');
      el.focus();
      err.textContent = bad[1];
      return;
    }
    err.textContent = '';
    if (sent) { openCalendar(d); return; }
    sent = true;

    var leadId = uuid();
    var eventId = 'lead-' + leadId;
    var digits = d.phone.replace(/[^0-9]/g, '');
    var ids = window.svClickIds ? window.svClickIds() : {};
    var qp = new URLSearchParams(location.search);

    try { localStorage.setItem('sv_lead', JSON.stringify({ id: leadId, fn: d.first_name, ln: d.last_name, ph: d.phone, em: d.email, t: Date.now() })); } catch (e) {}

    /* Browser pixel, with advanced matching. The same event_id goes server side, so Meta counts one Lead. */
    try {
      if (window.fbq && window.svPixel) {
        fbq('init', window.svPixel, { em: d.email, ph: digits.length === 10 ? '1' + digits : digits, fn: d.first_name.toLowerCase(), ln: d.last_name.toLowerCase(), st: 'on', country: 'ca' });
        fbq('track', 'Lead', { content_name: 'Consult Lead ' + story, content_category: story }, { eventID: eventId });
      }
    } catch (e) {}
    try { if (window.gtag) gtag('event', 'generate_lead', { method: 'lead_form', page_type: story, occasion: answers.occasion }); } catch (e) {}
    send('QualifyComplete', { occasion: answers.occasion, timeline: answers.timeline, pieces: answers.pieces, page_type: story });

    var body = {
      event_name: 'Lead', event_id: eventId, lead_id: leadId,
      first_name: d.first_name, last_name: d.last_name, phone: d.phone, email: d.email,
      occasion: answers.occasion || '', timeline: answers.timeline || '', pieces: answers.pieces || '',
      page_type: story, page_url: location.href,
      utm_source: qp.get('utm_source') || '', utm_medium: qp.get('utm_medium') || '', utm_campaign: qp.get('utm_campaign') || '',
      utm_content: qp.get('utm_content') || '', utm_term: qp.get('utm_term') || '',
      fbclid: ids.fbclid || '', fbc: ids.fbc || '', fbp: ids.fbp || '',
      website: val(form, 'website')
    };
    if (window.svPost) window.svPost(body);

    openCalendar(d);
  }

  function uuid() {
    try { if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) {}
    return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  }

  function openCalendar(d) {
    var url = BASE +
      '&firstName=' + encodeURIComponent(d.first_name) +
      '&lastName=' + encodeURIComponent(d.last_name) +
      '&phone=' + encodeURIComponent(d.phone) +
      '&email=' + encodeURIComponent(d.email);
    QUESTIONS.forEach(function (q) {
      if (answers[q.key]) url += '&field:' + q.field + '=' + encodeURIComponent(answers[q.key]);
    });
    var f = cal.querySelector('iframe');
    f.src = url;
    box.hidden = true;
    cal.hidden = false;
    cal.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  render();
})();
