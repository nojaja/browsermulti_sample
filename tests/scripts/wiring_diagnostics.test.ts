import { expect, it } from 'vitest';
import { checkWiring } from '../helpers/app/checkWiring';

it('配線の失敗には対象と条件を示し、ソース全文を含めない', () => {
  const text = '巨大な本文'.repeat(2000);
  let message = '';
  try {
    checkWiring(text, /needed/, true, 'demo.ts');
  } catch (error) {
    message = String(error);
  }
  expect(message).toContain('demo.ts');
  expect(message).toContain('needed');
  expect(message.length).toBeLessThan(500);
});
