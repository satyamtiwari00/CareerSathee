'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const c=require('./guidance-core');
test('only distinct supported careers and supported choices are accepted',()=>{
 assert(c.validate(c.defaults));
 for(const v of [{second:'design'},{first:'constructor'},{next:'__proto__'},{enjoy:0},{constraint:'fee'}])
  assert.equal(c.validate({...c.defaults,...v}),false);
});
test('workshop retains only known choices and not personal identifiers',()=>{
 const value=c.clean({...c.defaults,email:'example@example.org',name:'A student'});
 assert.deepEqual(value,c.defaults);
 assert(!c.brief(value,false).includes('example'));
});
test('notes are bilingual and tie reflections to selected careers',()=>{
 const v={...c.defaults,first:'electrical',second:'web',enjoy:'second',practice:'first',constraint:'cost',next:'ask'};
 assert.match(c.brief(v,false),/Electrician \/ Web development[\s\S]*try again: Web development[\s\S]*practising: Electrician[\s\S]*Total cost/);
 assert.match(c.brief(v,true),/इलेक्ट्रीशियन \/ वेब डेवलपमेंट/);
 assert.equal(c.brief({...v,first:'nope'},false),'');
});
test('storage parsing is resilient and does not read trial or mentor storage',()=>{
 assert.equal(c.read({getItem:()=>'{bad'}),null);assert.equal(c.read({getItem(){throw Error()}}),null);
 assert.deepEqual(c.read({getItem:k=>{assert.equal(k,c.key);return JSON.stringify(c.defaults);}}),c.defaults);
});
test('role links are HTTPS official hostnames; hazardous practice is not suggested',()=>{
 for (const r of Object.values(c.roles)) {
   const u=new URL(r.link); assert.equal(u.protocol,'https:'); assert(['admissions.nid.edu','www.ncert.nic.in','nptel.ac.in','dgt.gov.in'].includes(u.hostname));
 }
 assert.match(c.roles.electrical.route[0],/never practise on live wiring/);
});
