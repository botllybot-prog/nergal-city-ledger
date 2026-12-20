import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LoginForm } from '@/features/erp/login';

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: { signInWithPassword: vi.fn() } } }));
afterEach(cleanup);

describe('Password visibility', () => {
  it('starts hidden and reveals then hides the same entered value without submitting', () => {
    render(<LoginForm/>);
    const input = screen.getByLabelText('كلمة المرور');
    fireEvent.change(input, { target: { value: 'sample-not-a-credential' } });
    expect(input).toHaveAttribute('type', 'password');
    const reveal = screen.getByRole('button', { name: 'إظهار كلمة المرور' });
    expect(reveal).toHaveAttribute('type', 'button');
    fireEvent.click(reveal);
    expect(input).toHaveAttribute('type', 'text');
    expect(input).toHaveValue('sample-not-a-credential');
    fireEvent.click(screen.getByRole('button', { name: 'إخفاء كلمة المرور' }));
    expect(input).toHaveAttribute('type', 'password');
    expect(input).toHaveValue('sample-not-a-credential');
  });
});