import { useActionState } from 'react';
import { Navigate, useLocation, useNavigate, type Location } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/FormFields';

/** Demonstrates React 19 form Actions + useActionState (pending + error state without manual useState). */
export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: Location } | null)?.from?.pathname ?? '/';

  const [error, formAction, isPending] = useActionState<string | null, FormData>(async (_prev, formData) => {
    try {
      await login(String(formData.get('email') ?? ''), String(formData.get('password') ?? ''));
      navigate(from, { replace: true });
      return null;
    } catch (e) {
      return (e as Error).message;
    }
  }, null);

  if (user) return <Navigate to={from} replace />;

  return (
    <div className="login-page">
      <form action={formAction} className="card login-card" aria-describedby={error ? 'login-error' : undefined}>
        <h1>⚛️ React Senior Interview Prep</h1>
        <p className="muted">
          Mock Keycloak/OIDC-style login. Any email + 4+ character password works. A fake JWT is issued with a 30-min expiry
          and auto-logout.
        </p>
        <TextField label="Email" name="email" type="email" defaultValue="sristi@example.com" autoComplete="username" required />
        <TextField label="Password" name="password" type="password" defaultValue="react19" autoComplete="current-password" required />
        {error && (
          <p id="login-error" role="alert" className="field-error">
            {error}
          </p>
        )}
        <Button type="submit" loading={isPending}>
          {isPending ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </div>
  );
}
