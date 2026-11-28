import { useState, type FormEvent } from 'react';
import { ArrowRight, Lock, Mail } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertBanner, Button, Card, Input } from '@/components/ui';
import { ROUTES } from '@/configuration/routes';
import { resolvePostAuthDestination } from '@/constants/roles';
import { useAuth } from '@/hooks';
import { authService } from '@/services';
import {
  resolveValidationIssue,
  validateEmail,
  validatePassword,
  type ValidationIssue,
} from '@/utils/validation';
import { FirebaseStatusNotice } from './FirebaseStatusNotice';

interface LoginErrors {
  email?: ValidationIssue | null;
  password?: ValidationIssue | null;
}

export function LoginForm() {
  const { t } = useTranslation();
  const { establishSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<LoginErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmissionError(null);

    const emailError = validateEmail(email);
    const passwordError = validatePassword(password, false);

    if (emailError || passwordError) {
      setErrors({ email: emailError, password: passwordError });
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const result = await authService.signIn({
        email: email.trim(),
        password,
      });

      if (!result.ok || !result.data) {
        setSubmissionError(
          result.messageKey ? t(result.messageKey) : result.fallbackMessage,
        );
        return;
      }

      establishSession(result.data);

      const { to, openAssistant } = resolvePostAuthDestination(result.data.role, location.state);
      navigate(to, {
        replace: true,
        state: openAssistant ? { openAssistant: true } : undefined,
      });
    } catch {
      setSubmissionError(t('auth.errors.unexpected'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card surface="ivory" padding="lg" className="space-y-6">
      <FirebaseStatusNotice />

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <Input
          label={t('auth.login.emailLabel')}
          type="email"
          name="email"
          autoComplete="email"
          placeholder={t('auth.login.emailPlaceholder')}
          leftIcon={<Mail className="h-4 w-4" />}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (errors.email) setErrors((prev) => ({ ...prev, email: null }));
          }}
          error={resolveValidationIssue(t, errors.email)}
          required
        />

        <div className="space-y-1.5">
          <Input
            label={t('auth.login.passwordLabel')}
            type="password"
            name="password"
            autoComplete="current-password"
            placeholder={t('auth.login.passwordPlaceholder')}
            leftIcon={<Lock className="h-4 w-4" />}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (errors.password) setErrors((prev) => ({ ...prev, password: null }));
            }}
            error={resolveValidationIssue(t, errors.password)}
            required
          />
          <div className="flex justify-end">
            <Link
              to={ROUTES.FORGOT_PASSWORD}
              className="text-xs font-medium text-forest underline decoration-terracotta/60 underline-offset-4 hover:text-terracotta-hover"
            >
              {t('auth.login.forgotPasswordLink')}
            </Link>
          </div>
        </div>

        {submissionError && (
          <AlertBanner tone="error" title={t('auth.login.errorTitle')}>
            {submissionError}
          </AlertBanner>
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          isLoading={isSubmitting}
          rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
        >
          {isSubmitting ? t('auth.login.submitting') : t('auth.login.submit')}
        </Button>
      </form>
    </Card>
  );
}
