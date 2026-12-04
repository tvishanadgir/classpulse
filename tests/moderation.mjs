import assert from 'node:assert/strict'
import {hasOffensiveLanguage} from '../worker/moderation.ts'
const blocked=['fuck','FUCK','f.u.c.k','f u c k','fuuuuuck','f\u200buck','fück','sh1t','b1tch','nigger','faggot','cunt']
for(const word of blocked)assert.equal(hasOffensiveLanguage(word),true,'A prohibited test input was missed')
for(const text of ['Alex Chen','Cassie Smith','Scunthorpe','class assignment','How does diffusion work?','Please explain the analysis of mass transfer.','How do we assess this hypothesis?'])assert.equal(hasOffensiveLanguage(text),false,'A benign test input was blocked')
console.log(`PASS: ${blocked.length} prohibited/obfuscated inputs blocked and 7 benign names/questions allowed.`)
