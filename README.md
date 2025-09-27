"# SyllabusSnap" 
# SyllabusSnap — "Syllabus ➜ Study Plan" (Chrome/Chromium Extension)

**One-liner:** Paste (or drop text from) a syllabus, auto-extract due dates, build a weekly study plan, export a ready-to-import **.ics** calendar, and toggle a Pomodoro-style **Focus Mode** that blocks distracting sites.

**Why this wins:**

* **Relevance (Productivity & Education):** Turns course materials into actionable plans students actually follow.
* **Technical Rigor (but finishable fast):** Lightweight parsing + Chrome alarms/notifications + ICS generation + site blocking overlay. Optional AI summarization if time allows.
* **Original UX:** Single-screen “status → action” flow: paste syllabus → auto tasks → export .ics → start Focus.
* **Practical Impact:** Student-ready, offline-first, no OAuth needed. Works on Chromium/Lubuntu.

---

## Scope Levels

**MVP (6–8 hrs)**

* Paste syllabus text → parse tasks with regex heuristics
* Edit tasks inline (title/date/course)
* Save to `chrome.storage.local`
* Export **.ics** file
* Start **25-min Focus Mode** → block common distractions, show countdown badge + notification

**Polish (8–12 hrs)**

* Options page: custom blocklist & default course names
* Multiple courses; color tags in UI
* Alarm reminders: “Due tonight 11:59p: …”

**Stretch (12–16 hrs)**

* PDF text extraction (simple: ask user to copy/paste)
* Optional Gemini summarization for long syllabi → pre-suggest tasks
* “Smart split” (auto makes study sub-tasks before due date)

---

## Architecture

* **Popup UI** (`popup.html/js/css`): paste text, parse, edit, export, start focus
* **Options** (`options.html/js`): courses, blocklist defaults
* **Background** (`background.js`): alarms, notifications, badge timer
* **Content Script** (`contentScript.js`): focus overlay on blocked sites
* **Utils**: `parser.js` (regex heuristics), `ics.js` (calendar export)
* **Storage**: `chrome.storage.local` (tasks, blocklist, focus state)

### File Tree

```
SyllabusSnap/
├─ manifest.json
├─ popup.html
├─ popup.js
├─ popup.css
├─ options.html
├─ options.js
├─ background.js
├─ contentScript.js
├─ parser.js
├─ ics.js
└─ assets/
   ├─ icon16.png
   ├─ icon48.png
   └─ icon128.png
```

---
