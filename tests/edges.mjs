import assert from 'node:assert/strict';
import {buildRows,buildSummary,toCSV} from '../checklist/source/src/core.mjs';
import lib from '../tools.js';
const rows=buildRows({items:['__proto__','constructor','toString'],kind:'review'},{events:[],final:''});
for(const r of rows.rows)assert.ok(r.suggestion);
for(const r of buildSummary(rows,{}).rows)assert.equal(r.decision,'undecided');
for (const prefix of ['+','-','=','@','  =']) {
 const cell=prefix+'1';
 assert.equal(toCSV({rows:[{item:cell,note:cell}]}).split('"'+String.fromCharCode(39)+cell+'"').length,3)
}
assert.throws(()=>lib.chat('[null]'));
assert.equal(lib.chat('[{"role":"User","text":"Hello"}]')[0].user,true);
assert.equal(lib.jobs('date,employer,role,location,listing_id,pay\n2024-02-29,A,B,C,D,')[0][0][5],'');
for(const n of [1000,1001])assert.equal(lib.compare('id,A,B\n'+Array.from({length:n},(_,i)=>i+',0,1').join('\n')).p,n===1000?2**(-999):null);
console.log('Edge checks passed');
