import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DataTable, type Column } from './DataTable';

interface Row {
  id: number;
  name: string;
  score: number;
}
const rows: Row[] = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, name: `User ${String(i + 1).padStart(2, '0')}`, score: (i * 7) % 10 }));
const columns: Column<Row>[] = [
  { key: 'name', header: 'Name', sortValue: (r) => r.name },
  { key: 'score', header: 'Score', sortValue: (r) => r.score },
];

const bodyRows = () => within(screen.getAllByRole('rowgroup')[1]).getAllByRole('row');

describe('DataTable', () => {
  it('paginates rows', async () => {
    const user = userEvent.setup();
    render(<DataTable rows={rows} columns={columns} getRowId={(r) => r.id} pageSize={5} />);
    expect(bodyRows()).toHaveLength(5);
    expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Last page' }));
    expect(bodyRows()).toHaveLength(2);
    expect(screen.getByText('Page 3 of 3')).toBeInTheDocument();
  });

  it('sorts ascending then descending and sets aria-sort', async () => {
    const user = userEvent.setup();
    render(<DataTable rows={rows} columns={columns} getRowId={(r) => r.id} pageSize={20} />);
    const nameHeader = screen.getByRole('columnheader', { name: /name/i });

    await user.click(within(nameHeader).getByRole('button'));
    expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');
    expect(bodyRows()[0]).toHaveTextContent('User 01');

    await user.click(within(nameHeader).getByRole('button'));
    expect(nameHeader).toHaveAttribute('aria-sort', 'descending');
    expect(bodyRows()[0]).toHaveTextContent('User 12');
  });

  it('shows empty message', () => {
    render(<DataTable rows={[]} columns={columns} getRowId={(r: Row) => r.id} emptyMessage="Nothing here" />);
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
  });
});
