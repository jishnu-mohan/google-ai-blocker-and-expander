document.addEventListener('DOMContentLoaded', async () => {
  const toggleSwitch = document.getElementById('toggle-switch');
  const statusDot = document.getElementById('status-dot');
  const statusText = document.getElementById('status-text');

  // Load saved state (default to true/enabled if not set)
  try {
    const result = await chrome.storage.local.get({ enabled: true });
    const isEnabled = result.enabled;
    toggleSwitch.checked = isEnabled;
    updateUI(isEnabled);
  } catch (error) {
    console.error('Error loading settings:', error);
    statusText.textContent = 'Error loading status';
  }

  // Handle changes to the toggle switch
  toggleSwitch.addEventListener('change', async () => {
    const isEnabled = toggleSwitch.checked;
    try {
      await chrome.storage.local.set({ enabled: isEnabled });
      updateUI(isEnabled);
    } catch (error) {
      console.error('Error saving settings:', error);
      // Revert checkbox state on error
      toggleSwitch.checked = !isEnabled;
      updateUI(!isEnabled);
    }
  });

  // Update popup UI text and colors
  function updateUI(isEnabled) {
    if (isEnabled) {
      statusDot.className = 'status-dot active';
      statusText.textContent = 'Auto-expand is active';
    } else {
      statusDot.className = 'status-dot inactive';
      statusText.textContent = 'Auto-expand is paused';
    }
  }
});
