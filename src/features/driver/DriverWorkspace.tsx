import { useCallback, useEffect, useState } from 'react';
import { MapPin, Navigation, PhoneCall, RefreshCw, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  Modal,
  Select,
  SkeletonRows,
  StatusBadge,
} from '@/components/ui';
import { RouteMap } from '@/features/intelligence';
import { bookingService, driverService, shipmentService } from '@/services';
import { calculateDrivingRoutes, geocodeLocation } from '@/services/intelligence';
import type {
  Booking,
  BookingStatus,
  DriverDirectoryProfile,
  RouteCalculationResult,
  ShipmentPrivateDetails,
  UserProfile,
} from '@/types';
import { cn } from '@/utils/cn';

interface DriverWorkspaceProps {
  profile: UserProfile;
}

type DriverTab = 'trips' | 'routeMap' | 'profile';

const DRIVER_NEXT_STATUS: Partial<Record<BookingStatus, BookingStatus>> = {
  provider_assigned: 'picked_up',
  picked_up: 'in_transit',
  in_transit: 'delivered',
};

function parseSummaryLocation(summary: string): {
  villageTown: string;
  district?: string;
  state?: string;
} {
  const parts = summary
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  return {
    villageTown: parts[0] ?? summary,
    district: parts[1],
    state: parts[2],
  };
}

export function DriverWorkspace({ profile }: DriverWorkspaceProps) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<DriverTab>('trips');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [driverRoster, setDriverRoster] = useState<DriverDirectoryProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [advancingId, setAdvancingId] = useState<string | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [privateContact, setPrivateContact] = useState<ShipmentPrivateDetails | null>(null);
  const [loadingContact, setLoadingContact] = useState(false);

  const [selectedTripId, setSelectedTripId] = useState('');
  const [routeResult, setRouteResult] = useState<RouteCalculationResult | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [togglingAvailability, setTogglingAvailability] = useState(false);

  const loadDriverWorkspace = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [roster, assigned] = await Promise.all([
        driverService.ensureDriverProfile(profile),
        bookingService.getDriverBookings(profile.uid),
      ]);
      setDriverRoster(roster);
      setBookings(assigned);
      if (assigned.length > 0) {
        setSelectedTripId((prev) => prev || assigned[0]!.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('marketplace.errors.loadFailed'));
    } finally {
      setIsLoading(false);
    }
  }, [profile, t]);

  useEffect(() => {
    let active = true;

    async function fetchInitial() {
      try {
        const [roster, assigned] = await Promise.all([
          driverService.ensureDriverProfile(profile),
          bookingService.getDriverBookings(profile.uid),
        ]);
        if (!active) return;
        setDriverRoster(roster);
        setBookings(assigned);
        if (assigned.length > 0) {
          setSelectedTripId((prev) => prev || assigned[0]!.id);
        }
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
  }, [profile, t]);

  const handleAdvanceStatus = async (booking: Booking, nextStatus: BookingStatus) => {
    setAdvancingId(booking.id);
    setError(null);
    setSuccessMessage(null);
    try {
      await bookingService.advanceBookingStatus(booking.id, nextStatus);
      setSuccessMessage(t('marketplace.driver.messages.milestoneUpdated'));
      await loadDriverWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('marketplace.errors.unexpected'));
    } finally {
      setAdvancingId(null);
    }
  };

  const handleOpenDetails = async (booking: Booking) => {
    setSelectedBooking(booking);
    setPrivateContact(null);
    setLoadingContact(true);
    try {
      const contact = await shipmentService.getShipmentPrivateDetails(booking.shipmentId);
      setPrivateContact(contact);
    } catch {
      setPrivateContact(null);
    } finally {
      setLoadingContact(false);
    }
  };

  const activeTrip = bookings.find((b) => b.id === selectedTripId) ?? bookings[0] ?? null;

  const handleLoadCorridorRoute = async () => {
    if (!activeTrip) return;
    setRouteError(null);
    setRouteResult(null);
    setRouteLoading(true);
    try {
      const [originGeo, destGeo] = await Promise.all([
        geocodeLocation(parseSummaryLocation(activeTrip.pickupSummary)),
        geocodeLocation(parseSummaryLocation(activeTrip.destinationSummary)),
      ]);
      if (!originGeo.ok) {
        setRouteError(`${t('intelligenceUI.errors.originGeocode')}: ${originGeo.message}`);
        return;
      }
      if (!destGeo.ok) {
        setRouteError(`${t('intelligenceUI.errors.destinationGeocode')}: ${destGeo.message}`);
        return;
      }
      const res = await calculateDrivingRoutes(originGeo.point, destGeo.point, {
        alternatives: true,
      });
      if (!res.ok) {
        setRouteError(res.message);
        return;
      }
      setRouteResult(res);
    } catch (err) {
      setRouteError(err instanceof Error ? err.message : t('marketplace.errors.unexpected'));
    } finally {
      setRouteLoading(false);
    }
  };

  const handleToggleAvailability = async () => {
    const nextVal = !(driverRoster?.isAvailable ?? true);
    setTogglingAvailability(true);
    setError(null);
    try {
      await driverService.setDriverAvailability(profile.uid, nextVal, profile);
      setDriverRoster((prev) => (prev ? { ...prev, isAvailable: nextVal } : prev));
      setSuccessMessage(t('marketplace.driver.messages.availabilityUpdated'));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('marketplace.errors.unexpected'));
    } finally {
      setTogglingAvailability(false);
    }
  };

  const activeTransitCount = bookings.filter(
    (b) => b.status === 'picked_up' || b.status === 'in_transit',
  ).length;
  const deliveredCount = bookings.filter((b) => b.status === 'delivered').length;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card surface="ivory" padding="md">
          <p className="font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
            {t('marketplace.driver.summary.assignedTrips')}
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold text-forest">
            {bookings.length}
          </p>
        </Card>
        <Card surface="ivory" padding="md">
          <p className="font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
            {t('marketplace.driver.summary.activeTransit')}
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold text-terracotta-hover">
            {activeTransitCount}
          </p>
        </Card>
        <Card surface="ivory" padding="md">
          <p className="font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
            {t('marketplace.driver.summary.deliveredTrips')}
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold text-forest">
            {deliveredCount}
          </p>
        </Card>
        <Card surface="ivory" padding="md">
          <p className="font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
            {t('dashboard.driver.licenseNumber')}
          </p>
          <p className="mt-1 truncate font-mono-data text-sm font-bold text-forest">
            {profile.driverDetails?.licenseNumber || '—'}
          </p>
          <p className="truncate text-xs text-charcoal-muted">
            {profile.driverDetails?.providerAssociation || t('dashboard.driver.independent')}
          </p>
        </Card>
      </div>

      {error && (
        <AlertBanner tone="error" title={t('marketplace.errors.actionFailed')}>
          {error}
        </AlertBanner>
      )}
      {successMessage && (
        <AlertBanner tone="info" title={t('marketplace.successTitle')}>
          {successMessage}
        </AlertBanner>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3">
        <div role="tablist" className="flex flex-wrap gap-2">
          {(['trips', 'routeMap', 'profile'] as const).map((tab) => (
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
              {t(`marketplace.driver.tabs.${tab}`)}
            </button>
          ))}
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            void loadDriverWorkspace();
          }}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t('marketplace.actions.refresh')}
        </Button>
      </div>

      {isLoading ? (
        <SkeletonRows rows={4} />
      ) : activeTab === 'trips' ? (
        bookings.length === 0 ? (
          <Card surface="ivory" padding="lg" className="text-center space-y-2 py-10">
            <p className="font-display text-lg font-bold text-forest">
              {t('marketplace.driver.emptyTripsTitle')}
            </p>
            <p className="mx-auto max-w-lg text-sm text-charcoal-muted">
              {t('marketplace.driver.emptyTripsBody')}
            </p>
          </Card>
        ) : (
          <div className="overflow-x-auto rounded-md border border-hairline bg-white">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead className="border-b border-hairline bg-sand-light font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
                <tr>
                  <th className="px-4 py-3">{t('marketplace.fields.bookingCode')}</th>
                  <th className="px-4 py-3">{t('marketplace.fields.shipment')}</th>
                  <th className="px-4 py-3">{t('marketplace.fields.providerVehicle')}</th>
                  <th className="px-4 py-3">{t('marketplace.fields.schedule')}</th>
                  <th className="px-4 py-3">{t('marketplace.fields.status')}</th>
                  <th className="px-4 py-3 text-right">{t('marketplace.fields.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {bookings.map((booking) => {
                  const nextStatus = DRIVER_NEXT_STATUS[booking.status];
                  return (
                    <tr key={booking.id}>
                      <td className="px-4 py-4 font-mono-data text-xs font-semibold text-terracotta-hover">
                        {booking.bookingCode}
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-mono-data text-xs text-charcoal-muted">
                          {booking.shipmentCode}
                        </p>
                        <p className="font-display font-bold text-forest">{booking.shipmentTitle}</p>
                        <p className="text-xs text-charcoal-muted">
                          {booking.pickupSummary} → {booking.destinationSummary}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-xs">
                        <p className="font-semibold text-charcoal">{booking.providerCompanyName}</p>
                        <p className="font-mono-data text-charcoal-muted">
                          {booking.vehicleRegistration} ·{' '}
                          {t(`marketplace.vehicleTypes.${booking.vehicleType}`)}
                        </p>
                      </td>
                      <td className="px-4 py-4 font-mono-data text-xs text-charcoal-muted">
                        <p>{booking.estimatedPickupDate}</p>
                        <p>→ {booking.estimatedDeliveryDate}</p>
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge domain="booking" status={booking.status} />
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              void handleOpenDetails(booking);
                            }}
                            leftIcon={<PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />}
                          >
                            {t('marketplace.provider.actions.dispatchDetails')}
                          </Button>
                          {nextStatus && (
                            <Button
                              size="sm"
                              variant="primary"
                              isLoading={advancingId === booking.id}
                              onClick={() => {
                                void handleAdvanceStatus(booking, nextStatus);
                              }}
                            >
                              {t(`marketplace.provider.actions.advanceTo.${nextStatus}`)}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      ) : activeTab === 'routeMap' ? (
        bookings.length === 0 ? (
          <Card surface="ivory" padding="lg" className="text-center space-y-2 py-10">
            <p className="font-display text-lg font-bold text-forest">
              {t('marketplace.driver.emptyTripsTitle')}
            </p>
            <p className="mx-auto max-w-lg text-sm text-charcoal-muted">
              {t('marketplace.driver.emptyTripsBody')}
            </p>
          </Card>
        ) : (
          <div className="space-y-4">
            <Card surface="ivory" padding="md" className="flex flex-wrap items-end gap-4">
              <div className="min-w-[260px] flex-1">
                <Select
                  label={t('marketplace.driver.selectTripLabel')}
                  value={activeTrip?.id ?? ''}
                  onChange={(e) => setSelectedTripId(e.target.value)}
                  options={bookings.map((b) => ({
                    value: b.id,
                    label: `${b.bookingCode} · ${b.pickupSummary} → ${b.destinationSummary}`,
                  }))}
                />
              </div>
              <Button
                variant="primary"
                isLoading={routeLoading}
                onClick={() => {
                  void handleLoadCorridorRoute();
                }}
                leftIcon={<Navigation className="h-4 w-4" aria-hidden="true" />}
              >
                {t('marketplace.driver.loadRouteButton')}
              </Button>
            </Card>

            {routeError && (
              <AlertBanner tone="error" title={t('marketplace.errors.actionFailed')}>
                {routeError}
              </AlertBanner>
            )}

            {routeResult && routeResult.ok && routeResult.routes[0] && (
              <div className="space-y-4">
                <RouteMap
                  origin={routeResult.origin}
                  destination={routeResult.destination}
                  routes={routeResult.routes}
                  selectedRouteId={routeResult.routes[0].id}
                />
                <Card surface="ivory" padding="md" className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-terracotta-hover" aria-hidden="true" />
                      <span className="font-display text-base font-bold text-forest">
                        {routeResult.routes[0].roadSummary}
                      </span>
                    </div>
                    <Badge variant="forest">
                      {routeResult.routes[0].distanceKm} km · {routeResult.routes[0].durationMinutes} min
                    </Badge>
                  </div>
                  {routeResult.warnings.length > 0 && (
                    <AlertBanner tone="warning" title={t('intelligenceUI.route.ruralWarningsTitle')}>
                      <ul className="list-disc pl-4 space-y-0.5 text-xs">
                        {routeResult.warnings.map((code) => (
                          <li key={code}>{t(`intelligenceUI.route.warnings.${code}`)}</li>
                        ))}
                      </ul>
                    </AlertBanner>
                  )}
                </Card>
              </div>
            )}
          </div>
        )
      ) : (
        <Card surface="ivory" padding="lg" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-4">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-forest" aria-hidden="true" />
              <div>
                <h2 className="font-display text-lg font-bold text-forest">
                  {t('marketplace.driver.profileTitle')}
                </h2>
                <p className="text-xs text-charcoal-muted">
                  {t('marketplace.driver.profileHint')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant={driverRoster?.isAvailable ? 'forest' : 'terracotta'}>
                {driverRoster?.isAvailable
                  ? t('marketplace.driver.availableBadge')
                  : t('marketplace.driver.unavailableBadge')}
              </Badge>
              <Button
                variant="secondary"
                size="sm"
                isLoading={togglingAvailability}
                onClick={() => {
                  void handleToggleAvailability();
                }}
              >
                {driverRoster?.isAvailable
                  ? t('marketplace.driver.markUnavailable')
                  : t('marketplace.driver.markAvailable')}
              </Button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 text-sm">
            <div>
              <p className="font-mono-data text-[11px] uppercase text-charcoal-muted">
                {t('dashboard.fields.uid')}
              </p>
              <p className="mt-1 font-mono-data text-xs text-forest break-all">{profile.uid}</p>
            </div>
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
                {t('dashboard.driver.licenseNumber')}
              </p>
              <p className="mt-1 font-mono-data font-semibold text-forest">
                {profile.driverDetails?.licenseNumber || '—'}
              </p>
            </div>
            <div>
              <p className="font-mono-data text-[11px] uppercase text-charcoal-muted">
                {t('dashboard.driver.providerAssociation')}
              </p>
              <p className="mt-1 text-charcoal">
                {profile.driverDetails?.providerAssociation || t('dashboard.driver.independent')}
              </p>
            </div>
          </div>
        </Card>
      )}

      <Modal
        open={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        title={
          selectedBooking
            ? `${selectedBooking.bookingCode} · ${selectedBooking.shipmentTitle}`
            : ''
        }
        size="md"
      >
        {selectedBooking && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <StatusBadge domain="booking" status={selectedBooking.status} />
              <span className="font-mono-data text-xs text-charcoal-muted">
                {selectedBooking.vehicleRegistration}
              </span>
            </div>

            <div className="rounded-md border border-hairline bg-white p-4 space-y-2 text-xs">
              <p className="font-mono-data font-semibold uppercase text-terracotta-hover">
                {t('marketplace.provider.bookings.dispatchContactHeading')}
              </p>
              {loadingContact ? (
                <p className="text-charcoal-muted">{t('common.loading')}</p>
              ) : privateContact ? (
                <div className="space-y-2">
                  <p>
                    <strong>{t('marketplace.fields.pickupAddress')}:</strong>{' '}
                    {privateContact.pickupAddress} ({selectedBooking.pickupSummary})
                  </p>
                  <p>
                    <strong>{t('marketplace.fields.destinationAddress')}:</strong>{' '}
                    {privateContact.destinationAddress} ({selectedBooking.destinationSummary})
                  </p>
                  <p>
                    <strong>{t('marketplace.fields.contactPerson')}:</strong>{' '}
                    {privateContact.contactPerson} ·{' '}
                    <span className="font-mono-data">{privateContact.contactPhone}</span>
                  </p>
                </div>
              ) : (
                <p className="text-charcoal-muted">
                  {t('marketplace.provider.bookings.contactUnavailable')}
                </p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
