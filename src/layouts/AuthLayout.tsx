import type { ReactNode } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { EDITORIAL_IMAGES } from '@/assets';
import { LanguageSwitcher } from '@/components/navigation';
import { BrandMark } from '@/components/ui';
import { ROUTES } from '@/configuration/routes';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  alternateLabel: string;
  alternateLinkLabel: string;
  alternateTo: string;
  children: ReactNode;
}

export function AuthLayout({
  title,
  subtitle,
  alternateLabel,
  alternateLinkLabel,
  alternateTo,
  children,
}: AuthLayoutProps) {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-sand text-charcoal lg:grid lg:grid-cols-12">
      <aside className="relative flex flex-col justify-between bg-forest text-sand lg:col-span-5">
        <div className="relative z-10 flex flex-col justify-between gap-10 p-6 sm:p-10 lg:min-h-screen">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link to={ROUTES.HOME} className="inline-flex items-center gap-3">
              <BrandMark tone="light" />
              <div className="flex flex-col leading-none">
                <span className="font-display text-lg font-extrabold tracking-tight text-white">
                  {t('common.brandName')}
                </span>
                <span className="font-mono-data text-[10px] uppercase tracking-widest text-sand/70">
                  {t('common.brandTagline')}
                </span>
              </div>
            </Link>

            <Link
              to={ROUTES.HOME}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-sand/85 hover:text-white transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              {t('common.backToHome')}
            </Link>
          </div>

          <div className="space-y-6">
            <div className="overflow-hidden rounded-lg border border-white/15 bg-forest-deep">
              <img
                src={EDITORIAL_IMAGES.ruralDepot.src}
                alt={EDITORIAL_IMAGES.ruralDepot.alt}
                className="h-52 w-full object-cover sm:h-64 lg:h-56"
              />
            </div>

            <div className="space-y-3">
              <p className="font-mono-data text-xs uppercase tracking-widest text-terracotta">
                {t('auth.asideEyebrow')}
              </p>
              <h2 className="font-display text-2xl font-bold leading-snug text-white sm:text-3xl">
                {t('auth.asideTitle')}
              </h2>
              <p className="text-sm leading-relaxed text-sand/80">
                {t('auth.asideDescription')}
              </p>
            </div>
          </div>

          <div className="rounded-md border border-white/15 bg-forest-deep/80 p-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-terracotta" aria-hidden="true" />
              <div className="space-y-1 text-xs">
                <p className="font-semibold text-white">{t('auth.securityTitle')}</p>
                <p className="text-sand/75">{t('auth.securityDescription')}</p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <main className="flex flex-col justify-center px-5 py-10 sm:px-10 lg:col-span-7 lg:px-14 xl:px-20">
        <div className="mx-auto w-full max-w-xl space-y-6">
          <div className="flex justify-end">
            <LanguageSwitcher />
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-3xl font-bold tracking-tight text-forest sm:text-4xl">
              {title}
            </h1>
            <p className="text-sm leading-relaxed text-charcoal-muted sm:text-base">{subtitle}</p>
          </div>

          {children}

          <p className="border-t border-hairline pt-5 text-center text-sm text-charcoal-muted">
            {alternateLabel}{' '}
            <Link
              to={alternateTo}
              className="font-semibold text-forest underline decoration-terracotta/60 underline-offset-4 hover:text-terracotta-hover"
            >
              {alternateLinkLabel}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
