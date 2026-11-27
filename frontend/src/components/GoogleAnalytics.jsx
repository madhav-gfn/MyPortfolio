import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { initGoogleAnalytics, trackPageView } from '../utils/analytics';

/** Initializes GA4 in production and emits page_view events on SPA navigation. */
const GoogleAnalytics = () => {
  const location = useLocation();
  const lastPathRef = useRef(null);

  useEffect(() => {
    initGoogleAnalytics();
  }, []);

  useEffect(() => {
    const path = `${location.pathname}${location.search}${location.hash}`;
    if (lastPathRef.current === path) return;
    lastPathRef.current = path;
    trackPageView(path);
  }, [location.pathname, location.search, location.hash]);

  return null;
};

export default GoogleAnalytics;
