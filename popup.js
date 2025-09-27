import { extractTasksFromText, extractTextbookInfo, extractWeekItems } from './parser.js';
import { tasksToICS, downloadICS } from './ics.js';

const $=(s)=>document.querySelector(s);
let CURRENT_TASKS=[];
let CURRENT_ADVICE_HTML='';
let CURRENT_RESOURCES_HTML='';

function toLocalInputValueISO(iso){ const d=iso?new Date(iso):new Date(); const off=d.getTimezoneOffset(); return new Date(d.getTime()-off*60000).toISOString().slice(0,16); }
function fromLocalInputValueISO(val){ const d=new Date(val); const off=d.getTimezoneOffset(); return new Date(d.getTime()+off*60000).toISOString(); }
async function loadState(keys){ const want=keys||['tasks','blocklist','autoFocusEnabled','autoFocusHours','splitBlocks','splitMinutes','splitTimeOfDay','semStart','semWeeks','weekEnd','libUrl']; return new Promise(r=>chrome.storage.local.get(want,res=>r(res))); }
function defaultBlocklist(){ return ['youtube.com','www.youtube.com','twitter.com','x.com','instagram.com','reddit.com','tiktok.com']; }
async function saveTasks(tasks){ return new Promise(r=>chrome.storage.local.set({tasks},r)); }

function render(tasks){
  const tbody=$('#taskRows'); tbody.innerHTML='';
  tasks.forEach((t,i)=>{
    const isStudy=t.isStudyBlock;
    const whenISO=t.startISO||t.dueISO;
    const len=isStudy?(t.blockDurationMin||45):'';
    const approx=t.approx?' (approx)':'';
    const tr=document.createElement('tr');
    tr.innerHTML=`
      <td><input type="text" value="${t.course||''}" data-k="course" data-i="${i}" ${isStudy?'disabled':''}></td>
      <td><input type="text" value="${(t.title||'').replace(/\s*\(approx\)$/,'')+approx}" data-k="title" data-i="${i}"></td>
      <td><input type="datetime-local" value="${toLocalInputValueISO(whenISO)}" data-k="when" data-i="${i}"></td>
      <td><input type="number" min="5" step="5" value="${len}" data-k="len" data-i="${i}" ${isStudy?'':'disabled'}></td>
      <td><button data-del="${i}">🗑️</button></td>`;
    tbody.appendChild(tr);
  });
}

function applyEdits(){
  const inputs=Array.from(document.querySelectorAll('#taskRows input'));
  inputs.forEach(inp=>{
    const i=parseInt(inp.dataset.i,10); const k=inp.dataset.k; let v=inp.value;
    if(!CURRENT_TASKS[i]) return;
    if(k==='when'){
      const iso=fromLocalInputValueISO(v);
      if(CURRENT_TASKS[i].isStudyBlock){
        CURRENT_TASKS[i].startISO=iso;
        const mins=CURRENT_TASKS[i].blockDurationMin||45;
        CURRENT_TASKS[i].endISO=new Date(new Date(iso).getTime()+mins*60000).toISOString();
      } else {
        CURRENT_TASKS[i].dueISO=iso;
      }
    } else if(k==='len' && CURRENT_TASKS[i].isStudyBlock){
      const m=parseInt(v||'45',10); CURRENT_TASKS[i].blockDurationMin=m;
      const start=new Date(CURRENT_TASKS[i].startISO||CURRENT_TASKS[i].dueISO);
      CURRENT_TASKS[i].endISO=new Date(start.getTime()+m*60000).toISOString();
    } else if(k){
      CURRENT_TASKS[i][k]=v;
    }
  });
}

function timeAt(date,hhmm){ const [hh,mm]=hhmm.split(':').map(x=>parseInt(x,10)); return new Date(date.getFullYear(),date.getMonth(),date.getDate(),hh,mm,0); }
function endOfWeek(date,end='sun'){ const d=new Date(date.getFullYear(),date.getMonth(),date.getDate(),23,59,0); const day=d.getDay(); const target=end==='sat'?6:0; const delta=(target-day+7)%7; d.setDate(d.getDate()+delta); return d; }
function weekNumberToDate(semStartISO,weekNum){ const start=new Date(semStartISO); const d=new Date(start.getFullYear(),start.getMonth(),start.getDate()); d.setDate(d.getDate()+(weekNum-1)*7); return d; }
function buildResourceLinks(textbook,libUrl){
  if(!textbook) return [];
  const q=encodeURIComponent(textbook.isbn?textbook.isbn:textbook.title);
  const out=[{name:'OpenStax',href:`https://openstax.org/search?query=${q}`},{name:'Open Library',href:`https://openlibrary.org/search?q=${q}`},{name:'Internet Archive',href:`https://archive.org/search.php?query=${q}`},{name:'Google Books',href:`https://books.google.com/books?q=${q}`}];
  if(libUrl && libUrl.includes('${q}')) out.unshift({name:'Campus Library',href:libUrl.replace('${q}',q)});
  else if(libUrl) out.unshift({name:'Campus Library',href:libUrl});
  return out;
}
function renderAdviceAndResources(){ $('#advice').innerHTML=CURRENT_ADVICE_HTML||''; $('#resources').innerHTML=CURRENT_RESOURCES_HTML||''; }

async function init(){
  const res=await loadState();
  CURRENT_TASKS=Array.isArray(res.tasks)?[...res.tasks]:[];
  if(!res.blocklist) chrome.storage.local.set({blocklist: defaultBlocklist()});
  render(CURRENT_TASKS);
  wire();
}

function wire(){
  $('#btnParse').addEventListener('click', async ()=>{
    const text=$('#syllabus').value;
    const parsed=extractTasksFromText(text);
    CURRENT_TASKS=[...CURRENT_TASKS,...parsed];
    render(CURRENT_TASKS);
  });

  $('#btnFlexParse').addEventListener('click', async ()=>{
    const text=$('#syllabus').value;
    const wkItems=extractWeekItems(text);
    const textbook=extractTextbookInfo(text);
    const cfg=await loadState(['semStart','semWeeks','weekEnd','libUrl','splitBlocks','splitMinutes']);
    const semStart=cfg.semStart||new Date().toISOString().slice(0,10);
    const semWeeks=cfg.semWeeks||15;
    const weekEnd=cfg.weekEnd||'sun';

    const approxTasks=[];
    for(const it of wkItems){
      if(it.kind==='week' && it.week>=1 && it.week<=semWeeks){
        const start=weekNumberToDate(semStart,it.week);
        const due=endOfWeek(start,weekEnd);
        approxTasks.push({ course:'', title: it.title, dueISO: due.toISOString(), approx:true });
      } else if(it.kind==='final'){
        const start=weekNumberToDate(semStart,semWeeks);
        const due=endOfWeek(start,weekEnd);
        approxTasks.push({ course:'', title: it.title || 'Final', dueISO: due.toISOString(), approx:true });
      }
    }
    CURRENT_TASKS=[...CURRENT_TASKS, ...approxTasks];
    render(CURRENT_TASKS);

    const blocks=cfg.splitBlocks||3, minutes=cfg.splitMinutes||45;
    CURRENT_ADVICE_HTML = `
      <div class="resource-card">
        <strong>Study plan tips</strong>
        <ul>
          <li>For each week item, schedule ${blocks} × ${minutes}-minute spaced blocks before week end.</li>
          <li>Use Focus Mode during those blocks; shorter blocks near heavier weeks.</li>
          <li>Make a checklist per week (definitions → examples → practice).</li>
        </ul>
      </div>`;
    const links=buildResourceLinks(textbook,cfg.libUrl);
    CURRENT_RESOURCES_HTML = links.length ? (`
      <div class="resource-card">
        <strong>Textbook & OER</strong><br/>
        ${textbook ? (textbook.title + (textbook.isbn ? ` (ISBN: ${textbook.isbn})` : '')) : 'Detected from syllabus'}
        <div style="margin-top:6px; display:flex; gap:8px; flex-wrap:wrap;">
          ${links.map(l=>`<a href="${l.href}" target="_blank">${l.name}</a>`).join(' | ')}
        </div>
      </div>`) : '';
    renderAdviceAndResources();
  });

  $('#btnAdd').addEventListener('click', ()=>{
    const d=new Date(); d.setHours(23,59,0,0);
    CURRENT_TASKS.push({course:'',title:'New Task',dueISO:d.toISOString()});
    render(CURRENT_TASKS);
  });

  $('#btnSplit').addEventListener('click', async ()=>{
    const cfg=await loadState(['splitBlocks','splitMinutes','splitTimeOfDay']);
    applyEdits();
    const opts={ splitBlocks: cfg.splitBlocks||3, splitMinutes: cfg.splitMinutes||45, splitTimeOfDay: cfg.splitTimeOfDay||'19:00' };
    const newOnes=[];
    for(const t of CURRENT_TASKS){ if(!t.isStudyBlock && t.dueISO){ newOnes.push(...generateStudyBlocksForTask(t,opts)); } }
    CURRENT_TASKS.push(...newOnes); await saveTasks(CURRENT_TASKS); render(CURRENT_TASKS);
    alert(`Generated ${newOnes.length} study block(s).`);
  });

  $('#btnSave').addEventListener('click', async ()=>{
    applyEdits(); await saveTasks(CURRENT_TASKS); alert('Saved!');
  });

  $('#btnExport').addEventListener('click', async ()=>{
    applyEdits(); const ics=tasksToICS(CURRENT_TASKS); downloadICS('syllabus_plan.ics', ics);
  });

  document.body.addEventListener('click', async (e)=>{
    const btn=e.target.closest('button[data-del]');
    if(!btn) return;
    const i=Number(btn.dataset.del);
    if(Number.isNaN(i)||!CURRENT_TASKS[i]) return;
    CURRENT_TASKS.splice(i,1); await saveTasks(CURRENT_TASKS); render(CURRENT_TASKS);
  });

  $('#btnFocus').addEventListener('click', ()=>{
    chrome.runtime.sendMessage({type:'START_FOCUS', minutes:25}, ()=>{});
    window.close();
  });
}

// Study block generation
//function timeAt(date,hhmm){ const [hh,mm]=hhmm.split(':').map(x=>parseInt(x,10)); return new Date(date.getFullYear(),date.getMonth(),date.getDate(),hh,mm,0); }
function generateStudyBlocksForTask(task,opts){
  const blocks=opts.splitBlocks; const minutes=opts.splitMinutes; const tod=opts.splitTimeOfDay;
  const due=new Date(task.dueISO);
  const startWindowDays=Math.max(2,blocks);
  const windowStart=new Date(due.getTime()-startWindowDays*24*3600*1000);
  const now=new Date();
  const anchors=[];
  for(let b=blocks;b>=1;b--){
    const t=new Date(windowStart.getTime()+(b-1)*((due-windowStart)/blocks));
    const at=timeAt(t,tod);
    if(at<now||at>due) continue;
    anchors.push(at);
  }
  return anchors.map((start,idx)=>({
    course:task.course||'',
    title:`${task.title} (Block ${idx+1}/${anchors.length})`,
    isStudyBlock:true,
    blockDurationMin:minutes,
    startISO:start.toISOString(),
    endISO:new Date(start.getTime()+minutes*60000).toISOString(),
    dueISO:start.toISOString()
  }));
}

init();
