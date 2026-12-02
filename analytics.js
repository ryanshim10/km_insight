(function () {
  'use strict';

  // Replace this with this site's GA4 web stream measurement ID before publishing.
  const measurementId = 'G-REPLACE_WITH_MEASUREMENT_ID';
  const location = window.location;
  if (!/^G-[A-Z0-9]+$/.test(measurementId) ||
      !/^https?:$/.test(location.protocol) ||
      /^(localhost|127(?:\.\d+){3}|\[::1\])$/.test(location.hostname) ||
      window.__kmAnalyticsInitialized) return;

  window.__kmAnalyticsInitialized = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () {
    window.dataLayer.push(arguments);
  };

  window.gtag('js', new Date());
  // Also disable Enhanced Measurement's browser-history pageviews in GA4.
  window.gtag('config', measurementId, { send_page_view: false });

  let lastPageKey = '';
  let previousPageLocation = document.referrer || '';

  function recordPageView() {
    const page = new URL(location.href);
    const reader = document.getElementById('reader');
    const post = /^#post\/([a-z0-9-]+)(?:\/section-[1-9][0-9]*)?$/.exec(page.hash);

    // Preserve a real article URL, but do not count its table-of-contents jumps.
    // Unknown posts render the home page; they must not appear as read articles.
    page.hash = reader && !reader.hidden && post ? 'post/' + post[1] : '';
    if (reader) page.pathname = page.pathname.replace(/\/index\.html$/, '/');

    // UTM values stay in the reported URL, while filter/anchor changes do not
    // create new views of the same content.
    const pageKey = page.origin + page.pathname + page.hash;
    if (pageKey === lastPageKey) return;

    const properties = {
      page_location: page.href,
      page_title: document.title,
      page_referrer: previousPageLocation
    };

    // Keep subsequent enhanced events, such as PDF-link clicks, on this article.
    window.gtag('set', properties);
    window.gtag('event', 'page_view', Object.assign({ send_to: measurementId }, properties));
    lastPageKey = pageKey;
    previousPageLocation = page.href;
  }

  // This deferred script runs after the inline router has rendered the first
  // article. The timeout lets the router finish later hash transitions too.
  recordPageView();
  window.addEventListener('hashchange', function () {
    window.setTimeout(recordPageView, 0);
  });

  // Back/forward cache restores do not re-run scripts, but are new page visits.
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) {
      lastPageKey = '';
      recordPageView();
    }
  });

  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
  document.head.appendChild(tag);
})();
