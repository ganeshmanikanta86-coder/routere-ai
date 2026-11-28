import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, ConfirmDialog, StatusBadge } from '@/components/ui';
import { bookingService } from '@/services';
import type { Booking } from '@/types';
import { formatCurrencyINR } from '@/utils/formatters';

interface BusinessBookingsTabProps {
  bookings: Booking[];
  onUpdated: (message: string) => void;
  onError: (message: string) => void;
}

export function BusinessBookingsTab({
  bookings,
  onUpdated,
  onError,
}: BusinessBookingsTabProps) {
  const { t } = useTranslation();
  const [cancellingBooking, setCancellingBooking] = useState<Booking | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const handleConfirmCancel = async () => {
    if (!cancellingBooking) return;
    setIsUpdating(true);
    try {
      await bookingService.advanceBookingStatus(cancellingBooking.id, 'cancelled');
      setCancellingBooking(null);
      onUpdated(t('marketplace.business.messages.bookingCancelled'));
    } catch (err) {
      onError(err instanceof Error ? err.message : t('marketplace.errors.unexpected'));
    } finally {
      setIsUpdating(false);
    }
  };

  if (bookings.length === 0) {
    return (
      <div className="rounded-md border border-hairline bg-white p-10 text-center space-y-2">
        <p className="font-display text-lg font-bold text-forest">
          {t('marketplace.business.emptyBookingsTitle')}
        </p>
        <p className="mx-auto max-w-md text-sm text-charcoal-muted">
          {t('marketplace.business.emptyBookingsBody')}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-md border border-hairline bg-white">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="border-b border-hairline bg-sand-light font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
            <tr>
              <th className="px-4 py-3">{t('marketplace.fields.bookingCode')}</th>
              <th className="px-4 py-3">{t('marketplace.fields.shipment')}</th>
              <th className="px-4 py-3">{t('marketplace.fields.providerVehicle')}</th>
              <th className="px-4 py-3">{t('marketplace.fields.schedule')}</th>
              <th className="px-4 py-3">{t('marketplace.fields.agreedPrice')}</th>
              <th className="px-4 py-3">{t('marketplace.fields.status')}</th>
              <th className="px-4 py-3 text-right">{t('marketplace.fields.action')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {bookings.map((booking) => {
              const canCancel =
                booking.status === 'confirmed' || booking.status === 'provider_assigned';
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
                  <td className="px-4 py-4 text-right">
                    {canCancel ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setCancellingBooking(booking)}
                      >
                        {t('marketplace.actions.cancel')}
                      </Button>
                    ) : (
                      <span className="font-mono-data text-xs text-charcoal-muted">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={Boolean(cancellingBooking)}
        onClose={() => setCancellingBooking(null)}
        onConfirm={() => {
          void handleConfirmCancel();
        }}
        title={t('marketplace.business.cancelBookingDialog.title')}
        description={t('marketplace.business.cancelBookingDialog.description', {
          code: cancellingBooking?.bookingCode ?? '',
        })}
        confirmLabel={t('marketplace.actions.confirmCancel')}
        cancelLabel={t('marketplace.actions.keepBooking')}
        isLoading={isUpdating}
        variant="accent"
      />
    </div>
  );
}
