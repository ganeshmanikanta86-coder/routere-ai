import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Check,
  FileBadge2,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  User,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { AlertBanner, Button, Card, Input } from '@/components/ui';
import { normalizeSupportedLanguage } from '@/configuration/i18n';
import { getDashboardRouteForRole, ROLE_MAP } from '@/constants/roles';
import { useAuth } from '@/hooks';
import { authService } from '@/services';
import type { PublicUserRole } from '@/types';
import {
  resolveValidationIssue,
  validateEmail,
  validatePassword,
  validatePhone,
  validateRequiredField,
  type ValidationIssue,
} from '@/utils/validation';
import { FirebaseStatusNotice } from './FirebaseStatusNotice';
import { RoleSelector } from './RoleSelector';

interface RegisterFormProps {
  initialRole?: PublicUserRole;
}

interface RegisterErrors {
  fullName?: ValidationIssue | null;
  email?: ValidationIssue | null;
  phone?: ValidationIssue | null;
  password?: ValidationIssue | null;
  businessName?: ValidationIssue | null;
  businessLocation?: ValidationIssue | null;
  companyName?: ValidationIssue | null;
  operatingLocations?: ValidationIssue | null;
  businessVerificationInfo?: ValidationIssue | null;
  licenseNumber?: ValidationIssue | null;
}

export function RegisterForm({ initialRole = 'BUSINESS_OWNER' }: RegisterFormProps) {
  const { t, i18n } = useTranslation();
  const { establishSession } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState<PublicUserRole>(initialRole);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  // Business Owner fields
  const [businessName, setBusinessName] = useState('');
  const [businessLocation, setBusinessLocation] = useState('');

  // Transport Provider fields
  const [companyName, setCompanyName] = useState('');
  const [operatingLocations, setOperatingLocations] = useState('');
  const [businessVerificationInfo, setBusinessVerificationInfo] = useState('');

  // Driver fields
  const [licenseNumber, setLicenseNumber] = useState('');
  const [providerAssociation, setProviderAssociation] = useState('');

  const [errors, setErrors] = useState<RegisterErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  const activeRole = ROLE_MAP[role];
  const activeLanguage = normalizeSupportedLanguage(i18n.resolvedLanguage ?? i18n.language);

  const resolveIssue = (issue?: ValidationIssue | null): string | null =>
    resolveValidationIssue(t, issue);

  const handleRoleChange = (nextRole: PublicUserRole) => {
    setRole(nextRole);
    setErrors({});
    setSubmissionError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmissionError(null);

    const nextErrors: RegisterErrors = {
      fullName: validateRequiredField(fullName, 'validation.fields.fullName'),
      email: validateEmail(email),
      phone: validatePhone(phone),
      password: validatePassword(password, true),
    };

    if (role === 'BUSINESS_OWNER') {
      nextErrors.businessName = validateRequiredField(
        businessName,
        'validation.fields.businessName',
      );
      nextErrors.businessLocation = validateRequiredField(
        businessLocation,
        'validation.fields.businessLocation',
      );
    } else if (role === 'TRANSPORT_PROVIDER') {
      nextErrors.companyName = validateRequiredField(companyName, 'validation.fields.companyName');
      nextErrors.operatingLocations = validateRequiredField(
        operatingLocations,
        'validation.fields.operatingLocations',
      );
      nextErrors.businessVerificationInfo = validateRequiredField(
        businessVerificationInfo,
        'validation.fields.businessVerificationInfo',
        4,
      );
    } else if (role === 'DRIVER') {
      nextErrors.licenseNumber = validateRequiredField(
        licenseNumber,
        'validation.fields.licenseNumber',
        5,
      );
    }

    const hasErrors = Object.values(nextErrors).some(Boolean);
    if (hasErrors) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const result = await authService.register({
        role,
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        preferredLanguage: activeLanguage,
        businessName: role === 'BUSINESS_OWNER' ? businessName.trim() : undefined,
        businessLocation: role === 'BUSINESS_OWNER' ? businessLocation.trim() : undefined,
        companyName: role === 'TRANSPORT_PROVIDER' ? companyName.trim() : undefined,
        operatingLocations: role === 'TRANSPORT_PROVIDER' ? operatingLocations.trim() : undefined,
        businessVerificationInfo:
          role === 'TRANSPORT_PROVIDER' ? businessVerificationInfo.trim() : undefined,
        licenseNumber: role === 'DRIVER' ? licenseNumber.trim() : undefined,
        providerAssociation: role === 'DRIVER' ? providerAssociation.trim() : undefined,
      });

      if (!result.ok || !result.data) {
        setSubmissionError(
          result.messageKey ? t(result.messageKey) : result.fallbackMessage,
        );
        return;
      }

      establishSession(result.data);
      navigate(getDashboardRouteForRole(result.data.role), { replace: true });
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
        <RoleSelector value={role} onChange={handleRoleChange} />

        <div className="rounded-lg border border-hairline bg-sand-light p-4 space-y-2.5">
          <p className="font-mono-data text-[11px] font-semibold uppercase tracking-widest text-terracotta-hover">
            {t('auth.register.workspaceScope', { role: t(activeRole.labelKey) })}
          </p>
          <p className="text-xs leading-relaxed text-charcoal-muted">
            {t(activeRole.descriptionKey)}
          </p>
          <ul className="grid gap-1.5 pt-1">
            {activeRole.capabilityKeys.map((capKey) => (
              <li key={capKey} className="flex items-center gap-2 text-xs text-charcoal">
                <Check className="h-3.5 w-3.5 shrink-0 text-forest" aria-hidden="true" />
                <span>{t(capKey)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t('auth.register.fullNameLabel')}
            name="fullName"
            autoComplete="name"
            placeholder={t('auth.register.fullNamePlaceholder')}
            leftIcon={<User className="h-4 w-4" />}
            value={fullName}
            onChange={(event) => {
              setFullName(event.target.value);
              if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: null }));
            }}
            error={resolveIssue(errors.fullName)}
            required
          />

          <Input
            label={t('auth.register.phoneLabel')}
            type="tel"
            name="phone"
            autoComplete="tel"
            placeholder={t('auth.register.phonePlaceholder')}
            leftIcon={<Phone className="h-4 w-4" />}
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value);
              if (errors.phone) setErrors((prev) => ({ ...prev, phone: null }));
            }}
            error={resolveIssue(errors.phone)}
            required
          />
        </div>

        <Input
          label={t('auth.register.emailLabel')}
          type="email"
          name="email"
          autoComplete="email"
          placeholder={t('auth.register.emailPlaceholder')}
          leftIcon={<Mail className="h-4 w-4" />}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (errors.email) setErrors((prev) => ({ ...prev, email: null }));
          }}
          error={resolveIssue(errors.email)}
          required
        />

        {role === 'BUSINESS_OWNER' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={t('auth.register.businessNameLabel')}
              name="businessName"
              placeholder={t('auth.register.businessNamePlaceholder')}
              leftIcon={<Building2 className="h-4 w-4" />}
              value={businessName}
              onChange={(event) => {
                setBusinessName(event.target.value);
                if (errors.businessName) setErrors((prev) => ({ ...prev, businessName: null }));
              }}
              error={resolveIssue(errors.businessName)}
              required
            />
            <Input
              label={t('auth.register.businessLocationLabel')}
              name="businessLocation"
              placeholder={t('auth.register.businessLocationPlaceholder')}
              leftIcon={<MapPin className="h-4 w-4" />}
              value={businessLocation}
              onChange={(event) => {
                setBusinessLocation(event.target.value);
                if (errors.businessLocation) {
                  setErrors((prev) => ({ ...prev, businessLocation: null }));
                }
              }}
              error={resolveIssue(errors.businessLocation)}
              required
            />
          </div>
        )}

        {role === 'TRANSPORT_PROVIDER' && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label={t('auth.register.companyNameLabel')}
                name="companyName"
                placeholder={t('auth.register.companyNamePlaceholder')}
                leftIcon={<Building2 className="h-4 w-4" />}
                value={companyName}
                onChange={(event) => {
                  setCompanyName(event.target.value);
                  if (errors.companyName) setErrors((prev) => ({ ...prev, companyName: null }));
                }}
                error={resolveIssue(errors.companyName)}
                required
              />
              <Input
                label={t('auth.register.operatingLocationsLabel')}
                name="operatingLocations"
                placeholder={t('auth.register.operatingLocationsPlaceholder')}
                leftIcon={<MapPin className="h-4 w-4" />}
                value={operatingLocations}
                onChange={(event) => {
                  setOperatingLocations(event.target.value);
                  if (errors.operatingLocations) {
                    setErrors((prev) => ({ ...prev, operatingLocations: null }));
                  }
                }}
                error={resolveIssue(errors.operatingLocations)}
                required
              />
            </div>
            <Input
              label={t('auth.register.verificationInfoLabel')}
              name="businessVerificationInfo"
              placeholder={t('auth.register.verificationInfoPlaceholder')}
              leftIcon={<BadgeCheck className="h-4 w-4" />}
              value={businessVerificationInfo}
              onChange={(event) => {
                setBusinessVerificationInfo(event.target.value);
                if (errors.businessVerificationInfo) {
                  setErrors((prev) => ({ ...prev, businessVerificationInfo: null }));
                }
              }}
              error={resolveIssue(errors.businessVerificationInfo)}
              required
            />
          </div>
        )}

        {role === 'DRIVER' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={t('auth.register.licenseNumberLabel')}
              name="licenseNumber"
              placeholder={t('auth.register.licenseNumberPlaceholder')}
              leftIcon={<FileBadge2 className="h-4 w-4" />}
              value={licenseNumber}
              onChange={(event) => {
                setLicenseNumber(event.target.value);
                if (errors.licenseNumber) setErrors((prev) => ({ ...prev, licenseNumber: null }));
              }}
              error={resolveIssue(errors.licenseNumber)}
              required
            />
            <Input
              label={t('auth.register.providerAssociationLabel')}
              name="providerAssociation"
              placeholder={t('auth.register.providerAssociationPlaceholder')}
              leftIcon={<Building2 className="h-4 w-4" />}
              value={providerAssociation}
              onChange={(event) => setProviderAssociation(event.target.value)}
            />
          </div>
        )}

        <Input
          label={t('auth.register.passwordLabel')}
          type="password"
          name="password"
          autoComplete="new-password"
          placeholder={t('auth.register.passwordPlaceholder')}
          helperText={t('auth.register.passwordHelper')}
          leftIcon={<Lock className="h-4 w-4" />}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            if (errors.password) setErrors((prev) => ({ ...prev, password: null }));
          }}
          error={resolveIssue(errors.password)}
          required
        />

        <div className="flex items-start gap-2 rounded-md border border-hairline bg-sand-light/70 px-3 py-2.5 text-xs text-charcoal-muted">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest" aria-hidden="true" />
          <span>{t('auth.register.adminPolicyNote')}</span>
        </div>

        {submissionError && (
          <AlertBanner tone="error" title={t('auth.register.errorTitle')}>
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
          {isSubmitting
            ? t('auth.register.submitting')
            : t('auth.register.submit', { role: t(activeRole.labelKey) })}
        </Button>
      </form>
    </Card>
  );
}
