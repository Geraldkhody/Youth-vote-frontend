import * as React from 'react'
import { Loader2Icon, StarIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Switch } from '@/components/ui/switch'
import { NativeSelect } from '@/components/ui/native-select'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { Separator } from '@/components/ui/separator'
import {
  Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter,
} from '@/components/ui/card'
import {
  Accordion, AccordionItem, AccordionTrigger, AccordionContent,
} from '@/components/ui/accordion'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Toaster } from '@/components/ui/sonner'

import { StatusBadge, type Status } from '@/components/app/StatusBadge/StatusBadge'
import { FormField } from '@/components/app/FormField/FormField'
import { ConfirmDialog } from '@/components/app/ConfirmDialog/ConfirmDialog'
import { DataTable, type DataTableColumn } from '@/components/app/DataTable/DataTable'
import { EmptyState } from '@/components/app/EmptyState/EmptyState'
import { ErrorState } from '@/components/app/ErrorState/ErrorState'
import { LoadingSkeleton } from '@/components/app/LoadingSkeleton/LoadingSkeleton'
import { PageHeader } from '@/components/app/PageHeader/PageHeader'
import { SectionHeader } from '@/components/app/SectionHeader/SectionHeader'
import { StatCard } from '@/components/app/StatCard/StatCard'
import { CopyButton } from '@/components/app/CopyButton/CopyButton'
import { RankBadge } from '@/components/app/RankBadge/RankBadge'
import { NomineeAvatar } from '@/components/app/NomineeAvatar/NomineeAvatar'
import { CodePill } from '@/components/app/CodePill/CodePill'
import { ProportionBar } from '@/components/app/ProportionBar/ProportionBar'
import { GmtTime } from '@/components/app/GmtTime/GmtTime'
import { notify } from '@/components/app/notify/notify'

// Dev-only reference for the Fresh Green Tailwind/shadcn theme: every
// primitive and app component, in its default, focus, disabled, loading,
// error and empty states, light and dark (the system handles light/dark).
// Only reachable at /dev/style-guide, and only wired up in development
// (see App.tsx) — never shipped in the production build.

// Tailwind only generates CSS for class names it can see literally in the
// source, so these must be written out in full — a template-built
// `bg-${token}` string would silently produce no CSS.
const SWATCHES: Array<{ token: string; className: string }> = [
  { token: 'background', className: 'bg-background' },
  { token: 'foreground', className: 'bg-foreground' },
  { token: 'card', className: 'bg-card' },
  { token: 'primary', className: 'bg-primary' },
  { token: 'secondary', className: 'bg-secondary' },
  { token: 'muted', className: 'bg-muted' },
  { token: 'accent', className: 'bg-accent' },
  { token: 'highlight', className: 'bg-highlight' },
  { token: 'success', className: 'bg-success' },
  { token: 'warning', className: 'bg-warning' },
  { token: 'info', className: 'bg-info' },
  { token: 'destructive', className: 'bg-destructive' },
  { token: 'border', className: 'bg-border' },
  { token: 'rank-gold', className: 'bg-rank-gold' },
  { token: 'rank-silver', className: 'bg-rank-silver' },
  { token: 'rank-bronze', className: 'bg-rank-bronze' },
]

const BUTTON_VARIANTS = ['default', 'outline', 'secondary', 'ghost', 'destructive', 'highlight', 'link'] as const
const BUTTON_SIZES = ['sm', 'default', 'lg'] as const
const BADGE_VARIANTS = ['default', 'secondary', 'outline', 'success', 'warning', 'info', 'destructive'] as const
const ALL_STATUSES: Status[] = [
  'pending', 'approved', 'rejected', 'active', 'inactive', 'paid', 'unpaid',
  'refunded', 'success', 'failed', 'cancelled', 'open', 'closed', 'paused', 'tied',
]

type Nominee = { id: string; name: string; code: string; votes: number }
const NOMINEE_ROWS: Nominee[] = [
  { id: '1', name: 'Ama Owusu', code: 'B47', votes: 128 },
  { id: '2', name: 'Kofi Boateng', code: 'B12', votes: 96 },
]
const NOMINEE_COLUMNS: DataTableColumn<Nominee>[] = [
  { key: 'name', header: 'Name', cell: (r) => r.name },
  { key: 'code', header: 'Code', cell: (r) => <CodePill code={r.code} /> },
  { key: 'votes', header: 'Votes', cell: (r) => String(r.votes), align: 'right' },
]

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold">{title}</h2>
      <div className="space-y-4">{children}</div>
    </section>
  )
}

export function StyleGuidePage() {
  const [confirmOpen, setConfirmOpen] = React.useState(false)
  const [confirmErrorOpen, setConfirmErrorOpen] = React.useState(false)
  const [accordionValue, setAccordionValue] = React.useState<string[]>(['faq-1'])

  return (
    <main className="mx-auto max-w-4xl space-y-12 bg-background p-8 text-foreground">
      <Toaster />
      <header>
        <h1 className="text-3xl font-semibold">Fresh Green style guide</h1>
        <p className="mt-1 text-muted-foreground">
          Dev-only reference. Not part of the production build.
        </p>
      </header>

      <Section title="Colour tokens">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {SWATCHES.map(({ token, className }) => (
            <div key={token} className="overflow-hidden rounded-lg border border-border">
              <div className={`h-16 ${className}`} />
              <p className="px-3 py-2 text-sm">
                {token}
                <span className="block text-xs text-muted-foreground">--color-{token}</span>
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Type scale">
        <div className="space-y-2">
          <p className="text-4xl">text-4xl — The quick brown fox</p>
          <p className="text-2xl">text-2xl — The quick brown fox</p>
          <p className="text-xl">text-xl — The quick brown fox</p>
          <p className="text-base">text-base — The quick brown fox</p>
          <p className="text-sm text-muted-foreground">text-sm — The quick brown fox</p>
          <p className="text-xs text-muted-foreground">text-xs — The quick brown fox</p>
        </div>
      </Section>

      <Section title="Button variants &amp; states">
        {BUTTON_SIZES.map((size) => (
          <div key={size} className="flex flex-wrap items-center gap-3">
            <span className="w-16 text-sm text-muted-foreground">{size}</span>
            {BUTTON_VARIANTS.map((variant) => (
              <Button key={variant} variant={variant} size={size}>
                {variant}
              </Button>
            ))}
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-3">
          <span className="w-16 text-sm text-muted-foreground">icon</span>
          <Button size="icon" aria-label="Favourite">
            <StarIcon />
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="w-16 text-sm text-muted-foreground">disabled</span>
          <Button disabled>Disabled</Button>
          <Button variant="outline" disabled>
            Disabled
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="w-16 text-sm text-muted-foreground">loading</span>
          <Button disabled>
            <Loader2Icon className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
            Saving…
          </Button>
        </div>
        <div>
          <p className="mb-2 text-sm text-muted-foreground">Focus ring — tab to the button below.</p>
          <Button>Focus me</Button>
        </div>
      </Section>

      <Section title="Badge variants">
        <div className="flex flex-wrap gap-2">
          {BADGE_VARIANTS.map((variant) => (
            <Badge key={variant} variant={variant}>
              {variant}
            </Badge>
          ))}
        </div>
      </Section>

      <Section title="StatusBadge (every known status, plus one unknown)">
        <div className="flex flex-wrap gap-2">
          {ALL_STATUSES.map((status) => (
            <StatusBadge key={status} status={status} />
          ))}
          <StatusBadge status="some-unmapped-status" />
        </div>
      </Section>

      <Section title="Form controls">
        <div className="grid max-w-sm gap-4">
          <FormField id="sg-name" label="Name" hint="As it appears on the ballot">
            <Input placeholder="Full name" />
          </FormField>
          <FormField id="sg-name-error" label="Name" error="Name is required">
            <Input />
          </FormField>
          <FormField id="sg-name-disabled" label="Name">
            <Input disabled value="Locked" />
          </FormField>
          <FormField id="sg-notes" label="Notes">
            <Textarea placeholder="Optional notes" />
          </FormField>
          <FormField id="sg-category" label="Category">
            <NativeSelect defaultValue="">
              <option value="" disabled>
                Choose a category
              </option>
              <option value="a">Best Youth Leader</option>
              <option value="b">Best Choir Member</option>
            </NativeSelect>
          </FormField>
          <div className="flex items-center gap-2">
            <Checkbox id="sg-checkbox" />
            <label htmlFor="sg-checkbox" className="text-sm">
              I confirm this nomination is accurate
            </label>
          </div>
          <div className="flex items-center gap-2">
            <Switch id="sg-switch" />
            <label htmlFor="sg-switch" className="text-sm">
              Show vote counts publicly
            </label>
          </div>
        </div>
      </Section>

      <Section title="Alert">
        <Alert>
          <AlertTitle>Heads up</AlertTitle>
          <AlertDescription>Voting opens on Friday at 6pm GMT.</AlertDescription>
        </Alert>
        <Alert variant="destructive">
          <AlertTitle>Something went wrong</AlertTitle>
          <AlertDescription>Could not save the category. Try again.</AlertDescription>
        </Alert>
      </Section>

      <Section title="Card">
        <Card className="max-w-sm">
          <CardHeader>
            <CardTitle>Card title</CardTitle>
            <CardDescription>Supporting description text.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Sample card body text, to check spacing, radius and contrast against the card background.
            </p>
          </CardContent>
          <CardFooter>
            <Button size="sm">Action</Button>
          </CardFooter>
        </Card>
      </Section>

      <Section title="Accordion (controlled)">
        <Accordion type="multiple" value={accordionValue} onValueChange={setAccordionValue} className="max-w-sm">
          <AccordionItem value="faq-1">
            <AccordionTrigger>Is nomination free?</AccordionTrigger>
            <AccordionContent>Yes — nominating someone costs nothing.</AccordionContent>
          </AccordionItem>
          <AccordionItem value="faq-2">
            <AccordionTrigger>How much does a vote cost?</AccordionTrigger>
            <AccordionContent>The admin-set fee, shown before you pay.</AccordionContent>
          </AccordionItem>
        </Accordion>
      </Section>

      <Section title="Dialog &amp; Sheet">
        <div className="flex flex-wrap gap-3">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">Open dialog</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Nominee details</DialogTitle>
                <DialogDescription>A plain informational dialog, not a confirmation.</DialogDescription>
              </DialogHeader>
            </DialogContent>
          </Dialog>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline">Open sheet</Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Filters</SheetTitle>
              </SheetHeader>
            </SheetContent>
          </Sheet>
        </div>
      </Section>

      <Section title="ConfirmDialog">
        <div className="flex flex-wrap gap-3">
          <Button variant="destructive" onClick={() => setConfirmOpen(true)}>
            Reject nomination
          </Button>
          <ConfirmDialog
            open={confirmOpen}
            onOpenChange={setConfirmOpen}
            title="Reject this nomination?"
            description="The nominator will not be notified."
            variant="destructive"
            confirmLabel="Reject"
            reasonLabel="Reason"
            onConfirm={async () => {
              await new Promise((r) => setTimeout(r, 600))
            }}
          />

          <Button variant="outline" onClick={() => setConfirmErrorOpen(true)}>
            Confirm dialog (always fails)
          </Button>
          <ConfirmDialog
            open={confirmErrorOpen}
            onOpenChange={setConfirmErrorOpen}
            title="Approve nomination"
            confirmLabel="Approve"
            onConfirm={async () => {
              await new Promise((r) => setTimeout(r, 300))
              throw new Error('Nominee already approved')
            }}
          />
        </div>
      </Section>

      <Section title="DataTable (default, loading, empty)">
        <DataTable caption="Nominees" columns={NOMINEE_COLUMNS} rows={NOMINEE_ROWS} getRowId={(r) => r.id} />
        <DataTable caption="Nominees (loading)" columns={NOMINEE_COLUMNS} rows={[]} getRowId={(r) => r.id} loading />
        <DataTable
          caption="Nominees (empty)"
          columns={NOMINEE_COLUMNS}
          rows={[]}
          getRowId={(r) => r.id}
          empty={<EmptyState message="No nominees in this category yet." />}
        />
      </Section>

      <Section title="EmptyState &amp; ErrorState">
        <EmptyState message="Nothing here yet." />
        <ErrorState message="Could not load nominees." onRetry={() => {}} />
      </Section>

      <Section title="LoadingSkeleton presets">
        <div className="grid gap-4 sm:grid-cols-3">
          <LoadingSkeleton preset="card" />
          <LoadingSkeleton preset="list" />
          <LoadingSkeleton preset="table" />
        </div>
      </Section>

      <Section title="PageHeader (admin) &amp; SectionHeader (public)">
        <PageHeader title="Nominees" description="Review and manage nominees." actions={<Button size="sm">Add nominee</Button>} />
        <Separator />
        <SectionHeader eyebrow="How it works" heading="Nominate in three steps" support="Free, and takes under a minute." level={3} />
      </Section>

      <Section title="StatCard">
        <div className="grid max-w-md grid-cols-2 gap-4">
          <StatCard label="Total votes" value="1,240" />
          <StatCard label="Total raised" value="GH₵1,240.50" caption="This month" />
        </div>
      </Section>

      <Section title="CopyButton, RankBadge, NomineeAvatar, CodePill">
        <div className="flex flex-wrap items-center gap-4">
          <CopyButton text="B47" />
          <RankBadge rank={1} />
          <RankBadge rank={2} />
          <RankBadge rank={3} />
          <RankBadge rank={7} tied />
          <NomineeAvatar name="Ama Owusu" />
          <NomineeAvatar name="Kofi Boateng" />
          <CodePill code="B47" />
        </div>
      </Section>

      <Section title="ProportionBar (decorative fill — any text goes beside it)">
        <div className="max-w-sm space-y-2">
          <ProportionBar value={0.9} />
          <ProportionBar value={0.4} />
          <ProportionBar value={0.05} />
        </div>
      </Section>

      <Section title="GmtTime">
        <GmtTime iso="2026-03-05T14:30:00Z" />
      </Section>

      <Section title="Toasts">
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => notify.success('Nominee approved')}>
            Trigger success toast
          </Button>
          <Button variant="outline" onClick={() => notify.error('Could not save changes')}>
            Trigger error toast
          </Button>
        </div>
      </Section>
    </main>
  )
}
