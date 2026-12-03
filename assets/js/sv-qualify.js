/* Silvano landing pages: three short questions before the booking calendar opens.
   Answers are passed into Acuity's own intake fields, so nobody answers twice.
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
      html = head(total) +
        '<fieldset class="q-step"><legend class="q-title">Before you choose a time</legend>' +
        (answers.timeline === 'Within 4 Weeks' ? rushNote() : '') +
        '<label class="q-check"><input type="checkbox" id="q-agree"> <span>I understand this is a private 90-minute consultation at our Brampton showroom, and I&rsquo;ll let you know if I need to reschedule.</span></label>' +
        '<button type="button" class="sv-btn q-go" disabled>Show Available Times</button></fieldset>' + back();
    }
    box.innerHTML = html;
    wire();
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
    var agree = box.querySelector('#q-agree');
    var go = box.querySelector('.q-go');
    if (agree && go) {
      agree.addEventListener('change', function () { go.disabled = !agree.checked; });
      go.addEventListener('click', openCalendar);
    }
  }

  function focusTitle() {
    var t = box.querySelector('.q-title');
    if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
    var r = box.getBoundingClientRect();
    if (r.top < 0 || r.top > window.innerHeight * 0.6) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function openCalendar() {
    var url = BASE;
    QUESTIONS.forEach(function (q) {
      if (answers[q.key]) url += '&field:' + q.field + '=' + encodeURIComponent(answers[q.key]);
    });
    var f = cal.querySelector('iframe');
    f.src = url;
    box.hidden = true;
    cal.hidden = false;
    send('QualifyComplete', { occasion: answers.occasion, timeline: answers.timeline, pieces: answers.pieces, page_type: story });
    cal.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  render();
})();
