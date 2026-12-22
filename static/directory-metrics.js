// This module has no transport, storage, page URL or automatic page tracking.
// A separately approved consent manager and tag configuration are required.
(function (root) {
  const events = Object.freeze([
    'directory_view', 'search', 'location_search', 'practice_search', 'court_search',
    'profile_view', 'registration_started', 'enrolment_reached', 'practice_reached',
    'documents_reached', 'review_reached', 'application_submitted',
    'verification_submitted', 'verification_completed', 'payment_initiated', 'payment_confirmed'
  ]);
  function permitted() {
    return root.lsDirectoryAnalyticsConsent === true &&
      !root.navigator.globalPrivacyControl && root.navigator.doNotTrack !== '1';
  }
  function emit(name) {
    try {
      if (!events.includes(name) || !permitted()) return;
      root.dispatchEvent(new root.CustomEvent('ls-directory-event', {detail: name}));
      // Never queue events before consent or create an analytics container.
      if (permitted() && root.LS_CONFIG?.directoryAnalytics === true &&
          root.location.origin === 'https://legalstaff.in' && root.location.pathname === '/directory' &&
          Array.isArray(root.dataLayer)) {
        root.dataLayer.push({event: 'ls_' + name});
      }
    } catch {
      // An unavailable analytics integration must not interrupt checkout or navigation.
    }
  }
  function payment(result) {
    if (result?.success === true && !result.duplicate) emit('payment_confirmed');
  }
  function verification(result) {
    if (result?.status === 'verified') emit('verification_completed');
  }
  const metrics = Object.freeze({events, emit, payment, verification});
  if (typeof module !== 'undefined' && module.exports) module.exports = metrics;
  else root.LSDirectoryMetrics = metrics;
})(globalThis);
