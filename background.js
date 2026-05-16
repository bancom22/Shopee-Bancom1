chrome.action.onClicked.addListener((activeTab) => {
    chrome.sidePanel.open({
      tabId: activeTab.id
    });
  });
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === "NEW_ANGEL_DATA" || message.type === "AUTO_FETCH_DONE") {
      chrome.runtime.sendMessage(message).catch(() => {});
    }
  });