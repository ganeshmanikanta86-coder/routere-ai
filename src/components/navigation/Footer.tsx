import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandMark, Container } from '@/components/ui';
import { LANDING_SECTION_IDS, ROUTES } from '@/configuration/routes';

interface FooterColumnConfig {
  titleKey: string;
  links: readonly { labelKey: string; href: string; isSectionAnchor?: boolean }[];
}

const FOOTER_COLUMN_CONFIG: readonly FooterColumnConfig[] = [
  {
    titleKey: 'footer.columns.marketplace',
    links: [
      { labelKey: 'footer.links.challenges', href: `/#${LANDING_SECTION_IDS.CHALLENGES}`, isSectionAnchor: true },
      { labelKey: 'footer.links.howItWorks', href: `/#${LANDING_SECTION_IDS.HOW_IT_WORKS}`, isSectionAnchor: true },
      { labelKey: 'footer.links.corridorPreview', href: `/#${LANDING_SECTION_IDS.MARKETPLACE}`, isSectionAnchor: true },
      { labelKey: 'footer.links.intelligence', href: `/#${LANDING_SECTION_IDS.INTELLIGENCE}`, isSectionAnchor: true },
    ],
  },
  {
    titleKey: 'footer.columns.participants',
    links: [
      { labelKey: 'footer.links.businessOwners', href: `${ROUTES.REGISTER}?role=BUSINESS_OWNER` },
      { labelKey: 'footer.links.transportProviders', href: `${ROUTES.REGISTER}?role=TRANSPORT_PROVIDER` },
      { labelKey: 'footer.links.drivers', href: `${ROUTES.REGISTER}?role=DRIVER` },
      { labelKey: 'footer.links.trackShipment', href: ROUTES.TRACK },
    ],
  },
  {
    titleKey: 'footer.columns.access',
    links: [
      { labelKey: 'footer.links.benefits', href: `/#${LANDING_SECTION_IDS.BENEFITS}`, isSectionAnchor: true },
      { labelKey: 'footer.links.about', href: `/#${LANDING_SECTION_IDS.ABOUT}`, isSectionAnchor: true },
      { labelKey: 'footer.links.signIn', href: ROUTES.LOGIN },
      { labelKey: 'footer.links.getStarted', href: ROUTES.REGISTER },
    ],
  },
] as const;

export function Footer() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLinkClick = (href: string, isSectionAnchor?: boolean) => {
    if (!isSectionAnchor) {
      navigate(href);
      return;
    }

    const [, hash] = href.split('#');
    if (hash && location.pathname === ROUTES.HOME) {
      const target = document.getElementById(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        window.history.replaceState(null, '', `/#${hash}`);
        return;
      }
    }
    navigate(href);
  };

  return (
    <footer className="bg-charcoal text-sand border-t border-white/10">
      <Container className="py-14 sm:py-16">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-5">
            <Link to={ROUTES.HOME} className="inline-flex items-center gap-3">
              <BrandMark tone="light" />
              <div className="flex flex-col leading-none">
                <span className="font-display text-lg font-extrabold tracking-tight text-white">
                  {t('common.brandName')}
                </span>
                <span className="font-mono-data text-[10px] uppercase tracking-widest text-sand/70">
                  {t('common.footerTagline')}
                </span>
              </div>
            </Link>

            <p className="max-w-sm text-sm leading-relaxed text-sand/80">
              {t('footer.description')}
            </p>

            <div className="inline-flex items-center gap-2.5 rounded-sm border border-white/15 bg-forest px-3 py-2 text-xs">
              <span className="h-2 w-2 rounded-full bg-terracotta" aria-hidden="true" />
              <span className="font-mono-data text-sand/90">{t('footer.phaseBadge')}</span>
            </div>
          </div>

          <div className="grid gap-8 sm:grid-cols-3 lg:col-span-7">
            {FOOTER_COLUMN_CONFIG.map((column) => (
              <div key={column.titleKey} className="space-y-4">
                <h2 className="font-mono-data text-xs font-semibold uppercase tracking-widest text-terracotta">
                  {t(column.titleKey)}
                </h2>
                <ul className="space-y-2.5">
                  {column.links.map((item) => (
                    <li key={`${column.titleKey}-${item.labelKey}`}>
                      {item.isSectionAnchor ? (
                        <a
                          href={item.href}
                          onClick={(event) => {
                            event.preventDefault();
                            handleLinkClick(item.href, true);
                          }}
                          className="text-sm text-sand/75 hover:text-white transition-colors"
                        >
                          {t(item.labelKey)}
                        </a>
                      ) : (
                        <Link
                          to={item.href}
                          className="text-sm text-sand/75 hover:text-white transition-colors"
                        >
                          {t(item.labelKey)}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-8 text-xs text-sand/65 sm:flex-row sm:items-center sm:justify-between">
          <p>{t('footer.copyright', { year: new Date().getFullYear() })}</p>
          <p className="font-mono-data">{t('footer.paletteNote')}</p>
        </div>
      </Container>
    </footer>
  );
}
