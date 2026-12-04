import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { AlertCircle, Eye, EyeOff, UserPlus } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { BrandLogo } from '../../components/common/BrandLogo';
import { authApi } from '../../services/api/authApi';
import { useCandidate } from '../../store/useCandidate';

export default function SignUpPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuthSession } = useCandidate();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');

  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const registerMutation = useMutation({
    mutationFn: (payload) => authApi.register(payload),
    onSuccess: (authResponse) => {
      setAuthSession(authResponse);
      navigate(redirectTo, { replace: true });
    },
    onError: (err) => {
      if (Array.isArray(err?.fieldErrors) && err.fieldErrors.length > 0) {
        const mapped = {};
        err.fieldErrors.forEach((fe) => {
          if (fe.field && fe.message) {
            mapped[fe.field] = fe.message;
          }
        });
        setErrors((prev) => ({ ...prev, ...mapped }));
      }
      setServerError(err?.message || 'Registration failed. Please review your details.');
    },
  });

  const validate = () => {
    const next = {};
    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phoneNumber.trim();

    if (trimmedUsername.length < 2 || trimmedUsername.length > 80) {
      next.username = 'User name must be between 2 and 80 characters.';
    }
    if (!trimmedEmail) {
      next.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      next.email = 'Please provide a valid email address.';
    }
    if (!trimmedPhone) {
      next.phoneNumber = 'Phone number is required.';
    } else if (!/^[+]?[0-9\s\-()]{7,20}$/.test(trimmedPhone)) {
      next.phoneNumber = 'Please enter a valid phone number (7–20 digits).';
    }
    if (!password || password.length < 8) {
      next.password = 'Password must be at least 8 characters long.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    registerMutation.mutate({
      username: username.trim(),
      email: email.trim(),
      phoneNumber: phoneNumber.trim(),
      password,
    });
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
            <CardTitle className="text-[22px]">Create your account</CardTitle>
            <CardDescription>
              Register to start mock interviews and keep all your transcripts and reports private.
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
                id="signup-username"
                label="User name"
                type="text"
                autoComplete="name"
                placeholder="Jane Doe"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setErrors((prev) => ({ ...prev, username: undefined }));
                }}
                error={errors.username}
              />

              <Input
                id="signup-email"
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

              <Input
                id="signup-phone"
                label="Phone number"
                type="tel"
                autoComplete="tel"
                placeholder="+91 9876543210"
                value={phoneNumber}
                onChange={(e) => {
                  setPhoneNumber(e.target.value);
                  setErrors((prev) => ({ ...prev, phoneNumber: undefined }));
                }}
                error={errors.phoneNumber}
              />

              <div className="space-y-1.5">
                <label
                  htmlFor="signup-password"
                  className="block text-[14px] font-medium text-[var(--color-text-primary)]"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="signup-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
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
                loading={registerMutation.isPending}
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Sign Up
              </Button>
            </form>

            <p className="mt-5 text-center text-[13px] text-[var(--color-text-secondary)]">
              Already have an account?{' '}
              <Link
                to="/login"
                state={location.state}
                className="font-medium text-[var(--color-primary)] hover:text-[var(--color-primary-hover)]"
              >
                Log in
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
