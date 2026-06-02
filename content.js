(function() {
  const SGE_SELECTORS = [
    'div[data-attrid="AIOverview"]',
    '.hdzaWe',
    '.c2g3db',
    '[data-al="AI overview is ready"]'
  ];

  const IGNORE_KEYWORDS = [
    'options', 'feedback', 'about', 'share', 'privacy', 'terms',
    'help', 'support', 'google', 'translate', 'search', 'export'
  ];

  const EXPAND_KEYWORDS = [
    'show more', 'expand', 'show details', 'read more',
    'más', 'mostrar', 'plus', 'afficher', 'mehr', 'anzeigen',
    'mostra', 'più', 'dettagli', 'detalles', 'détails', 'detalhes',
    'meer weergeven', 'meer tonen', 'uitvouwen',
    'もっと見る', '詳細', '更多', '展开'
  ];

  const BUTTON_SELECTOR = 'button, [role="button"], a, [tabindex="0"]:not(button):not([role="button"]):not(a)';

  const HEALTH_CHECK_FAST_MS = 500;
  const HEALTH_CHECK_SLOW_MS = 2000;
  const MAX_CLICKS_PER_BUTTON = 5;
  const CLICK_DEBOUNCE_MS = 1500;
  const TEXT_FALLBACK_SKIP_TICKS = 6;
  const IDLE_TICKS_BEFORE_BACKOFF = 6;

  let isEnabled = true;
  let isHidden = false;
  let hideSponsored = false;
  let observer = null;
  let currentObserveTarget = null;
  let hasRetargeted = false;
  let checkScheduled = false;
  let sgeExpanded = false;
  let lastUrl = location.href;
  let activeButton = null;
  let healthCheckHandle = null;
  let healthCheckPeriod = 0;
  let tickCounter = 0;
  let textFallbackSkipUntilTick = 0;
  let noSgeUrl = null;
  let idleTicks = 0;

  const clickCount = new WeakMap();
  const lastClickedTime = new WeakMap();

  function injectStyles() {
    if (document.getElementById('aio-expander-styles')) return;
    const style = document.createElement('style');
    style.id = 'aio-expander-styles';
    style.textContent = `
      html.aio-block-active div[data-attrid="AIOverview"],
      html.aio-block-active .hdzaWe,
      html.aio-block-active .c2g3db,
      html.aio-block-active [data-al="AI overview is ready"] {
        display: none !important;
      }

      html.aio-expand-active div[data-attrid="AIOverview"],
      html.aio-expand-active .hdzaWe,
      html.aio-expand-active .c2g3db,
      html.aio-expand-active [data-al="AI overview is ready"] {
        transition: opacity 0.25s ease-in-out !important;
      }

      html.aio-expand-active.aio-sge-collapsed div[data-attrid="AIOverview"],
      html.aio-expand-active.aio-sge-collapsed .hdzaWe,
      html.aio-expand-active.aio-sge-collapsed .c2g3db,
      html.aio-expand-active.aio-sge-collapsed [data-al="AI overview is ready"] {
        opacity: 0 !important;
        pointer-events: none !important;
      }

      html.aio-sponsored-hide-active #tads,
      html.aio-sponsored-hide-active #tadsb,
      html.aio-sponsored-hide-active #bottomads,
      html.aio-sponsored-hide-active [data-text-ad] {
        display: none !important;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
    document.documentElement.classList.add('aio-block-active', 'aio-expand-active', 'aio-sge-collapsed');
  }

  injectStyles();

  function updateClasses() {
    const html = document.documentElement;
    if (isHidden) {
      html.classList.add('aio-block-active');
      html.classList.remove('aio-expand-active', 'aio-sge-collapsed');
    } else if (isEnabled) {
      html.classList.remove('aio-block-active');
      html.classList.add('aio-expand-active');
      if (sgeExpanded) {
        html.classList.remove('aio-sge-collapsed');
      } else {
        html.classList.add('aio-sge-collapsed');
      }
    } else {
      html.classList.remove('aio-block-active', 'aio-expand-active', 'aio-sge-collapsed');
    }
    if (hideSponsored) {
      html.classList.add('aio-sponsored-hide-active');
    } else {
      html.classList.remove('aio-sponsored-hide-active');
    }
  }

  async function init() {
    try {
      const result = await chrome.storage.local.get({ enabled: true, hideAio: false, hideSponsored: false });
      isEnabled = result.enabled;
      isHidden = result.hideAio;
      hideSponsored = result.hideSponsored;
    } catch (error) {
      console.error('[AIO Expander] Error initializing:', error);
    }
    updateClasses();
    if (isEnabled && !isHidden) {
      startObserving();
      startHealthCheck(HEALTH_CHECK_FAST_MS);
      scheduleCheck();
    }
  }

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;
    let stateChanged = false;
    if (changes.enabled) {
      isEnabled = changes.enabled.newValue;
      stateChanged = true;
    }
    if (changes.hideAio) {
      isHidden = changes.hideAio.newValue;
      stateChanged = true;
    }
    if (changes.hideSponsored) {
      hideSponsored = changes.hideSponsored.newValue;
      stateChanged = true;
    }
    if (!stateChanged) return;
    updateClasses();
    if (isEnabled && !isHidden) {
      startObserving();
      startHealthCheck(HEALTH_CHECK_FAST_MS);
      scheduleCheck();
    } else {
      stopObserving();
      stopHealthCheck();
    }
  });

  function mutationsLookInteresting(mutations) {
    for (const m of mutations) {
      const added = m.addedNodes;
      for (let i = 0; i < added.length; i++) {
        if (added[i].nodeType === 1) return true;
      }
    }
    return false;
  }

  function startObserving() {
    if (observer) return;
    observer = new MutationObserver((mutations) => {
      if (!mutationsLookInteresting(mutations)) return;
      scheduleCheck();
    });
    const target = document.getElementById('center_col') || document.documentElement;
    observer.observe(target, { childList: true, subtree: true });
    currentObserveTarget = target;
    hasRetargeted = target !== document.documentElement;
  }

  function stopObserving() {
    if (observer) {
      observer.disconnect();
      observer = null;
      currentObserveTarget = null;
      hasRetargeted = false;
    }
  }

  function startHealthCheck(period) {
    if (healthCheckHandle && healthCheckPeriod === period) return;
    if (healthCheckHandle) clearInterval(healthCheckHandle);
    healthCheckPeriod = period;
    healthCheckHandle = setInterval(healthCheck, period);
  }

  function stopHealthCheck() {
    if (healthCheckHandle) {
      clearInterval(healthCheckHandle);
      healthCheckHandle = null;
      healthCheckPeriod = 0;
    }
  }

  function healthCheck() {
    if (!isEnabled || isHidden) return;
    scheduleCheck();
  }

  function scheduleCheck() {
    if (checkScheduled) return;
    checkScheduled = true;
    requestAnimationFrame(() => {
      checkScheduled = false;
      triggerCheck();
    });
  }

  function triggerCheck() {
    tickCounter++;
    const currentUrl = location.href;
    const centerCol = document.getElementById('center_col');
    const isTargetDetached = currentObserveTarget && !currentObserveTarget.isConnected;
    let needsReset = false;
    if (currentUrl !== lastUrl) {
      lastUrl = currentUrl;
      needsReset = true;
      noSgeUrl = null;
      textFallbackSkipUntilTick = 0;
      startHealthCheck(HEALTH_CHECK_FAST_MS);
    }
    if (isTargetDetached) needsReset = true;
    if (needsReset) {
      sgeExpanded = false;
      activeButton = null;
      idleTicks = 0;
      if (isEnabled && !isHidden) {
        document.documentElement.classList.add('aio-sge-collapsed');
      }
      stopObserving();
      startObserving();
    } else if (!hasRetargeted && centerCol) {
      stopObserving();
      startObserving();
    }
    if (activeButton) {
      const count = clickCount.get(activeButton) || 0;
      const isExpanded = !activeButton.isConnected ||
                         activeButton.getAttribute('aria-expanded') === 'true' ||
                         !isExpandButton(activeButton);
      if (isExpanded) {
        sgeExpanded = true;
        activeButton = null;
        document.documentElement.classList.remove('aio-sge-collapsed');
        startHealthCheck(HEALTH_CHECK_SLOW_MS);
      } else if (count >= MAX_CLICKS_PER_BUTTON) {
        activeButton = null;
        document.documentElement.classList.remove('aio-sge-collapsed');
      }
    }
    if (sgeExpanded) {
      const containers = getSgeContainers();
      if (containers.length === 0) {
        sgeExpanded = false;
        if (isEnabled && !isHidden) {
          document.documentElement.classList.add('aio-sge-collapsed');
          startHealthCheck(HEALTH_CHECK_FAST_MS);
        }
      }
    }
    if (sgeExpanded || isHidden) return;
    const foundButton = attemptExpansion();
    if (foundButton || activeButton) {
      idleTicks = 0;
      startHealthCheck(HEALTH_CHECK_FAST_MS);
    } else if (++idleTicks >= IDLE_TICKS_BEFORE_BACKOFF) {
      startHealthCheck(HEALTH_CHECK_SLOW_MS);
    }
  }

  function getSgeContainers() {
    const containers = [];
    for (const selector of SGE_SELECTORS) {
      const matches = document.querySelectorAll(selector);
      for (const el of matches) {
        if (containers.indexOf(el) === -1) containers.push(el);
      }
    }
    if (containers.length > 0) {
      noSgeUrl = null;
      return containers;
    }
    if (noSgeUrl === location.href && tickCounter < textFallbackSkipUntilTick) {
      return containers;
    }
    const scope = document.getElementById('center_col');
    if (!scope) {
      noSgeUrl = location.href;
      textFallbackSkipUntilTick = tickCounter + TEXT_FALLBACK_SKIP_TICKS;
      return containers;
    }
    const headings = scope.querySelectorAll('h1, h2, h3, h4');
    for (const el of headings) {
      if (el.childNodes.length === 1 && el.childNodes[0].nodeType === 3) {
        const text = el.textContent.trim();
        if (/^AI\s+Overview$/i.test(text)) {
          const parent = el.parentElement;
          if (parent && containers.indexOf(parent) === -1) containers.push(parent);
        }
      }
    }
    if (containers.length === 0) {
      noSgeUrl = location.href;
      textFallbackSkipUntilTick = tickCounter + TEXT_FALLBACK_SKIP_TICKS;
    } else {
      noSgeUrl = null;
    }
    return containers;
  }

  function attemptExpansion() {
    if (!isEnabled || isHidden || sgeExpanded) return false;
    const containers = getSgeContainers();
    if (containers.length === 0) return false;
    let foundButton = false;
    for (const container of containers) {
      const btn = findExpandButton(container);
      if (btn) {
        foundButton = true;
        const now = Date.now();
        const lastClick = lastClickedTime.get(btn) || 0;
        const count = clickCount.get(btn) || 0;
        if (now - lastClick >= CLICK_DEBOUNCE_MS) {
          clickCount.set(btn, count + 1);
          lastClickedTime.set(btn, now);
          activeButton = btn;
          try {
            btn.click();
          } catch (e) {
            console.error('[AIO Expander] Failed to click button:', e);
          }
        }
        break;
      }
    }
    if (!foundButton) {
      document.documentElement.classList.remove('aio-sge-collapsed');
    }
    return foundButton;
  }

  function isExpandButton(btn) {
    if (btn.getAttribute('aria-expanded') === 'true') return false;
    const hasPopup = btn.getAttribute('aria-haspopup');
    if (hasPopup && hasPopup !== 'false') return false;
    const text = btn.textContent.trim().toLowerCase();
    const label = (btn.getAttribute('aria-label') || '').toLowerCase();
    const title = (btn.getAttribute('title') || '').toLowerCase();
    for (let i = 0; i < IGNORE_KEYWORDS.length; i++) {
      const kw = IGNORE_KEYWORDS[i];
      if (text.includes(kw) || label.includes(kw) || title.includes(kw)) return false;
    }
    if (text === 'more' || label === 'more') return true;
    for (let i = 0; i < EXPAND_KEYWORDS.length; i++) {
      const kw = EXPAND_KEYWORDS[i];
      if (text.includes(kw) || label.includes(kw)) return true;
    }
    return false;
  }

  function findExpandButton(container) {
    const buttons = container.querySelectorAll(BUTTON_SELECTOR);
    for (const btn of buttons) {
      if (isExpandButton(btn)) {
        const count = clickCount.get(btn) || 0;
        if (count < MAX_CLICKS_PER_BUTTON) return btn;
      }
    }
    return null;
  }

  if (typeof navigation !== 'undefined' && navigation.addEventListener) {
    navigation.addEventListener('navigate', () => {
      if (isEnabled && !isHidden) scheduleCheck();
    });
  } else {
    window.addEventListener('popstate', () => {
      if (isEnabled && !isHidden) scheduleCheck();
    });
    window.addEventListener('hashchange', () => {
      if (isEnabled && !isHidden) scheduleCheck();
    });
  }

  init();
})();
