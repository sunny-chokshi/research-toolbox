const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),url=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 for (const w of [1280,375,320]){
 const p=await browser.newPage({viewport:{width:w,height:850}});let errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 const dest=url.pathToFileURL(path.resolve(process.env.HTML||'index.html')).href;
 await p.goto(dest);p.setDefaultTimeout(3000);
 const ids=await p.locator('.tile').evaluateAll(els=>els.map(e=>e.hash));
 assert.equal(ids.length,10);
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+w+'.png',fullPage:true});
 for(const hash of ids){
  await p.locator('a[href="'+hash+'"]').click();await p.click('#sample');
  await p.locator('#status').filter({hasText:'ready'}).waitFor();
  if(['#receipts','#passport'].includes(hash)){await p.locator('[type=checkbox]').first().check();await p.click('#prepare')}
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true,w+hash);
  const [file]=await Promise.all([p.waitForEvent('download'),p.click('#download')]);assert.equal(await file.failure(),null);
  await p.click('#clear');assert.equal(await p.inputValue('#f0'),'');await p.click('.back')
 }
 await p.click('a[href="#receipts"]');await p.click('#sample');
 const original=await p.inputValue('#f0');
 await p.getByText('Open in Conversation card',{exact:true}).click();
 await p.locator('#status').filter({hasText:'ready'}).waitFor();
 assert.equal(await p.inputValue('#f0'),original);
 await p.getByText('Open in Conversation handoff',{exact:true}).click();
 await p.locator('#status').filter({hasText:'ready'}).waitFor();
 assert.equal(await p.inputValue('#f0'),original);
 await p.fill('#f0','User: <em id="exampleTag">Example</em>');await p.click('#run');
 assert.equal(await p.locator('#exampleTag').count(),0);
 if(w===1280){
 await p.goto(dest+'#receipts');await p.waitForSelector('#checklist');
 if(await p.locator('#checklist').getAttribute('download')){
 const [file]=await Promise.all([p.waitForEvent('download'),p.click('#checklist')]);
 const fs=require('fs');assert.deepEqual(fs.readFileSync(await file.path()),fs.readFileSync('checklist/checklist-evidence-viewer.html'));
 }
 await p.goto(url.pathToFileURL(path.resolve('checklist/checklist-evidence-viewer.html')).href);
 await p.selectOption('#ex',{index:1});await p.click('#go');await p.waitForSelector('#out');
 assert.ok(await p.locator('#out').innerText());console.log('Companion passed');
 }
 assert.deepEqual(errors,[]);console.log(w,ids.length,'examples, downloads, clear and overflow checks passed');await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
