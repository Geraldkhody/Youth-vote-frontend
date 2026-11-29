import { PublicHeader } from '../../components/PublicHeader/PublicHeader'
import { Card } from '../../components/ui/Card/Card'
import styles from './ResultsPage.module.css'

// There is no results/rankings endpoint yet, so this page never shows a
// number, a ranking or a "winner" -- just the honest status.
export function ResultsPage() {
  return (
    <div className={styles.page}>
      <PublicHeader />
      <section className={styles.container}>
        <h1 className={styles.heading}>Results</h1>
        <Card>
          <p className={styles.message}>Results will be published after voting closes.</p>
        </Card>
      </section>
    </div>
  )
}
