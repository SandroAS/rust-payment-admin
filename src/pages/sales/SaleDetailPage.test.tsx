import { screen, waitFor } from '@testing-library/react';
import { db } from '@/test/handlers';
import { makeSale } from '@/test/fixtures';
import { renderApp } from '@/test/render';

const created = () => db.log.find((entry) => entry.method === 'POST' && entry.path === '/refund-requests');

describe('sale detail: merchant refund request', () => {
  beforeEach(() => {
    db.sales = [makeSale({ amount_cents: 10000, refunded_cents: 4000, status: 'partially_refunded' })];
  });

  it('rejects amounts above the refundable remainder', async () => {
    const { user } = renderApp('/sales/s-1');
    await user.type(await screen.findByLabelText('Amount (BRL)'), '60,01');
    await user.type(screen.getByLabelText('Reason'), 'Partial');
    await user.click(screen.getByRole('button', { name: 'Request refund' }));
    expect(await screen.findByText(/cannot exceed the refundable R\$\s60,00/)).toBeInTheDocument();
    expect(created()).toBeUndefined();
  });

  it('sends a partial amount in cents', async () => {
    const { user } = renderApp('/sales/s-1');
    await user.type(await screen.findByLabelText('Amount (BRL)'), '25,50');
    await user.type(screen.getByLabelText('Reason'), 'Partial');
    await user.click(screen.getByRole('button', { name: 'Request refund' }));
    await waitFor(() => expect(created()?.body).toEqual({ sale_id: 's-1', amount_cents: 2550, reason: 'Partial' }));
  });

  it('omits amount_cents for a full refund of the remainder', async () => {
    const { user } = renderApp('/sales/s-1');
    await user.type(await screen.findByLabelText('Reason'), 'Full');
    await user.click(screen.getByRole('button', { name: 'Request refund' }));
    await waitFor(() => expect(created()?.body).toEqual({ sale_id: 's-1', reason: 'Full' }));
    expect(await screen.findByText(/Refund request for R\$\s60,00 created/)).toBeInTheDocument();
  });
});
