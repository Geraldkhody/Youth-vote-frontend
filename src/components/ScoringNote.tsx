import { PageContainer } from '@/components/app/PageContainer/PageContainer'
import { PUBLIC_WEIGHT, COMMITTEE_WEIGHT } from '@/lib/scoring'

const SENTENCE = `The winner is decided by public voting (${PUBLIC_WEIGHT}%) and the committee (${COMMITTEE_WEIGHT}%).`

// The coloured bar is decorative; the labels beside it are the real,
// always-visible text, so meaning never depends on colour or bar length.
function ScoringBar() {
  return (
    <div className="flex flex-col gap-1">
      <div
        role="img"
        className="flex h-3 w-full overflow-hidden rounded-full"
        aria-label={`Public voting ${PUBLIC_WEIGHT} percent, committee ${COMMITTEE_WEIGHT} percent`}
      >
        <div className="bg-success" style={{ width: `${PUBLIC_WEIGHT}%` }} />
        <div className="bg-warning" style={{ width: `${COMMITTEE_WEIGHT}%` }} />
      </div>
      <div className="flex text-xs font-semibold" aria-hidden="true">
        <span className="text-success" style={{ width: `${PUBLIC_WEIGHT}%` }}>
          Public voting {PUBLIC_WEIGHT}%
        </span>
        <span className="text-warning" style={{ width: `${COMMITTEE_WEIGHT}%` }}>
          Committee {COMMITTEE_WEIGHT}%
        </span>
      </div>
    </div>
  )
}

// SCORING-NOTE: slim band showing the fixed public/committee split,
// directly below the home page hero. Always shows: no dependency on
// rankings switches or any API call.
export function ScoringNote() {
  return (
    <div className="w-full border-y border-tint-border bg-tint py-4">
      <PageContainer>
        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium text-foreground">{SENTENCE}</p>
          <ScoringBar />
        </div>
      </PageContainer>
    </div>
  )
}
