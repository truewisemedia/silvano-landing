/* Silvano landing pages: Meta Pixel, Google tag and Acuity booking tracking.
   Loaded in <head> on /wedding/ and /business/. Production: no test codes. */
(function () {
  var PIXEL = '2497570824508447';
  var GTAG = 'GT-5DGCFMXD';
  var N8N = 'https://n8n.truewisemedia.com/webhook/sv-lead';
  var ACUITY = /^https:\/\/([a-z0-9-]+\.)*acuity(scheduling|innovation)\.com$/i;
  var story = (location.pathname.split('/')[1] || 'consult').toLowerCase();

  /* Meta Pixel base code */
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
  n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}
  (window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
  fbq('init', PIXEL);
  window.svPixel = PIXEL;

  /* Google tag (same tag as wearsilvano.com) */
  var gs = document.createElement('script');
  gs.async = true;
  gs.src = 'https://www.googletagmanager.com/gtag/js?id=' + GTAG;
  document.head.appendChild(gs);
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { dataLayer.push(arguments); };
  gtag('js', new Date());
  gtag('set', 'linker', { domains: ['wearsilvano.com', 'booking.wearsilvano.com'] });
  gtag('config', GTAG, { content_group: story });

  var uid = function () { return 'sv-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); };
  var ck = function (n) { var m = document.cookie.match('(^|;)\\s*' + n + '\\s*=\\s*([^;]+)'); return m ? m.pop() : ''; };
  var track = function (name, params, custom) {
    fbq(custom ? 'trackCustom' : 'track', name, params || {}, { eventID: uid() });
  };
  window.svTrack = track;

  /* Keep the ad click ID, so a later booking can be matched to the ad */
  try {
    var qp = new URLSearchParams(location.search);
    if (qp.get('fbclid')) localStorage.setItem('sv_fbclid', JSON.stringify({ v: qp.get('fbclid'), t: Date.now() }));
  } catch (e) {}

  /* Click IDs for the server-side event: _fbc cookie, or rebuilt from the stored fbclid */
  window.svClickIds = function () {
    var fbc = ck('_fbc'), fbclid = '';
    try {
      var st = JSON.parse(localStorage.getItem('sv_fbclid') || '{}');
      if (st.v) { fbclid = st.v; if (!fbc) fbc = 'fb.1.' + st.t + '.' + st.v; }
    } catch (err) {}
    return { fbp: ck('_fbp'), fbc: fbc, fbclid: fbclid };
  };

  /* Post to n8n as a plain form, so the browser sends it without a CORS preflight */
  window.svPost = function (data) {
    try {
      var p = new URLSearchParams();
      Object.keys(data).forEach(function (k) { if (data[k] !== undefined && data[k] !== null) p.append(k, data[k]); });
      fetch(N8N, { method: 'POST', mode: 'no-cors', keepalive: true, body: p }).catch(function () {});
    } catch (err) {}
  };

  track('PageView');
  track('ViewContent', { content_name: 'Landing ' + story, content_category: story });

  /* Clicks: "Book Your Consult" buttons, phone and email */
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (a.hasAttribute('data-book')) {
      track('BookClick', { content_category: story }, true);
      gtag('event', 'book_click', { page_type: story });
    } else if (href.indexOf('tel:') === 0) {
      track('Contact', { method: 'phone', content_category: story });
      gtag('event', 'contact', { method: 'phone', page_type: story });
    } else if (href.indexOf('mailto:') === 0) {
      track('Contact', { method: 'email', content_category: story });
      gtag('event', 'contact', { method: 'email', page_type: story });
    }
  }, true);

  /* Completed booking: Acuity's conversion code posts { src: 'silvano-acuity', id, email, price, apptType }.
     event_id acuity-<id> matches the email route in n8n, so Meta counts the booking once.
     Goes to Silvano_Lead_Intake (sv-lead), which marks the lead Booked and forwards to CAPI. */
  var seen = {};
  window.addEventListener('message', function (e) {
    if (!ACUITY.test(e.origin)) return;
    var d = e.data;
    if (!d || d.src !== 'silvano-acuity' || !d.id || seen[d.id]) return;
    seen[d.id] = 1;
    try { e.source.postMessage({ silvanoAck: true }, e.origin); } catch (err) {}

    var eventId = 'acuity-' + d.id;
    var email = String(d.email || '').toLowerCase().trim();
    var value = parseFloat(String(d.price || '').replace(/[^0-9.]/g, '')) || 0;
    var name = d.apptType || 'Consult';
    var ids = window.svClickIds();
    var lead = {};
    try { lead = JSON.parse(localStorage.getItem('sv_lead') || '{}'); } catch (err) {}
    if (!email && lead.em) email = lead.em;

    if (email) fbq('init', PIXEL, { em: email });
    fbq('track', 'Schedule', { content_name: name, content_category: story, value: value, currency: 'CAD' }, { eventID: eventId });
    gtag('event', 'book_appointment', { method: 'acuity', page_type: story, appointment_type: name, value: value, currency: 'CAD' });

    window.svPost({
      event_name: 'Schedule', event_id: eventId, lead_id: lead.id || '',
      email: email, first_name: lead.fn || '', last_name: lead.ln || '', phone: lead.ph || '',
      content_name: name, value: value, page_type: story, page_url: location.href,
      fbp: ids.fbp, fbc: ids.fbc, fbclid: ids.fbclid
    });
  }, false);
})();
