document.addEventListener('DOMContentLoaded', async () => {
  const toggleSwitch = document.getElementById('toggle-switch');
  const hideSwitch = document.getElementById('hide-switch');
  const expandRow = document.getElementById('expand-row');

  // Load saved state (default enabled=true, hideAio=false)
  try {
    const result = await chrome.storage.local.get({ enabled: true, hideAio: false });
    toggleSwitch.checked = result.enabled;
    hideSwitch.checked = result.hideAio;
    updateUI(result.enabled, result.hideAio);
  } catch (error) {
    console.error('Error loading settings:', error);
  }

  // Handle changes to the auto-expand toggle switch
  toggleSwitch.addEventListener('change', async () => {
    const isEnabled = toggleSwitch.checked;
    try {
      await chrome.storage.local.set({ enabled: isEnabled });
      updateUI(isEnabled, hideSwitch.checked);
    } catch (error) {
      console.error('Error saving settings:', error);
      toggleSwitch.checked = !isEnabled;
      updateUI(!isEnabled, hideSwitch.checked);
    }
  });

  // Handle changes to the disable toggle switch
  hideSwitch.addEventListener('change', async () => {
    const isHidden = hideSwitch.checked;
    try {
      await chrome.storage.local.set({ hideAio: isHidden });
      updateUI(toggleSwitch.checked, isHidden);
    } catch (error) {
      console.error('Error saving settings:', error);
      hideSwitch.checked = !isHidden;
      updateUI(toggleSwitch.checked, !isHidden);
    }
  });

  // Update popup UI states
  function updateUI(isEnabled, isHidden) {
    if (isHidden) {
      expandRow.classList.add('disabled');
      toggleSwitch.disabled = true;
    } else {
      expandRow.classList.remove('disabled');
      toggleSwitch.disabled = false;
    }
  }
});
