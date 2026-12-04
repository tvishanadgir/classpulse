import assert from 'node:assert/strict'
import { topicDisclosure } from '../src/topicDisclosure.ts'
const base={myVote:null,quiz:null}
assert.equal(topicDisclosure(base).answered,false)
assert.equal(topicDisclosure({...base,myVote:'confused'}).answered,true)
assert.equal(topicDisclosure({...base,myVote:'understood'}).answered,false)
const completed={myVote:'understood',quiz:{attempt:{choice:1,correct:true}}}
assert.equal(topicDisclosure(completed).answered,true)
assert.equal(topicDisclosure(completed).status,'Got it')
assert.equal(topicDisclosure({...completed,quiz:{attempt:{choice:1,correct:false}}}).status,'Needs review')
assert.equal(topicDisclosure({...completed,awaitingCheckIn:true}).answered,false)
assert.equal(topicDisclosure({...completed,quiz:{id:'fresh',attempt:null}}).answered,false)
assert.equal(topicDisclosure({...base,myVote:'confused',help:{id:'h',status:'explained'}}).answered,false)
assert.equal(topicDisclosure({...base,myVote:'confused',help:{id:'h',status:'escalated'}}).answered,true)
assert.equal(topicDisclosure(completed).revision,topicDisclosure({...completed,responses:50,updated:Date.now()}).revision)
assert.notEqual(topicDisclosure(completed).revision,topicDisclosure({...completed,myVote:'confused'}).revision)
console.log('PASS: 12 disclosure checks: unanswered/pending/answered, wrong answers, fresh checks, help transitions, and polling stability.')
