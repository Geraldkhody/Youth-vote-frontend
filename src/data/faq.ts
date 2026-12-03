export type FaqItem = { question: string; answer: string }

// Shared between the home page's 4-item preview and the full FAQ page, so
// the two never drift apart. `voteFeeDisplay` is always the live fee from
// the API -- never a hard-coded amount.
export function buildFaqItems(voteFeeDisplay: string): FaqItem[] {
  return [
    { question: 'Does it cost anything to nominate someone?', answer: 'No. Nominating someone is completely free.' },
    { question: 'How much does a vote cost?', answer: `Each vote costs ${voteFeeDisplay}, paid through Mobile Money.` },
    {
      question: 'Do I need internet access to vote?',
      answer: 'No. Voting runs through the USSD menu, which works on any phone without internet.',
    },
    {
      question: 'What happens after I submit a nomination?',
      answer: 'The committee reviews every nomination before it is approved and published for voting.',
    },
    {
      question: 'When will results be available?',
      answer: 'Results are published after the voting period closes.',
    },
  ]
}
