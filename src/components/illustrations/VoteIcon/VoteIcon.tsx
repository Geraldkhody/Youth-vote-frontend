// Step icon: a phone with a USSD-style menu, representing Mobile Money voting.
export function VoteIcon() {
  return (
    <svg viewBox="0 0 48 48" role="img" aria-label="Vote by mobile money icon" xmlns="http://www.w3.org/2000/svg">
      <rect x="14" y="5" width="20" height="38" rx="4" className="fill-primary/15 stroke-primary" strokeWidth="2" />
      <line x1="18" y1="14" x2="30" y2="14" className="stroke-primary" strokeWidth="2" strokeLinecap="round" />
      <line x1="18" y1="20" x2="30" y2="20" className="stroke-primary" strokeWidth="2" strokeLinecap="round" />
      <line x1="18" y1="26" x2="26" y2="26" className="stroke-primary" strokeWidth="2" strokeLinecap="round" />
      <circle cx="24" cy="37" r="2.5" className="fill-primary" />
      <circle cx="35" cy="32" r="9" className="fill-highlight" />
      <path
        d="M31 32l3 3 5-6"
        className="stroke-highlight-foreground"
        strokeWidth="2.4"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
