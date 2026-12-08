{
const CAT=['8 Channel DVR','6TB HDD','4TB HDD','Dome Camera','Dome w/ Audio','Vandal Proof Cam','Centralized Power Supply (CPS)','Discreet Camera','Metal Enclosure','Motion Sensor','Arming Button','Door Sensor','12V Lead Acid Battery','Panic Button','Signal Booster','SIM Slot','Antenna','Siren','Main Board','GSM Modem','LCD Screen','Power Board'];
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtDate=iso=>{if(!iso)return'';const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(iso);return m?`${m[2]}/${m[3]}/${m[1]}`:iso};
const split=(s,n)=>{s=String(s||'').trim();if(s.length<=n)return[s,''];let i=s.lastIndexOf(' ',n);if(i<20)i=n;return[s.slice(0,i).replace(/,\s*$/,','),s.slice(i).trim()]};
const store={get(k,d){try{const v=localStorage.getItem('drsys:'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('drsys:'+k,JSON.stringify(v))}catch(e){}}};
const https=u=>/^https:\/\//.test(String(u||''))?String(u):'';

function cleanSrf(r){r=r||{};return{branch:String(r.branch||'Unnamed branch'),code:String(r.code||''),address:String(r.address||''),contact:String(r.contact||''),phone:String(r.phone||''),date:String(r.date||''),problem:String(r.problem||''),probLine:String(r.probLine||''),items:Array.isArray(r.items)?r.items.slice(0,15).map(x=>({qty:x?.qty??1,unit:String(x?.unit||'pc'),article:String(x?.article||'')})):[]}}
function mkJob(s,extra){const [a1,a2]=split(s.address,36);return Object.assign({srf:s,status:'Ready to review',dr:{no:'',date:fmtDate(s.date),to:`${s.branch} ${s.code}`.trim(),ad1:a1,ad2:a2,prob:s.probLine||'',items:(s.items||[]).map(x=>({qty:String(x.qty??1),unit:x.unit||'pc',article:x.article||''}))}},extra||{})}
const samples=[
 mkJob({branch:'CLH Dongalo 2',code:'60317',address:'0433 Quirino Ave., Dongalo, Parañaque',contact:'Laiza Uuisma',phone:'0938 890 5376',date:'2026-11-24',problem:'CCTV replacement, please provide unit: CCTV counter (with built-in audio); CCTV lobby camera video loss (checking wiring, please bring replacement if needed)',probLine:'CCTV replacement',items:[{qty:1,article:'Dome w/ Audio (counter)'},{qty:1,article:'Dome Camera (lobby)'}]},{status:'Sample'}),
 mkJob({branch:'CLH Amberland Plaza',code:'61511',address:'105 Amberland Plaza, Julia Vargas Ave., Ortigas Center, Brgy. San Antonio, 2nd Dist., Pasig City',contact:'Rommel Laman',phone:'0907 032 6710',date:'2026-11-24',problem:'Alarm no power when unplugged; CCTV camera vandal black and white (battery not available, kindly supply)',probLine:'Alarm no power',items:[{qty:1,article:'Vandal Proof Cam'},{qty:1,article:'12V Lead Acid Battery'}]},{status:'Sample'}),
 mkJob({branch:'CLH Greenwood',code:'62061',address:'Lot 2 Block 7 Phase 1-B, Greenwoods Executive Village, Brgy. Pinagbuhatan, 2nd Dist., Pasig City',contact:'Jomark Paguagan',phone:'0907 032 6710',date:'2026-11-25',problem:'Alarm not reporting; defective arming button',probLine:'Alarm not reporting',items:[{qty:1,article:'Arming Button'}]},{status:'Sample'})
];
let uploaded=[],emailJobs=[],jobs=[];
let cur=0,nextNo=store.get('nextNo',22183),off=store.get('off',{x:0,y:0});
const rebuild=keep=>{const k=jobs[cur];jobs=[...uploaded,...emailJobs,...samples];const i=jobs.indexOf(keep??k);cur=i<0?0:i};
$('ox').value=off.x;$('oy').value=off.y;
$('pass').value=store.get('pass','');
const submitPass=()=>{store.set('pass',$('pass').value.trim());loadInbox()};$('passGo').addEventListener('click',submitPass);$('pass').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();submitPass()}});
$('cat').innerHTML=CAT.map(c=>`<option value="${esc(c)}">`).join('');

function renderJobs(){$('jobs').innerHTML=jobs.map((j,i)=>`<button class="job" type="button" data-i="${i}" aria-current="${i===cur}"><b>${esc(j.srf.branch||'Reading SRF…')}</b><span>${esc([j.srf.code,fmtDate(j.srf.date)].filter(Boolean).join(' · '))}</span><span class="st ${j.status.startsWith('Reading')||j.status==='Sample'?'wait':j.err?'err':''}">${esc(j.status)}</span></button>`).join('')}
$('jobs').addEventListener('click',e=>{const b=e.target.closest('.job');if(!b)return;cur=+b.dataset.i;renderAll()});

function renderSrf(){const j=jobs[cur],s=j.srf;const rows=[['Branch',s.branch],['Code',s.code],['Date',fmtDate(s.date)],['Contact',[s.contact,s.phone].filter(Boolean).join(', ')],['Address',s.address],['Problem',s.problem]];if(j.from)rows.unshift(['From',j.from]);
 $('srf').innerHTML=`<strong>From the SRF${j.img||j.photo?' (read by AI)':''}</strong><dl>${rows.map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(r[1]||'—')}</dd>`).join('')}</dl>${j.img?`<img alt="Uploaded SRF" src="${esc(j.img)}">`:''}${j.photo?`<p><a href="${esc(j.photo)}" target="_blank" rel="noopener">Open the SRF photo</a></p>`:''}`}
function renderEd(){const d=jobs[cur].dr;$('drno').value=d.no||String(nextNo);$('drdate').value=d.date;$('drto').value=d.to;$('ad1').value=d.ad1;$('ad2').value=d.ad2;$('prob').value=d.prob;
 $('items').innerHTML=d.items.map((x,i)=>`<div class="it" data-i="${i}"><input aria-label="Quantity" data-k="qty" inputmode="numeric" value="${esc(x.qty)}"><input aria-label="Unit" data-k="unit" value="${esc(x.unit)}"><input aria-label="Article" data-k="article" list="cat" value="${esc(x.article)}"><button type="button" aria-label="Remove item" data-rm="${i}">×</button></div>`).join('')}
[['drno','no'],['drdate','date'],['drto','to'],['ad1','ad1'],['ad2','ad2'],['prob','prob']].forEach(([id,k])=>$(id).addEventListener('input',e=>{jobs[cur].dr[k]=e.target.value;renderSheet();renderCoc()}));
$('items').addEventListener('input',e=>{const r=e.target.closest('.it');if(!r)return;jobs[cur].dr.items[+r.dataset.i][e.target.dataset.k]=e.target.value;renderSheet();renderCoc()});
$('items').addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(!b)return;jobs[cur].dr.items.splice(+b.dataset.rm,1);renderEd();renderSheet();renderCoc()});
$('add').addEventListener('click',()=>{const d=jobs[cur].dr;if(d.items.length>=15)return;d.items.push({qty:'1',unit:'pc',article:''});renderEd();renderSheet();const ins=$('items').querySelectorAll('[data-k=article]');ins[ins.length-1]?.focus()});
['ox','oy'].forEach(id=>$(id).addEventListener('input',()=>{off={x:+$('ox').value||0,y:+$('oy').value||0};store.set('off',off)}));

const L={date:[114,27.5],to:[28,32],ad1:[23,39.5],ad2:[11,47],row0:61.3,rowH:6.6,qty:31,unit:43.5,art:51,rows:16};
function lines(d){const out=[];if(d.prob.trim())out.push({qty:'',unit:'',art:d.prob});d.items.forEach(x=>{if(x.article.trim()||x.qty.trim())out.push({qty:x.qty,unit:x.unit,art:x.article})});return out.slice(0,L.rows)}
function renderSheet(){const d=jobs[cur].dr,no=d.no||String(nextNo);const g=[];
 const T=(x,y,s,o='')=>g.push(`<text x="${x}" y="${y}" ${o}>${esc(s)}</text>`);
 g.push('<g font-family="Times New Roman,serif" fill="#2a2a2a">');T(82,10,'CROWN JEWEL ENTERPRISE','font-size="6" font-weight="700" text-anchor="middle"');T(82,14.5,'SECURITY SYSTEM','font-size="3.4" text-anchor="middle" font-family="Arial,sans-serif"');
 T(82,17.6,'20B P. Tuazon Blvd., Brgy. Kaunlaran, Cubao, Quezon City','font-size="2.1" text-anchor="middle"');T(82,20,'Tel. No.: 8994-8462 • Fax No.: 8727-6678 • sales@crownjewel888.com','font-size="2.1" text-anchor="middle"');
 T(147,10,'DELIVERY','font-size="3.6" font-weight="700" text-anchor="middle"');T(147,14,'RECEIPT','font-size="3.6" font-weight="700" text-anchor="middle"');T(140,21,'Nº '+no,'font-size="4.2" fill="#8a1c2c"');
 [['Delivered to',10,32],['Address',10,39.5],['Date',103,27.5],['P.O. No.',103,34],['Salesman',103,40.5],['Term',103,47]].forEach(a=>T(a[1],a[2],a[0],'font-size="2.6" font-weight="700"'));
 g.push('</g><g stroke="#3a3a3a" stroke-width=".25" fill="none">');[[27,106,32.6],[21,106,40.1],[10,106,47.6],[112,158,28.1],[115,158,34.6],[117,158,41.1],[111,158,47.6]].forEach(a=>g.push(`<line x1="${a[0]}" x2="${a[1]}" y1="${a[2]}" y2="${a[2]}"/>`));
 g.push('<line x1="10" x2="158" y1="50" y2="50" stroke-width=".5"/><line x1="10" x2="158" y1="50.9" y2="50.9"/>');
 for(let i=0;i<=L.rows;i++){const y=56.5+i*L.rowH;g.push(`<line x1="10" x2="158" y1="${y}" y2="${y}"/>`)}
 [10,24,38,49,123,139,158].forEach(x=>g.push(`<line x1="${x}" x2="${x}" y1="50.9" y2="${56.5+L.rows*L.rowH}"/>`));g.push(`<line x1="10" x2="158" y1="${56.5+L.rows*L.rowH+.6}" y2="${56.5+L.rows*L.rowH+.6}" stroke-width=".5"/>`);
 [[10,33],[43,66],[77,100],[118,158]].forEach(a=>g.push(`<line x1="${a[0]}" x2="${a[1]}" y1="181" y2="181"/>`));g.push('</g><g font-family="Times New Roman,serif" fill="#2a2a2a" font-size="2.6" font-weight="700">');
 [['Item No.',17],['Quantity',31],['Unit',43.5],['ARTICLES',86],['Unit Price',131],['Amount',148.5]].forEach(a=>T(a[1],54.6,a[0],'text-anchor="middle"'));T(131,56.5+L.rows*L.rowH-2,'GRAND TOTAL','text-anchor="middle" font-size="2.1"');
 [['Approved by:',10],['Delivered by:',43],['Checked by:',77]].forEach(a=>T(a[1],170,a[0]));T(112,170,'Received in good order and condition.','font-weight="400" font-family="Arial,sans-serif" font-size="2.3"');T(112,180.5,'By:');
 g.push('</g><g font-family="Courier New,Courier,monospace" font-size="3.6" fill="#1b1f6b">');
 T(L.date[0],L.date[1],d.date);T(L.to[0],L.to[1],d.to);T(L.ad1[0],L.ad1[1],d.ad1);T(L.ad2[0],L.ad2[1],d.ad2);
 lines(d).forEach((r,i)=>{const y=(L.row0+i*L.rowH).toFixed(2);if(r.qty)T(L.qty,y,r.qty,'text-anchor="middle"');if(r.unit)T(L.unit,y,r.unit,'text-anchor="middle"');T(L.art,y,r.art.slice(0,33))});
 g.push('</g>');$('sheet').innerHTML=g.join('')}

const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
function cocMap(d){const m=new Map(),other=[];d.items.forEach(x=>{if(!x.article.trim())return;const a=norm(x.article);const hit=CAT.find(c=>a.startsWith(norm(c))||a.includes(norm(c)));const q=parseInt(x.qty,10)||1;if(hit)m.set(hit,(m.get(hit)||0)+q);else other.push(`${q} ${x.article}`)});return{m,other}}
function renderCoc(){const d=jobs[cur].dr,{m,other}=cocMap(d);$('cocsum').textContent=`For Cebuana Lhuillier: ${d.to||'—'} · ${m.size} of ${CAT.length} items marked${other.length?` · Other: ${other.join(', ')}`:''}`;
 $('coc').innerHTML=CAT.map(c=>`<tr class="${m.has(c)?'on':''}"><td>${esc(c)}</td><td class="n">${m.has(c)?esc(m.get(c)):''}</td></tr>`).join('')}

function renderAll(){renderJobs();renderSrf();renderEd();renderSheet();renderCoc()}

const say=t=>{$('msg').textContent=t};
function drPdf(d){const {jsPDF}=window.jspdf;const p=new jsPDF({unit:'mm',format:[165,216]});p.setFont('courier','normal');p.setFontSize(10);const ox=off.x,oy=off.y;
 const W=(s,x,y,c)=>{if(s)p.text(String(s),x+ox,y+oy,c?{align:'center'}:undefined)};
 W(d.date,...L.date);W(d.to,...L.to);W(d.ad1,...L.ad1);W(d.ad2,...L.ad2);
 lines(d).forEach((r,i)=>{const y=L.row0+i*L.rowH;W(r.qty,L.qty,y,1);W(r.unit,L.unit,y,1);W(r.art.slice(0,33),L.art,y)});return p}
function cocPdf(d){const {jsPDF}=window.jspdf;const p=new jsPDF({unit:'mm',format:'a4'});const {m,other}=cocMap(d);const C=(s,y,sz,b)=>{p.setFont('helvetica',b?'bold':'normal');p.setFontSize(sz);p.text(s,105,y,{align:'center'})};
 C('CROWN JEWEL ENTERPRISE',22,14,1);C('CERTIFICATE OF COMPLETION',31,18,1);p.setFont('helvetica','normal');p.setFontSize(10);p.text('This is to certify that the following has been installed',22,40);
 const xs=[22,78,120,158,190],hdr=['ITEMS','ITEMS SUPPLIED BY VENDOR','ITEMS SUPPLIED BY CEBUANA','INSTALLATION'];let y=44;p.setLineWidth(.3);
 p.setFontSize(8);p.setFont('helvetica','bold');hdr.forEach((h,i)=>p.text(h,(xs[i]+xs[i+1])/2,y+5.5,{align:'center',maxWidth:xs[i+1]-xs[i]-2}));p.rect(22,y,168,9);y+=9;
 p.setFontSize(9.5);CAT.forEach(c=>{p.setFont('helvetica','normal');p.text(c.toUpperCase(),50,y+5,{align:'center'});if(m.has(c)){p.setFont('courier','bold');p.text(String(m.get(c)),99,y+5,{align:'center'});p.text('/',174,y+5,{align:'center'})}p.rect(22,y,168,7);y+=7});
 xs.slice(1,-1).forEach(x=>p.line(x,44,x,y));y+=8;p.setFont('helvetica','normal');p.setFontSize(10);
 p.text('OTHER SPECIFIED AS FOLLOWS:',22,y);p.setFont('courier','normal');p.text(other.join(', ').slice(0,60),82,y);p.line(80,y+1,190,y+1);y+=10;
 p.setFont('helvetica','normal');p.text('FOR CEBUANA LHUILLIER',22,y);p.setFont('courier','bold');p.text(d.to||'',70,y);p.line(68,y+1,150,y+1);y+=7;
 p.setFont('helvetica','normal');p.text('Had been satisfactorily installed/completed by CROWN JEWEL ENTERPRISE',22,y);y+=7;p.text('On',22,y);p.line(28,y+1,90,y+1);y+=7;
 p.setFontSize(9);p.text('This certification is being issued upon actual verification of items/works installed or completed based on specifications and measurements requirements of CEBUANA LHUILLIER.',22,y,{maxWidth:168});y+=20;
 p.setFontSize(10);p.text('Certified by:',22,y);p.text('Noted by:',112,y);y+=16;p.line(22,y,88,y);p.line(112,y,178,y);y+=5;p.text('Branch Manager',22,y);p.text('Area Manager',112,y);y+=5;p.text('Printed Name and Signature',22,y);p.text('Printed Name and Signature',112,y);return p}
const safe=s=>String(s||'job').replace(/[^A-Za-z0-9 _.-]/g,'').trim().replace(/\s+/g,' ');
$('dlDr').addEventListener('click',()=>{if(!window.jspdf){say('Still loading, try again in a moment.');return}const j=jobs[cur],d=j.dr;d.no=d.no||String(nextNo);
 drPdf(d).save(`DR ${safe(d.no)} ${safe(j.srf.branch)}.pdf`);j.status=`DR ${d.no} ready to print`;const n=parseInt(d.no,10);if(n>=nextNo){nextNo=n+1;store.set('nextNo',nextNo)}say(`DR ${d.no} saved. Load the 4-copy set in the LQ-310 and print at 100% scale (Actual size).`);renderJobs()});
$('dlCoc').addEventListener('click',()=>{if(!window.jspdf){say('Still loading, try again in a moment.');return}const j=jobs[cur];cocPdf(j.dr).save(`COC ${safe(j.srf.branch)}.pdf`);say('COC saved. Print it on the LaserJet, A4.')});

const pass=()=>store.get('pass','');
async function api(path,opts){const r=await fetch(path,Object.assign({},opts,{headers:Object.assign({'content-type':'application/json','x-passcode':pass()},(opts||{}).headers)}));let j=null;try{j=await r.json()}catch(e){}if(!r.ok)throw new Error((j&&j.error)||('Error '+r.status));return j}

async function loadInbox(){if(!pass()){$('inbox').textContent='Enter the access code to load SRFs from email.';return}$('inbox').textContent='Checking the inbox…';
 try{const rows=await api('/api/jobs');const keep=jobs[cur],old=new Map(emailJobs.map(j=>[j.photo,j]));const before=emailJobs.length;emailJobs=(rows||[]).map(r=>{const was=old.get(https(r.photo));if(was&&!was.err&&r.status==='OK')return was;if(r.status!=='OK')return mkJob(cleanSrf({branch:'Could not read SRF'}),{status:r.status||'Reading failed',err:true,from:String(r.from||''),photo:https(r.photo)});return mkJob(cleanSrf(r.data),{status:'From email, please check',from:String(r.from||''),photo:https(r.photo)})});
  rebuild(keep);if(jobs[cur]===keep)renderJobs();else renderAll();$('inbox').textContent=`${emailJobs.length} from email · updated ${new Date().toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}`}
 catch(e){$('inbox').textContent=e.message==='unauthorized'?'Access code is wrong.':'Could not load the inbox. '+e.message}}
$('refresh').addEventListener('click',loadInbox);

function shrink(file){return new Promise((ok,no)=>{const img=new Image();img.onload=()=>{const k=Math.min(1,1600/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.85).split(',')[1])};img.onerror=()=>no(new Error('Image could not be opened'));img.src=URL.createObjectURL(file)})}
async function upload(file){if(!file)return;if(!pass()){$('upnote').textContent='Enter the access code first.';return}
 const url=URL.createObjectURL(file);const j=mkJob(cleanSrf({branch:''}),{status:'Reading SRF…',img:url});j.srf.branch='';uploaded.unshift(j);rebuild(j);renderAll();
 try{const image=await shrink(file);const r=await api('/api/read-srf',{method:'POST',body:JSON.stringify({image,mediaType:'image/jpeg'})});Object.assign(j,mkJob(cleanSrf(r),{img:url}));j.status='Read by AI, please check'}
 catch(e){j.err=true;j.srf.branch='Could not read SRF';j.status=e.message==='unauthorized'?'Access code is wrong':'Reading failed, try again'}
 renderAll()}
$('file').addEventListener('change',e=>{upload(e.target.files[0]);e.target.value=''});
const dz=$('drop');['dragover','dragenter'].forEach(t=>dz.addEventListener(t,e=>{e.preventDefault();dz.classList.add('on')}));['dragleave','drop'].forEach(t=>dz.addEventListener(t,()=>dz.classList.remove('on')));
dz.addEventListener('drop',e=>{e.preventDefault();upload(e.dataTransfer.files[0])});

rebuild();renderAll();loadInbox();
setInterval(()=>{if(document.visibilityState==='visible'&&pass())loadInbox()},30000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&pass())loadInbox()});
}