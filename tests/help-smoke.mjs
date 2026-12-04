import assert from 'node:assert/strict'
const origin=process.env.TEST_ORIGIN||'http://localhost:5173';let checks=0
async function call(path,method='GET',data,token,status=200){const r=await fetch(origin+'/api/rooms'+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:data===undefined?undefined:JSON.stringify(data)});const b=await r.json();assert.equal(r.status,status,JSON.stringify(b));checks++;return b}
const room=await call('','POST',{title:'Help-flow verification'},undefined,201),base='/'+room.code,a=crypto.randomUUID(),b=crypto.randomUUID()
await call(base+'/join','POST',{participantToken:a,name:'Help Test'})
await call(base+'/join','POST',{participantToken:b,name:'Other Student'})
await call(base+'/concepts','POST',{title:'Diffusion',explanation:'Diffusion moves molecules from high concentration to low concentration without cellular energy. Molecules move randomly; net movement is toward the lower concentration.'},room.hostToken,201)
const state=async token=>(await call(base,'GET',undefined,token)).concepts[0]
const c=(await state(room.hostToken)).id
await call(base+'/help','POST',{conceptId:c,question:'Why?'},undefined,401)
await call(base+'/help','POST',{conceptId:c,question:'Why?'},room.hostToken,403)
await call(base+'/help','POST',{conceptId:c,question:'Why?'},a,409)
// Record an initial wrong answer, then verify tutoring does not erase it.
await call(base+'/vote','POST',{conceptId:c,value:'understood'},a)
await call(base+'/quiz','POST',{conceptId:c},a)
const first=await state(room.hostToken)
await call(base+'/answer','POST',{conceptId:c,choice:(first.quiz.correctIndex+1)%4},a)
await call(base+'/vote','POST',{conceptId:c,value:'confused'},a)
await call(base+'/help','POST',{conceptId:c,question:' '},a,400)
await new Promise(r=>setTimeout(r,5100))
const question='If molecules move randomly, why is the overall movement toward lower concentration?'
await call(base+'/help','POST',{conceptId:c,question},a)
let me=await state(a);assert.equal(me.help.question,question);assert.ok(me.help.explanation.length>20);assert.equal(me.help.status,'explained');assert.equal('quiz' in me.help,false)
const helpId=me.help.id
let peer=await state(b);assert.equal(peer.help,null);assert.equal('helpMessages' in peer,false);assert.equal('followupResults' in peer,false);assert.equal(JSON.stringify(peer).includes(question),false)
let host=await state(room.hostToken);assert.equal(host.helpMessages.length,0)
await call(base+'/help-response','POST',{conceptId:c,helpId,decision:'stuck',detail:'Still confused'},b,404)
await call(base+'/help-response','POST',{conceptId:c,helpId,decision:'stuck',detail:''},a,400)
const detail='I still do not understand why random motion can produce a net direction.'
await call(base+'/help-response','POST',{conceptId:c,helpId,decision:'stuck',detail},a)
await call(base+'/help-response','POST',{conceptId:c,helpId,decision:'stuck',detail},a)
host=await state(room.hostToken);assert.equal(host.helpMessages.length,1);assert.equal(host.helpMessages[0].name,'Help Test');assert.equal(host.helpMessages[0].question,question);assert.equal(host.helpMessages[0].detail,detail);assert.equal(host.helpMessages[0].status,'escalated');assert.equal(JSON.stringify(host).includes(a),false)
await call(base+'/help-response','POST',{conceptId:c,helpId,decision:'understood'},a)
me=await state(a);assert.equal(me.myVote,'understood');assert.equal(me.quiz.id,helpId);assert.equal(me.quiz.attempt,null);assert.equal('correctIndex' in me.quiz,false);assert.notEqual(me.quiz.question,first.quiz.question)
await call(base+'/answer','POST',{conceptId:c,choice:0},a,409)
await call(base+'/answer','POST',{conceptId:c,quizId:helpId,choice:4},a,400)
await call(base+'/answer','POST',{conceptId:c,quizId:helpId,choice:0},a)
await call(base+'/answer','POST',{conceptId:c,quizId:helpId,choice:1},a)
me=await state(a);assert.equal(me.quiz.attempt.choice,0);assert.equal(typeof me.quiz.correctIndex,'number');assert.ok(me.quiz.explanation)
host=await state(room.hostToken);assert.equal(host.quizResults.length,1);assert.equal(host.quizResults[0].correct,false);assert.equal(host.followupResults.length,1);assert.equal(host.helpMessages[0].status,'resolved');assert.equal(host.helpMessages[0].detail,detail)
await call(base+'/help-response','POST',{conceptId:c,helpId,decision:'understood'},a)
assert.equal((await state(a)).quiz.attempt.choice,0)
peer=await state(b);assert.equal(peer.help,null);assert.equal('followupResults' in peer,false)
await call(base+'/close','POST',{},room.hostToken)
await call(base+'/help-response','POST',{conceptId:c,helpId,decision:'stuck',detail},a,410)
console.log(`PASS ${checks} help-flow HTTP checks: real AI tutoring and fresh check, exact professor message, peer privacy, owned requests, retained first result, immutable follow-up scoring, stale-answer protection, idempotency, closed rooms.`)
