import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Mail } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { AlertBanner, Button, Card, Input } from '@/components/ui';
import { ROUTES } from '@/configuration/routes';
import { authService } from '@/services';
import {
  resolveValidationIssue,
  validateEmail,
  type ValidationIssue,
} from '@/utils/validation';
import { FirebaseStatusNotice } from './FirebaseStatusNotice';

export function ForgotPasswordForm() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<ValidationIssue | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSuccessMessage(null);
    setErrorMessage(null);

    const validation = validateEmail(email);
    if (validation) {
      setEmailError(validation);
      return;
    }

    setEmailError(null);
    setIsSubmitting(true);

    try {
      const result = await authService.resetPassword(email.trim());
      if (!result.ok) {
        setErrorMessage(result.messageKey ? t(result.messageKey) : result.fallbackMessage);
        return;
      }

      setSuccessMessage(
        result.messageKey ? t(result.messageKey) : result.fallbackMessage,
      );
    } catch {
      setErrorMessage(t('auth.errors.unexpected'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card surface="ivory" padding="lg" className="space-y-6">
      <FirebaseStatusNotice />

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <Input
          label={t('auth.reset.emailLabel')}
          type="email"
          name="email"
          autoComplete="email"
          placeholder={t('auth.reset.emailPlaceholder')}
          leftIcon={<Mail className="h-4 w-4" />}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (emailError) setEmailError(null);
          }}
          error={resolveValidationIssue(t, emailError)}
          required
        />

        {successMessage && (
          <AlertBanner tone="info" title={t('auth.reset.successTitle')}>
            {successMessage}
          </AlertBanner>
        )}

        {errorMessage && (
          <AlertBanner tone="error" title={t('auth.reset.errorTitle')}>
            {errorMessage}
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
          {isSubmitting ? t('auth.reset.submitting') : t('auth.reset.submit')}
        </Button>

        <div className="pt-1 text-center">
          <Link
            to={ROUTES.LOGIN}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:text-terracotta-hover"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {t('auth.reset.backToLogin')}
          </Link>
        </div>
      </form>
    </Card>
  );
}
