export type TopicProgress = {
  myVote: 'understood' | 'confused' | null
  awaitingCheckIn?: boolean
  quiz: { id?: string; attempt: { choice: number; correct: boolean } | null } | null
  help?: { id: string; status: string } | null
}
export function topicDisclosure(topic: TopicProgress) {
  const pendingCheck = topic.myVote === 'understood' && !topic.quiz?.attempt
  const pendingExplanation = topic.help?.status === 'explained'
  const answered = !!topic.myVote && !topic.awaitingCheckIn && !pendingCheck && !pendingExplanation
  const status = topic.awaitingCheckIn || !topic.myVote ? 'Awaiting feedback'
    : topic.myVote === 'confused' || topic.quiz?.attempt?.correct === false ? 'Needs review'
    : pendingCheck ? 'Check pending' : 'Got it'
  // Only this student's progress resets automatic disclosure, never polling timestamps or peer votes.
  const revision = JSON.stringify([topic.myVote, !!topic.awaitingCheckIn, topic.quiz?.id,
    topic.quiz?.attempt?.choice, topic.quiz?.attempt?.correct, topic.help?.id, topic.help?.status])
  return { answered, status, revision }
}
