chrome.commands.onCommand.addListener((command) => {
  if (command !== 'open-focused-tab') return;
  const url = chrome.runtime.getURL('newtab.html?focus=search');
  void chrome.tabs.create({ url });
});
