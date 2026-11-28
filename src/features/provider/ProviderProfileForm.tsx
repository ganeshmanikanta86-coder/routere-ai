import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertBanner,
  Button,
  Card,
  Input,
  StatusBadge,
  Textarea,
} from '@/components/ui';
import { CARGO_CATEGORIES } from '@/constants/marketplace';
import { providerService } from '@/services';
import type { CargoCategory, ProviderProfile, UserProfile } from '@/types';
import { cn } from '@/utils/cn';

interface ProviderProfileFormProps {
  userProfile: UserProfile;
  providerProfile: ProviderProfile | null;
  onSaved: (profile: ProviderProfile, message: string) => void;
}

export function ProviderProfileForm({
  userProfile,
  providerProfile,
  onSaved,
}: ProviderProfileFormProps) {
  const { t } = useTranslation();

  const [companyName, setCompanyName] = useState(
    providerProfile?.companyName ?? userProfile.providerDetails?.companyName ?? '',
  );
  const [ownerName, setOwnerName] = useState(
    providerProfile?.ownerName ?? userProfile.fullName,
  );
  const [phone, setPhone] = useState(providerProfile?.phone ?? userProfile.phone);
  const [email, setEmail] = useState(providerProfile?.email ?? userProfile.email);
  const [businessAddress, setBusinessAddress] = useState(
    providerProfile?.businessAddress ?? '',
  );
  const [district, setDistrict] = useState(providerProfile?.district ?? '');
  const [stateName, setStateName] = useState(providerProfile?.state ?? '');
  const [serviceAreasText, setServiceAreasText] = useState(
    providerProfile?.serviceAreas.join(', ') ??
      userProfile.providerDetails?.operatingLocations ??
      '',
  );
  const [transportCategories, setTransportCategories] = useState<CargoCategory[]>(
    providerProfile?.transportCategories ?? ['agricultural_produce', 'grains_pulses'],
  );
  const [companyDescription, setCompanyDescription] = useState(
    providerProfile?.companyDescription ?? '',
  );
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const toggleCategory = (cat: CargoCategory) => {
    setTransportCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat],
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (
      !companyName.trim() ||
      !ownerName.trim() ||
      !phone.trim() ||
      !email.trim() ||
      !businessAddress.trim() ||
      !district.trim() ||
      !stateName.trim() ||
      !serviceAreasText.trim()
    ) {
      setError(t('marketplace.validation.completeRequiredFields'));
      return;
    }

    if (transportCategories.length === 0) {
      setError(t('marketplace.provider.profile.selectCategoryError'));
      return;
    }

    setIsSaving(true);
    try {
      const saved = await providerService.upsertProviderProfile(userProfile.uid, {
        companyName,
        ownerName,
        phone,
        email,
        businessAddress,
        district,
        state: stateName,
        serviceAreas: serviceAreasText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        transportCategories,
        companyDescription,
      });

      onSaved(saved, t('marketplace.provider.messages.profileSaved'));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('marketplace.errors.unexpected'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card surface="ivory" padding="lg" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-bold text-forest">
            {t('marketplace.provider.profile.title')}
          </h2>
          <p className="text-xs text-charcoal-muted">
            {t('marketplace.provider.profile.verificationNote')}
          </p>
        </div>

        <StatusBadge
          domain="verification"
          status={providerProfile?.verificationStatus ?? 'pending'}
        />
      </div>

      {error && (
        <AlertBanner tone="error" title={t('marketplace.errors.validationTitle')}>
          {error}
        </AlertBanner>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t('marketplace.provider.profile.companyName')}
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            required
          />
          <Input
            label={t('marketplace.provider.profile.ownerName')}
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            required
          />
          <Input
            label={t('marketplace.provider.profile.phone')}
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
          <Input
            label={t('marketplace.provider.profile.email')}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <Input
          label={t('marketplace.provider.profile.businessAddress')}
          value={businessAddress}
          onChange={(e) => setBusinessAddress(e.target.value)}
          required
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label={t('marketplace.fields.district')}
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            required
          />
          <Input
            label={t('marketplace.fields.state')}
            value={stateName}
            onChange={(e) => setStateName(e.target.value)}
            required
          />
          <Input
            label={t('marketplace.provider.profile.serviceAreas')}
            value={serviceAreasText}
            onChange={(e) => setServiceAreasText(e.target.value)}
            helperText={t('marketplace.provider.profile.serviceAreasHint')}
            required
          />
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-charcoal">
            {t('marketplace.provider.profile.transportCategories')}
          </legend>
          <div className="flex flex-wrap gap-2">
            {CARGO_CATEGORIES.map((category) => {
              const selected = transportCategories.includes(category);
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => toggleCategory(category)}
                  aria-pressed={selected}
                  className={cn(
                    'rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                    selected
                      ? 'border-forest bg-forest text-white'
                      : 'border-hairline bg-white text-charcoal hover:bg-sand-light',
                  )}
                >
                  {t(`marketplace.categories.${category}`)}
                </button>
              );
            })}
          </div>
        </fieldset>

        <Textarea
          label={t('marketplace.provider.profile.companyDescription')}
          value={companyDescription}
          onChange={(e) => setCompanyDescription(e.target.value)}
          placeholder={t('marketplace.provider.profile.companyDescriptionPlaceholder')}
        />

        <div className="flex justify-end border-t border-hairline pt-4">
          <Button type="submit" variant="primary" isLoading={isSaving}>
            {providerProfile
              ? t('marketplace.actions.saveChanges')
              : t('marketplace.provider.profile.registerButton')}
          </Button>
        </div>
      </form>
    </Card>
  );
}
