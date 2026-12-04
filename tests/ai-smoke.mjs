import assert from 'node:assert/strict'
import fs from 'node:fs'
const origin=process.env.TEST_ORIGIN || 'http://localhost:5173'
const audio=process.env.TEST_AUDIO
if(!audio)throw Error('Set TEST_AUDIO to a short WAV file. This test calls real Workers AI.')
async function call(path,method,data,token,type='application/json') {
 const r=await fetch(origin+'/api/rooms'+path,{method,headers:{'Content-Type':type,...(token?{Authorization:`Bearer ${token}`}:{})},body:data===undefined?undefined:type==='application/json'?JSON.stringify(data):data})
 const b=await r.json();assert.ok(r.ok,JSON.stringify(b));return b
}
const room=await call('','POST',{title:'Speech and notes verification'})
try {
 const speech=await call(`/${room.code}/transcribe`,'POST',fs.readFileSync(audio),room.hostToken,'audio/wav')
 assert.ok(speech.transcript.length>10);console.log('PASS real Whisper transcription:',speech.transcript)
 await new Promise(r=>setTimeout(r,5100))
 await call(`/${room.code}/notes`,'POST',{transcript:speech.transcript},room.hostToken)
 const state=await call(`/${room.code}`,'GET',undefined,room.hostToken)
 assert.equal(state.notes.length,1);assert.ok(state.concepts.length>0);assert.ok(state.concepts.every(c=>c.responses===0))
 console.log('PASS real Llama structured notes:',state.concepts.length,'concepts; zero fabricated responses.')
 if(process.env.PERSISTENCE_FILE) fs.writeFileSync(process.env.PERSISTENCE_FILE,JSON.stringify({origin,room,noteCount:state.notes.length,conceptCount:state.concepts.length}),{mode:0o600})
} finally { await call(`/${room.code}/close`,'POST',{},room.hostToken) }
