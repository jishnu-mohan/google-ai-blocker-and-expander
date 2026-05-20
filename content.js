(function() {
  let isEnabled = true;
  let isHidden = false;
  let observer = null;
  let frameRequested = false;
  let sgeExpanded = false;
  let lastUrl = location.href;
  const clickedButtons = new WeakSet();

  function injectStyles() {
    const style = document.createElement('style');
    style.id = 'aio-expander-styles';
    style.textContent = `
      html.aio-block-active div[data-attrid="AIOverview"], 
      html.aio-block-active .hdzaWe, 
      html.aio-block-active [data-al="AI overview is ready"] {
        display: none !important;
      }

      html.aio-expand-active div[data-attrid="AIOverview"], 
      html.aio-expand-active .hdzaWe, 
      html.aio-expand-active [data-al="AI overview is ready"] {
        transition: opacity 0.25s ease-in-out !important;
      }

      html.aio-expand-active.aio-sge-collapsed div[data-attrid="AIOverview"],
      html.aio-expand-active.aio-sge-collapsed .hdzaWe,
      html.aio-expand-active.aio-sge-collapsed [data-al="AI overview is ready"] {
        opacity: 0 !important;
        pointer-events: none !important;
      }
    `;
    (document.head || document.documentElement).appendChild(style);

    document.documentElement.classList.add('aio-block-active', 'aio-expand-active', 'aio-sge-collapsed');
  }

  injectStyles();

  function updateClasses() {
    if (isHidden) {
      document.documentElement.classList.add('aio-block-active');
      document.documentElement.classList.remove('aio-expand-active', 'aio-sge-collapsed');
    } else if (isEnabled) {
      document.documentElement.classList.remove('aio-block-active');
      document.documentElement.classList.add('aio-expand-active');
      if (!sgeExpanded) {
        document.documentElement.classList.add('aio-sge-collapsed');
      }
    } else {
      document.documentElement.classList.remove('aio-block-active', 'aio-expand-active', 'aio-sge-collapsed');
    }
  }

  async function init() {
    try {
      const result = await chrome.storage.local.get({ enabled: true, hideAio: false });
      isEnabled = result.enabled;
      isHidden = result.hideAio;

      updateClasses();

      if (isEnabled && !isHidden) {
        startObserving();
        triggerCheck();
      }
    } catch (error) {
      console.error('[AIO Expander] Error initializing:', error);
    }
  }

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local') {
      let stateChanged = false;

      if (changes.enabled) {
        isEnabled = changes.enabled.newValue;
        stateChanged = true;
      }
      if (changes.hideAio) {
        isHidden = changes.hideAio.newValue;
        stateChanged = true;
      }

      if (stateChanged) {
        updateClasses();
        if (isEnabled && !isHidden) {
          startObserving();
          triggerCheck();
        } else {
          stopObserving();
        }
      }
    }
  });

  let currentObserveTarget = null;

  function startObserving() {
    if (observer) return;

    observer = new MutationObserver(() => {
      triggerCheck();
    });

    const target = document.getElementById('center_col') || document.documentElement;
    observer.observe(target, {
      childList: true,
      subtree: true
    });
    currentObserveTarget = target;
  }

  function stopObserving() {
    if (observer) {
      observer.disconnect();
      observer = null;
      currentObserveTarget = null;
    }
  }

  function triggerCheck() {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      sgeExpanded = false;
      if (isEnabled && !isHidden) {
        document.documentElement.classList.add('aio-sge-collapsed');
      }

      if (currentObserveTarget && currentObserveTarget !== document.documentElement) {
        stopObserving();
        startObserving();
      }
    }

    const centerCol = document.getElementById('center_col');
    if (centerCol && currentObserveTarget === document.documentElement) {
      stopObserving();
      startObserving();
    }

    if (sgeExpanded || isHidden) return;

    if (frameRequested) return;
    frameRequested = true;
    requestAnimationFrame(() => {
      frameRequested = false;
      attemptExpansion();
    });
  }

  function attemptExpansion() {
    if (!isEnabled || isHidden || sgeExpanded) return;

    const hasSgeContainer = document.querySelector('div[data-attrid="AIOverview"], .hdzaWe, [data-al="AI overview is ready"]');

    if (hasSgeContainer) {
      const btn = findExpandButton();
      if (btn) {
        clickedButtons.add(btn);
        try {
          btn.click();
          sgeExpanded = true;
          document.documentElement.classList.remove('aio-sge-collapsed');
        } catch (e) {
          console.error('[AIO Expander] Failed to click button:', e);
          document.documentElement.classList.remove('aio-sge-collapsed');
        }
      } else {
        document.documentElement.classList.remove('aio-sge-collapsed');
      }
    }
  }

  function isExpandButton(btn) {
    if (btn.getAttribute('aria-expanded') === 'true') {
      return false;
    }

    const text = btn.textContent.trim().toLowerCase();
    const label = (btn.getAttribute('aria-label') || '').toLowerCase();
    const isCollapsed = btn.getAttribute('aria-expanded') === 'false';

    const hasExpandKeywords = text.includes('show more') || 
                              text.includes('expand') || 
                              text.includes('show details') ||
                              label.includes('show more') || 
                              label.includes('expand');

    return isCollapsed || hasExpandKeywords;
  }

  function isSgeElement(btn) {
    let parent = btn.parentElement;
    let depth = 0;
    while (parent && parent !== document.body && depth < 6) {
      if (parent.getAttribute('data-attrid') === 'AIOverview' || parent.getAttribute('data-al') === 'AI overview is ready') {
        return true;
      }
      
      if (parent.classList && (parent.classList.contains('hdzaWe') || parent.classList.contains('c2g3db'))) {
        return true;
      }

      if (/AI\s+Overview/i.test(parent.textContent)) {
        const isPageRoot = parent.tagName === 'BODY' || parent.id === 'cnt' || parent.id === 'rcnt' || parent.id === 'center_col' || parent.id === 'main';
        if (!isPageRoot) {
          return true;
        }
      }
      parent = parent.parentElement;
      depth++;
    }
    return false;
  }

  function findExpandButton() {
    const buttons = document.querySelectorAll('button, [role="button"]');
    for (const btn of buttons) {
      if (isExpandButton(btn) && !clickedButtons.has(btn)) {
        if (isSgeElement(btn)) {
          return btn;
        }
      }
    }
    return null;
  }

  init();
})();
