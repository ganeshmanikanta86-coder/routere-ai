import { useEffect, useState } from 'react';
import { ArrowRight, LayoutDashboard, Menu, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandMark, Button, Container } from '@/components/ui';
import { LANDING_SECTION_IDS, ROUTES } from '@/configuration/routes';
import { getDashboardRouteForRole } from '@/constants/roles';
import { useAuth, useScrollPosition } from '@/hooks';
import { cn } from '@/utils/cn';
import { LanguageSwitcher } from './LanguageSwitcher';

interface HeaderNavItem {
  labelKey: string;
  href: string;
  isSectionAnchor?: boolean;
}

const HEADER_NAV_ITEMS: readonly HeaderNavItem[] = [
  { labelKey: 'nav.home', href: ROUTES.HOME, isSectionAnchor: false },
  { labelKey: 'nav.marketplace', href: `/#${LANDING_SECTION_IDS.MARKETPLACE}`, isSectionAnchor: true },
  { labelKey: 'nav.howItWorks', href: `/#${LANDING_SECTION_IDS.HOW_IT_WORKS}`, isSectionAnchor: true },
  { labelKey: 'nav.intelligence', href: `/#${LANDING_SECTION_IDS.INTELLIGENCE}`, isSectionAnchor: true },
  { labelKey: 'nav.about', href: `/#${LANDING_SECTION_IDS.ABOUT}`, isSectionAnchor: true },
] as const;

export function Navbar() {
  const { t } = useTranslation();
  const { profile, logout } = useAuth();
  const [openAtKey, setOpenAtKey] = useState<string | null>(null);
  const isScrolled = useScrollPosition(12);
  const location = useLocation();
  const navigate = useNavigate();

  const currentRouteKey = `${location.pathname}${location.hash}`;
  const mobileOpen = openAtKey === currentRouteKey;

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenAtKey(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  const handleNavClick = (href: string, isSectionAnchor?: boolean) => {
    setOpenAtKey(null);

    if (!isSectionAnchor) {
      if (href === ROUTES.HOME && location.pathname === ROUTES.HOME) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        window.history.replaceState(null, '', ROUTES.HOME);
        return;
      }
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

  const dashboardHref = profile ? getDashboardRouteForRole(profile.role) : ROUTES.LOGIN;

  return (
    <header
      className={cn(
        'sticky top-0 z-40 w-full bg-white transition-shadow duration-200 border-b border-hairline',
        isScrolled && 'shadow-xs',
      )}
    >
      <Container>
        <nav
          aria-label="Primary navigation"
          className="flex h-18 items-center justify-between gap-4"
        >
          <Link
            to={ROUTES.HOME}
            className="flex items-center gap-3 text-forest hover:opacity-90 transition-opacity shrink-0"
          >
            <BrandMark />
            <div className="flex flex-col leading-none">
              <span className="font-display text-lg font-extrabold tracking-tight text-forest">
                {t('common.brandName')}
              </span>
              <span className="font-mono-data text-[10px] uppercase tracking-widest text-charcoal-muted">
                {t('common.brandTagline')}
              </span>
            </div>
          </Link>

          <ul className="hidden xl:flex xl:items-center xl:gap-6">
            {HEADER_NAV_ITEMS.map((item) => (
              <li key={item.labelKey}>
                <a
                  href={item.href}
                  onClick={(event) => {
                    event.preventDefault();
                    handleNavClick(item.href, item.isSectionAnchor);
                  }}
                  className="text-sm font-medium text-charcoal hover:text-forest transition-colors whitespace-nowrap"
                >
                  {t(item.labelKey)}
                </a>
              </li>
            ))}
          </ul>

          <div className="hidden lg:flex lg:items-center lg:gap-3">
            <LanguageSwitcher />

            {profile ? (
              <>
                <Button
                  variant="primary"
                  size="sm"
                  to={dashboardHref}
                  leftIcon={<LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  {t('nav.dashboard')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    void logout();
                  }}
                >
                  {t('common.signOut')}
                </Button>
              </>
            ) : (
              <>
                <Link
                  to={ROUTES.LOGIN}
                  className="text-sm font-medium text-charcoal hover:text-forest transition-colors px-2 py-1.5 whitespace-nowrap"
                >
                  {t('nav.signIn')}
                </Link>
                <Button
                  variant="primary"
                  size="sm"
                  to={ROUTES.REGISTER}
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  {t('nav.getStarted')}
                </Button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <LanguageSwitcher compact />
            <button
              type="button"
              onClick={() =>
                setOpenAtKey((prev) => (prev === currentRouteKey ? null : currentRouteKey))
              }
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileOpen ? t('nav.closeMenu') : t('nav.openMenu')}
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-hairline bg-white text-forest cursor-pointer"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </nav>
      </Container>

      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="border-t border-hairline bg-white lg:hidden"
        >
          <Container className="py-5">
            <ul className="space-y-1">
              {HEADER_NAV_ITEMS.map((item) => (
                <li key={item.labelKey}>
                  <a
                    href={item.href}
                    onClick={(event) => {
                      event.preventDefault();
                      handleNavClick(item.href, item.isSectionAnchor);
                    }}
                    className="block rounded-md px-3 py-2.5 text-sm font-medium text-charcoal hover:bg-sand-light hover:text-forest"
                  >
                    {t(item.labelKey)}
                  </a>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex flex-col gap-2.5 border-t border-hairline pt-4">
              {profile ? (
                <>
                  <Button variant="primary" fullWidth to={dashboardHref}>
                    {t('nav.dashboard')}
                  </Button>
                  <Button
                    variant="secondary"
                    fullWidth
                    onClick={() => {
                      setOpenAtKey(null);
                      void logout();
                    }}
                  >
                    {t('common.signOut')}
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="secondary" fullWidth to={ROUTES.LOGIN}>
                    {t('nav.signIn')}
                  </Button>
                  <Button variant="primary" fullWidth to={ROUTES.REGISTER}>
                    {t('nav.getStarted')}
                  </Button>
                </>
              )}
            </div>
          </Container>
        </div>
      )}
    </header>
  );
}
