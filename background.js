// background.js — service worker
// Opens side panel when extension icon is clicked

chrome.action.onClicked.addListener((tab) => {
  chrome.sidePanel.open({ tabId: tab.id });
});

// Keep alive for side panel
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
