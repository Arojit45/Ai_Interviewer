import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { AlertCircle, Eye, EyeOff, LogIn } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { BrandLogo } from '../../components/common/BrandLogo';
import { authApi } from '../../services/api/authApi';
import { useCandidate } from '../../store/useCandidate';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuthSession } = useCandidate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');

  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const loginMutation = useMutation({
    mutationFn: (payload) => authApi.login(payload),
    onSuccess: (authResponse) => {
      setAuthSession(authResponse);
      navigate(redirectTo, { replace: true });
    },
    onError: (err) => {
      setServerError(err?.message || 'Unable to log in. Please check your credentials.');
    },
  });

  const validate = () => {
    const next = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      next.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      next.email = 'Please enter a valid email address.';
    }
    if (!password) {
      next.password = 'Password is required.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;
    loginMutation.mutate({ email: email.trim(), password });
  };

  return (
    <div className="min-h-screen ambient-lavender-bg flex flex-col justify-center py-10 px-4 sm:px-6">
      <div className="sm:mx-auto sm:w-full sm:max-w-md space-y-6">
        <div className="flex justify-center">
          <Link to="/" aria-label="AI Mock Interview Home">
            <BrandLogo />
          </Link>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-[22px]">Log in to your account</CardTitle>
            <CardDescription>
              Enter your registered email and password to access your interview dashboard.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {serverError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[var(--color-danger-light)] border border-[var(--color-danger)]/30 text-[13px] text-[var(--color-danger)]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{serverError}</span>
                </div>
              )}

              <Input
                id="login-email"
                label="Email address"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErrors((prev) => ({ ...prev, email: undefined }));
                }}
                error={errors.email}
              />

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-[14px] font-medium text-[var(--color-text-primary)]"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setErrors((prev) => ({ ...prev, password: undefined }));
                    }}
                    aria-invalid={Boolean(errors.password)}
                    className={`w-full h-10 pl-3.5 pr-10 rounded-lg bg-[var(--color-surface)] text-[14px] text-[var(--color-text-primary)] border transition-colors duration-150 placeholder:text-[var(--color-text-muted)] ${
                      errors.password
                        ? 'border-[var(--color-danger)]'
                        : 'border-[var(--color-border-strong)] focus:border-[var(--color-primary)]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-[12px] text-[var(--color-danger)]" role="alert">
                    {errors.password}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full"
                loading={loginMutation.isPending}
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Log In
              </Button>
            </form>

            <p className="mt-5 text-center text-[13px] text-[var(--color-text-secondary)]">
              Don&apos;t have an account?{' '}
              <Link
                to="/signup"
                state={location.state}
                className="font-medium text-[var(--color-primary)] hover:text-[var(--color-primary-hover)]"
              >
                Sign up
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
