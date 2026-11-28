import { useTranslation } from 'react-i18next';
import { Button, Modal, StatusBadge } from '@/components/ui';
import { isEditableShipment } from '@/constants/marketplace';
import type { Booking, ShipmentWithPrivateDetails } from '@/types';
import { formatCurrencyINR, formatWeightKg } from '@/utils/formatters';

interface ShipmentDetailModalProps {
  shipment: ShipmentWithPrivateDetails | null;
  booking: Booking | null;
  quotationCount: number;
  onClose: () => void;
  onEdit: (shipment: ShipmentWithPrivateDetails) => void;
  onCompareQuotes: (shipment: ShipmentWithPrivateDetails) => void;
}

export function ShipmentDetailModal({
  shipment,
  booking,
  quotationCount,
  onClose,
  onEdit,
  onCompareQuotes,
}: ShipmentDetailModalProps) {
  const { t } = useTranslation();

  if (!shipment) {
    return null;
  }

  return (
    <Modal
      open={Boolean(shipment)}
      onClose={onClose}
      title={`${shipment.shipmentCode} · ${shipment.title}`}
      subtitle={t(`marketplace.categories.${shipment.cargoCategory}`)}
      size="lg"
    >
      <div className="space-y-6 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-hairline bg-white px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge domain="shipment" status={shipment.status} />
            <span className="font-mono-data text-xs text-charcoal-muted">
              {t(`marketplace.loadTypes.${shipment.loadType}`)}
            </span>
          </div>
          <span className="font-mono-data text-xs font-semibold text-forest">
            {t('marketplace.business.quotationCountLabel', { count: quotationCount })}
          </span>
        </div>

        <p className="leading-relaxed text-charcoal">{shipment.cargoDescription}</p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-md border border-hairline bg-white p-4 space-y-1.5">
            <p className="font-mono-data text-[11px] font-semibold uppercase tracking-wider text-terracotta-hover">
              {t('marketplace.fields.pickup')}
            </p>
            <p className="font-semibold text-forest">
              {shipment.pickupVillageTown}, {shipment.pickupDistrict}, {shipment.pickupState}
            </p>
            {shipment.privateDetails?.pickupAddress && (
              <p className="text-xs text-charcoal-muted">{shipment.privateDetails.pickupAddress}</p>
            )}
          </div>

          <div className="rounded-md border border-hairline bg-white p-4 space-y-1.5">
            <p className="font-mono-data text-[11px] font-semibold uppercase tracking-wider text-terracotta-hover">
              {t('marketplace.fields.destination')}
            </p>
            <p className="font-semibold text-forest">
              {shipment.destinationVillageTown}, {shipment.destinationDistrict},{' '}
              {shipment.destinationState}
            </p>
            {shipment.privateDetails?.destinationAddress && (
              <p className="text-xs text-charcoal-muted">
                {shipment.privateDetails.destinationAddress}
              </p>
            )}
          </div>
        </div>

        <dl className="grid gap-4 rounded-md border border-hairline bg-white p-4 sm:grid-cols-3">
          <div>
            <dt className="font-mono-data text-[11px] uppercase text-charcoal-muted">
              {t('marketplace.fields.weightKg')}
            </dt>
            <dd className="mt-0.5 font-mono-data font-semibold text-forest">
              {formatWeightKg(shipment.weightKg)}
            </dd>
          </div>
          <div>
            <dt className="font-mono-data text-[11px] uppercase text-charcoal-muted">
              {t('marketplace.fields.dimensions')}
            </dt>
            <dd className="mt-0.5 font-mono-data text-charcoal">
              {shipment.dimensionsCm.length} × {shipment.dimensionsCm.width} ×{' '}
              {shipment.dimensionsCm.height} cm
            </dd>
          </div>
          <div>
            <dt className="font-mono-data text-[11px] uppercase text-charcoal-muted">
              {t('marketplace.fields.packageCount')}
            </dt>
            <dd className="mt-0.5 font-mono-data text-charcoal">{shipment.packageCount}</dd>
          </div>
          <div>
            <dt className="font-mono-data text-[11px] uppercase text-charcoal-muted">
              {t('marketplace.fields.requiredVehicleType')}
            </dt>
            <dd className="mt-0.5 text-charcoal">
              {t(`marketplace.vehicleTypes.${shipment.requiredVehicleType}`)}
            </dd>
          </div>
          <div>
            <dt className="font-mono-data text-[11px] uppercase text-charcoal-muted">
              {t('marketplace.fields.pickupDate')}
            </dt>
            <dd className="mt-0.5 font-mono-data text-charcoal">{shipment.pickupDate}</dd>
          </div>
          <div>
            <dt className="font-mono-data text-[11px] uppercase text-charcoal-muted">
              {t('marketplace.fields.deliveryDeadline')}
            </dt>
            <dd className="mt-0.5 font-mono-data text-charcoal">{shipment.deliveryDeadline}</dd>
          </div>
        </dl>

        {shipment.specialHandling && (
          <div className="rounded-md border border-hairline bg-sand-light px-4 py-3 text-xs">
            <span className="font-mono-data font-semibold uppercase text-forest">
              {t('marketplace.fields.specialHandling')}:{' '}
            </span>
            <span className="text-charcoal">{shipment.specialHandling}</span>
          </div>
        )}

        {shipment.privateDetails && (
          <div className="rounded-md border border-hairline bg-white px-4 py-3 text-xs flex flex-wrap justify-between gap-2">
            <span>
              <strong>{t('marketplace.fields.contactPerson')}:</strong>{' '}
              {shipment.privateDetails.contactPerson}
            </span>
            <span className="font-mono-data">
              <strong>{t('marketplace.fields.contactPhone')}:</strong>{' '}
              {shipment.privateDetails.contactPhone}
            </span>
          </div>
        )}

        {booking && (
          <div className="rounded-md border border-forest/25 bg-forest/5 p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono-data text-xs font-semibold uppercase text-forest">
                {booking.bookingCode} · {booking.providerCompanyName}
              </span>
              <StatusBadge domain="booking" status={booking.status} />
            </div>
            <p className="text-xs text-charcoal-muted">
              {booking.vehicleRegistration} ({t(`marketplace.vehicleTypes.${booking.vehicleType}`)}) ·{' '}
              <strong className="font-mono-data text-forest">
                {formatCurrencyINR(booking.finalAgreedPrice)}
              </strong>
            </p>
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-3 border-t border-hairline pt-4">
          {isEditableShipment(shipment.status) && (
            <Button
              variant="secondary"
              onClick={() => {
                onClose();
                onEdit(shipment);
              }}
            >
              {t('marketplace.actions.editShipment')}
            </Button>
          )}
          {quotationCount > 0 && (
            <Button
              variant="primary"
              onClick={() => {
                onClose();
                onCompareQuotes(shipment);
              }}
            >
              {t('marketplace.business.actions.compareQuotations')}
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            {t('marketplace.actions.close')}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
