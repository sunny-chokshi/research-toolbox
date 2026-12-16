'use strict';
const demo='User: Keep it short.\nAssistant: I will send three options.\nUser: Keep it short.\nAssistant: Here are two options: train or bus.\nUser: Decision: take the train. Please check the timetable.\nAssistant: I will check the timetable tomorrow.';
const guide='Paste one conversation as User: / Assistant: lines or a single ChatGPT mapping, Claude chat_messages or role/content JSON object. Only supported text is shown. Tools and attachments are omitted. Multi-chat exports need to be split first.';
const tools=[
['receipts','Commitment review',0,'Check what a conversation actually documents, one commitment at a time.',guide+' Mark the messages you want to review. This is a manual record, with no automated verdicts.',[['Conversation',demo]],'M6 3h12v18l-3-2-3 2-3-2-3 2z M9 8h6M9 12h6'],
['passport','Conversation handoff',0,'Turn chosen messages into a portable project handoff.',guide+' Select user messages, categorize them and edit the final Markdown before saving. Permissions never transfer.',[['Conversation',demo]],'M5 3h14v18H5z M8 17h8 M8 10a4 4 0 1 0 8 0a4 4 0 1 0-8 0 M8 10h8'],
['wrapped','Conversation card',0,'Make a shareable conversation card without posting your messages.',guide+' Repeats compare complete user messages ignoring case and extra spaces. Word count uses whitespace.',[['Conversation',demo]],'M4 20V11h4v9z M10 20V4h4v16z M16 20v-6h4v6z'],
['coverage','Score coverage',1,'See how missing results affect the range of possible accuracy.','Binary outcomes only. The lower bound treats every missing result as wrong and the upper treats each as correct.',[['Expected, scored, correct','100,80,60']],'M21 12a9 9 0 1 1-9-9v9z M16 3v5h5'],
['citation','Citation preflight',1,'Spot common omissions in a citation or Zenodo metadata file.','Heuristic checks for simple top-level CITATION.cff fields or .zenodo.json. Complex YAML, field values, DOI resolution, licence compatibility and acceptance require separate verification.',[['Metadata','cff-version: 1.2.0\ntitle: Example field study\nmessage: Please cite this software.\nauthors:\n  - name: Example Lab\nversion: 0.1.0'],['Compare .zenodo.json version (optional)','']],'M4 5h16v14H4z M7 9h10M7 13h5'],
['manifest','File fingerprints',1,'Create a SHA-256 manifest or compare files with a previous one.','Select files from one folder. Paste a JSON map or SHA-256 lines with two spaces before each filename. No directory paths. The sample uses two invented text files. A match checks byte equality only. The manifest includes file names.',[['Previous manifest (optional)','']],'M8 4v6l-4 4v6h6l4-4h6V4z M14 8h2v2h-2z'],
['split','Split overlap',1,'Find records repeated within or across two dataset splits.','One record per line. Ignores empty lines and trims edges. Case-sensitive exact matches only. For CSV key matching, use the optional field below. Export contains matching records.',[['Training records','alpha\nbeta\ngamma\nbeta'],['Test records','delta\nbeta\nalpha']],'M14 12a6 6 0 1 0-12 0a6 6 0 1 0 12 0 M22 12a6 6 0 1 0-12 0a6 6 0 1 0 12 0'],
['compare','Paired model comparison',1,'Compare binary results for two models on the same examples.','CSV with header id,A,B. Use 1 for correct, 0 for incorrect and NA for missing. Exact two-sided McNemar test assumes independent matched pairs. Repeated and clustered samples need other methods.',[['Results CSV','id,A,B\none,1,0\ntwo,1,1\nthree,0,1\nfour,1,0\nfive,NA,0']],'M3 5h13v5H3z M3 14h18v5H3z'],
['jobs','Job listing history',2,'Compare saved job listings for repeated IDs, locations and pay changes.','Use your own dated snapshots. Grouping uses employer and title, ignoring case and repeated spaces. Distinct IDs may be separate positions. No scraping, fraud score or inference about hiring intent.',[['CSV snapshots','date,employer,role,location,listing_id,pay\n2026-09-01,Example Co,Analyst,Boston,A12,75k\n2026-09-30,Example Co,Analyst,Boston,A12,78k\n2026-10-09,Example Co,Analyst,Remote,B54,80k']],'M3 7h18v13H3z M8 7V4h8v3 M3 12h18M12 11v3'],
['groceries','Grocery Time Machine',2,'Compare the cost of the same basket as package sizes change.','Enter net USD prices after discounts. Use the same unit for both package sizes on each row. The basket holds quantities fixed at one old package per item. No rounding to whole packages.',[['Basket CSV','item,unit,old_size,old_price,new_size,new_price\nOats,g,500,4,400,3.80\nMilk,ml,1000,3,1000,3.20\nPasta,g,500,2,500,1.90']],'M2 4h3l3 12h11l3-9H6M9 20h1m7 0h1']
];
const main=document.querySelector('main'),groups=['AI conversations','Research','Everyday'];
const h=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
function save(name,text){const url=URL.createObjectURL(typeof text==='string'?new Blob([text],{type:'text/plain;charset=utf-8'}):text),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)}
const initialTool=document.body.dataset.tool||'home',initialTitle=document.title;
const routes=new Map([...document.querySelectorAll('[data-route]')].map(a=>[a.dataset.route,a.getAttribute('href')]));
const offline=location.protocol==='file:'&&initialTool==='home';
const hub=offline?'#home':'./';
document.querySelector('.brand').setAttribute('href',hub);
function home(){
 main.innerHTML='<div class="hero"><svg aria-hidden="true" viewBox="0 0 300 300">'+Array.from({length:18},(_,i)=>'<rect x="'+(55+i*3)+'" y="'+(18+i*6)+'" width="162" height="162" rx="32" fill="none" stroke="#b4f294" stroke-width="1.4" transform="rotate('+(i*3-18)+' 155 150)"/>').join('')+'</svg><div><span class="tag">10 free tools &nbsp; / &nbsp; no sign-in</span><h1 tabindex="-1">Research Toolbox</h1><p>Review AI conversations, compare research results and track everyday changes. Try a sample or work with your own files locally.</p></div></div><nav aria-label="Filter tools"></nav><div class="grid"></div>';
 function select(g){document.querySelector('nav').innerHTML=['All tools',...groups].map((x,i)=>'<button aria-pressed="'+(g===i)+'" class="'+(g===i?'active':'')+'">'+x+'</button>').join('');
 document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>{select(i);document.querySelectorAll('nav button')[i].focus()});
 document.querySelector('.grid').innerHTML=tools.filter(t=>!g||t[2]===g-1).map(([id,title,k,desc,,,path])=>'<a class="tile" href="'+(offline?'#'+id:routes.get(id))+'"><div class="row"><svg aria-hidden="true" class="icon g'+k+'" viewBox="0 0 24 24"><path d="'+path+'" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="tag">'+groups[k]+' ↗</span></div><h2>'+title+'</h2><p>'+desc+'</p></a>').join('')}
 select(0)
}
let epoch=0;
function route(){
 epoch++;
 const selected=tools.find(x=>x[0]===location.hash.slice(1));
 if(selected && !offline && initialTool==='home' && routes.has(selected[0])){
  location.replace(routes.get(selected[0]));return
 }
 const t=selected||tools.find(x=>x[0]===initialTool);
 if($('guide'))$('guide').hidden=t?.[0]!==initialTool;
 if(!t)home();else screenTool(t);
 document.title=selected && !offline ? selected[1]+' · Research Toolbox' : initialTitle;
 document.querySelector('h1').focus();window.scrollTo(0,0)
}
function screenTool(t){
 const [id,title,k,desc,help,fields]=t;
 main.innerHTML='<a class="back" href="'+hub+'">← All tools</a><span class="tag">'+groups[k]+'</span><h1 tabindex="-1">'+title+'</h1><p>'+desc+'</p><div class="split"><section><h2>Input</h2><small>'+help+'</small>'+
 fields.map(([name,v],i)=>'<label>'+name+'<textarea spellcheck="false" id="f'+i+'" rows="'+(id==='coverage'?2:fields.length>1?5:8)+'" placeholder="'+h(v.split('\n')[0])+'"></textarea></label>'+(id==='manifest'?'':'<label>Load text file <input type="file" id="up'+i+'"></label>')).join('')+
 (id==='citation'?'<label><input type="checkbox" id="vTag"> This repository documents a lowercase v prefix for numeric release tags</label>':'')+
 (id==='split'?'<label>CSV key columns (optional)<input id="splitKeys" type="text" placeholder="video_id or site,subject"></label><small>Leave blank for line matching. With keys, include a header in each CSV. Column order may differ. Outer spaces are trimmed. A shared source can occur in multiple test rows.</small>':'')+
 (id==='manifest'?'<label>Files to fingerprint<input type="file" id="files" multiple></label>':'')+
 '<div class="row"><button id="run">'+(k===0?'Read conversation':'Run check')+'</button><button class="light" id="sample">Try example</button><button class="light" id="clear">Clear</button></div><div role="status" id="status"></div></section><section><h2>Results</h2><small>Saved files may contain private text, names or records. Review before sharing.</small><div id="result"></div></section></div>';
 if(id==='receipts')$('result').parentElement.insertAdjacentHTML('beforeend','<hr><p>Have a checklist and a structured activity log?</p><a id="checklist" href="checklist/checklist-evidence-viewer.html" target="_blank" rel="noopener">Open the Checklist Evidence Viewer ↗</a>');
 if(k===0){
 const shortcuts=document.createElement('div');shortcuts.className='row';
 shortcuts.innerHTML='<small>Reuse the current text locally. Save any edits first.</small>';
 for(const other of tools.filter(d=>d[2]===0&&d!==t)){
 const b=document.createElement('button');b.className='light';b.textContent='Open in '+other[1];b.onclick=()=>{
 const raw=$('f0').value;if(!raw.trim())return;
 const next=()=>{if(location.hash==='#'+other[0]){$('f0').value=raw;$('run').click()}};
 window.addEventListener('hashchange',next,{once:true});location.hash=other[0]};shortcuts.append(b)}
 $('status').after(shortcuts)
 }
 const empty=()=>{epoch++;$('result').innerHTML='<p>Choose Try example to explore with fictional data.</p>';$('status').textContent=''};
 empty();
 fields.forEach((f,i)=>{const up=$('up'+i);$('f'+i).oninput=empty;if(up)up.onchange=async()=>{empty();const e=epoch,file=up.files[0];if(!file)return;try{check(file.size<=3000000,'Text file exceeds 3 MB.');const v=await file.text();if(e===epoch)$('f'+i).value=v}catch(err){if(e===epoch){$('f'+i).value='';$('status').textContent=err.message}}}});
 if($('vTag'))$('vTag').onchange=empty;
 if($('splitKeys'))$('splitKeys').oninput=empty;
 if($('files'))$('files').onchange=empty;
 $('clear').onclick=()=>screenTool(t);
 $('sample').onclick=()=>{screenTool(t);fields.forEach(([,v],i)=>$('f'+i).value=v);run(true)};
 $('run').onclick=()=>run(false);
 async function run(sample){
  const e=++epoch,out=$('result'),status=$('status');status.textContent='Working…';out.innerHTML='';
  try{
   const [x,y]=fields.map((_,i)=>$('f'+i).value);
   check(x.length<=3000000&&(y||'').length<=3000000,'Use up to 3 million characters per input.');
   if(id==='manifest'){
    const files=sample?[new File(['apple'],'a.txt'),new File(['pear'],'b.txt')]:Array.from($('files').files);
    const {text,diff}=await hashFiles(files,x);
    if(epoch!==e)return;
    out.innerHTML='<div class="stat">'+(x.trim()?diff.length+' differences':files.length+' files hashed')+'</div>'+diff.map(line).join('')+'<label>Manifest<textarea readonly rows="7">'+h(text)+'</textarea></label><button id="download">Save JSON</button>';
    $('download').onclick=()=>save('manifest.json',text)
   }else render(id,x,y,out);
   status.className='';status.textContent=(sample?'Fictional example. ':'')+'Results ready below.';
  }catch(err){status.className='error';status.textContent=err instanceof SyntaxError?'Check the JSON format.':err instanceof TypeError?'Check the file structure and remove empty entries.':err.message;out.textContent='Check your input and try again.'}
 }
}
const line=x=>'<div class="entry">'+h(x)+'</div>';
const stat=(value,label)=>'<div class="stat"><b>'+h(value)+'</b>'+h(label)+'</div>';
const bar=(name,v)=>'<label>'+h(name)+' · '+pct(v)+'<progress max="1" value="'+v+'"></progress></label>';
function render(id,x,y,out){
 let body='';
 if(id==='passport'||id==='receipts')return review(id,chat(x),out);
 if(id==='wrapped'){
  const parts=chat(x),userWords=parts.reduce((sum,m)=>sum+(m.user?m.text.split(/\s+/).length:0),0),nums=wrapped(x),titles=['User messages','Assistant messages','Repeated user messages','Words across both sides'];
  out.innerHTML='<canvas width="960" height="860" id="card" aria-label="Summary graphic"></canvas><p>'+nums.map((n,i)=>n+' '+titles[i].toLowerCase()).join(' · ')+'</p><p>Words by speaker · You '+userWords+' · Assistant '+(nums[3]-userWords)+'</p><button id="download">Save counts-only PNG</button>';
  const c=$('card'),ctx=c.getContext('2d');ctx.fillStyle='#103d39';ctx.fillRect(0,0,960,860);ctx.fillStyle='#b5fa9c';ctx.font='bold 28px monospace';ctx.fillText('RESEARCH TOOLBOX   /   CHAT WRAPPED',60,80);
  ctx.fillStyle='white';ctx.font='bold 68px sans-serif';ctx.fillText('One conversation.',60,186);
  nums.forEach((n,i)=>{let a=65+(i%2)*430,b=360+Math.floor(i/2)*235;ctx.fillStyle='#bbf3a5';ctx.font='bold 76px sans-serif';ctx.fillText(n.toLocaleString(),a,b,380);ctx.fillStyle='white';ctx.font='28px sans-serif';ctx.fillText(titles[i],a,b+53,390)});
  ctx.fillStyle='#c0d5cd';ctx.font='24px sans-serif';ctx.fillText('Text only   /   Repeats ignore case and extra spaces',65,795);
  $('download').onclick=()=>c.toBlob(blob=>save('conversation.png',blob));return
 }
 if(id==='coverage'){const {n,k,c,lo,hi,rate}=scores(x);body=stat(pct(lo)+' – '+pct(hi),'Possible accuracy across all '+n+' items')+line(c+' correct · '+k+' scored · '+(n-k)+' missing')+bar('Coverage',k/n)+(rate===null?line('Scored accuracy undefined'):bar('Scored accuracy',rate))+bar('All missing wrong',lo)+bar('All missing correct',hi)}
 if(id==='citation'){const {format,warnings,comparison}=cite(x,y,$("vTag").checked);body=stat(warnings.length+' reminders',format+' · preliminary checklist only')+(comparison?line(comparison):'')+warnings.map(line).join('')+line('Review the complete metadata with the repository’s official validator before releasing.')}
 if(id==='split'&&$('splitKeys').value.trim()){
  const keys=$('splitKeys').value.trim(),d=keyOverlap(x,y,keys);
  body=stat(d.shared.length+' shared keys',pct(d.shared.length/d.n)+' of '+d.n+' distinct test keys')+line(d.affected+' of '+d.total+' test rows share a key with training ('+pct(d.affected/d.total)+')')+line('Key order: '+keys)+line(d.shared.join('\n')||'No matching keys')+line('Overlap alone does not measure the effect on model accuracy.');
 }
 else if(id==='split'){const d=split(x,y);body=stat(d.shared.length+' shared',pct(d.shared.length/d.n)+' of distinct test records')+line('Repeated rows beyond first occurrence: training '+d.dx+', test '+d.dy)+line(d.shared.join('\n')||'No exact overlap')}
 if(id==='compare'){const {n,a,b,both,neither,missing,p}=compare(x);body=stat(((a-b)*100/n).toFixed(1)+' pp','A minus B · '+n+' matched rows')+bar('A accuracy',(a+both)/n)+bar('B accuracy',(b+both)/n)+line('A alone correct: '+a+'\nB alone correct: '+b+'\nBoth correct: '+both+'\nBoth incorrect: '+neither+'\nExcluded for missing scores: '+missing)+(missing?line('If all missing pairs could go either way, the full A minus B difference ranges from '+pct((a-b-missing)/(n+missing))+' to '+pct((a-b+missing)/(n+missing))+'. These conservative bounds ignore any known side of an incomplete pair.'): '')+line(p===null?'Exact test limited to 1,000 discordant pairs.':'Exact McNemar p = '+p.toPrecision(4)+' · unadjusted')}
 if(id==='jobs'){const a=jobs(x);body=stat(a.length,'Employer and title groups')+a.map(g=>line(g[0][1]+' · '+g[0][2]+'\n'+uniq(g.map(r=>r[4])).length+' distinct listing IDs · '+Math.round((Date.parse(g.at(-1)[0])-Date.parse(g[0][0]))/86400000)+' days between first and last observation\n'+uniq(g.map(r=>r[3])).length+' locations · '+uniq(g.map(r=>r[5]).filter(Boolean)).length+' distinct pay descriptions\n'+g.map(r=>[r[0],r[3],r[4],r[5]||'Pay unavailable'].join(' · ')).join('\n'))).join('')}
 if(id==='groceries'){const a=grocery(x),sum=k=>a.reduce((s,r)=>s+r[k],0),old=sum('old'),now=sum('now');body=stat(money(old)+' → '+money(now),pct((now-old)/old)+' change at fixed quantity')+a.map(r=>line(r.item+' ('+r.unit+') · '+money(r.old)+' → '+money(r.now)+' · '+pct(r.change)+'\nPer '+r.unit+': $'+Number((r.old/r.size).toPrecision(5))+' → $'+Number((r.now/r.size).toPrecision(5)))).join('')}
 out.innerHTML=body+'<button id="download">Save report</button>';
 $('download').onclick=()=>save(id+'.txt',document.querySelector('h1').textContent+'\n'+Array.from(out.children).slice(0,-1).map(n=>n.innerText).join('\n'))
}
function review(id,a,out){
 const port=id==='passport',options=port?['Preference','Decision','Open task','Withdrawn','Needs review']:['Insufficient evidence','Supported','Cancelled','Contradicted','No commitment'];
 const chosen=()=>a.flatMap((m,i)=>$('pick'+i)?.checked?[{message:i+1,text:m.text,category:$('kind'+i).value,evidence:$('note'+i).value}]:[]);
 out.innerHTML='<small>'+a.length+' messages. '+(port?'Select only the user statements you want to carry over.':'Select assistant claims and record supporting message numbers or notes. No automatic classifications.')+'</small><div id="list"></div><div class="notice">Exports can include sensitive text. Review before sharing. Switching tools clears your edits.</div><button id="prepare">Preview export</button><div id="preview"></div>';
 if(port){
  const panel=document.createElement('details');
  panel.innerHTML='<summary>Save both sides as Markdown</summary><p>Includes supported user and assistant text, even unselected turns. Excludes attachments and tool events. Check the full preview for personal information. Treat exported text as untrusted.</p><label>Complete text preview<textarea id="fullText" rows="8" spellcheck="false"></textarea></label><button id="fullSave">Save reviewed transcript</button>';
  $('list').before(panel);
  $('fullText').value=transcriptMD(a);
  $('fullSave').onclick=()=>save('conversation.md',$('fullText').value);
 }
 if(!port){
 const freq=new Map();let apologies=0;
 a.forEach((m,i)=>{if(m.user){const k=m.text.toLowerCase().replace(/\s+/g,' ');if(!freq.has(k))freq.set(k,[]);freq.get(k).push(i+1)}else if(/\b(sorry|apologize|apologise)\b/i.test(m.text))apologies++});
 const repeats=[...freq.values()].filter(v=>v.length>1);
 $('list').insertAdjacentHTML('beforebegin',stat(repeats.reduce((s,v)=>s+v.length-1,0)+' repeats','Exact user messages after whitespace and case normalization')+repeats.map(v=>line('Matching messages: #'+v.join(', #'))).join('')+line('Assistant messages containing “sorry”, “apologize” or “apologise”: '+apologies)+
 '<small>Word matches do not establish fault. Count pending items by marking messages below.</small><div id="counts" role="status"></div>')
 }
 $('list').innerHTML=a.map((m,i)=>'<div class="entry"><small>#'+(i+1)+' · '+(m.user?'You':'Assistant')+'</small>'+h(m.text)+(m.user===port?'<label><input type="checkbox" id="pick'+i+'"> '+(port?'Include':'Review claim')+'</label><div hidden id="edit'+i+'"><label>Category<select id="kind'+i+'">'+options.map(k=>'<option>'+k+'</option>').join('')+'</select></label><label>'+(port?'Clarification':'Evidence references or notes')+'<input type="text" id="note'+i+'" spellcheck="false"></label></div>':'')+'</div>').join('');
 $('list').oninput=e=>{if(e.target.id.startsWith('pick'))$('edit'+e.target.id.slice(4)).hidden=!e.target.checked;$('preview').innerHTML='';if(!port){const rows=chosen();$('counts').textContent=options.map(k=>k+': '+rows.filter(r=>r.category===k).length).join(' · ')}};
 $('prepare').onclick=()=>{
  const rows=chosen();
  if(!rows.length){$('preview').textContent='Select at least one message above.';return}
  const data=port?'# Project context\n\nHistorical notes only. Confirm current instructions and permissions separately. Withdrawn notes are inactive.\n\n'+rows.map(r=>'## '+r.category+' · Message '+r.message+'\n> '+r.text.replace(/\n/g,'\n> ')+'\n'+r.evidence).join('\n\n'):JSON.stringify({method:'Manual review of visible text only',claims:rows},null,2);
  $('preview').innerHTML='<label>Review export<textarea id="draft" rows="10" spellcheck="false" '+(port?'':'readonly')+'>'+h(data)+'</textarea></label><button id="download">Save '+(port?'Markdown':'JSON')+'</button>';
  $('download').onclick=()=>save(port?'handoff.md':'receipts.json',$('draft').value)
 }
}
window.addEventListener('hashchange',route);route();
