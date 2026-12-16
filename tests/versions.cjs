const {cite}=require('../tools.js'),assert=require('node:assert/strict');
for(const [a,b,on,expected] of [
 ['1.2.0','1.2.0',false,'Exact match'],
 ['v1.2.0','1.2.0',false,'Possible alias'],
 ['v1.2.0','1.2.0',true,'Match under'],
 ['1.2.0','v1.2.0',true,'Match under'],
 ['1.2.0','1.1.0',true,'Version mismatch'],
 ['1.2.0',undefined,false,'Comparison unavailable'],
 [undefined,'1.2.0',true,'Comparison unavailable'],
 ['vnext','next',true,'Version mismatch'],
 ['v1.0-rc1','1.0',true,'Version mismatch']
]){
 const r=cite(a?'version: '+a:'title: Example',JSON.stringify({version:b}),on);
 assert([r.comparison,...r.warnings].some(t=>t.startsWith(expected)));
 for(const v of [a,b])if(v)assert(r.comparison.includes(JSON.stringify(v)));
}
console.log('9 version checks passed')
