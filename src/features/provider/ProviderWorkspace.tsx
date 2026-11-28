import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AlertBanner, Button, Card, SkeletonRows, StatusBadge } from '@/components/ui';
import {
  bookingService,
  providerService,
  quotationService,
  shipmentService,
  vehicleService,
} from '@/services';
import type {
  Booking,
  ProviderProfile,
  Quotation,
  Shipment,
  UserProfile,
  Vehicle,
} from '@/types';
import { ProviderRoutePlannerPanel, ReturnLoadPanel } from '@/features/intelligence';
import { cn } from '@/utils/cn';
import { CargoMarketplaceTab } from './CargoMarketplaceTab';
import { ProviderBookingsTab } from './ProviderBookingsTab';
import { ProviderProfileForm } from './ProviderProfileForm';
import { ProviderQuotationsTab } from './ProviderQuotationsTab';
import { QuotationModal } from './QuotationModal';
import { VehicleManagementTab } from './VehicleManagementTab';

interface ProviderWorkspaceProps {
  profile: UserProfile;
}

type ProviderTab =
  | 'marketplace'
  | 'planner'
  | 'returnLoads'
  | 'quotations'
  | 'bookings'
  | 'vehicles'
  | 'profile';

export function ProviderWorkspace({ profile }: ProviderWorkspaceProps) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<ProviderTab>('marketplace');
  const [providerProfile, setProviderProfile] = useState<ProviderProfile | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [marketplaceShipments, setMarketplaceShipments] = useState<Shipment[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [quoteModalShipment, setQuoteModalShipment] = useState<Shipment | null>(null);
  const [editingQuotation, setEditingQuotation] = useState<Quotation | null>(null);

  const loadWorkspaceData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [loadedProvider, loadedVehicles, loadedShipments, loadedQuotations, loadedBookings] =
        await Promise.all([
          providerService.getProviderProfile(profile.uid),
          vehicleService.getProviderVehicles(profile.uid),
          shipmentService.getMarketplaceShipments(),
          quotationService.getQuotationsForProvider(profile.uid),
          bookingService.getProviderBookings(profile.uid),
        ]);

      setProviderProfile(loadedProvider);
      setVehicles(loadedVehicles);
      setMarketplaceShipments(loadedShipments);
      setQuotations(loadedQuotations);
      setBookings(loadedBookings);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('marketplace.errors.loadFailed'));
    } finally {
      setIsLoading(false);
    }
  }, [profile.uid, t]);

  useEffect(() => {
    let active = true;

    async function fetchInitial() {
      try {
        const [loadedProvider, loadedVehicles, loadedShipments, loadedQuotations, loadedBookings] =
          await Promise.all([
            providerService.getProviderProfile(profile.uid),
            vehicleService.getProviderVehicles(profile.uid),
            shipmentService.getMarketplaceShipments(),
            quotationService.getQuotationsForProvider(profile.uid),
            bookingService.getProviderBookings(profile.uid),
          ]);
        if (!active) return;
        setProviderProfile(loadedProvider);
        setVehicles(loadedVehicles);
        setMarketplaceShipments(loadedShipments);
        setQuotations(loadedQuotations);
        setBookings(loadedBookings);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : t('marketplace.errors.loadFailed'));
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void fetchInitial();
    return () => {
      active = false;
    };
  }, [profile.uid, t]);

  const handleSuccess = (message: string) => {
    setSuccessMessage(message);
    void loadWorkspaceData();
  };

  const pendingCount = quotations.filter((q) => q.status === 'pending').length;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-4">
        <Card surface="ivory" padding="md">
          <p className="font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
            {t('marketplace.provider.summary.openCargo')}
          </p>
          <p className="mt-1 font-mono-data text-2xl font-bold text-forest">
            {marketplaceShipments.length}
          </p>
        </Card>
        <Card surface="ivory" padding="md">
          <p className="font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
            {t('marketplace.provider.summary.pendingQuotes')}
          </p>
          <p className="mt-1 font-mono-data text-2xl font-bold text-terracotta-hover">
            {pendingCount}
          </p>
        </Card>
        <Card surface="ivory" padding="md">
          <p className="font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
            {t('marketplace.provider.summary.activeVehicles')}
          </p>
          <p className="mt-1 font-mono-data text-2xl font-bold text-forest">
            {vehicles.filter((v) => v.isActive).length}
          </p>
        </Card>
        <Card surface="ivory" padding="md" className="space-y-1.5">
          <p className="font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
            {t('marketplace.provider.summary.verification')}
          </p>
          <StatusBadge
            domain="verification"
            status={providerProfile?.verificationStatus ?? 'pending'}
          />
        </Card>
      </div>

      {successMessage && (
        <AlertBanner tone="info" title={t('marketplace.successTitle')}>
          {successMessage}
        </AlertBanner>
      )}
      {error && (
        <AlertBanner tone="error" title={t('marketplace.errors.actionFailed')}>
          {error}
        </AlertBanner>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3">
        <div role="tablist" className="flex flex-wrap gap-2">
          {(
            [
              'marketplace',
              'planner',
              'returnLoads',
              'quotations',
              'bookings',
              'vehicles',
              'profile',
            ] as const
          ).map(
            (tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={activeTab === tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  'rounded-md px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer',
                  activeTab === tab
                    ? 'bg-forest text-white'
                    : 'bg-white text-charcoal border border-hairline hover:bg-sand-light',
                )}
              >
                {t(`marketplace.provider.tabs.${tab}`)}
              </button>
            ),
          )}
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            void loadWorkspaceData();
          }}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t('marketplace.actions.refresh')}
        </Button>
      </div>

      {isLoading ? (
        <SkeletonRows rows={4} />
      ) : activeTab === 'marketplace' ? (
        <CargoMarketplaceTab
          shipments={marketplaceShipments}
          providerProfile={providerProfile}
          vehicles={vehicles}
          providerQuotations={quotations}
          onGoToProfile={() => setActiveTab('profile')}
          onGoToVehicles={() => setActiveTab('vehicles')}
          onSelectShipmentForQuote={(shipment) => {
            setEditingQuotation(null);
            setQuoteModalShipment(shipment);
          }}
          onEditExistingQuote={(quotation, shipment) => {
            setQuoteModalShipment(shipment);
            setEditingQuotation(quotation);
          }}
        />
      ) : activeTab === 'planner' ? (
        <ProviderRoutePlannerPanel
          providerUid={profile.uid}
          vehicles={vehicles}
          marketplaceShipments={marketplaceShipments}
        />
      ) : activeTab === 'returnLoads' ? (
        <ReturnLoadPanel
          providerUid={profile.uid}
          vehicles={vehicles}
          marketplaceShipments={marketplaceShipments}
          onSubmitQuoteForReturnLoad={(shipment) => {
            setEditingQuotation(null);
            setQuoteModalShipment(shipment);
          }}
        />
      ) : activeTab === 'quotations' ? (
        <ProviderQuotationsTab
          quotations={quotations}
          onEditQuotation={(quotation) => {
            const matchedShipment =
              marketplaceShipments.find((s) => s.id === quotation.shipmentId) ?? null;
            setQuoteModalShipment(matchedShipment);
            setEditingQuotation(quotation);
          }}
          onUpdated={handleSuccess}
          onError={(msg) => setError(msg)}
        />
      ) : activeTab === 'bookings' ? (
        <ProviderBookingsTab
          bookings={bookings}
          onUpdated={handleSuccess}
          onError={(msg) => setError(msg)}
        />
      ) : activeTab === 'vehicles' ? (
        <VehicleManagementTab
          providerUid={profile.uid}
          vehicles={vehicles}
          onUpdated={handleSuccess}
          onError={(msg) => setError(msg)}
        />
      ) : (
        <ProviderProfileForm
          userProfile={profile}
          providerProfile={providerProfile}
          onSaved={(saved, message) => {
            setProviderProfile(saved);
            setSuccessMessage(message);
          }}
        />
      )}

      {(quoteModalShipment || editingQuotation) && (
        <QuotationModal
          key={editingQuotation?.id ?? quoteModalShipment?.id ?? 'quote-modal'}
          open={Boolean(quoteModalShipment || editingQuotation)}
          onClose={() => {
            setQuoteModalShipment(null);
            setEditingQuotation(null);
          }}
          providerProfile={providerProfile}
          vehicles={vehicles}
          shipment={quoteModalShipment}
          editingQuotation={editingQuotation}
          onSaved={handleSuccess}
        />
      )}
    </div>
  );
}
