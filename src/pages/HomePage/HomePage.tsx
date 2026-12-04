import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { PageContainer } from '@/components/app/PageContainer/PageContainer'
import { PageBand } from '@/components/app/PageBand/PageBand'
import { SectionHeader } from '@/components/app/SectionHeader/SectionHeader'
import { DialCode } from '@/components/app/DialCode/DialCode'
import { CardAccent } from '@/components/app/CardAccent/CardAccent'
import { NominationsClosedNotice } from '@/components/app/NominationsClosedNotice/NominationsClosedNotice'
import { useCategories } from '../../hooks/useCategories'
import { useVotingStatus } from '../../hooks/useVotingStatus'
import { useNominationStatus } from '../../hooks/useNominationStatus'
import { usePageTitle } from '../../hooks/usePageTitle'
import { VotingBanner } from '../../components/VotingBanner/VotingBanner'
import { HeroIllustration } from '../../components/illustrations/HeroIllustration/HeroIllustration'
import { NominateIcon } from '../../components/illustrations/NominateIcon/NominateIcon'
import { ReviewIcon } from '../../components/illustrations/ReviewIcon/ReviewIcon'
import { VoteIcon } from '../../components/illustrations/VoteIcon/VoteIcon'
import { CelebrateIcon } from '../../components/illustrations/CelebrateIcon/CelebrateIcon'
import { StarIcon } from '../../components/illustrations/StarIcon/StarIcon'
import { UssdIcon } from '../../components/illustrations/UssdIcon/UssdIcon'
import { ResultsIcon } from '../../components/illustrations/ResultsIcon/ResultsIcon'
import { SUPPORT_EMAIL, SUPPORT_PHONE } from '../../config'
import { buildFaqItems } from '../../data/faq'
import { ScoringNote } from '../../components/ScoringNote'

const STEPS = [
  { number: '01', Icon: NominateIcon, title: 'Nominate', text: 'Anyone can nominate a young person, for free, through a short form.' },
  { number: '02', Icon: ReviewIcon, title: 'Review', text: 'The committee checks each nomination before it is published.' },
  { number: '03', Icon: VoteIcon, title: 'Vote', text: 'Everyone votes for approved nominees through the USSD menu.' },
  { number: '04', Icon: CelebrateIcon, title: 'Celebrate', text: 'Winners are announced and celebrated at the awards night.' },
]

const FEATURES = [
  { Icon: NominateIcon, title: 'Nominations are free', text: 'Anyone can submit a nomination at no cost.' },
  { Icon: ReviewIcon, title: 'Every nomination is reviewed', text: 'The committee checks each nomination before it is published.' },
  { Icon: VoteIcon, title: 'Pay by Mobile Money', text: 'Votes are paid through Mobile Money, right from the USSD menu.' },
  { Icon: UssdIcon, title: 'Works without internet', text: 'Voting runs on USSD, so no internet connection is needed.' },
  { Icon: StarIcon, title: 'One code per nominee', text: 'Each approved nominee gets a single unique code for voting.' },
  { Icon: ResultsIcon, title: 'Results after voting closes', text: 'Results are published once the voting period ends.' },
]

const PAYMENT_METHODS = ['MTN MoMo', 'Telecel Cash', 'AT Money']

export function HomePage() {
  usePageTitle('Home')
  const { categories, loading, error } = useCategories()
  const { status, loading: statusLoading, error: statusError } = useVotingStatus()
  const { status: nominationStatus } = useNominationStatus()
  const nominationsClosed = nominationStatus?.state === 'closed'

  // Every "Nominate someone" CTA on this page goes through this one
  // function, so the closed-state handling can't drift between them. Only
  // the first call renders the closed notice -- later calls render nothing,
  // so the page shows exactly one notice even though there are three CTA
  // sites.
  let closedNoticeShown = false
  function renderNominateCta(label: string, className?: string) {
    if (nominationsClosed) {
      if (closedNoticeShown) return null
      closedNoticeShown = true
      return <NominationsClosedNotice />
    }
    return (
      <Button asChild variant="highlight" className={className}>
        <Link to="/nominate">{label}</Link>
      </Button>
    )
  }

  return (
    <>
      {/* Hero -- a deep-green band, so the page doesn't open on white. Text
      uses text-on-deep/text-on-deep-muted; the secondary button switches to
      outline-inverted so it stays visible on the dark background. */}
      <section className="relative overflow-hidden bg-brand-deep py-12 text-on-deep md:py-16">
        <PageContainer className="flex flex-col items-center gap-8 text-center md:flex-row md:text-left">
          <div className="flex max-w-160 flex-col items-center gap-4 md:items-start">
            <h1 className="text-4xl font-semibold tracking-tight text-on-deep md:text-5xl">Holy Spirit Youth Awards</h1>
            <p className="text-lg leading-relaxed text-on-deep-muted">Celebrating young people who serve, lead and inspire in the parish</p>
            <div
              className={cn(
                'flex w-full flex-col items-center gap-3',
                nominationsClosed ? 'md:items-start' : 'md:w-auto md:flex-row md:items-center',
              )}
            >
              {renderNominateCta('Nominate someone', 'w-full md:w-auto')}
              <Button className="w-full md:w-auto" asChild variant="outline-inverted">
                <Link to="/categories">Browse categories</Link>
              </Button>
            </div>
          </div>
          <div className="w-full max-w-105 flex-1">
            <HeroIllustration />
          </div>
        </PageContainer>
      </section>

      {/* SCORING-NOTE: strip */}
      <ScoringNote />

      <PageContainer className="py-8">
        <VotingBanner status={status} loading={statusLoading} error={statusError} />
      </PageContainer>

      {/* Two paths */}
      <section className="bg-background py-12 md:py-20">
        <PageContainer className="grid gap-6 sm:grid-cols-2">
          <Card>
            <CardContent className="flex flex-col gap-3 p-6">
              <span className="text-xs font-bold tracking-wide text-highlight uppercase">Free</span>
              <h2 className="text-2xl font-semibold text-foreground">Nominate someone</h2>
              <p className="leading-relaxed text-muted-foreground">
                Know a young person who serves, leads or inspires in the parish? Put their name forward in a short
                form.
              </p>
              <div>{renderNominateCta('Start a nomination')}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex flex-col gap-3 p-6">
              <span className="text-xs font-bold tracking-wide text-primary uppercase">Paid by Mobile Money</span>
              <h2 className="text-2xl font-semibold text-foreground">Vote for a nominee</h2>
              <p className="leading-relaxed text-muted-foreground">
                Browse approved nominees, then cast your vote through the USSD menu.{' '}
                {statusLoading || !status ? 'Each vote has a fee.' : `Each vote costs ${status.vote_fee_display}.`}
              </p>
              <div>
                <Button asChild variant="secondary">
                  <Link to="/vote">How voting works</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </PageContainer>
      </section>

      {/* How it works */}
      <section className="bg-background py-12 md:py-20">
        <PageContainer className="flex flex-col gap-10">
          <SectionHeader eyebrow="Process" heading="How it works" support="From nomination to the awards night, in four steps." />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ number, Icon, title, text }) => (
              <CardAccent key={title}>
                <div className="flex flex-col items-center gap-3 border border-t-0 border-border bg-card p-6 text-center">
                  <span className="text-sm font-semibold text-muted-foreground">{number}</span>
                  <Icon />
                  <h3 className="text-lg font-semibold text-foreground">{title}</h3>
                  <p className="text-sm text-muted-foreground">{text}</p>
                </div>
              </CardAccent>
            ))}
          </div>
        </PageContainer>
      </section>

      {/* Categories preview */}
      <section className="bg-tint py-12 md:py-20">
        <PageContainer className="flex flex-col gap-10">
          <SectionHeader eyebrow="Awards" heading="Categories" support="Browse the categories open for nomination and voting." />
          {loading && <p className="text-center text-muted-foreground">Loading categories…</p>}
          {!loading && error && (
            <p className="text-center text-muted-foreground">We couldn&apos;t load the categories right now. Please try again shortly.</p>
          )}
          {!loading && !error && categories.length === 0 && (
            <p className="text-center text-muted-foreground">Categories will be published here soon.</p>
          )}
          {!loading && !error && categories.length > 0 && (
            <>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {categories.slice(0, 6).map((category) => (
                  <Link key={category.id} to={`/categories/${category.id}`} className="block">
                    <CardAccent>
                      <Card className="h-full transition-shadow hover:shadow-md">
                        <CardContent className="flex flex-col gap-2 p-6">
                          <h3 className="text-lg font-semibold text-foreground">{category.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {category.description ?? 'See approved nominees in this category.'}
                          </p>
                        </CardContent>
                      </Card>
                    </CardAccent>
                  </Link>
                ))}
              </div>
              <div className="flex justify-center">
                <Button asChild variant="secondary">
                  <Link to="/categories">See all categories</Link>
                </Button>
              </div>
            </>
          )}
        </PageContainer>
      </section>

      {/* Features */}
      <section className="bg-background py-12 md:py-20">
        <PageContainer className="flex flex-col gap-10">
          <SectionHeader eyebrow="Why this works" heading="Built to be simple and fair" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ Icon, title, text }) => (
              <div key={title} className="flex flex-col gap-2">
                <Icon />
                <h3 className="text-base font-semibold text-foreground">{title}</h3>
                <p className="text-sm text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </PageContainer>
      </section>

      {/* Ways to vote */}
      <section className="bg-background py-12 md:py-20">
        <PageContainer className="flex flex-col items-center gap-6">
          <h2 className="text-2xl font-semibold text-foreground md:text-3xl">Pay with</h2>
          <div className="flex flex-wrap justify-center gap-3">
            {PAYMENT_METHODS.map((method) => (
              <span key={method} className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-semibold text-foreground">
                {method}
              </span>
            ))}
          </div>
          <DialCode />
        </PageContainer>
      </section>

      {/* FAQ -- full list, plus a "need help?" block. id="faq" is the
      target for the header/footer FAQ link and the old /faq and /contact
      redirects; scroll-mt-16 matches the sticky header's h-16 so the
      section isn't hidden underneath it when scrolled to. */}
      <section id="faq" className="scroll-mt-16 bg-tint py-12 md:py-20">
        <PageContainer className="flex flex-col gap-10">
          <SectionHeader eyebrow="FAQ" heading="Frequently asked questions" support="Everything you need to know about nominating and voting." />
          <Accordion type="single" collapsible className="max-w-180">
            {buildFaqItems(status?.vote_fee_display ?? 'the live fee shown on the Vote page').map((item) => (
              <AccordionItem key={item.question} value={item.question}>
                <AccordionTrigger>{item.question}</AccordionTrigger>
                <AccordionContent>{item.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>

          {(SUPPORT_PHONE || SUPPORT_EMAIL) && (
            <div className="flex max-w-180 flex-col gap-3 border-t border-border pt-8">
              <h3 className="text-lg font-semibold text-foreground">Need help?</h3>
              <p className="text-sm text-muted-foreground">
                Need help with a nomination or a vote? Reach out below, or ask any committee member at your parish.
              </p>
              <div className="flex flex-col gap-2">
                {SUPPORT_PHONE && (
                  <a href={`tel:${SUPPORT_PHONE}`} className="text-sm font-medium text-primary hover:underline">
                    {SUPPORT_PHONE}
                  </a>
                )}
                {SUPPORT_EMAIL && (
                  <a href={`mailto:${SUPPORT_EMAIL}`} className="text-sm font-medium text-primary hover:underline">
                    {SUPPORT_EMAIL}
                  </a>
                )}
              </div>
            </div>
          )}
        </PageContainer>
      </section>

      {/* Closing band -- reuses PageBand's deep-band treatment without a
      `title`, since this isn't a page header and the page already has
      its own <h1> in the hero above. */}
      <PageBand className="text-center">
        <div className="flex w-full flex-col items-center gap-6">
          <h2 className="max-w-180 text-2xl font-semibold text-on-deep md:text-3xl">
            {!statusLoading && status?.state === 'open'
              ? `Voting is open now — cast your vote for ${status.vote_fee_display} per vote.`
              : nominationsClosed
                ? 'Check back soon for results.'
                : 'Nominations are open now. Check the voting status above for when voting opens.'}
          </h2>
          {renderNominateCta('Nominate someone')}
        </div>
      </PageBand>

      {/* Statistics and testimonials could go here once there's real data to show. */}
    </>
  )
}
