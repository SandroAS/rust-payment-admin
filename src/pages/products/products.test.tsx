import { screen, waitFor, within } from '@testing-library/react';
import { db } from '@/test/handlers';
import { renderApp } from '@/test/render';
import { formToProductInput, productFormSchema } from './productSchema';

describe('product form schema', () => {
  it('converts the BRL price to integer cents and normalizes the description', () => {
    const values = productFormSchema.parse({ name: '  Course ', description: '  ', price: '1.234,56', active: true });
    expect(formToProductInput(values)).toEqual({
      name: 'Course',
      description: null,
      price_cents: 123456,
      currency: 'BRL',
      active: true,
    });
  });

  it.each([
    ['', 'Price is required'],
    ['abc', 'Enter a valid amount, e.g. 199,90'],
    ['10,999', 'Enter a valid amount, e.g. 199,90'],
    ['0,00', 'Price must be greater than zero'],
  ])('rejects price %j', (price, message) => {
    const result = productFormSchema.safeParse({ name: 'x', description: '', price, active: true });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.message)).toContain(message);
  });
});

describe('products screens', () => {
  it('lists products with BRL prices and checkout links, filtering by status', async () => {
    const { user } = renderApp('/products');
    const row = (await screen.findByRole('link', { name: 'Rust course' })).closest('tr')!;
    expect(within(row).getByText(/R\$\s199,90/)).toBeInTheDocument();
    expect(within(row).getByRole('link', { name: 'http://checkout.test/checkout/p-1' })).toHaveAttribute(
      'href',
      'http://checkout.test/checkout/p-1',
    );
    expect(screen.getByText('Old ebook')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Status'), 'inactive');
    await waitFor(() => expect(screen.queryByText('Rust course')).not.toBeInTheDocument());
    expect(screen.getByText('Old ebook')).toBeInTheDocument();
    expect(db.log.at(-1)?.path).toBe('/products');
  });

  it('shows validation errors and does not submit an invalid product', async () => {
    const { user } = renderApp('/products/new');
    await user.click(await screen.findByRole('button', { name: 'Create product' }));
    expect(await screen.findByText('Name is required')).toBeInTheDocument();
    expect(screen.getByText('Price is required')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Price (BRL)'), '0');
    await user.click(screen.getByRole('button', { name: 'Create product' }));
    expect(await screen.findByText('Price must be greater than zero')).toBeInTheDocument();
    expect(db.log.some((entry) => entry.method === 'POST')).toBe(false);
  });

  it('creates a product sending the price in cents', async () => {
    const { user } = renderApp('/products/new');
    await user.type(await screen.findByLabelText('Name'), 'Workshop');
    await user.type(screen.getByLabelText('Price (BRL)'), '1.499,90');
    expect(screen.getByText(/Will be charged as R\$\s1\.499,90/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Create product' }));

    await waitFor(() => expect(db.log.find((entry) => entry.method === 'POST')).toBeDefined());
    expect(db.log.find((entry) => entry.method === 'POST')?.body).toEqual({
      name: 'Workshop',
      description: null,
      price_cents: 149990,
      currency: 'BRL',
      active: true,
    });
    expect(await screen.findByText('Edit product')).toBeInTheDocument();
  });

  it('edits a product prefilling the price as BRL', async () => {
    const { user } = renderApp('/products/p-1');
    const price = await screen.findByLabelText('Price (BRL)');
    expect(price).toHaveValue('199,90');
    await user.clear(price);
    await user.type(price, '249,5');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(db.log.find((entry) => entry.method === 'PATCH')).toBeDefined());
    expect(db.log.find((entry) => entry.method === 'PATCH')?.body).toMatchObject({ price_cents: 24950 });
  });

  it('archives a product after confirmation', async () => {
    const { user } = renderApp('/products');
    const row = (await screen.findByRole('link', { name: 'Rust course' })).closest('tr')!;
    await user.click(within(row).getByRole('button', { name: 'Archive' }));
    const dialog = await screen.findByRole('dialog', { name: 'Archive product?' });
    await user.click(within(dialog).getByRole('button', { name: 'Archive' }));

    await waitFor(() => expect(screen.queryByRole('link', { name: 'Rust course' })).not.toBeInTheDocument());
    expect(db.log.some((entry) => entry.method === 'DELETE' && entry.path === '/products/p-1')).toBe(true);
  });
});
