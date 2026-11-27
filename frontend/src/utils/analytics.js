const MEASUREMENT_ID = (import.meta.env.VITE_GA_MEASUREMENT_ID || '').trim();
const PLACEHOLDER_ID = 'G-XXXXXXXXXX';
const SCRIPT_SELECTOR = 'script[data-ga-gtag="true"]';

/** Returns true only in production browser builds when a non-placeholder GA4 ID is configured. */
export function isAnalyticsEnabled() {
  return (
    typeof window !== 'undefined' &&
    import.meta.env.PROD &&
    Boolean(MEASUREMENT_ID) &&
    MEASUREMENT_ID !== PLACEHOLDER_ID
  );
}

/** Initializes the global dataLayer and gtag queue if not already present. */
function ensureGtag() {
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    // gtag.js requires the standard `arguments` object inside dataLayer entries.
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
  }
}

/**
 * Loads the GA4 gtag.js script once in production builds with low fetch priority
 * so analytics never contends with critical initial rendering assets.
 */
export function initGoogleAnalytics() {
  if (!isAnalyticsEnabled()) return false;
  if (document.head.querySelector(SCRIPT_SELECTOR)) return true;

  ensureGtag();
  window.gtag('js', new Date());
  // Disable automatic initial page_view so SPA route tracking owns every page_view event.
  window.gtag('config', MEASUREMENT_ID, { send_page_view: false });

  const script = document.createElement('script');
  script.async = true;
  script.setAttribute('fetchpriority', 'low');
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(MEASUREMENT_ID)}`;
  script.dataset.gaGtag = 'true';
  script.onerror = () => {
    // Silently ignore blocked analytics requests (e.g., content blockers).
  };
  document.head.appendChild(script);
  return true;
}

/** Sends a GA4 page_view event for the given SPA route path. */
export function trackPageView(path, title) {
  if (!isAnalyticsEnabled()) return;
  try {
    ensureGtag();
    window.gtag('event', 'page_view', {
      page_path: path,
      page_location: window.location.href,
      page_title: title ?? document.title,
    });
  } catch {
    // Never allow telemetry errors to affect app navigation.
  }
}

/** Sends a custom GA4 event; safely no-ops outside production or when unconfigured. */
export function trackEvent(eventName, params = {}) {
  if (!isAnalyticsEnabled() || !eventName) return;
  try {
    ensureGtag();
    window.gtag('event', eventName, params);
  } catch {
    // Never allow telemetry errors to affect user interactions.
  }
}
