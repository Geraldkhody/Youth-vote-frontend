import { cn } from '@/lib/utils'

type RankBadgeProps = {
  rank: number
  tied?: boolean
  className?: string
}

const RANK_CLASS: Record<1 | 2 | 3, string> = {
  1: 'bg-rank-gold text-rank-gold-foreground',
  2: 'bg-rank-silver text-rank-silver-foreground',
  3: 'bg-rank-bronze text-rank-bronze-foreground',
}

// A rank number in a circle. Ranks 1–3 get the medal colours; every other
// rank gets a neutral circle. The number is always visible — colour is
// decoration, never the only way to tell ranks apart.
export function RankBadge({ rank, tied = false, className }: RankBadgeProps) {
  const medal = rank === 1 || rank === 2 || rank === 3 ? RANK_CLASS[rank] : 'bg-muted text-muted-foreground'

  return (
    <span className={cn('inline-flex flex-col items-center gap-0.5', className)}>
      <span
        role="img"
        aria-label={`Rank ${rank}`}
        className={cn('flex size-7 items-center justify-center rounded-full text-sm font-semibold tabular-nums', medal)}
      >
        {rank}
      </span>
      {tied && <span className="text-xs text-muted-foreground">tied</span>}
    </span>
  )
}
