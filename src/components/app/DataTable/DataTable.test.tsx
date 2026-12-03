import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DataTable, type DataTableColumn } from './DataTable'

type Row = { id: string; name: string; votes: number }

const columns: DataTableColumn<Row>[] = [
  { key: 'name', header: 'Name', cell: (r) => r.name },
  { key: 'votes', header: 'Votes', cell: (r) => String(r.votes), align: 'right' },
]

const rows: Row[] = [
  { id: '1', name: 'Ama', votes: 5 },
  { id: '2', name: 'Kofi', votes: 3 },
]

describe('DataTable', () => {
  it('renders headers, rows and the caption', () => {
    render(<DataTable caption="Nominees" columns={columns} rows={rows} getRowId={(r) => r.id} />)
    expect(screen.getByText('Nominees')).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeInTheDocument()
    expect(screen.getByText('Ama')).toBeInTheDocument()
    expect(screen.getByText('Kofi')).toBeInTheDocument()
  })

  it('sets data-label on each cell for the mobile stacked view', () => {
    render(<DataTable caption="Nominees" columns={columns} rows={rows} getRowId={(r) => r.id} />)
    const cell = screen.getByText('Ama')
    expect(cell).toHaveAttribute('data-label', 'Name')
  })

  it('shows skeleton rows while loading', () => {
    const { container } = render(
      <DataTable caption="Nominees" columns={columns} rows={[]} getRowId={(r) => r.id} loading />
    )
    expect(container.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(0)
    expect(screen.queryByText('Ama')).not.toBeInTheDocument()
  })

  it('shows the empty slot when there are no rows', () => {
    render(
      <DataTable caption="Nominees" columns={columns} rows={[]} getRowId={(r) => r.id} empty={<span>No nominees yet</span>} />
    )
    expect(screen.getByText('No nominees yet')).toBeInTheDocument()
  })
})
