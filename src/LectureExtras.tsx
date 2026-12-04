import { useEffect, useState } from 'react'
import type { LectureNotes } from './notesPdf'
export type Attendee={id:number;name:string|null;joined:number}
export type QuestionAlert={id:string;name:string;concept:string;updated:number;detail:string}
export function Attendance({students,code}:{students:Attendee[];code:string}){
  function download(){
    const cell=(value:string)=>'"'+(/^[=+@\-\t\r]/.test(value)?"'"+value:value).replace(/"/g,'""')+'"'
    const csv='Student number,Name,First joined (UTC)\r\n'+students.map(s=>[String(s.id),s.name||'Earlier anonymous participant',new Date(s.joined).toISOString()].map(cell).join(',')).join('\r\n')
    const url=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`classpulse-${code}-attendance.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
  }
  return <details className="attendance"><summary>Attendance · {students.length} students <span>View names</span></summary><div className="attendance-body"><p className="small">Recorded when students join. Names are self-entered; this is a join record, not verified identity or time spent in class.</p>{students.length?<><ul>{students.map(s=><li key={s.id}><div><strong>{s.name||'Earlier anonymous participant'}</strong><span className="small">Student {s.id}</span></div><time dateTime={new Date(s.joined).toISOString()}>{new Date(s.joined).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</time></li>)}</ul><button className="ghost" onClick={download}>Download attendance CSV</button></>:<p>No students have joined yet.</p>}<p className="small">This list stays available after the lecture. Keep the room link and return using this browser.</p></div></details>
}
export function QuestionNotifications({questions}:{questions:QuestionAlert[]}){
  const [dismissed,setDismissed]=useState<string[]>([])
  const remaining=questions.filter(q=>!dismissed.includes(`${q.id}:${q.updated}`))
  function dismiss(q:QuestionAlert){setDismissed(v=>[...v,`${q.id}:${q.updated}`])}
  function jump(q:QuestionAlert){const target=document.getElementById(`question-${q.id}`);if(target){target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});target.focus({preventScroll:true});dismiss(q)}}
  return <aside className="question-notifications" aria-label="Question notifications" aria-live="polite" aria-relevant="additions removals">{remaining.slice(0,3).map(q=><div className="question-notification" key={`${q.id}:${q.updated}`}><button className="question-jump" onClick={()=>jump(q)}><strong>{q.name} has a question</strong><span>{q.concept}</span><small>View question</small></button><button className="notification-dismiss" aria-label={`Dismiss notification from ${q.name}`} onClick={()=>dismiss(q)}>×</button></div>)}{remaining.length>3&&<p className="notification-more">{remaining.length-3} more questions waiting</p>}</aside>
}
export function EndedLecture({lecture,onHome}:{lecture:LectureNotes;onHome:()=>void}){
  const [saving,setSaving]=useState(false),[downloadUrl,setDownloadUrl]=useState(''),[error,setError]=useState('')
  useEffect(()=>()=>{if(downloadUrl)URL.revokeObjectURL(downloadUrl)},[downloadUrl])
  const hasNotes=lecture.notes.length>0||lecture.concepts.length>0
  async function download(){setSaving(true);setError('');try{const {createNotesPdf}=await import('./notesPdf');const pdf=await createNotesPdf(lecture);const blob=await pdf.getBlob();const url=URL.createObjectURL(blob);setDownloadUrl(url);const link=document.createElement('a');link.href=url;link.download=`classpulse-${lecture.code}-notes.pdf`;document.body.appendChild(link);link.click();link.remove()}catch{setError('The PDF could not be saved. Please try again.')}finally{setSaving(false)}}
  return <main className="lecture-ended"><div className="ended-icon" aria-hidden="true">✓</div><div className="eyebrow">LECTURE COMPLETE</div><h1>This lecture has ended.</h1><p className="ended-title">{lecture.title}</p><h2>{hasNotes?'Save your notes as a PDF?':'No lecture notes were shared.'}</h2><p>{hasNotes?'Take the shared notes and concepts with you. Your PDF includes only lecture content, not classmates’ names or private questions.':'You can return to the home page whenever you’re ready.'}</p>{hasNotes&&!downloadUrl&&<button className="primary full" disabled={saving} onClick={()=>void download()}>{saving?'Preparing your PDF…':downloadUrl?'Prepare PDF again':'Save notes as PDF'}</button>}{downloadUrl&&<a className="primary download-link" href={downloadUrl} download={`classpulse-${lecture.code}-notes.pdf`}>Download PDF file</a>}<button className="ghost full" disabled={saving} onClick={onHome}>{downloadUrl||!hasNotes?'Back to home':'No thanks · Back to home'}</button>{downloadUrl&&<div className="pdf-download-ready"><p className="help-confirmation" role="status">Your PDF file is ready. If the download did not start, use “Download PDF file” to save it to your device.</p></div>}{error&&<p role="alert">{error}</p>}</main>
}
