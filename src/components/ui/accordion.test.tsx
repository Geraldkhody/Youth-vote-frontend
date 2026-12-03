import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import * as React from 'react'
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from './accordion'

function ControlledAccordion({ items }: { items: Array<{ id: string; title: string; body: string }> }) {
  const [value, setValue] = React.useState<string[]>([])
  return (
    <Accordion type="multiple" value={value} onValueChange={setValue}>
      {items.map((item) => (
        <AccordionItem key={item.id} value={item.id}>
          <AccordionTrigger>{item.title}</AccordionTrigger>
          <AccordionContent>{item.body}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  )
}

describe('Accordion', () => {
  it('keeps its open items when its children re-render with new data', async () => {
    const user = userEvent.setup()
    const items = [
      { id: 'a', title: 'First', body: 'First body' },
      { id: 'b', title: 'Second', body: 'Second body' },
    ]
    const { rerender } = render(<ControlledAccordion items={items} />)

    await user.click(screen.getByText('First'))
    expect(screen.getByText('First body')).toBeVisible()

    rerender(
      <ControlledAccordion
        items={[
          { id: 'a', title: 'First', body: 'First body, updated' },
          { id: 'b', title: 'Second', body: 'Second body' },
        ]}
      />
    )

    expect(screen.getByText('First body, updated')).toBeVisible()
  })
})
