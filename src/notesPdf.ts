import type { Content, TDocumentDefinitions } from 'pdfmake/interfaces'
export type LectureNotes={title:string;code:string;created:number;participants?:number;notes:{summary:string;bullets:string[]}[];concepts:{title:string;explanation:string;source:string;responses?:number;understood?:number;confused?:number;quizMetrics?:{initial:{answered:number;correct:number};followup:{answered:number;correct:number}};quiz?:{attempt:{correct:boolean}|null}|null}[]}
export function notesDocument(lecture:LectureNotes):TDocumentDefinitions {
  const content:Content[]=[{text:'CLASSPULSE / LECTURE NOTES',style:'eyebrow'},{text:lecture.title,style:'title'},{text:`Room ${lecture.code}  |  ${new Date(lecture.created).toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'})}`,style:'meta'},{text:'Shared lecture content. AI-generated notes may contain errors; check them against your lecture.',style:'notice'}]
  if(lecture.notes.length){content.push({text:'Lecture notebook',style:'section'});for(const n of [...lecture.notes].reverse()){content.push({text:n.summary,style:'summary'},{ul:n.bullets,margin:[0,0,0,14]})}}
  if(lecture.concepts.length){content.push({text:'All lecture concepts',style:'section'});for(const c of lecture.concepts){content.push({unbreakable:true,stack:[{text:c.title,style:'heading'},{text:c.explanation,margin:[0,0,0,6]},{text:c.source==='ai'?'AI-extracted concept':'Professor-shared concept',style:'source'},...conceptMetrics(c,lecture.participants)]})}}
  if(!lecture.notes.length&&!lecture.concepts.length)content.push({text:'No lecture notes or concepts were shared.'})
  return {info:{title:`${lecture.title} - Lecture notes`,author:'ClassPulse',subject:'Shared lecture notes'},pageSize:'A4',pageMargins:[48,48,48,52],defaultStyle:{font:'Roboto',fontSize:11,lineHeight:1.3,color:'#203D34'},content,styles:{eyebrow:{fontSize:9,bold:true,color:'#17694F',margin:[0,0,0,16]},title:{fontSize:25,bold:true,margin:[0,0,0,12]},meta:{fontSize:10,color:'#64786E',margin:[0,0,0,18]},notice:{fontSize:9,color:'#64786E',margin:[0,0,0,22]},section:{fontSize:17,bold:true,color:'#17694F',margin:[0,16,0,12]},summary:{fontSize:12,bold:true,margin:[0,8,0,10]},heading:{fontSize:13,bold:true,margin:[0,12,0,8]},source:{fontSize:9,color:'#64786E',margin:[0,0,0,12]}},footer:(page,total)=>({text:`ClassPulse  |  ${lecture.code}  |  ${page} / ${total}`,fontSize:9,color:'#64786E',alignment:'center',margin:[48,16,48,0]})}
}
function conceptMetrics(c:LectureNotes['concepts'][number],participants?:number):Content[]{
  const lines:string[]=[]
  if(c.responses!==undefined){lines.push(`Feedback: ${c.responses} of ${participants??'unknown'} joined students responded; ${c.understood??0} understood, ${c.confused??0} confused.${participants===undefined?'':` ${Math.max(0,participants-c.responses)} have not responded.`}`);if(c.responses<3)lines.push('Insufficient data: fewer than 3 responses. Feedback is self-reported.')}
  if(c.quizMetrics){const {initial,followup}=c.quizMetrics;lines.push(`Initial checks: ${initial.correct} correct / ${initial.answered} answered. After-help checks: ${followup.correct} correct / ${followup.answered} attempts (may include repeat students).`)}
  lines.push(c.quiz?.attempt?`Your latest concept check: ${c.quiz.attempt.correct?'Correct — completed':'Needs review'}.`:'Your concept check: not answered.')
  lines.push('A concept check is not proof of mastery. Counts reflect the time of export.')
  return lines.map(text=>({text,style:'source'}))
}
export async function createNotesPdf(lecture:LectureNotes){
  const [{default:pdfMake},{default:fonts}]=await Promise.all([import('pdfmake/build/pdfmake.js'),import('pdfmake/build/vfs_fonts.js')])
  pdfMake.addVirtualFileSystem(fonts)
  return pdfMake.createPdf(notesDocument(lecture))
}
export async function downloadNotesPdf(lecture:LectureNotes){const pdf=await createNotesPdf(lecture);await pdf.download(`classpulse-${lecture.code}-notes.pdf`)}
