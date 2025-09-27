const $=(s)=>document.querySelector(s);

async function load(){
  return new Promise(r=>chrome.storage.local.get(
    ['blocklist','autoFocusEnabled','autoFocusHours','splitBlocks','splitMinutes','splitTimeOfDay','semStart','semWeeks','weekEnd','libUrl'],
    res=>r({
      blocklist: res.blocklist||['youtube.com','twitter.com','x.com','instagram.com','reddit.com'],
      autoFocusEnabled: res.autoFocusEnabled??true,
      autoFocusHours: res.autoFocusHours||6,
      splitBlocks: res.splitBlocks||3,
      splitMinutes: res.splitMinutes||45,
      splitTimeOfDay: res.splitTimeOfDay||'19:00',
      semStart: res.semStart || new Date().toISOString().slice(0,10),
      semWeeks: res.semWeeks || 15,
      weekEnd:  res.weekEnd  || 'sun',
      libUrl:   res.libUrl   || ''
    })
  ));
}
async function save(state){ return new Promise(r=>chrome.storage.local.set(state,r)); }

function renderBlocklist(list){
  const tbody=$('#rows'); tbody.innerHTML='';
  list.forEach((h,i)=>{
    const tr=document.createElement('tr');
    tr.innerHTML=`<td><input type="text" value="${h}" data-i="${i}"></td><td><button data-del="${i}">🗑️</button></td>`;
    tbody.appendChild(tr);
  });
}

(async function init(){
  let state=await load();
  renderBlocklist(state.blocklist);
  $('#autoFocusEnabled').checked=state.autoFocusEnabled;
  $('#autoFocusHours').value=state.autoFocusHours;
  $('#splitBlocks').value=state.splitBlocks;
  $('#splitMinutes').value=state.splitMinutes;
  $('#splitTimeOfDay').value=state.splitTimeOfDay;
  $('#semStart').value=state.semStart;
  $('#semWeeks').value=state.semWeeks;
  $('#weekEnd').value=state.weekEnd;
  $('#libUrl').value=state.libUrl;

  document.body.addEventListener('click',(e)=>{
    if(e.target.matches('button[data-del]')){
      const i=parseInt(e.target.dataset.del,10);
      state.blocklist.splice(i,1);
      renderBlocklist(state.blocklist);
    }
  });

  $('#add').addEventListener('click',()=>{ state.blocklist.push('example.com'); renderBlocklist(state.blocklist); });

  $('#save').addEventListener('click', async ()=>{
    const inputs=Array.from(document.querySelectorAll('#rows input[type="text"]'));
    state.blocklist=inputs.map(inp=>inp.value.trim()).filter(Boolean);
    state.autoFocusEnabled=$('#autoFocusEnabled').checked;
    state.autoFocusHours=parseInt($('#autoFocusHours').value||'6',10);
    state.splitBlocks=parseInt($('#splitBlocks').value||'3',10);
    state.splitMinutes=parseInt($('#splitMinutes').value||'45',10);
    state.splitTimeOfDay=$('#splitTimeOfDay').value||'19:00';
    state.semStart=$('#semStart').value;
    state.semWeeks=parseInt($('#semWeeks').value||'15',10);
    state.weekEnd=$('#weekEnd').value||'sun';
    state.libUrl=$('#libUrl').value||'';
    await save(state);
    alert('Saved!');
  });
})();
