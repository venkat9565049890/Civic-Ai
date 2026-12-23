// CivicAI demo: all data stays in this browser. "AI" is keyword rules, not YOLOv8.
const CATS = {
  Road:   {dept:'Roads Department', days:1, words:/road|pothole|crack|pavement/i},
  Water:  {dept:'Water Supply Department', days:1, words:/water|leak|pipe|drain/i},
  Garbage:{dept:'Sanitation Department', days:2, words:/garbage|waste|trash|bin/i},
  'Street Light':{dept:'Street Light Department', days:3, words:/light|lamp|pole|dark/i},
  Others: {dept:'General Administration', days:5, words:/$^/}
};
const DAY = 864e5, $ = s => document.querySelector(s), app = $('#app');
let db = {list:[], logs:[], offset:0}, admin = false;
try { db = JSON.parse(localStorage.getItem('civicai')) || db; } catch {}
const save = () => { try { localStorage.setItem('civicai', JSON.stringify(db)); } catch { toast('Could not save (storage full or blocked)'); } };
const now = () => Date.now() + db.offset;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
function toast(m){ const t=$('#toast'); t.textContent=m; t.style.display='block'; setTimeout(()=>t.style.display='none',2500); }
function mail(c, subject){ db.logs.unshift({at:now(), text:`To: ${c.email}\nSubject: ${c.id} – ${subject}\nDepartment: ${CATS[c.cat].dept}\nStatus: ${c.status}`}); }
// Level 1: officer. Level 2 (a further deadline missed): higher authority.
function escalate(){
  for (const c of db.list) {
    if (c.status === 'Resolved') continue;
    const level = Math.min(2, Math.floor((now()-c.at) / (CATS[c.cat].days*DAY)));
    while (c.level < level) { c.level++; mail(c, c.level===1 ? 'Level 1 escalation: Officer' : 'Level 2 escalation: Police, Advocate and Higher Authority'); }
  }
  save();
}
const priority = t => /danger|accident|urgent|burst|flood|injur|electric/i.test(t) ? 'High' : /broken|overflow|leak|damage/i.test(t) ? 'Medium' : 'Low';
const options = () => Object.keys(CATS).map(k=>`<option>${k}</option>`).join('');

const views = {
home: () => `<section class="hero"><p>Trichy Smart City initiative</p><h1>Civic AI<br><span>Governance.</span></h1>
<p>Report civic issues, track every step, and escalate automatically when deadlines are missed.</p>
<a class="btn" href="#report">Report issue →</a> <a class="btn" href="#admin">Admin gateway</a></section>
<div class="grid">${[['Submit','Description, photo and location.'],['Categorise','Sorts and prioritises complaints.'],['Track','Pending, In Progress, Resolved.'],['Notify','Logs an update at each change.'],['Escalate','Two levels for missed deadlines.'],['Manage','Admin dashboard with totals.']].map(([a,b])=>`<div class="card"><b>${a}</b><br><span class="mute">${b}</span></div>`).join('')}</div>
<div class="card"><b>Project team</b><br>Srivathsan S · Surya S · Venkatachalam N · Yogappriyan S<br><span class="mute">Guided by Mr. A. Joshua Issac M.E., (Ph.D)., Assistant Professor</span></div>`,
report: () => `<form id="f" class="card"><h2>Register complaint</h2>
<input name="name" placeholder="Full name" required><input name="email" type="email" placeholder="Email" required>
<select name="cat" aria-label="Category"><option value="">Auto-detect category</option>${options()}</select>
<input name="loc" placeholder="Location" required><label class="mute">Evidence photo<input name="photo" type="file" accept="image/*"></label>
<textarea name="text" rows="4" placeholder="Describe the issue" required></textarea><button>Submit complaint</button></form>`,
records: () => {
  const L=db.list, n=f=>L.filter(f).length;
  return `<h2>AI Governance Console</h2><div class="grid">${[['Total filed',L.length],['Action pending',n(c=>c.status!=='Resolved')],['Resolved',n(c=>c.status==='Resolved')],['Escalated',n(c=>c.level)]].map(([a,b])=>`<div class="card">${a}<h2>${b}</h2></div>`).join('')}</div>
<div class="card">${L.length ? `<table><tr><th>ID</th><th>Category</th><th>Priority</th><th>Status</th><th>Escalation</th></tr>${L.map(c=>`<tr><td><a href="#c-${c.id}"><u>${c.id}</u></a></td><td>${c.cat}</td><td>${c.priority}</td><td>${c.status}</td><td class="${c.level?'bad':''}">${c.level?'Level '+c.level:'On time'}</td></tr>`).join('')}</table>` : 'No complaints yet. <a href="#report"><u>Report one</u></a>.'}</div>`;
},
admin: () => !admin ? `<form id="login" class="card"><h2>Admin gateway</h2><input name="pw" type="password" placeholder="Password" required><button>Sign in</button><span class="mute">Demo password: admin123</span></form>`
: `<h2>Admin</h2><p><button id="skip">Simulate +1 day</button> <a class="btn" href="#records">Manage complaints</a></p><h3>Email logs (simulated)</h3>${db.logs.map(l=>`<div class="card"><span class="mute">${new Date(l.at).toLocaleString()}</span><pre>${esc(l.text)}</pre></div>`).join('')||'<p class="mute">No messages yet.</p>'}`
};
function detail(id){
  const c=db.list.find(x=>x.id===id); if(!c) return '<p>Complaint not found.</p>';
  return `<div class="card">${c.photo?`<img src="${c.photo}" alt="Evidence photo">`:''}<h2>${c.id}: ${c.cat} issue at ${esc(c.loc)}</h2><p>${esc(c.text)}</p>
<p class="mute">${esc(c.name)} · ${esc(c.email)} · ${new Date(c.at).toLocaleDateString()}<br>${CATS[c.cat].dept} · ${c.priority} priority · ${c.status}</p>
${admin?`<select id="status" data-id="${c.id}" aria-label="Status">${['Pending','In Progress','Resolved'].map(s=>`<option ${s===c.status?'selected':''}>${s}</option>`).join('')}</select>`:''}</div>`;
}
function render(){
  escalate();
  const h=location.hash.slice(1)||'home';
  app.innerHTML = h.startsWith('c-') ? detail(h.slice(2)) : (views[h]||views.home)();
}
// Shrink photos so they fit in browser storage.
const shrink = file => new Promise(done => {
  if (!file || !file.size) return done('');
  const i=new Image();
  i.onload=()=>{ const k=Math.min(1,600/i.width), cv=document.createElement('canvas'); cv.width=i.width*k; cv.height=i.height*k; cv.getContext('2d').drawImage(i,0,0,cv.width,cv.height); done(cv.toDataURL('image/jpeg',.7)); };
  i.onerror=()=>done('');
  const r=new FileReader(); r.onload=()=>i.src=r.result; r.readAsDataURL(file);
});
app.addEventListener('submit', async e => {
  e.preventDefault();
  const d=Object.fromEntries(new FormData(e.target));
  if (e.target.id==='login') { admin = d.pw==='admin123'; if(!admin) toast('Wrong password'); return render(); }
  const cat = d.cat || Object.keys(CATS).find(k=>CATS[k].words.test(d.text)) || 'Others';
  const c = {...d, cat, photo:await shrink(d.photo), id:'CP-'+String(Date.now()).slice(-6), at:now(), status:'Pending', level:0, priority:priority(d.text)};
  db.list.unshift(c); mail(c,'Complaint registered'); save(); toast('Filed as '+c.id); location.hash='c-'+c.id;
});
app.addEventListener('click', e => { if(e.target.id==='skip'){ db.offset+=DAY; render(); toast('Moved forward one day'); } });
app.addEventListener('change', e => {
  if(e.target.id!=='status') return;
  const c=db.list.find(x=>x.id===e.target.dataset.id); c.status=e.target.value; mail(c,'Status updated'); render(); toast('Status updated');
});
addEventListener('hashchange', render); render();
