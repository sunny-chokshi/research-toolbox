const assert=require('node:assert/strict');
const {transcriptMD,keyOverlap,cite,chat,grocery}=require('../tools.js');
const a='clip,source,site\n1,"x,y",1\n2,a,2',b='site,source,clip\n1,"x,y",3\n1,"x,y",4\n2,"x,y",5';
assert.deepEqual(keyOverlap(a,b,'site,source'),{shared:['["1","x,y"]'],affected:2,total:3,n:2});
assert.equal(keyOverlap(a,b,'source').affected,3);
assert.equal(keyOverlap(a,b,'clip').affected,0);
for(const keys of ['foo','site,site','source,'])assert.throws(()=>keyOverlap(a,b,keys));
for(const data of ['a,a\n1,2','a,b\n,1','a,b\n1'])assert.throws(()=>keyOverlap(data,data,'a'));
for(const t of ['license: [MIT]','license:\n - MIT','license: # x\n\n- MIT'])assert(cite(t).warnings.some(x=>x.includes('one-item')));
assert(!cite('license: MIT').warnings.some(x=>x.includes('one-item')));
assert.equal(grocery('item,unit,old_size,old_price,new_size,new_price\noats,g,500,4,400,3.8')[0].size,500);
const md=transcriptMD(chat('User: One\nAssistant: Two\nUser: Three'));
assert(md.indexOf('One')<md.indexOf('Two')&&md.indexOf('Two')<md.indexOf('Three'));
console.log('Demand checks passed')
const mismatch=(cff,z)=>cite('version: '+cff,JSON.stringify({version:z})).warnings.some(w=>w.includes('Version mismatch'));
assert(mismatch('1.2.0','1.1.0'));
assert(!mismatch('"1.2.0"','1.2.0'));
assert.throws(()=>cite('{}','{}'));
const {jobs,hashFiles}=require('../tools.js');
assert.equal(jobs('date,employer,role,location,listing_id,pay\n2026-01-01,Big  Lab,Analyst,MA,a,\n2026-01-01,BIG LAB,analyst,MA,b,').length,1);
(async()=>{
 const file=new File(['abc'],'report 1.txt'),hash=JSON.parse((await hashFiles([file],'')).text)[file.name];
 const line=hash.toUpperCase()+'  '+file.name;
 assert.deepEqual((await hashFiles([file],line)).diff,[]);
 await assert.rejects(hashFiles([file],line+'\n'+line));
 await assert.rejects(hashFiles([file],hash+'  folder/test.txt'));
 console.log('Manifest checks passed');
})().catch(e=>{console.error(e);process.exitCode=1});
