'use strict';
const STORAGE='reading-room-state-v1', TRACKS={1:'Poetry',2:'Fiction & Nonfiction'}, CATEGORIES=['Critical Thinking','Education','Fantasy','Fiction','Personal Development','Poetry','Romance'];
const app=document.getElementById('app'), modal=document.getElementById('modal'), modalContent=document.getElementById('modal-content'), form=document.getElementById('modal-form');
const clone=o=>JSON.parse(JSON.stringify(o));
const dateToday=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fresh=()=>({version:1,year:2027,goal:12,books:clone(initialBooks),queues:{1:initialBooks.filter(b=>b.track===1).map(b=>b.id),2:initialBooks.filter(b=>b.track===2).map(b=>b.id)},finished:[],dropped:[],passes:[],returnLock:{1:null,2:null}});
let state=fresh(), undo=null, page='today', activeTrack=1, historyFilter='completed', storageWarning='', modalHandler=null, toastTimer;
function validState(s){
 if(!s||s.version!==1||!Number.isInteger(s.year)||s.year<1900||s.year>2200||!Number.isInteger(s.goal)||s.goal<1||s.goal>1000||!Array.isArray(s.books)||!s.queues||!Array.isArray(s.finished)||!Array.isArray(s.dropped)||!Array.isArray(s.passes)||!s.returnLock) return false;
 const ids=new Map();
 for(const b of s.books){if(!b||typeof b.id!=='string'||ids.has(b.id)||!b.title||typeof b.title!=='string'||typeof b.author!=='string'||![1,2].includes(b.track)||!CATEGORIES.includes(b.category))return false;ids.set(b.id,b)}
 const all=[];
 for(const t of [1,2]){if(!Array.isArray(s.queues[t])||s.queues[t].some(id=>!ids.has(id)||ids.get(id).track!==t))return false;all.push(...s.queues[t]);if(s.returnLock[t]!==null&&s.queues[t][1]!==s.returnLock[t])return false}
 for(const e of [...s.finished,...s.dropped]){if(!e||!ids.has(e.id)||!/^\d{4}-\d{2}-\d{2}$/.test(e.date))return false;all.push(e.id)}
 if(all.length!==ids.size||new Set(all).size!==all.length)return false;
 const years={};
 for(const p of s.passes){if(!p||!ids.has(p.id)||!['drop','swap'].includes(p.action)||!Number.isInteger(p.year)||!/^\d{4}-\d{2}-\d{2}$/.test(p.date))return false;years[p.year]=(years[p.year]||0)+1;if(years[p.year]>3)return false}
 return true;
}
try{const raw=localStorage.getItem(STORAGE);if(raw){const saved=JSON.parse(raw);if(validState(saved.state)){state=saved.state;undo=validState(saved.undo)?saved.undo:null}else storageWarning='Saved data could not be read. Restore a backup if you have one.'}}catch(e){storageWarning='Storage is unavailable. Export a backup before closing the app.'}
function save(){try{localStorage.setItem(STORAGE,JSON.stringify({state,undo}));storageWarning=''}catch(e){storageWarning='Your progress could not be saved on this device. Export a backup now.'}}
function commit(fn,msg,undoable=true){const before=clone(state);fn(state);if(!validState(state)){state=before;notify('That change could not be saved.');return false}if(undoable)undo=before;else undo=null;save();render();if(msg)notify(msg);return true}
function get(id){return state.books.find(b=>b.id===id)}
function passesUsed(){return state.passes.filter(p=>p.year===state.year).length}
function completedYear(){return state.finished.filter(e=>e.date.startsWith(String(state.year)+'-')).length}
function widgetSnapshot(){
 const book=t=>{const b=get(state.queues[t][0]);return b?{title:b.title.slice(0,160),author:b.author.slice(0,100)}:null};
 return {format:'reading-room-widget-v1',year:state.year,goal:state.goal,finished:completedYear(),passes:3-passesUsed(),poetry:book(1),other:book(2),updated:new Date().toISOString()};
}
function syncWidget(){
 const data=encodeURIComponent(JSON.stringify(widgetSnapshot()));
 location.href='scriptable:///run/Reading%20Room?data='+data;
}
async function copyWidget(){
 try{await navigator.clipboard.writeText(JSON.stringify(widgetSnapshot()));notify('Widget data copied. Run Reading Room in Scriptable and choose Import copied data.')}
 catch(e){openModal('<h2>Copy widget data</h2><p>Select and copy this text, then import it in Scriptable.</p><textarea readonly rows="6" style="width:100%">'+esc(JSON.stringify(widgetSnapshot()))+'</textarea>'+btn('cancel-modal','Done','secondary full'),null)}
}
function formatDate(s){const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}
function doneTrack(t){return state.finished.filter(e=>get(e.id)?.track===t).length}
function notify(msg){const t=document.getElementById('toast');t.textContent=msg;t.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('visible'),3200)}
function btn(action,label,classes='secondary',attrs=''){return '<button type="button" class="'+classes+'" data-action="'+action+'" '+attrs+'>'+label+'</button>'}
function trackCard(t){
 const q=state.queues[t], b=get(q[0]), n=get(q[1]);const locked=!!state.returnLock[t];
 return '<section class="track '+(t===2?'other':'')+'"><div class="track-head"><strong><span class="label-dot"></span>Track '+t+' · '+TRACKS[t]+'</strong><span class="muted">'+doneTrack(t)+' finished</span></div><div class="track-body">'+(!b?'<div class="empty">All books in this track are finished or deferred.</div>'+btn('add','Add a book','secondary full','data-track="'+t+'"'):'<div class="book-line"><div class="book-emblem" aria-hidden="true">'+(t===1?'P':'F')+'</div><div class="book-details"><h2>'+esc(b.title)+'</h2><p>'+esc(b.author)+'</p><span class="book-meta">'+esc(b.note||b.category)+'</span></div></div><div class="actions">'+btn('finish','Mark finished','primary','data-track="'+t+'"')+btn('pass','Use pass','secondary','data-track="'+t+'" '+(passesUsed()>=3?'disabled':''))+'</div>'+(n?'<div class="next-line"><b>Up next</b><span>'+esc(n.title)+'</span></div>':'<div class="next-line"><b>Up next</b><span>End of the queue</span></div>')+(locked?'<div class="warning">Return to '+esc(n?.title)+' after this book.</div>':'') )+'</div></section>';
}
function today(){
 const count=completedYear(), goal=state.goal, pct=Math.min(100,Math.round(count/goal*100)), used=passesUsed();
 return '<div class="topline"><h1>Your reading year</h1></div><section class="hero"><p>'+state.year+' reading goal</p><div class="total">'+count+' <small>/ '+goal+' books finished</small></div><div class="meter" role="progressbar" aria-label="Goal progress" aria-valuenow="'+pct+'" aria-valuemin="0" aria-valuemax="100"><div style="width:'+pct+'%"></div></div><div class="goals">'+[goal,goal*2,goal*3].map((g,i)=>'<span class="'+(count>=g?'achieved':'')+'">'+('★'.repeat(i+1))+' '+g+' books</span>').join('')+'</div></section><div class="section-head"><h2>Currently reading</h2><span class="muted">'+(state.queues[1].length+state.queues[2].length)+' queued</span></div><div class="today-tracks">'+trackCard(1)+trackCard(2)+'</div><section class="passes"><div><h3>Reading passes</h3><div class="pass-note">'+(3-used)+' of 3 remaining in '+state.year+'</div></div><div class="pass-icons" aria-label="'+(3-used)+' passes remaining">'+[0,1,2].map(i=>'<span class="ticket '+(i<used?'used':'')+'">'+(i+1)+'</span>').join('')+'</div></section>'+'<section class="settings-card"><h2>iPhone widget</h2><p>Send your latest reading progress to Scriptable after changing your books or passes.</p>'+btn('sync-widget','Update home screen widget','secondary full')+'</section>'+(undo?btn('undo','Undo last change','secondary full'):'')+'<p class="offline-note" id="offline-status">Progress stays on this device.</p>';
}
function queue(){
 const q=state.queues[activeTrack];
 return '<div class="section-head"><h1>Reading queues</h1>'+btn('add','+ Add book','secondary','data-track="'+activeTrack+'"')+'</div><div class="tabs">'+[1,2].map(t=>'<button class="'+(t===activeTrack?'active':'')+'" data-action="track" data-track="'+t+'">'+(t===1?'Poetry':'Fiction & Nonfiction')+'</button>').join('')+'</div><div class="section-head"><h2>Track '+activeTrack+'</h2><span class="muted">'+q.length+' remaining</span></div><div class="list">'+(q.length?q.map((id,i)=>{const b=get(id);return '<div class="list-row '+(i===0?'current':'')+'"><div class="index">'+(i+1)+'</div><div class="details"><h3>'+esc(b.title)+'</h3><p>'+esc(b.author)+(b.note?' · '+esc(b.note):'')+'</p></div>'+(i===0?'<span class="state-label">NOW</span>':i===1?'<span class="state-label">NEXT</span>':'')+'</div>'}).join(''):'<div class="empty">No books left in this queue.</div>')+'</div>';
}
function history(){
 let events=historyFilter==='completed'?state.finished:historyFilter==='deferred'?state.dropped:state.passes;
 let list=[...events].reverse();
 return '<div class="topline"><h1>Reading history</h1></div><div class="tabs">'+[['completed','Finished'],['deferred','Deferred'],['passes','Passes']].map(([k,l])=>'<button class="'+(historyFilter===k?'active':'')+'" data-action="history-filter" data-filter="'+k+'">'+l+'</button>').join('')+'</div><div class="section-head"><h2>'+({completed:'Books finished',deferred:'Books deferred',passes:'Pass history'}[historyFilter])+'</h2><span class="muted">'+list.length+' total</span></div><div class="list">'+(list.length?list.map(e=>{const b=get(e.id), extra=historyFilter==='passes'?(e.action==='swap'?'Swapped with next book':'Dropped')+' · '+e.year+' pass':formatDate(e.date);return '<div class="list-row"><div class="details"><h3>'+esc(b.title)+'</h3><p>'+esc(b.author)+' · '+esc(extra)+'</p></div>'+(historyFilter==='completed'?btn('edit-date','Edit date','secondary','data-id="'+esc(e.id)+'"'):historyFilter==='deferred'?btn('restore-book','Requeue','secondary','data-id="'+esc(e.id)+'"'):'')+'</div>'}).join(''):'<div class="empty">Nothing here yet.</div>')+'</div>'+(undo?btn('undo','Undo last change','secondary full'):'');
}
function settings(){
 return '<h1>Settings</h1><section class="settings-card"><h2>Reading year</h2><p>Completion dates determine which year a finished book counts toward. Each reading year has three shared passes.</p><label class="field">Year<input type="number" id="plan-year" min="1900" max="2200" value="'+state.year+'"></label><label class="field">Minimum reading goal<input type="number" id="plan-goal" min="1" max="1000" value="'+state.goal+'"></label>'+btn('save-settings','Save reading settings','primary full')+'</section><section class="settings-card"><h2>Library</h2><p>Add more books to either reading track. New books join the end of its queue.</p>'+btn('add','Add a book','secondary full')+'</section><section class="settings-card"><h2>Home screen widget</h2><p>Requires the Reading Room script in Scriptable. Update the widget after changing your reading progress. If the update link does not open Scriptable, copy the data and import it there.</p>'+btn('sync-widget','Update home screen widget','secondary full')+btn('copy-widget','Copy widget data','secondary full')+'</section><section class="settings-card"><h2>Backup & restore</h2><p>Your progress, passes and book list are saved only on this device. Export a backup regularly, especially before clearing Safari data or changing phones.</p>'+btn('backup','Export backup','primary full')+btn('restore-file','Restore from backup','secondary full')+'</section><section class="settings-card"><h2>Install on iPhone</h2><p>Open this site in Safari, tap Share, select Add to Home Screen, then Add. Open it once online to cache it for offline use.</p><p>There is no account, paid server or Goodreads synchronization.</p></section>';
}
function render(){
 document.getElementById('year-chip').textContent=state.year;
 app.innerHTML=(storageWarning?'<div class="warning">'+esc(storageWarning)+'</div>':'')+({today,queue,history,settings}[page]||today)();
 document.querySelectorAll('.nav button').forEach(b=>{b.classList.toggle('active',b.dataset.page===page);b.setAttribute('aria-current',b.dataset.page===page?'page':'false')});
}
function switchPage(p){page=p;render();window.scrollTo(0,0)}
function openModal(html,handler){modalContent.innerHTML=html;modalHandler=handler;modal.showModal()}
function closeModal(){modal.close();modalHandler=null}
function modalButtons(label,cls='primary'){return '<div class="actions"><button type="button" class="secondary" data-action="cancel-modal">Cancel</button><button type="submit" class="'+cls+'">'+label+'</button></div>'}
function finishDialog(t){
 const b=get(state.queues[t][0]);if(!b)return;
 openModal('<h2>Finish book</h2><p>'+esc(b.title)+'</p><label class="field">Date finished<input id="finish-date" type="date" value="'+dateToday()+'" max="'+dateToday()+'" required></label>'+modalButtons('Mark finished'),()=>{
 const date=document.getElementById('finish-date').value;if(!date||date>dateToday())return;
 commit(s=>{const id=s.queues[t].shift();s.finished.push({id,date});if(s.returnLock[t])s.returnLock[t]=null},'Finished! Your next book is ready.');closeModal();
 });
}
function passDialog(t){
 const q=state.queues[t],b=get(q[0]);if(!b||passesUsed()>=3)return;const n=q[1]&&get(q[1]);
 openModal('<h2>Use one reading pass</h2><p>'+esc(b.title)+' · '+(3-passesUsed())+' passes left</p><p>Both actions consume one pass. A swap moves only the next book ahead of this one.</p>'+btn('drop-confirm','Drop from '+state.year+' queue','danger full','data-track="'+t+'"')+btn('swap-confirm',n?'Swap with '+esc(n.title):'No next book to swap with','secondary full','data-track="'+t+'" '+(!n||state.returnLock[t]?'disabled':''))+(state.returnLock[t]?'<p>Finish or defer this book before swapping again; the previous skipped book must come next.</p>':'')+btn('cancel-modal','Cancel','secondary full'),null);
}
function usePass(t,type){
 if(passesUsed()>=3)return;
 const b=get(state.queues[t][0]);if(!b)return;if(type==='swap'&&(state.queues[t].length<2||state.returnLock[t]))return;
 commit(s=>{const q=s.queues[t],id=q[0];s.passes.push({id,action:type,year:s.year,date:dateToday()});
 if(type==='drop'){q.shift();s.dropped.push({id,date:dateToday()});s.returnLock[t]=null}else{[q[0],q[1]]=[q[1],q[0]];s.returnLock[t]=id}},type==='drop'?'Book deferred. One pass used.':'Books swapped. One pass used.');closeModal();
}
function addDialog(t=1){
 openModal('<h2>Add a book</h2><label class="field">Title<input id="new-title" required maxlength="240" placeholder="Book title"></label><label class="field">Author<input id="new-author" maxlength="160" placeholder="Author"></label><label class="field">Reading track<select id="new-track"><option value="1" '+(t===1?'selected':'')+'>Track 1 — Poetry</option><option value="2" '+(t===2?'selected':'')+'>Track 2 — Fiction & Nonfiction</option></select></label><label class="field">Shelf<select id="new-category">'+CATEGORIES.map(c=>'<option '+(c===(t===1?'Poetry':'Fiction')?'selected':'')+'>'+esc(c)+'</option>').join('')+'</select></label>'+modalButtons('Add to queue'),()=>{
 const title=document.getElementById('new-title').value.trim(),author=document.getElementById('new-author').value.trim(),track=Number(document.getElementById('new-track').value),category=document.getElementById('new-category').value;
 if(!title)return;
 const id='new-'+(crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2));commit(s=>{s.books.push({id,title,author,track,category});s.queues[track].push(id)},'Book added.');closeModal();
 });
}
function editDate(id){
 const item=state.finished.find(e=>e.id===id);if(!item)return;
 openModal('<h2>Edit completion date</h2><p>'+esc(get(id).title)+'</p><label class="field">Date finished<input id="edit-finish-date" type="date" required max="'+dateToday()+'" value="'+esc(item.date)+'"></label>'+modalButtons('Save date'),()=>{const date=document.getElementById('edit-finish-date').value;if(!date||date>dateToday())return;commit(s=>{s.finished.find(e=>e.id===id).date=date},'Date updated.');closeModal()});
}
function requeue(id){
 const b=get(id);if(!b||!state.dropped.some(e=>e.id===id))return;
 openModal('<h2>Requeue book?</h2><p>'+esc(b.title)+' will be added to the end of Track '+b.track+'. This does not refund the reading pass.</p>'+modalButtons('Requeue'),()=>{commit(s=>{s.dropped=s.dropped.filter(e=>e.id!==id);s.queues[b.track].push(id)},'Book requeued.');closeModal()});
}
function backup(){
 const blob=new Blob([JSON.stringify({format:'reading-room-backup',state},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='reading-room-backup-'+dateToday()+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);notify('Backup exported.');
}
document.getElementById('restore-file').addEventListener('change',async e=>{
 const file=e.target.files?.[0];e.target.value='';if(!file)return;let incoming;
 try{if(file.size>5e6)throw Error('too large');incoming=JSON.parse(await file.text());if(incoming.format!=='reading-room-backup'||!validState(incoming.state))throw Error('bad backup')}catch(err){notify('Invalid Reading Room backup. Your data was not changed.');return}
 openModal('<h2>Restore backup?</h2><p>This replaces your current books, progress, settings and passes with the backup. Export your current data first if needed.</p>'+modalButtons('Restore backup'),()=>{commit(s=>Object.assign(s,clone(incoming.state)),'Backup restored.',false);closeModal()});
});
form.addEventListener('submit',e=>{e.preventDefault();if(modalHandler)modalHandler()});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.page){switchPage(b.dataset.page);return}
 const a=b.dataset.action,t=Number(b.dataset.track)||1;
 if(a==='settings')switchPage('settings');
 else if(a==='track'){activeTrack=t;render()}
 else if(a==='history-filter'){historyFilter=b.dataset.filter;render()}
 else if(a==='finish')finishDialog(t);
 else if(a==='pass')passDialog(t);
 else if(a==='drop-confirm'||a==='swap-confirm')usePass(t,a==='drop-confirm'?'drop':'swap');
 else if(a==='cancel-modal')closeModal();
 else if(a==='add')addDialog(t);
 else if(a==='edit-date')editDate(b.dataset.id);
 else if(a==='restore-book')requeue(b.dataset.id);
 else if(a==='undo'&&undo){openModal('<h2>Undo last change?</h2><p>This restores your list and passes to before the most recent change.</p>'+modalButtons('Undo'),()=>{state=clone(undo);undo=null;save();render();closeModal();notify('Last change undone.')})}
 else if(a==='backup')backup();
 else if(a==='sync-widget')syncWidget();
 else if(a==='copy-widget')copyWidget();
 else if(a==='restore-file')document.getElementById('restore-file').click();
 else if(a==='save-settings'){
 const year=Number(document.getElementById('plan-year').value),goal=Number(document.getElementById('plan-goal').value);
 if(!Number.isInteger(year)||year<1900||year>2200||!Number.isInteger(goal)||goal<1||goal>1000){notify('Enter a valid year and goal.');return}
 commit(s=>{s.year=year;s.goal=goal},'Reading settings saved.');
 }
});
render();
if('serviceWorker' in navigator && (location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{const el=document.getElementById('offline-status');if(el)el.textContent='Ready for offline reading. Progress stays on this device.'}).catch(()=>{const el=document.getElementById('offline-status');if(el)el.textContent='Offline cache unavailable. Progress is still saved locally.'});
}
