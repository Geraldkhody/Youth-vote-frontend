import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { PageContainer } from '@/components/app/PageContainer/PageContainer'
import { useVotingStatus } from '../../hooks/useVotingStatus'
import { usePageTitle } from '../../hooks/usePageTitle'
import { buildFaqItems } from '../../data/faq'

export function FaqPage() {
  usePageTitle('FAQ')
  const { status } = useVotingStatus()
  const items = buildFaqItems(status?.vote_fee_display ?? 'the live fee shown on the Vote page')

  return (
    <PageContainer className="py-12 md:py-20">
      <h1 className="mb-8 text-4xl font-semibold tracking-tight text-foreground md:text-5xl">
        Frequently asked questions
      </h1>
      <Accordion type="single" collapsible className="max-w-[720px]">
        {items.map((item) => (
          <AccordionItem key={item.question} value={item.question}>
            <AccordionTrigger headingLevel={2}>{item.question}</AccordionTrigger>
            <AccordionContent>{item.answer}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </PageContainer>
  )
}
