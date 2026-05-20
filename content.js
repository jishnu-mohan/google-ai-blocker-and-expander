(function() {
  let isEnabled = true;
  let isHidden = false;
  let observer = null;
  let frameRequested = false;
  let sgeExpanded = false;
  let lastUrl = location.href;
  const clickedButtons = new WeakSet();

  // Pre-inject unified styles immediately to prevent any visual flashes or jumps
  // while settings are asynchronously loaded from storage.
  function injectStyles() {
    const style = document.createElement('style');
    style.id = 'aio-expander-styles';
    style.textContent = `
      /* Block state: hide AI Overviews completely */
      html.aio-block-active div[data-attrid="AIOverview"], 
      html.aio-block-active .hdzaWe, 
      html.aio-block-active [data-al="AI overview is ready"] {
        display: none !important;
      }

      /* Auto-expand state: hide AI Overviews while collapsed, then fade in when expanded */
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

    // Default to both active synchronously at document_start to guarantee no flashes/jumps
    document.documentElement.classList.add('aio-block-active', 'aio-expand-active', 'aio-sge-collapsed');
  }

  injectStyles();

  // Update classes on document.documentElement based on current settings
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

  // Load initial state and setup observers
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

  // Listen for changes from the extension popup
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

  // Start watching the DOM for changes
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

  // Stop watching the DOM
  function stopObserving() {
    if (observer) {
      observer.disconnect();
      observer = null;
      currentObserveTarget = null;
    }
  }

  // Use requestAnimationFrame to throttle execution to once per frame and click instantly
  function triggerCheck() {
    // Reset page-level state if URL changes (single-page app navigation)
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      sgeExpanded = false;
      if (isEnabled && !isHidden) {
        document.documentElement.classList.add('aio-sge-collapsed');
      }

      // If observing #center_col but it got removed during navigation, reset to root
      if (currentObserveTarget && currentObserveTarget !== document.documentElement) {
        stopObserving();
        startObserving();
      }
    }

    // Optimize observer target by switching from documentElement to #center_col once it exists
    const centerCol = document.getElementById('center_col');
    if (centerCol && currentObserveTarget === document.documentElement) {
      stopObserving();
      startObserving();
    }

    // Skip processing if SGE is already expanded or hidden
    if (sgeExpanded || isHidden) return;

    if (frameRequested) return;
    frameRequested = true;
    requestAnimationFrame(() => {
      frameRequested = false;
      attemptExpansion();
    });
  }

  // Find and click the expand button if enabled
  function attemptExpansion() {
    if (!isEnabled || isHidden || sgeExpanded) return;

    const hasSgeContainer = document.querySelector('div[data-attrid="AIOverview"], .hdzaWe, [data-al="AI overview is ready"]');

    if (hasSgeContainer) {
      const btn = findExpandButton();
      if (btn) {
        clickedButtons.add(btn);
        try {
          btn.click();
          sgeExpanded = true; // Mark as expanded to bypass subsequent observer triggers
          document.documentElement.classList.remove('aio-sge-collapsed');
        } catch (e) {
          console.error('[AIO Expander] Failed to click button:', e);
          document.documentElement.classList.remove('aio-sge-collapsed');
        }
      } else {
        // SGE container exists but no collapsed expand button was found.
        // This means SGE is either already expanded or is a short card without an expand button.
        // Reveal it immediately.
        document.documentElement.classList.remove('aio-sge-collapsed');
      }
    }
  }

  // Determine if a button is a collapsed SGE expander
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

    // Return true if it is explicitly marked collapsed or contains expand keywords
    return isCollapsed || hasExpandKeywords;
  }

  // Check if the button belongs to an SGE container
  function isSgeElement(btn) {
    let parent = btn.parentElement;
    let depth = 0;
    while (parent && parent !== document.body && depth < 6) {
      // 1. Direct attribute match (high performance & extremely reliable)
      if (parent.getAttribute('data-attrid') === 'AIOverview' || parent.getAttribute('data-al') === 'AI overview is ready') {
        return true;
      }
      
      // 2. Class name check for common SGE container classes
      if (parent.classList && (parent.classList.contains('hdzaWe') || parent.classList.contains('c2g3db'))) {
        return true;
      }

      // 3. Text content fallback (matches headers/labels)
      if (/AI\s+Overview/i.test(parent.textContent)) {
        // Exclude root levels containing general search results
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

  // Find the SGE expand button by searching buttons in the document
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
