import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import {
  BenefitsSection,
  ChallengesSection,
  CtaSection,
  HeroSection,
  IntelligenceSection,
  MarketplaceConnectionSection,
  MarketplacePreviewSection,
  TrackingDemoSection,
} from '@/features/landing';
import { useDocumentTitle } from '@/hooks';
import { MainLayout } from '@/layouts';

export function LandingPage() {
  const { t } = useTranslation();
  const { hash } = useLocation();
  useDocumentTitle(`${t('common.brandName')} — ${t('hero.headline')}`);

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0 });
      return;
    }

    const elementId = hash.replace('#', '');
    const target = document.getElementById(elementId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [hash]);

  return (
    <MainLayout>
      <HeroSection />
      <ChallengesSection />
      <MarketplaceConnectionSection />
      <MarketplacePreviewSection />
      <IntelligenceSection />
      <TrackingDemoSection />
      <BenefitsSection />
      <CtaSection />
    </MainLayout>
  );
}
