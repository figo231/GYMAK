import { beforeEach, afterEach, it, expect, vi } from 'vitest';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

const m = vi.hoisted(() => ({ signup: vi.fn(), navigate: vi.fn(), state: { from: '/food' } }));
vi.mock('../src/lib/reviewBuild', () => ({ REVIEW_BACKEND_GATED: false }));
vi.mock('../src/hooks/useAuth', () => ({ useAuth: () => ({ signUp: m.signup, resendConfirmation: vi.fn(), isConfigured: true }) }));
vi.mock('../src/hooks/useI18n', () => ({ useI18n: () => ({ lang: 'ar' }) }));
vi.mock('react-router-dom', () => ({
  useNavigate: () => m.navigate,
  useLocation: () => ({ pathname: '/auth/register', search: '', hash: '', state: m.state }),
  Link: ({ children }) => createElement('span', null, children),
}));
vi.mock('../src/components/IdentityFields', () => ({
  default: ({ onChange }) => createElement('button', { type: 'button', id: 'fixture', onClick: () => onChange({ name: 'Fixture Person', gender: 'male', username: 'fixture', age: '25' }) }, 'fixture'),
}));
import Register from '../src/pages/Auth/Register';

let el, root;
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  m.signup.mockReset();
  m.navigate.mockReset();
  m.state = { from: '/food' };
  el = document.createElement('div');
  document.body.append(el);
  root = createRoot(el);
});
afterEach(() => { act(() => root.unmount()); el.remove(); });

async function prepare() {
  await act(async () => root.render(createElement(Register)));
  await act(async () => el.querySelector('#fixture').click());
  const inputs = [...el.querySelectorAll('input')];
  await act(async () => {
    for (const input of inputs) {
      const value = input.type === 'email' ? 'fixture@example.test' : input.type === 'password' ? 'Fixture12345' : null;
      if (value) {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
  });
  await act(async () => el.querySelector('input[type=checkbox]').click());
}
const submit = () => act(async () => el.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));

it('signup that returns a live session goes straight back to the page that asked for an account', async () => {
  m.signup.mockResolvedValue({ data: { user: { id: 'u1' }, session: { user: { id: 'u1' } } } });
  await prepare();
  await submit();
  expect(m.navigate).toHaveBeenCalledWith('/food', { replace: true });
  expect(el.textContent).not.toContain('تحقق من إيميلك');
});

it('signup without a session still shows the confirmation screen', async () => {
  m.signup.mockResolvedValue({ data: { user: { id: 'u1' }, session: null } });
  await prepare();
  await submit();
  expect(m.navigate).not.toHaveBeenCalled();
  expect(el.textContent).toContain('تحقق من إيميلك');
});

it('a duplicate signup is not treated as a session', async () => {
  m.signup.mockResolvedValue({ data: { user: { id: 'u1', identities: [] }, session: { user: { id: 'u1' } } }, duplicate: true });
  await prepare();
  await submit();
  expect(m.navigate).not.toHaveBeenCalled();
  expect(el.textContent).toContain('الإيميل ده مسجل قبل كده');
});
