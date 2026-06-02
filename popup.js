document.addEventListener('DOMContentLoaded', async () => {
  const toggleSwitch = document.getElementById('toggle-switch');
  const hideSwitch = document.getElementById('hide-switch');
  const sponsoredSwitch = document.getElementById('sponsored-switch');
  const expandRow = document.getElementById('expand-row');

  try {
    const result = await chrome.storage.local.get({ enabled: true, hideAio: false, hideSponsored: false });
    toggleSwitch.checked = result.enabled;
    hideSwitch.checked = result.hideAio;
    sponsoredSwitch.checked = result.hideSponsored;
    updateUI(result.enabled, result.hideAio);
  } catch (error) {
    console.error('Error loading settings:', error);
  }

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

  sponsoredSwitch.addEventListener('change', async () => {
    const hideSponsored = sponsoredSwitch.checked;
    try {
      await chrome.storage.local.set({ hideSponsored });
    } catch (error) {
      console.error('Error saving settings:', error);
      sponsoredSwitch.checked = !hideSponsored;
    }
  });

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
