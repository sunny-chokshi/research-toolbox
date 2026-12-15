const assert=require('node:assert/strict');
const {chat,wrapped,scores,compare,split,jobs,grocery,cite,hashFiles,csv}=require('../tools.js');
(async()=>{
assert.deepEqual(wrapped('User: Yes\nAssistant: ok\nHuman: YES'),[2,1,1,3]);
assert.equal(chat(JSON.stringify({mapping:{a:{message:{author:{role:'user'},content:{parts:['Hi']}}}},current_node:'a'}))[0].text,'Hi');
assert.equal(chat('{"chat_messages":[{"sender":"human","text":"Hi"}]}')[0].user,true);
assert.throws(()=>chat('plain'));assert.throws(()=>chat('{"mapping":{"a":{"parent":"a"}},"current_node":"a"}'));
assert.deepEqual(scores('100,80,60'),{n:100,k:80,c:60,lo:.6,hi:.8,rate:.75});assert.equal(scores('10,0,0').rate,null);assert.throws(()=>scores('4,7,1'));
assert.equal(compare('id,A,B\n1,1,0\n2,1,0').p,.5);
assert.equal(compare('id,A,B\n1,1,1\n2,NA,1').missing,1);
assert.throws(()=>compare('id,A,B\n1,0,1\n1,0,1'));
assert.deepEqual(split(' foo \nfoo\nBar','foo\nbar'),{shared:['foo'],dx:1,dy:0,n:2});
assert.equal(csv('a,b\n"ab, cd","xy""z"','a,b')[0][1],'xy"z');
assert.throws(()=>csv('a,b\n"oops','a,b'));
assert.equal(grocery('item,unit,old_size,old_price,new_size,new_price\nOats,g,500,4,400,3.8')[0].now,4.75);
assert.throws(()=>grocery('item,unit,old_size,old_price,new_size,new_price\nOats,g,500,4,0,3.8'));
const hdr='date,employer,role,location,listing_id,pay\n';
assert.throws(()=>jobs(hdr+'2026-02-31,co,role,x,A,25'));
assert.equal(jobs(hdr+'2026-02-10,co,role,x,A,25\n2026-02-01,Co,Role,x,B,26')[0][0][4],'B');
assert.equal(cite('{"title":"a","creators":[{"name":"Lab"}],"description":"data","upload_type":"dataset","license":"test","version":"1"}').warnings.length,0);
assert.throws(()=>cite('title: a\ntitle: b'));
assert.ok(cite('title: a').warnings.length>0);
const f=new File(['abc'],'a'),r=await hashFiles([f],'');
assert.equal(JSON.parse(r.text).a,'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
assert.equal((await hashFiles([f],r.text)).diff.length,0);
assert.equal((await hashFiles([new File(['c'],'b')],r.text)).diff.length,2);
await assert.rejects(hashFiles([f,f],''));
console.log('Core tests passed')
})().catch(e=>{console.error(e);process.exitCode=1})
