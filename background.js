// Service worker: handles alarms, notifications, badge timer, focus state
let focusEnd = null;
let timerId = null;


chrome.runtime.onInstalled.addListener(() => {
chrome.alarms.create('tick', { periodInMinutes: 1 });
});


chrome.alarms.onAlarm.addListener((alarm) => {
if (alarm.name === 'tick' && focusEnd) {
updateBadge();
if (Date.now() >= focusEnd) {
endFocus();
}
}
});


chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
if (msg.type === 'START_FOCUS') {
const minutes = msg.minutes || 25;
focusEnd = Date.now() + minutes * 60 * 1000;
chrome.storage.local.set({ focusActive: true, focusEnd });
updateBadge();
notify('Focus started', `${minutes} minutes. Stay on task!`);
sendResponse({ ok: true });
return true;
}
sendResponse({});
});


function updateBadge() {
if (!focusEnd) {
chrome.action.setBadgeText({ text: '' });
return;
}
const min = Math.max(0, Math.ceil((focusEnd - Date.now()) / 60000));
chrome.action.setBadgeText({ text: String(min) });
}


function endFocus() {
focusEnd = null;
chrome.storage.local.set({ focusActive: false, focusEnd: null });
chrome.action.setBadgeText({ text: '' });
notify('Focus done', 'Nice work. Take a short break.');
}


function notify(title, message) {
chrome.notifications.create({
type: 'basic', iconUrl: 'assets/icon128.png', title, message
});
}


// Relay focus state to content scripts
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
if (changeInfo.status === 'complete') {
chrome.storage.local.get(['focusActive'], ({ focusActive }) => {
if (focusActive) {
chrome.tabs.sendMessage(tabId, { type: 'FOCUS_CHECK' });
}
});
}
});