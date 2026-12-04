import assert from 'node:assert/strict'
import fs from 'node:fs'
const origin=process.env.TEST_ORIGIN||'http://localhost:5173'
async function call(path,method='GET',data,token,status=200){const r=await fetch(origin+'/api/rooms'+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:data===undefined?undefined:JSON.stringify(data)});const b=await r.json();assert.equal(r.status,status,JSON.stringify(b));return b}
const room=await call('','POST',{title:'Normalization and archive verification'},undefined,201),base='/'+room.code,student=crypto.randomUUID()
try{
await call(base+'/join','POST',{participantToken:student,name:'Archive Test'})
for(const title of ['Older topic','Newer topic'])await call(base+'/concepts','POST',{title,explanation:'Diffusion moves molecules from high concentration to low concentration.'},room.hostToken,201)
for(const token of [student,room.hostToken])assert.deepEqual((await call(base,'GET',undefined,token)).concepts.map(c=>c.title),['Newer topic','Older topic'])
await call(base+'/notes','POST',{transcript:'Today we discuss the music of rapper Lil Uzi Vert. His project love is rage and his song exo tour life are notable works. Another album is Eternal Attack. We compare the titles and their distinctive spelling.'},room.hostToken,201)
let state=await call(base,'GET',undefined,student)
assert.equal(state.notes.length,1)
const clean=state.notes[0].transcript
for(const title of ['Luv Is Rage','XO Tour Lif3','Eternal Atake'])assert.ok(clean.includes(title),clean)
assert.equal(state.concepts.at(-1).title,'Older topic')
assert.equal(state.concepts.at(-2).title,'Newer topic')
assert.ok(state.concepts[0].source==='ai')
console.log('PASS: real AI normalization saved all three corrected titles; host/student newest-first order.')
await new Promise(r=>setTimeout(r,5100))
const concept=state.concepts.at(-1).id
await call(base+'/vote','POST',{conceptId:concept,value:'understood'},student)
await call(base+'/quiz','POST',{conceptId:concept},student)
const host=await call(base,'GET',undefined,room.hostToken),answer=host.concepts.find(c=>c.id===concept).quiz.correctIndex
await call(base+'/answer','POST',{conceptId:concept,choice:answer},student)
state=await call(base,'GET',undefined,student)
const completed=state.concepts.find(c=>c.id===concept)
assert.equal(completed.quiz.attempt.correct,true)
assert.deepEqual(completed.quizMetrics.initial,{answered:1,correct:1})
assert.equal(completed.quizResults,undefined)
await call(base+'/close','POST',{},room.hostToken)
const ended=await call(base,'GET',undefined,student)
assert.equal(ended.concepts.length,state.concepts.length)
assert.equal(ended.notes[0].transcript,clean)
fs.writeFileSync('/tmp/classpulse-feature-export.json',JSON.stringify(ended))
console.log('PASS: completed quiz, safe aggregate metrics, and all topics/cleaned transcript retained after ending.')
}finally{const current=await call(base,'GET',undefined,room.hostToken);if(!current.closed)await call(base+'/close','POST',{},room.hostToken)}
