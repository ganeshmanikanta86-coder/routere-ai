import { useState, type FormEvent } from 'react';
import { PhoneCall, UserCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AlertBanner, Button, Modal, Select, StatusBadge } from '@/components/ui';
import { bookingService, driverService, shipmentService } from '@/services';
import type {
  Booking,
  BookingStatus,
  DriverDirectoryProfile,
  ShipmentPrivateDetails,
} from '@/types';
import { formatCurrencyINR } from '@/utils/formatters';

interface ProviderBookingsTabProps {
  bookings: Booking[];
  onUpdated: (message: string) => void;
  onError: (message: string) => void;
}

const NEXT_STATUS_BY_CURRENT: Partial<Record<BookingStatus, BookingStatus>> = {
  confirmed: 'provider_assigned',
  provider_assigned: 'picked_up',
  picked_up: 'in_transit',
  in_transit: 'delivered',
};

export function ProviderBookingsTab({
  bookings,
  onUpdated,
  onError,
}: ProviderBookingsTabProps) {
  const { t } = useTranslation();
  const [advancingId, setAdvancingId] = useState<string | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [privateContact, setPrivateContact] = useState<ShipmentPrivateDetails | null>(null);
  const [loadingContact, setLoadingContact] = useState(false);

  const [assignBooking, setAssignBooking] = useState<Booking | null>(null);
  const [availableDrivers, setAvailableDrivers] = useState<DriverDirectoryProfile[]>([]);
  const [selectedDriverUid, setSelectedDriverUid] = useState('');
  const [loadingDrivers, setLoadingDrivers] = useState(false);
  const [assigningDriver, setAssigningDriver] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);

  const handleOpenAssignModal = async (booking: Booking) => {
    setAssignBooking(booking);
    setAssignError(null);
    setSelectedDriverUid(booking.assignedDriverUid ?? '');
    setLoadingDrivers(true);
    try {
      const list = await driverService.listAvailableDrivers();
      setAvailableDrivers(list);
      if (!booking.assignedDriverUid && list.length > 0) {
        setSelectedDriverUid(list[0]!.uid);
      }
    } catch (err) {
      setAssignError(err instanceof Error ? err.message : t('marketplace.errors.loadFailed'));
    } finally {
      setLoadingDrivers(false);
    }
  };

  const handleConfirmAssignDriver = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!assignBooking) return;
    const chosen = availableDrivers.find((d) => d.uid === selectedDriverUid);
    if (!chosen) {
      setAssignError(t('marketplace.provider.assignDriverModal.selectDriverError'));
      return;
    }

    setAssigningDriver(true);
    setAssignError(null);
    try {
      await bookingService.assignDriverToBooking(assignBooking.id, assignBooking.providerUid, {
        uid: chosen.uid,
        fullName: chosen.fullName,
        phone: chosen.phone,
      });
      setAssignBooking(null);
      onUpdated(t('marketplace.provider.messages.driverAssigned'));
    } catch (err) {
      setAssignError(err instanceof Error ? err.message : t('marketplace.errors.unexpected'));
    } finally {
      setAssigningDriver(false);
    }
  };

  const handleAdvance = async (booking: Booking, nextStatus: BookingStatus) => {
    setAdvancingId(booking.id);
    try {
      await bookingService.advanceBookingStatus(booking.id, nextStatus);
      onUpdated(t('marketplace.provider.messages.bookingUpdated'));
    } catch (err) {
      onError(err instanceof Error ? err.message : t('marketplace.errors.unexpected'));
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

  if (bookings.length === 0) {
    return (
      <div className="rounded-md border border-hairline bg-white p-10 text-center space-y-2">
        <p className="font-display text-lg font-bold text-forest">
          {t('marketplace.provider.bookings.emptyTitle')}
        </p>
        <p className="mx-auto max-w-md text-sm text-charcoal-muted">
          {t('marketplace.provider.bookings.emptyBody')}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-md border border-hairline bg-white">
        <table className="w-full min-w-[880px] text-left text-sm">
          <thead className="border-b border-hairline bg-sand-light font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
            <tr>
              <th className="px-4 py-3">{t('marketplace.fields.bookingCode')}</th>
              <th className="px-4 py-3">{t('marketplace.fields.shipment')}</th>
              <th className="px-4 py-3">{t('marketplace.fields.vehicle')}</th>
              <th className="px-4 py-3">{t('marketplace.fields.schedule')}</th>
              <th className="px-4 py-3">{t('marketplace.fields.agreedPrice')}</th>
              <th className="px-4 py-3">{t('marketplace.fields.status')}</th>
              <th className="px-4 py-3 text-right">{t('marketplace.fields.actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {bookings.map((booking) => {
              const nextStatus = NEXT_STATUS_BY_CURRENT[booking.status];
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
                    <p className="font-mono-data font-semibold text-charcoal">
                      {booking.vehicleRegistration}
                    </p>
                    <p className="text-charcoal-muted">
                      {t(`marketplace.vehicleTypes.${booking.vehicleType}`)}
                    </p>
                    {booking.assignedDriverName && (
                      <p className="mt-1 font-medium text-forest">
                        {t('marketplace.driver.assignedLabel')}: {booking.assignedDriverName} (
                        <span className="font-mono-data">{booking.assignedDriverPhone}</span>)
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-4 font-mono-data text-xs text-charcoal-muted">
                    <p>{booking.estimatedPickupDate}</p>
                    <p>→ {booking.estimatedDeliveryDate}</p>
                  </td>
                  <td className="px-4 py-4 font-mono-data font-bold text-forest">
                    {formatCurrencyINR(booking.finalAgreedPrice)}
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge domain="booking" status={booking.status} />
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {(booking.status === 'confirmed' || booking.status === 'provider_assigned') && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            void handleOpenAssignModal(booking);
                          }}
                          leftIcon={<UserCheck className="h-3.5 w-3.5" aria-hidden="true" />}
                        >
                          {t('marketplace.provider.actions.assignDriver')}
                        </Button>
                      )}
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
                            void handleAdvance(booking, nextStatus);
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
              <span className="font-mono-data font-bold text-forest">
                {formatCurrencyINR(selectedBooking.finalAgreedPrice)}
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

      <Modal
        open={Boolean(assignBooking)}
        onClose={() => {
          if (!assigningDriver) setAssignBooking(null);
        }}
        title={t('marketplace.provider.assignDriverModal.title')}
        subtitle={
          assignBooking
            ? `${assignBooking.bookingCode} · ${assignBooking.pickupSummary} → ${assignBooking.destinationSummary}`
            : ''
        }
        size="md"
      >
        <form onSubmit={handleConfirmAssignDriver} className="space-y-4">
          {assignError && (
            <AlertBanner tone="error" title={t('marketplace.errors.actionFailed')}>
              {assignError}
            </AlertBanner>
          )}

          {loadingDrivers ? (
            <p className="text-sm text-charcoal-muted">{t('common.loading')}</p>
          ) : availableDrivers.length === 0 ? (
            <AlertBanner tone="warning" title={t('marketplace.provider.assignDriverModal.emptyTitle')}>
              {t('marketplace.provider.assignDriverModal.emptyBody')}
            </AlertBanner>
          ) : (
            <Select
              label={t('marketplace.provider.assignDriverModal.selectLabel')}
              value={selectedDriverUid}
              onChange={(e) => setSelectedDriverUid(e.target.value)}
              options={availableDrivers.map((d) => ({
                value: d.uid,
                label: `${d.fullName} · ${d.licenseNumber} · ${d.phone}`,
              }))}
            />
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="ghost"
              onClick={() => setAssignBooking(null)}
              disabled={assigningDriver}
            >
              {t('marketplace.actions.cancel')}
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={assigningDriver}
              disabled={loadingDrivers || availableDrivers.length === 0}
            >
              {t('marketplace.provider.actions.assignDriver')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
