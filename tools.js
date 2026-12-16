'use strict';
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const pct=x=>(x*100).toFixed(1)+'%';
const money=x=>'$'+x.toFixed(2);
const uniq=a=>[...new Set(a)];
const lines=s=>s.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
function csv(s,head,selectKeys=false){
 const rows=[];let row=[],val='',quote=false,end=false;
 s=s.trim().replace(/^\uFEFF/,'')+'\n';
 for(let i=0;i<s.length;i++){
  const c=s[i];
  if(quote){if(c==='"'){if(s[i+1]==='"'){val+='"';i++}else{quote=false;end=true}}else val+=c;continue}
  if(c===','||c==='\n'||c==='\r'){
   row.push(val.trim());val='';end=false;
   if(c!==','){if(row.some(Boolean))rows.push(row);row=[]}
  }else if(c==='"'&&!val&&!end)quote=true;
  else {check(!end&&c!=='"','Invalid CSV quoting.');val+=c}
 }
 if(selectKeys){
  check(!quote&&rows.length>1,'Provide a CSV header and data rows.');
  const names=rows.shift(), keys=head.split(',').map(v=>v.trim());
  check(names.every(Boolean)&&new Set(names).size===names.length,'Use unique, nonempty CSV column names.');
  check(keys.every(k=>k&&names.includes(k))&&new Set(keys).size===keys.length,'Use distinct column names present in both CSV files.');
  const cols=keys.map(k=>names.indexOf(k));
  return rows.map((row,i)=>{
   check(row.length===names.length&&cols.every(j=>row[j]),'Missing key or wrong column count at CSV record '+(i+1));
   return JSON.stringify(cols.map(j=>row[j]));
  });
 }
 check(!quote&&rows.length>1&&rows.shift().join(',')===head,'Use this CSV header and at least one row: '+head);
 check(rows.length<=10000&&rows.every(r=>r.length===head.split(',').length&&r.every((val,i)=>val||(i===5&&head.startsWith('date,employer,')))),'Check for missing cells, extra columns or over 10,000 rows.');
 return rows;
}
function chat(s){
 let a=[];
 if(/^\s*[\[{]/.test(s)){
  let x=JSON.parse(s);
  check(x && typeof x==='object' && (!Array.isArray(x) || x.every(v=>v && typeof v==='object')),'Expected a conversation with message objects.');
  if(Array.isArray(x)&&x.length&&(x[0].mapping||x[0].chat_messages||x[0].messages)){
   check(x.length===1,'Choose one conversation object at a time.');x=x[0]
  }
  if(x.mapping){
   let id=x.current_node;const seen=new Set();
   while(id){check(!seen.has(id)&&Object.hasOwn(x.mapping,id),'Invalid conversation branch.');seen.add(id);
    const n=x.mapping[id];check(n && typeof n==="object","Invalid conversation entry.");if(n.message&&!n.message.metadata?.is_visually_hidden_from_conversation)a.push(n.message);id=n.parent}
   a.reverse()
  } else a=Array.isArray(x)?x:x.chat_messages||x.messages
 }else{
  for(const line of s.split(/\r?\n/)){
   const m=line.match(/^(user|human|assistant|you|claude|chatgpt):\s*(.*)/i);
   if(m)a.push({role:m[1].toLowerCase(),text:m[2]});
   else if(a.length)a[a.length-1].text+='\n'+line;
   else check(!line.trim(),'Start with User: or Assistant:')
  }
 }
 check(Array.isArray(a)&&a.length<=3000,'Use a single transcript up to 3,000 messages.');
 const result=[];
 for(const m of a){
  check(m && typeof m==='object','Empty message in conversation.');
  const role=String(m.role||m.sender||m.author?.role||'').toLowerCase();
  if(!['user','human','you','assistant','claude','chatgpt'].includes(role))continue;
  let v=m.text||m.content?.parts||m.content;
  if(Array.isArray(v))v=v.map(t=>typeof t==='string'?t:t?.text||'').join('\n');
  if(typeof v==='string'&&v.trim())result.push({user:['user','human','you'].includes(role),text:v.trim()})
 }
 check(result.length,'No supported text messages found.');return result;
}
function transcriptMD(turns){
 return '# Conversation (text only)\n\n'+turns.map((turn,i)=>
  '## '+(i+1)+' · '+(turn.user?'User':'Assistant')+'\n\n'+turn.text.split(/\r?\n/).map(x=>'    '+x).join('\n')
 ).join('\n\n')+'\n';
}
function wrapped(s){
 const a=chat(s),user=a.filter(x=>x.user),counts=new Map();
 for(const {text} of user){let k=text.toLowerCase().replace(/\s+/g,' ');counts.set(k,(counts.get(k)||0)+1)}
 return [user.length,a.length-user.length,user.length-counts.size,a.reduce((n,x)=>n+x.text.split(/\s+/).length,0)]
}
function scores(s){
 check(/^\d+,\d+,\d+$/.test(s.trim()),'Enter three whole numbers separated by commas.');
 const [n,k,c]=s.trim().split(',').map(Number);
 check(n>0&&Number.isSafeInteger(n)&&n>=k&&k>=c,'Expected ≥ scored ≥ correct, with expected above zero.');
 return {n,k,c,lo:c/n,hi:(c+(n-k))/n,rate:k?c/k:null}
}
function compare(s){
 const rows=csv(s,'id,A,B'),ids=new Set(),counts=[0,0,0,0];let missing=0;
 for(const [id,a,b] of rows){
  check(!ids.has(id),'Duplicate ID: '+id);ids.add(id);
  check([a,b].every(x=>['0','1','NA'].includes(x)),'Use 0, 1 or NA for scores.');
  if(a==='NA'||b==='NA')missing++;else counts[2*Number(a)+Number(b)]++
 }
 const [neither,b,a,both]=counts,n=rows.length-missing;
 check(n,'No paired scores.');
 let p=null;
 if(a+b<=1000){let t=2**(-(a+b)),sum=t;for(let i=1;i<=Math.min(a,b);i++){t*=(a+b-i+1)/i;sum+=t}p=Math.min(1,2*sum)}
 return {n,a,b,both,neither,missing,p}
}
function split(a,b){
 const x=lines(a),y=lines(b),u=new Set(x),v=new Set(y);
 check(x.length&&y.length,'Both lists need records.');
 return {shared:[...u].filter(k=>v.has(k)),dx:x.length-u.size,dy:y.length-v.size,n:v.size}
}
function keyOverlap(a,b,keys){
 const first=csv(a,keys,true),second=csv(b,keys,true),train=new Set(first),test=new Set(second);
 const hits=second.filter(k=>train.has(k));
 return {shared:[...new Set(hits)],affected:hits.length,total:second.length,n:test.size};
}
function jobs(s){
 const a=csv(s,'date,employer,role,location,listing_id,pay');
 for(const [d] of a)check(/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d),'Use real dates in YYYY-MM-DD format.');
 const groups=new Map();
 for(const r of a.sort((x,y)=>x[0].localeCompare(y[0]))){
  const key=JSON.stringify(r.slice(1,3).map(x=>x.toLowerCase().replace(/\s+/g," ")));
  if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r)
 }
 return [...groups.values()]
}
function grocery(s){
 const a=csv(s,'item,unit,old_size,old_price,new_size,new_price'),ids=new Set();
 return a.map(([item,unit,...cols])=>{
  const key=JSON.stringify([item,unit]);check(!ids.has(key),'Duplicate item and unit.');ids.add(key);
  check(cols.every(x=>/^\d+(\.\d+)?$/.test(x)&&Number(x)>=0.000001&&Number(x)<=1e8),'Use positive decimal sizes and net prices.');
  const [q,p,r,t]=cols.map(Number);return {item,unit,size:q,old:p,now:t*q/r,change:(t*q/r-p)/p}
 })
}
function cite(s,other='',tagConvention=false){
 let comparison='';
 const json=s.trim().startsWith('{'),o=Object.create(null),warnings=[];
 if(json)Object.assign(o,JSON.parse(s));
 else for(const line of s.split(/\r?\n/)){
  const m=line.match(/^([a-zA-Z][\w-]*):\s*(.*)$/);
  if(m){check(!Object.hasOwn(o,m[1]),'Duplicate key: '+m[1]);o[m[1]]=m[2].trim().replace(/^["']|["']$/g,'')}
 }
 const keys=json?['title','creators','description','upload_type']:['cff-version','title','authors','message'];
 for(const k of keys){
  if(k==='authors'&&!json){if(!(/^authors:\s*\r?\n\s*-\s+\S/m.test(s)||/^authors:\s*\[\s*[^\s\]]/m.test(s)))warnings.push('Check authors list');continue}
  if(k==='creators'&&json){if(!Array.isArray(o[k])||!o[k].length||o[k].some(c=>typeof c?.name!=='string'||!c.name.trim()))warnings.push('Provide creators with names');continue}
  if(typeof o[k]!=='string'||!o[k].trim())warnings.push('Check '+k)
 }
 if(o.doi&&!/^10\.\d{4,9}\/\S+$/i.test(String(o.doi)))warnings.push('Check DOI format (bare DOI expected)');
 if(!json&&/^license:[ \t]*(?:\[|(?:#[^\n]*)?\r?\n(?:[ \t]*(?:#[^\n]*)?\r?\n)*[ \t]*-\s)/m.test(s))warnings.push('Licence appears to be a list. For repositories requiring one SPDX string, even a one-item list fails the policy. Review actual licensing before changing metadata.');
 else if(!o.license)warnings.push('Check licence declaration');
 if(other.trim()){
  check(!json,'For a comparison, paste CITATION.cff first and Zenodo JSON second.');
  const z=JSON.parse(other);
  check(z&&typeof z==='object'&&!Array.isArray(z),'Expected one Zenodo object.');
  const c=o.version,zv=z.version;
  const raw='CITATION.cff '+(JSON.stringify(c)??'(missing)')+' · Zenodo '+(JSON.stringify(zv)??'(missing)');
  if(!c?.trim()||typeof zv!=='string'||!zv.trim()){
   warnings.push('Comparison unavailable. Both records need a version string.');
   comparison=raw;
  }else if(c===zv)comparison='Exact match. '+raw;
  else if((c==='v'+zv||zv==='v'+c)&&/^v[0-9]/.test(c.startsWith('v')?c:zv)){
   if(tagConvention===true)comparison='Match under the documented v convention. '+raw;
   else{comparison=raw;warnings.push('Possible alias. Confirm the repository uses a leading v for tags.');}
  }else{comparison=raw;warnings.push('Version mismatch. Check the release tag before choosing either.');}
 }
 if(!o.version)warnings.push('Add a release version');
 return {format:json?'Zenodo JSON':'CITATION.cff',warnings,comparison}
}
async function hashFiles(files,prior){
 check(files.length>0&&files.length<=100,'Select 1–100 files.');
 check(files.reduce((s,f)=>s+f.size,0)<=50000000,'Limit: 50 MB total.');
 check(globalThis.crypto?.subtle,'Use HTTPS or a browser that supports local SHA-256.');
 let map=new Map();
 for(const f of files){check(!map.has(f.name),'Duplicate file name.');const buf=await crypto.subtle.digest('SHA-256',await f.arrayBuffer());map.set(f.name,Array.from(new Uint8Array(buf),x=>x.toString(16).padStart(2,'0')).join(''))}
 const diff=[];
 if(prior.trim()){
  const old=Object.create(null);
  if(prior.trimStart().startsWith('{'))Object.assign(old,JSON.parse(prior));
  else for(const row of prior.split(/\r?\n/)){
   if(!row.trim())continue;
   const match=row.match(/^([a-f0-9]{64}) [ *]([^/\\]+)$/i);
   check(match&&match[2].trim()&&!Object.hasOwn(old,match[2]),'Use SHA-256, two spaces and a unique bare filename on each line.');
   old[match[2]]=match[1].toLowerCase();
  }
  check(old&&typeof old==='object'&&!Array.isArray(old)&&Object.values(old).every(x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)),'Expected a JSON map of filenames to SHA-256 digests.');
  for(const k of uniq([...Object.keys(old),...map.keys()]))if(old[k]!==map.get(k))diff.push((!map.has(k)?'Missing':!Object.hasOwn(old,k)?'Added':'Changed')+': '+k)
 }
 return {text:JSON.stringify(Object.fromEntries(map),null,2),diff};
}
if(typeof module!=='undefined')module.exports={transcriptMD,keyOverlap,chat,wrapped,scores,compare,split,jobs,grocery,cite,hashFiles,csv};
