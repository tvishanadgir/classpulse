import type { ReactNode } from 'react'
type Props = { id: string; title: string; status: string; expanded: boolean; onToggle: () => void; children: ReactNode }
export default function StudentTopic({ id, title, status, expanded, onToggle, children }: Props) {
  return <section className={`student-topic ${expanded ? 'is-open' : ''}`}>
    <h3 className="topic-summary-heading"><button className="topic-summary" aria-expanded={expanded} aria-controls={`topic-body-${id}`} onClick={onToggle}>
      <span className="topic-title">{title}</span><span className={`badge ${status === 'Needs review' ? 'amber' : ''}`}>{status}</span><span className="topic-chevron" aria-hidden="true">⌄</span>
    </button></h3>
    <div id={`topic-body-${id}`} className="topic-disclosure" inert={!expanded} aria-hidden={!expanded}>
      <div className="topic-disclosure-inner">{children}<button className="ghost topic-minimize" onClick={onToggle}>Minimize topic <span aria-hidden="true">⌃</span></button></div>
    </div>
  </section>
}
