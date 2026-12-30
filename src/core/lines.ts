import { defineLines, type LineId } from './voice.ts'

const counting = defineLines('number', {
  n1: 'One', n2: 'Two', n3: 'Three', n4: 'Four', n5: 'Five', n6: 'Six', n7: 'Seven', n8: 'Eight', n9: 'Nine', n10: 'Ten',
})
const inOrder = Object.values(counting)

/** For counting aloud: say(numberLine(3)) says "Three". 1 to 10. */
export function numberLine(n: number): LineId {
  return inOrder[Math.min(10, Math.max(1, Math.round(n))) - 1] ?? counting.n1
}

export const coreLines = defineLines('core', {
  welcome: 'Where shall we go?',
  asleep: 'Playtime is over, and everyone’s gone to bed. Ask a grown-up to wake us up.',
})
