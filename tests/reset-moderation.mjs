import assert from 'node:assert/strict'
const origin=process.env.TEST_ORIGIN||'http://localhost:5173';let checks=0
async function call(path,method='GET',data,token,status=200){const r=await fetch(origin+'/api/rooms'+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:data===undefined?undefined:JSON.stringify(data)});const b=await r.json();assert.equal(r.status,status,'Unexpected API status');checks++;return b}
const room=await call('','POST',{title:'Addressed-question and moderation verification'},undefined,201),base='/'+room.code,a=crypto.randomUUID(),b=crypto.randomUUID()
for(const name of ['fuck','nigger','f.u.c.k']){const result=await call(base+'/join','POST',{participantToken:crypto.randomUUID(),name},undefined,400);assert.match(result.error,/classroom-appropriate/)}
await call(base+'/join','POST',{participantToken:a,name:'Alex Chen'})
await call(base+'/join','POST',{participantToken:b,name:'Cassie Smith'})
await call(base+'/concepts','POST',{title:'Diffusion',explanation:'Diffusion is the net movement of molecules from high concentration to low concentration without cellular energy.'},room.hostToken,201)
const state=async token=>(await call(base,'GET',undefined,token)).concepts[0]
const c=(await state(room.hostToken)).id
await call(base+'/vote','POST',{conceptId:c,value:'confused'},a)
await call(base+'/vote','POST',{conceptId:c,value:'confused'},b)
for(const question of ['fuck this','f u c k','f\u200buck'])await call(base+'/help','POST',{conceptId:c,question},a,400)
assert.equal((await state(a)).help,null)
const question='Why is cellular energy not needed for diffusion?'
await call(base+'/help','POST',{conceptId:c,question},a)
const helpId=(await state(a)).help.id
await call(base+'/help-response','POST',{conceptId:c,helpId,decision:'stuck',detail:'sh1t'},a,400)
await call(base+'/help-response','POST',{conceptId:c,helpId,decision:'stuck',detail:'I still need an example of how the molecules move.'},a)
assert.equal((await state(room.hostToken)).helpMessages.length,1)
await call(base+'/address-question','POST',{helpId},b,403)
await call(base+'/address-question','POST',{helpId},room.hostToken)
let host=await state(room.hostToken);assert.equal(host.helpMessages.length,0);assert.equal(host.responses,1);assert.equal(host.confused,1)
let me=await state(a);assert.equal(me.help,null);assert.equal(me.myVote,null);assert.equal(me.awaitingCheckIn,true);assert.equal(me.quiz,null)
await call(base+'/help-response','POST',{conceptId:c,helpId,decision:'stuck',detail:'Old form'},a,409)
await call(base+'/vote','POST',{conceptId:c,value:'understood'},a)
me=await state(a);assert.equal(me.awaitingCheckIn,false);assert.equal(me.quiz.id,helpId);assert.equal('correctIndex' in me.quiz,false)
await call(base+'/address-question','POST',{helpId},room.hostToken)
assert.equal((await state(a)).myVote,'understood')
await call(base+'/answer','POST',{conceptId:c,quizId:helpId,choice:0},a)
assert.equal((await state(room.hostToken)).followupResults.length,1)
await call(base+'/vote','POST',{conceptId:c,value:'confused'},a)
await new Promise(r=>setTimeout(r,5100))
await call(base+'/help','POST',{conceptId:c,question},a)
me=await state(a);assert.notEqual(me.help.id,helpId);assert.equal(me.help.status,'explained')
assert.equal((await state(room.hostToken)).followupResults.length,1)
await call(base+'/close','POST',{},room.hostToken)
console.log(`PASS ${checks} HTTP checks: blocked names/questions/details, no rejected text stored, cleared professor question, fresh student choices, private reset state, idempotent acknowledgment, renewed help, retained quiz results.`)
