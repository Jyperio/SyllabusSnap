export function pad(n){return n.toString().padStart(2,'0');}
function toICSDate(dt){
  return dt.getFullYear()+pad(dt.getMonth()+1)+pad(dt.getDate())+'T'+pad(dt.getHours())+pad(dt.getMinutes())+pad(dt.getSeconds());
}
export function tasksToICS(tasks){
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//SyllabusSnap//HackRice//EN'];
  const now=new Date();
  for(const t of tasks){
    const start=t.startISO?new Date(t.startISO):new Date(t.dueISO);
    const end=t.endISO?new Date(t.endISO):(t.isStudyBlock?new Date(new Date(t.dueISO).getTime()+(t.blockDurationMin||45)*60000):new Date(start.getFullYear(),start.getMonth(),start.getDate(),23,59,0));
    const uid=`${now.getTime()}-${Math.random().toString(36).slice(2)}@syllabussnap`;
    lines.push('BEGIN:VEVENT','UID:'+uid,'DTSTAMP:'+toICSDate(now),'DTSTART:'+toICSDate(start),'DTEND:'+toICSDate(end),'SUMMARY:'+(t.isStudyBlock?'[Study] ':(t.course?`[${t.course}] `:''))+t.title,'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
export function downloadICS(filename, icsText){
  const blob=new Blob([icsText],{type:'text/calendar'}); const url=URL.createObjectURL(blob);
  const a=document.createElement('a'); a.href=url; a.download=filename; a.click(); URL.revokeObjectURL(url);
}
