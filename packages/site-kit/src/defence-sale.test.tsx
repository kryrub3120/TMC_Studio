import { renderToString } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { CheckoutButton } from './components/Checkout';

vi.mock('./auth', () => ({ useSiteAuth: () => ({ session: null }), loginPath: () => '/login/' }));

it('keeps the Defensopedia button closed while the switch is off, and the others open', () => {
  const button = (product: 'defence_premium' | 'pass') =>
    renderToString(<CheckoutButton language="pl" product={product} cycle="monthly" className="x" />);
  expect(button('defence_premium')).toContain('disabled');
  expect(button('defence_premium')).toContain('Wkrótce');
  expect(button('pass')).toContain('href="/login/"');
});
