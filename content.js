(function() {
  let isEnabled = true;
  let observer = null;
  let frameRequested = false;
  let sgeExpanded = false;
  let lastUrl = location.href;
  const clickedButtons = new WeakSet();

  // Load initial state and setup observers
  async function init() {
    try {
      const result = await chrome.storage.local.get({ enabled: true });
      isEnabled = result.enabled;
      if (isEnabled) {
        startObserving();
        triggerCheck();
      }
    } catch (error) {
      console.error('[AIO Expander] Error initializing:', error);
    }
  }

  // Listen for changes from the extension popup
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local' && changes.enabled) {
      isEnabled = changes.enabled.newValue;
      if (isEnabled) {
        startObserving();
        triggerCheck();
      } else {
        stopObserving();
      }
    }
  });

  // Start watching the DOM for changes
  function startObserving() {
    if (observer) return;

    observer = new MutationObserver(() => {
      triggerCheck();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  // Stop watching the DOM
  function stopObserving() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
  }

  // Use requestAnimationFrame to throttle execution to once per frame and click instantly
  function triggerCheck() {
    // Reset page-level state if URL changes (single-page app navigation)
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      sgeExpanded = false;
    }

    // Skip processing if SGE is already expanded for this search query
    if (sgeExpanded) return;

    if (frameRequested) return;
    frameRequested = true;
    requestAnimationFrame(() => {
      frameRequested = false;
      attemptExpansion();
    });
  }

  // Find and click the expand button if enabled
  function attemptExpansion() {
    if (!isEnabled || sgeExpanded) return;

    const btn = findExpandButton();
    if (btn) {
      clickedButtons.add(btn);
      try {
        btn.click();
        sgeExpanded = true; // Mark as expanded to bypass subsequent observer triggers
      } catch (e) {
        console.error('[AIO Expander] Failed to click button:', e);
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
