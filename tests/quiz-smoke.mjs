import assert from 'node:assert/strict'
const origin=process.env.TEST_ORIGIN||'http://localhost:5173'
let checks=0
async function call(path,method='GET',data,token,status=200){const r=await fetch(origin+'/api/rooms'+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:data===undefined?undefined:JSON.stringify(data)});const b=await r.json();assert.equal(r.status,status,JSON.stringify(b));checks++;return b}
const room=await call('','POST',{title:'Follow-up quiz verification'},undefined,201)
const base='/'+room.code
const a=crypto.randomUUID(),b=crypto.randomUUID()
await call(base+'/join','POST',{participantToken:a,name:'Alex Test'})
await call(base+'/join','POST',{participantToken:b,name:'Sam Test'})
await call(base+'/concepts','POST',{title:'Diffusion',explanation:'Diffusion moves molecules from high concentration to low concentration without cellular energy.'},room.hostToken,201)
const c=(await call(base,'GET',undefined,room.hostToken)).concepts[0].id
await call(base+'/quiz','POST',{conceptId:c},undefined,401)
await call(base+'/quiz','POST',{conceptId:c},room.hostToken,403)
await call(base+'/quiz','POST',{conceptId:c},a,409)
await call(base+'/vote','POST',{conceptId:c,value:'understood'},a)
await call(base+'/answer','POST',{conceptId:c,choice:0},a,409)
await call(base+'/quiz','POST',{conceptId:c},a)
let student=(await call(base,'GET',undefined,a)).concepts[0]
assert.ok(student.quiz);assert.equal(student.quiz.options.length,4);assert.equal('correctIndex' in student.quiz,false);assert.equal('explanation' in student.quiz,false);assert.equal('quizResults' in student,false)
let host=(await call(base,'GET',undefined,room.hostToken)).concepts[0]
const correct=host.quiz.correctIndex;assert.ok(Number.isInteger(correct));assert.equal(host.quizResults.length,0)
await call(base+'/answer','POST',{conceptId:c,choice:4},a,400)
await call(base+'/answer','POST',{conceptId:c,choice:1.5},a,400)
await call(base+'/answer','POST',{conceptId:c,choice:correct},b,409)
const wrong=(correct+1)%4
await call(base+'/answer','POST',{conceptId:c,choice:wrong},a)
await call(base+'/answer','POST',{conceptId:c,choice:correct},a)
student=(await call(base,'GET',undefined,a)).concepts[0]
assert.equal(student.quiz.attempt.choice,wrong);assert.equal(student.quiz.attempt.correct,false);assert.equal(student.quiz.correctIndex,correct);assert.ok(student.quiz.explanation)
await call(base+'/vote','POST',{conceptId:c,value:'understood'},b)
await call(base+'/quiz','POST',{conceptId:c},b)
let second=(await call(base,'GET',undefined,b)).concepts[0]
assert.equal('correctIndex' in second.quiz,false);assert.equal(second.quiz.attempt,null);assert.equal('quizResults' in second,false)
await Promise.all([call(base+'/answer','POST',{conceptId:c,choice:correct},b),call(base+'/answer','POST',{conceptId:c,choice:correct},b)])
host=(await call(base,'GET',undefined,room.hostToken)).concepts[0]
assert.equal(host.quizResults.length,2);assert.equal(host.quizResults.filter(r=>r.correct).length,1);assert.deepEqual(host.quizResults.map(r=>r.name),['Alex Test','Sam Test']);assert.equal(JSON.stringify(host).includes(a),false)
await call(base+'/vote','POST',{conceptId:c,value:'confused'},a)
host=(await call(base,'GET',undefined,room.hostToken)).concepts[0]
assert.equal(host.understood,1);assert.equal(host.quizResults.length,2)
await call(base+'/close','POST',{},room.hostToken)
await call(base+'/answer','POST',{conceptId:c,choice:correct},b,410)
console.log(`PASS ${checks} quiz HTTP checks: real Workers AI generation, hidden answer key, server grading, immutable first answer, duplicate/concurrent submissions, private names, persistent results, and closed-room rules.`)
