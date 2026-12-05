(function (window, document) {
  'use strict';

  var MEASUREMENT_ID = 'G-D859CGF391';
  var CONSENT_KEY = 'afrotools_cookie_consent';
  var FRENCH_RELIGIOUS_TOOL_ROUTES = ["/fr/tools/calculateur-dime/","/fr/tools/calculateur-lobola/","/fr/tools/checklist-negociation-dot/","/fr/tools/liste-cadeaux-dot/","/fr/tools/generateur-proverbes-africains/","/fr/tools/calculateur-zakat/","/fr/tools/horaires-priere-qibla/","/fr/tools/calendrier-ramadan/","/fr/tools/heritage-islamique-faraid/","/fr/tools/budget-hajj-umrah/","/fr/tools/finance-islamique-profit/","/fr/tools/budget-mariage-africain/","/fr/tools/budget-ceremonie-nommage/","/fr/tools/planification-funerailles/","/fr/tools/generateur-prenom-africain/","/fr/tools/calendrier-traditionnel/","/fr/tools/calculateur-age-jour-nom/","/fr/tools/calendrier-festivals-culturels/","/fr/tools/cout-aso-ebi/","/fr/tools/cout-tenue-traditionnelle/","/fr/tools/conformite-halal/","/fr/tools/convertisseur-calendrier-islamique/"];
  var analyticsPath = window.location.pathname.replace(/\/{2,}/g, '/');
  var OPT_IN_ANALYTICS_PAGE = Boolean(document.documentElement && document.documentElement.hasAttribute("data-afro-analytics-opt-in")) || /^\/(?:(?:fr\/)?crypto\/remittance|sw\/zana\/ulinganisho-nukuu-za-kutuma-fedha|tools\/remittance-(?:compare|v2)|fr\/tools\/transfert-(?:argent|v2)|sw\/zana\/ulinganisho-uhamishaji-pesa(?:-kina)?)(?:\/index\.html)?\/?$/.test(analyticsPath) || /^\/(?:tools\/currency-converter|fr\/tools\/convertisseur-devises|sw\/zana\/kibadilishaji-sarafu|ha\/kayan-aiki\/canja-kudi)(?:\/index\.html)?\/?$/.test(analyticsPath) || /^\/sw\/zana\/(?:mwongozo-wa-etims-kra|mwongozo-wa-sars-efiling)(?:\/index\.html)?\/?$/.test(analyticsPath) || FRENCH_RELIGIOUS_TOOL_ROUTES.indexOf(analyticsPath.replace(/\/index\.html\/?$/, '/').replace(/\/?$/, '/')) !== -1;
  window.__afroAnalyticsExcluded = OPT_IN_ANALYTICS_PAGE;
  var MANAGER_SRC = '/assets/js/components/analytics-consent-v2.js';

  function readConsent() {
    try {
      return window.localStorage.getItem(CONSENT_KEY);
    } catch (_) {
      return null;
    }
  }

  function consentState(status, waitForChoice) {
    var state = {
      analytics_storage: status === 'accepted' ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    };
    if (waitForChoice) state.wait_for_update = 500;
    return state;
  }

  function keepConsentModeActive() {
    // Consent Mode, rather than the legacy ga-disable switch, controls whether
    // GA can use storage. Ordinary pages permit denied-state cookieless pings.
    // Checked-quote, currency, Swahili tax-guide and French religion/culture tool pages require explicit opt-in and disable collection after withdrawal.
    window['ga-disable-' + MEASUREMENT_ID] = OPT_IN_ANALYTICS_PAGE && readConsent() !== 'accepted';
  }

  function filteredCampaignQuery(value) {
    if (!value) return '';
    var allowed = /^(?:utm_(?:source|medium|campaign|term|content|id)|gclid|gbraid|wbraid|dclid|msclkid|fbclid)$/i;
    var pairs = [];
    String(value).replace(/^\?/, '').split('&').forEach(function (part) {
      if (!part) return;
      var separator = part.indexOf('=');
      if (separator < 0) return;
      var key = part.slice(0, separator);
      var raw = part.slice(separator + 1);
      if (!allowed.test(key)) return;
      try {
        raw = decodeURIComponent(raw.replace(/\+/g, ' '));
      } catch (_) {
        return;
      }
      if (!raw || raw.length > 120 || raw.includes('@') || /^\+?\d[\d\s().-]{6,}$/.test(raw)) return;
      pairs.push(encodeURIComponent(key.toLowerCase()) + '=' + encodeURIComponent(raw));
    });
    return pairs.length ? '?' + pairs.join('&') : '';
  }

  function safeUrl(value, originOnly) {
    if (!value) return '';
    try {
      var parsed = new URL(value, window.location.origin);
      return originOnly
        ? parsed.origin + '/'
        : parsed.origin + parsed.pathname + filteredCampaignQuery(parsed.search);
    } catch (_) {
      return '';
    }
  }

  function sanitizeParams(params) {
    if (!params || typeof params !== 'object') return params;
    var sanitized = {};
    var piiKey = /^(?:email|e_mail|phone|phone_number|full_name|first_name|last_name|address|cv|resume|document_content|prompt|message)$/i;
    var hasCampaign = false;
    Object.keys(params).forEach(function (key) {
      var value = params[key];
      if (piiKey.test(key)) return;
      if (key === 'query' || key === 'search_term') {
        sanitized.query_length = String(value || '').length;
      } else if (key === 'error_message') {
        sanitized.error_message_length = String(value || '').length;
      } else if (/^utm_/i.test(key)) {
        hasCampaign = hasCampaign || Boolean(value);
      } else if (key === 'page_location') {
        sanitized[key] = safeUrl(value, false);
      } else if (key === 'page_referrer') {
        sanitized[key] = safeUrl(value, true);
      } else {
        sanitized[key] = value;
      }
    });
    if (hasCampaign) sanitized.has_campaign_parameters = true;
    return sanitized;
  }

  function installGtagBoundary() {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function (command, name, params) {
      if (OPT_IN_ANALYTICS_PAGE && (command === 'event' || command === 'config') && readConsent() !== 'accepted') return;
      if (command === 'event' || command === 'config') {
        arguments[2] = sanitizeParams(params);
      }
      // gtag.js consumes the native Arguments record used by Google's
      // documented snippet. Plain arrays look equivalent in tests but are not
      // processed as commands by the live Google tag.
      window.dataLayer.push(arguments);
    };
  }

  function configureAnalytics(status) {
    if (window.__afroAnalyticsConfigured) return;
    window.__afroAnalyticsConfigured = true;
    keepConsentModeActive();
    installGtagBoundary();
    window.gtag('consent', 'default', consentState(status, !status));

    var tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(MEASUREMENT_ID);
    document.head.appendChild(tag);
    window.gtag('js', new Date());
    window.gtag('config', MEASUREMENT_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: safeUrl(window.location.origin + window.location.pathname + filteredCampaignQuery(window.location.search), false),
      page_referrer: safeUrl(document.referrer, true),
    });
  }

  function syncClarity(status) {
    if (typeof window.clarity !== 'function') return;
    var accepted = status === 'accepted';
    window.clarity('consentv2', {
      ad_Storage: 'denied',
      analytics_Storage: accepted ? 'granted' : 'denied',
    });
    if (!accepted) window.clarity('consent', false);
  }

  function applyConsent(status) {
    if (OPT_IN_ANALYTICS_PAGE && status !== 'accepted') {
      window['ga-disable-' + MEASUREMENT_ID] = true;
      syncClarity(status);
      return;
    }
    if (status !== 'accepted' && status !== 'declined' && status !== 'rejected') return;
    if (OPT_IN_ANALYTICS_PAGE) configureAnalytics(status);
    window.gtag('consent', 'update', consentState(status, false));
    keepConsentModeActive();
    window.setTimeout(keepConsentModeActive, 0);
    syncClarity(status);
    window.setTimeout(function () { syncClarity(status); }, 0);
  }

  function loadConsentManager() {
    if (
      (window.AfroTools && window.AfroTools.analyticsConsent)
      || document.querySelector('script[src^="' + MANAGER_SRC + '"]')
    ) return;
    var script = document.createElement('script');
    // The dynamically inserted file is immutable-cached, just like HTML script assets.
    script.src = MANAGER_SRC + '?v=19e22994';
    script.async = true;
    document.head.appendChild(script);
  }

  function initialize() {
    // These workspaces explicitly promise local-only creative processing.
    // The marker can appear after the async head bootstrap, so inspect only
    // after parsing French pages. Ordinary pages keep their consent behavior.
    if (document.querySelector('script[src^="/assets/js/pages/creative/fr-creative-privacy-bootstrap.js"]')) return;
    if (OPT_IN_ANALYTICS_PAGE) {
      window['ga-disable-' + MEASUREMENT_ID] = true;
      loadConsentManager();
      return;
    }
    if (window.__afroAnalyticsConfigured) return;
    var status = readConsent();
    if (!OPT_IN_ANALYTICS_PAGE || status === 'accepted') configureAnalytics(status);
    else window['ga-disable-' + MEASUREMENT_ID] = true;
    loadConsentManager();

    window.addEventListener('afrotools:cookie-consent', function (event) {
      applyConsent(event && event.detail && event.detail.status);
    });
    window.addEventListener('storage', function (event) {
      if (event && (event.key === CONSENT_KEY || (OPT_IN_ANALYTICS_PAGE && event.key === null))) applyConsent(event.newValue);
    });
    window.addEventListener('load', function () {
      window.setTimeout(function () { syncClarity(readConsent()); }, 1600);
    }, { once: true });
  }

  if (document.readyState === 'loading' && /^\/fr\//.test(window.location.pathname)) {
    document.addEventListener('DOMContentLoaded', initialize, { once: true });
  } else {
    initialize();
  }

}(window, document));
