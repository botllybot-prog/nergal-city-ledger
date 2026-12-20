import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Eye, EyeOff, LogIn, Loader2 } from 'lucide-react';

export function LoginForm({ section = 'overview' }: { section?: string }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  return <form className="space-y-5" onSubmit={async e => {
    e.preventDefault(); setBusy(true); setError('');
    const fields = new FormData(e.currentTarget);
    try {
      const { error: err } = await supabase.auth.signInWithPassword({ email: String(fields.get('email')), password: String(fields.get('password')) });
      if (err) { setError('تعذر تسجيل الدخول. تحقق من البريد وكلمة المرور.'); return; }
      setShowPassword(false);
      await navigate({ to: '/$section', params: { section } });
    } catch {
      setError('تعذر الاتصال. حاول تسجيل الدخول مرة أخرى.');
    } finally { setBusy(false); }
  }}>
    <label className="field">البريد الإلكتروني<input name="email" type="email" dir="ltr" required autoComplete="username"/></label>
    <div className="field">
      <label htmlFor="login-password">كلمة المرور</label>
      <div className="relative">
        <input id="login-password" name="password" type={showPassword ? 'text' : 'password'} dir="ltr" required autoComplete="current-password" className="!pr-12"/>
        <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0 h-[39px] w-11 text-muted-foreground" aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'} title={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'} aria-pressed={showPassword} aria-controls="login-password" onClick={() => setShowPassword(previous => !previous)}>
          {showPassword ? <EyeOff/> : <Eye/>}
        </Button>
      </div>
    </div>
    {error && <p role="alert" className="text-destructive text-sm">{error}</p>}
    <Button className="w-full h-11" type="submit" disabled={busy}>{busy ? <Loader2 className="animate-spin"/> : <LogIn/>}تسجيل الدخول</Button>
  </form>;
}
