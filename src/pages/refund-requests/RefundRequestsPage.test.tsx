import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { API, apiError, db, record } from '@/test/handlers';
import { makeRefundRequest } from '@/test/fixtures';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

const approveCalls = () => db.log.filter((entry) => entry.path.endsWith('/approve'));

async function openRow(reason: string) {
  const cell = await screen.findByText(reason);
  return cell.closest('tr')!;
}

describe('refund requests', () => {
  it('approves a pending request with a fresh Idempotency-Key per click', async () => {
    server.use(
      http.post(
        `${API}/refund-requests/:id/approve`,
        async ({ request }) => {
          await record(request);
          return apiError(502, 'gateway_error', 'gateway timeout');
        },
        { once: true },
      ),
    );
    const { user } = renderApp('/refund-requests');
    const row = await openRow('Changed my mind');
    await user.click(within(row).getByRole('button', { name: 'Approve' }));
    const dialog = await screen.findByRole('dialog', { name: 'Approve refund?' });
    expect(dialog).toHaveTextContent(/R\$\s50,00/);

    // First click fails at the gateway; the error is surfaced and the dialog stays open.
    await user.click(within(dialog).getByRole('button', { name: 'Confirm refund' }));
    expect(await screen.findByText('gateway timeout')).toBeInTheDocument();

    // Second click succeeds and must carry a different key.
    await user.click(within(dialog).getByRole('button', { name: 'Confirm refund' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    const keys = approveCalls().map((entry) => entry.headers.get('Idempotency-Key'));
    expect(keys).toHaveLength(2);
    expect(keys[0]).toMatch(/[0-9a-f-]{36}/);
    expect(keys[1]).toMatch(/[0-9a-f-]{36}/);
    expect(keys[0]).not.toBe(keys[1]);

    expect(await screen.findByText(/Refund of R\$\s50,00 approved/)).toBeInTheDocument();
    expect(await within(await openRow('Changed my mind')).findByText('Approved')).toBeInTheDocument();
  });

  it('requires a reason to reject and sends it to the API', async () => {
    const { user } = renderApp('/refund-requests');
    const row = await openRow('Changed my mind');
    await user.click(within(row).getByRole('button', { name: 'Reject' }));
    const dialog = await screen.findByRole('dialog', { name: 'Reject refund request' });

    await user.click(within(dialog).getByRole('button', { name: 'Reject request' }));
    expect(await within(dialog).findByText('Reason is required')).toBeInTheDocument();
    expect(db.log.some((entry) => entry.path.endsWith('/reject'))).toBe(false);

    await user.type(within(dialog).getByLabelText('Rejection reason'), 'Course already consumed');
    await user.click(within(dialog).getByRole('button', { name: 'Reject request' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(db.log.find((entry) => entry.path === '/refund-requests/rr-1/reject')?.body).toEqual({
      reason: 'Course already consumed',
    });
    expect(await screen.findByText('Rejected: Course already consumed')).toBeInTheDocument();
  });

  it('only offers actions for pending requests', async () => {
    db.refundRequests = [makeRefundRequest({ id: 'rr-9', reason: 'Duplicate', status: 'approved' })];
    renderApp('/refund-requests');
    const row = await openRow('Duplicate');
    expect(within(row).queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
    expect(within(row).queryByRole('button', { name: 'Reject' })).not.toBeInTheDocument();
  });
});
