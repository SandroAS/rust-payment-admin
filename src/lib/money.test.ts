import { centsToInput, formatMoney, parseBrlToCents } from './money';

// Intl separates "R$" and the amount with a non-breaking space.
const nbsp = (value: string) => value.replace(/\u00a0/g, ' ');

describe('formatMoney', () => {
  it.each([
    [19990, 'R$ 199,90'],
    [0, 'R$ 0,00'],
    [5, 'R$ 0,05'],
    [123456789, 'R$ 1.234.567,89'],
    [-1500, '-R$ 15,00'],
  ])('formats %i cents as %s', (cents, expected) => {
    expect(nbsp(formatMoney(cents))).toBe(expected);
  });
});

describe('centsToInput', () => {
  it.each([
    [19990, '199,90'],
    [5, '0,05'],
    [100, '1,00'],
    [123456, '1234,56'],
  ])('%i -> %s', (cents, expected) => {
    expect(centsToInput(cents)).toBe(expected);
  });

  it('round-trips through parseBrlToCents', () => {
    for (const cents of [1, 99, 100, 19990, 999999]) {
      expect(parseBrlToCents(centsToInput(cents))).toBe(cents);
    }
  });
});

describe('parseBrlToCents', () => {
  it.each([
    ['199,90', 19990],
    ['199.90', 19990],
    ['199,9', 19990],
    ['199', 19900],
    ['1.234,56', 123456],
    ['1.234', 123400],
    ['1.234.567,89', 123456789],
    ['R$ 1.234,56', 123456],
    ['R$\u00a010,00', 1000],
    [' 0,01 ', 1],
    [',50', 50],
    // classic float trap: 0.1 + 0.2 style rounding must not leak into cents
    ['0,29', 29],
    ['1,15', 115],
  ])('parses %j as %i cents', (input, expected) => {
    expect(parseBrlToCents(input)).toBe(expected);
  });

  it.each(['', 'abc', '1,234', '10,999', '1,2,3', '-5,00', '12a', '1.23.4', '1.2345,00'])('rejects %j', (input) => {
    expect(parseBrlToCents(input)).toBeNull();
  });
});
