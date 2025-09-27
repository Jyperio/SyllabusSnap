const OVERLAY_ID = 'syllabussnap-overlay';


function blockedHost(host, list) {
return list.some(h => host === h || host.endsWith('.' + h));
}


function ensureOverlay() {
let el = document.getElementById(OVERLAY_ID);
if (!el) {
el = document.createElement('div');
el.id = OVERLAY_ID;
Object.assign(el.style, {
position: 'fixed', inset: '0', background: 'rgba(255,255,255,0.96)',
zIndex: '2147483647', display: 'flex', flexDirection: 'column',
alignItems: 'center', justifyContent: 'center', fontFamily: 'system-ui'
});
el.innerHTML = `
<h2>Focus Mode</h2>
<p>This site is blocked during focus. Stay on task—you've got this.</p>
<button id="ss_break" style="padding:8px 12px;">I need a break</button>
`;
document.body.appendChild(el);
document.getElementById('ss_break').addEventListener('click', () => {
removeOverlay();
});
}
}


function removeOverlay() {
const el = document.getElementById(OVERLAY_ID);
if (el) el.remove();
}


async function maybeBlock() {
const { focusActive, blocklist } = await new Promise((resolve) =>
chrome.storage.local.get(['focusActive', 'blocklist'], resolve)
);
if (!focusActive) return;
const host = location.hostname;
const list = blocklist || [];
if (blockedHost(host, list)) ensureOverlay();
}


chrome.runtime.onMessage.addListener((msg) => {
if (msg.type === 'FOCUS_CHECK') {
maybeBlock();
}
});


// Initial check
maybeBlock();