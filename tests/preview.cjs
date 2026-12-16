const {chromium}=require('playwright'), assert=require('node:assert/strict'),url=require('node:url'),path=require('node:path');
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true});
try{
for(const width of [320,1280]){
const p=await b.newPage({viewport:{width,height:850}});p.setDefaultTimeout(3000);
await p.goto(url.pathToFileURL(path.resolve(process.env.HTML)).href);
async function run(id,inputs,key){
await p.click('a[href="#'+id+'"]');
for(const [i,v] of inputs.entries())await p.fill('#f'+i,v);
if(key)await p.fill('#splitKeys',key);
await p.click('#run');await p.locator('#status').filter({hasText:'ready'}).waitFor();
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
let txt=await p.innerText('#result');if(id==='passport'){await p.click('summary');txt=await p.inputValue('#fullText')}
await p.click('.back');return txt
}
assert.match(await run('split',['id,clip\na,1','id,clip\na,2\na,3\nb,4'],'id'),/2 of 3/);
assert.match(await run('citation',['version: 1.2.0','{"version":"1.1.0"}']),/Version mismatch/);
assert.match(await run('wrapped',['User: two words\nAssistant: three more words']),/You 2 · Assistant 3/);
assert.match(await run('passport',['User: Hello\nAssistant: world']),/Hello[\s\S]*world/);
assert.match(await run('compare',['id,A,B\na,1,0\nb,1,NA']),/0.0% to 100.0%/);
assert.match(await run('groceries',['item,unit,old_size,old_price,new_size,new_price\nOats,g,500,4,400,3.8']),/0.0095/);
console.log(width,'passed');await p.close()
}
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
