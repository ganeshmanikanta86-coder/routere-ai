import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AlertBanner, Button, Card, SkeletonRows } from '@/components/ui';
import { bookingService, quotationService, shipmentService } from '@/services';
import type {
  Booking,
  Quotation,
  ShipmentWithPrivateDetails,
  UserProfile,
} from '@/types';
import { BusinessIntelligencePanel } from '@/features/intelligence';
import { cn } from '@/utils/cn';
import { BusinessBookingsTab } from './BusinessBookingsTab';
import { BusinessShipmentsTab } from './BusinessShipmentsTab';
import { QuotationCompareModal } from './QuotationCompareModal';
import { ShipmentDetailModal } from './ShipmentDetailModal';
import { ShipmentFormModal } from './ShipmentFormModal';

interface BusinessWorkspaceProps {
  profile: UserProfile;
}

type BusinessTab = 'shipments' | 'bookings' | 'intelligence' | 'profile';

export function BusinessWorkspace({ profile }: BusinessWorkspaceProps) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<BusinessTab>('shipments');
  const [shipments, setShipments] = useState<ShipmentWithPrivateDetails[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingShipment, setEditingShipment] =
    useState<ShipmentWithPrivateDetails | null>(null);
  const [detailShipment, setDetailShipment] =
    useState<ShipmentWithPrivateDetails | null>(null);
  const [compareShipment, setCompareShipment] =
    useState<ShipmentWithPrivateDetails | null>(null);

  const loadWorkspaceData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [loadedShipments, loadedQuotations, loadedBookings] = await Promise.all([
        shipmentService.getBusinessShipments(profile.uid),
        quotationService.getQuotationsForBusinessOwner(profile.uid),
        bookingService.getBusinessBookings(profile.uid),
      ]);
      setShipments(loadedShipments);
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
        const [loadedShipments, loadedQuotations, loadedBookings] = await Promise.all([
          shipmentService.getBusinessShipments(profile.uid),
          quotationService.getQuotationsForBusinessOwner(profile.uid),
          bookingService.getBusinessBookings(profile.uid),
        ]);
        if (!active) return;
        setShipments(loadedShipments);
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

  const quotationsByShipment = useMemo(() => {
    const grouped: Record<string, Quotation[]> = {};
    for (const q of quotations) {
      if (!grouped[q.shipmentId]) grouped[q.shipmentId] = [];
      grouped[q.shipmentId]!.push(q);
    }
    return grouped;
  }, [quotations]);

  const bookingsByShipment = useMemo(() => {
    const map: Record<string, Booking> = {};
    for (const b of bookings) {
      if (b.status !== 'cancelled' || !map[b.shipmentId]) {
        map[b.shipmentId] = b;
      }
    }
    return map;
  }, [bookings]);

  const handleSuccess = (message: string) => {
    setSuccessMessage(message);
    void loadWorkspaceData();
  };

  const pendingQuotationsCount = quotations.filter((q) => q.status === 'pending').length;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-4">
        <Card surface="ivory" padding="md">
          <p className="font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
            {t('marketplace.business.summary.totalShipments')}
          </p>
          <p className="mt-1 font-mono-data text-2xl font-bold text-forest">{shipments.length}</p>
        </Card>
        <Card surface="ivory" padding="md">
          <p className="font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
            {t('marketplace.business.summary.pendingQuotes')}
          </p>
          <p className="mt-1 font-mono-data text-2xl font-bold text-terracotta-hover">
            {pendingQuotationsCount}
          </p>
        </Card>
        <Card surface="ivory" padding="md">
          <p className="font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
            {t('marketplace.business.summary.activeBookings')}
          </p>
          <p className="mt-1 font-mono-data text-2xl font-bold text-forest">
            {bookings.filter((b) => b.status !== 'cancelled' && b.status !== 'delivered').length}
          </p>
        </Card>
        <Card surface="ivory" padding="md">
          <p className="font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
            {t('marketplace.business.summary.businessName')}
          </p>
          <p className="mt-1 truncate font-display text-sm font-bold text-forest">
            {profile.businessDetails?.businessName || profile.fullName}
          </p>
          <p className="truncate text-xs text-charcoal-muted">
            {profile.businessDetails?.businessLocation || '—'}
          </p>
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
          {(['shipments', 'bookings', 'intelligence', 'profile'] as const).map((tab) => (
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
              {t(`marketplace.business.tabs.${tab}`)}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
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
          <Button
            variant="accent"
            size="sm"
            onClick={() => {
              setEditingShipment(null);
              setFormOpen(true);
            }}
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            {t('marketplace.business.actions.createShipment')}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <SkeletonRows rows={4} />
      ) : activeTab === 'shipments' ? (
        <BusinessShipmentsTab
          shipments={shipments}
          quotationsByShipment={quotationsByShipment}
          bookingsByShipment={bookingsByShipment}
          onCreateClick={() => {
            setEditingShipment(null);
            setFormOpen(true);
          }}
          onEditClick={(shipment) => {
            setEditingShipment(shipment);
            setFormOpen(true);
          }}
          onViewDetails={(shipment) => setDetailShipment(shipment)}
          onCompareQuotes={(shipment) => setCompareShipment(shipment)}
          onCancelled={handleSuccess}
          onError={(msg) => setError(msg)}
        />
      ) : activeTab === 'bookings' ? (
        <BusinessBookingsTab
          bookings={bookings}
          onUpdated={handleSuccess}
          onError={(msg) => setError(msg)}
        />
      ) : activeTab === 'intelligence' ? (
        <BusinessIntelligencePanel businessOwnerUid={profile.uid} shipments={shipments} />
      ) : (
        <Card surface="ivory" padding="lg" className="grid gap-4 sm:grid-cols-2 text-sm">
          <div>
            <p className="font-mono-data text-[11px] uppercase text-charcoal-muted">
              {t('dashboard.fields.email')}
            </p>
            <p className="mt-1 font-medium text-charcoal">{profile.email}</p>
          </div>
          <div>
            <p className="font-mono-data text-[11px] uppercase text-charcoal-muted">
              {t('dashboard.fields.phone')}
            </p>
            <p className="mt-1 font-mono-data text-charcoal">{profile.phone}</p>
          </div>
          <div>
            <p className="font-mono-data text-[11px] uppercase text-charcoal-muted">
              {t('dashboard.business.businessName')}
            </p>
            <p className="mt-1 font-medium text-charcoal">
              {profile.businessDetails?.businessName || '—'}
            </p>
          </div>
          <div>
            <p className="font-mono-data text-[11px] uppercase text-charcoal-muted">
              {t('dashboard.business.businessLocation')}
            </p>
            <p className="mt-1 font-medium text-charcoal">
              {profile.businessDetails?.businessLocation || '—'}
            </p>
          </div>
        </Card>
      )}

      {formOpen && (
        <ShipmentFormModal
          key={editingShipment?.id ?? 'new-shipment'}
          open={formOpen}
          onClose={() => {
            setFormOpen(false);
            setEditingShipment(null);
          }}
          profile={profile}
          editingShipment={editingShipment}
          onSaved={handleSuccess}
        />
      )}

      <ShipmentDetailModal
        shipment={detailShipment}
        booking={detailShipment ? (bookingsByShipment[detailShipment.id] ?? null) : null}
        quotationCount={
          detailShipment ? (quotationsByShipment[detailShipment.id]?.length ?? 0) : 0
        }
        onClose={() => setDetailShipment(null)}
        onEdit={(shipment) => {
          setEditingShipment(shipment);
          setFormOpen(true);
        }}
        onCompareQuotes={(shipment) => setCompareShipment(shipment)}
      />

      <QuotationCompareModal
        open={Boolean(compareShipment)}
        shipment={compareShipment}
        quotations={compareShipment ? (quotationsByShipment[compareShipment.id] ?? []) : []}
        businessOwnerUid={profile.uid}
        onClose={() => setCompareShipment(null)}
        onBooked={handleSuccess}
      />
    </div>
  );
}
