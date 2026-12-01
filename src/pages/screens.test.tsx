import { screen, waitFor, within } from '@testing-library/react';
import { db } from '@/test/handlers';
import { makeSale } from '@/test/fixtures';
import { renderApp } from '@/test/render';

describe('dashboard', () => {
  it('derives KPIs from the list endpoints', async () => {
    db.sales = [makeSale(), makeSale({ id: 's-2', amount_cents: 10010 })];
    renderApp('/');
    await screen.findByText('Gross sales');
    const kpi = (label: string) => within(screen.getByRole('main')).getByText(label).parentElement!;
    expect(kpi('Sales')).toHaveTextContent(/^Sales2$/);
    expect(kpi('Gross sales')).toHaveTextContent(/R\$\s300,00/);
    expect(kpi('Refunded')).toHaveTextContent(/R\$\s50,00/);
    expect(kpi('Pending refund requests')).toHaveTextContent(/requests1$/);
  });
});

describe('payment intent detail', () => {
  it('cancels a processing intent', async () => {
    const { user } = renderApp('/payment-intents/pi-1');
    await user.click(await screen.findByRole('button', { name: 'Cancel intent' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel intent' }));
    expect(await screen.findByText('Canceled')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancel intent' })).not.toBeInTheDocument();
  });

  it('edits metadata', async () => {
    const { user } = renderApp('/payment-intents/pi-1');
    expect(await screen.findByLabelText('Metadata key 1')).toHaveValue('campaign');
    await user.click(screen.getByRole('button', { name: 'Add field' }));
    await user.type(screen.getByLabelText('Metadata key 2'), 'campaign');
    await user.click(screen.getByRole('button', { name: 'Save metadata' }));
    expect(await screen.findByText('Duplicated key')).toBeInTheDocument();

    await user.clear(screen.getByLabelText('Metadata key 2'));
    await user.type(screen.getByLabelText('Metadata key 2'), 'source');
    await user.type(screen.getByLabelText('Metadata value 2'), 'ads');
    await user.click(screen.getByRole('button', { name: 'Save metadata' }));
    await waitFor(() =>
      expect(db.log.find((entry) => entry.method === 'PATCH')?.body).toEqual({
        metadata: { campaign: 'black-friday', source: 'ads' },
      }),
    );
  });
});

describe('reconciliation', () => {
  it('starts a manual run and opens it', async () => {
    const { user } = renderApp('/reconciliation');
    await user.click(await screen.findByRole('button', { name: 'Run now' }));
    expect(await screen.findByRole('heading', { name: /^Run run-2/ })).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/reconciliation/run-2');
  });
});
