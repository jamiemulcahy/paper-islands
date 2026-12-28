const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'] as const

export interface Sum {
  question: string
  answer: number
}

/** Written in words, so it needs a reader. Two-digit answers, so a lucky tap won't do. */
export function makeSum(random: () => number = Math.random): Sum {
  const a = 4 + Math.floor(random() * 6)
  const b = 10 - Math.min(a, 7) + Math.floor(random() * Math.min(a, 7))
  return { question: `What is ${WORDS[a]} plus ${WORDS[b]}?`, answer: a + b }
}
