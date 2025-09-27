export const MONTHS = { jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,sept:9,oct:10,nov:11,dec:12 };
const WEEK_RX = /\bweek\s*(\d{1,2})\b/i;
const FINAL_RX = /\bfinal\b/i;
const TEXTBOOK_RX = /(textbook|required\s*text|title:?)\s*[:\-]?\s*(.+)$/i;
const ISBN_RX = /\b97[89][-\s]?\d{1,5}[-\s]?\d{1,7}[-\s]?\d{1,7}[-\s]?\d\b|\b\d{9}[\dXx]\b/;

function parseDateFromText(s){
  s=s.trim(); const yearNow=new Date().getFullYear();
  const m1=s.match(/(\b\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
  if(m1){ let m=+m1[1], d=+m1[2], y=m1[3]?+m1[3]:yearNow; if(y<100) y+=2000; return new Date(y,m-1,d,23,59,0); }
  const m2=s.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)\.?\s+(\d{1,2})(?:,?\s*(\d{4}))?/i);
  if(m2){ let m=MONTHS[m2[1].toLowerCase()], d=+m2[2], y=m2[3]?+m2[3]:yearNow; return new Date(y,m-1,d,23,59,0); }
  return null;
}

export function extractTasksFromText(text){
  const lines=text.split(/\n|\r/).map(x=>x.trim()).filter(Boolean);
  const tasks=[];
  for(const line of lines){
    const lower=line.toLowerCase();
    if(!/(due|hw|assignment|project|quiz|exam|midterm|final)/.test(lower)) continue;
    const date=parseDateFromText(line); if(!date) continue;
    const title=line
      .replace(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)\.?\s+\d{1,2}(,?\s*\d{4})?/ig,'')
      .replace(/\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?/g,'')
      .replace(/[-–—]/g,' ')
      .replace(/\s+/g,' ').trim() || 'Task';
    tasks.push({ course:'', title, dueISO: date.toISOString() });
  }
  return tasks;
}

export function extractTextbookInfo(text){
  const lines=text.split(/\r|\n/);
  for(const raw of lines){
    const mIsbn=raw.match(ISBN_RX);
    const mBook=raw.match(TEXTBOOK_RX);
    if(mIsbn || mBook){
      const isbn=mIsbn?mIsbn[0].replace(/[^0-9Xx]/g,''):'';
      const title=mBook?mBook[2].trim():(isbn?'Course Textbook':'Textbook');
      return { title, isbn };
    }
  }
  return null;
}

export function extractWeekItems(text){
  const items=[]; const lines=text.split(/\r|\n/).map(s=>s.trim()).filter(Boolean);
  for(const line of lines){
    const wk=line.match(WEEK_RX); const isFinal=FINAL_RX.test(line);
    if(wk){ const w=parseInt(wk[1],10); const title=line.replace(/\bweek\s*\d+\s*[:\-]?\s*/i,'').trim()||`Week ${w}`; items.push({kind:'week',week:w,title}); }
    else if(isFinal){ items.push({kind:'final', title: line}); }
  }
  return items;
}
