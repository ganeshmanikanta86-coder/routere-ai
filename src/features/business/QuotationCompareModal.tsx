import { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AlertBanner, Button, Modal, Select, StatusBadge } from '@/components/ui';
import { isEligibleForQuotations } from '@/constants/marketplace';
import { bookingService } from '@/services';
import type { Quotation, ShipmentWithPrivateDetails } from '@/types';
import { formatCurrencyINR, formatWeightKg } from '@/utils/formatters';

interface QuotationCompareModalProps {
  open: boolean;
  shipment: ShipmentWithPrivateDetails | null;
  quotations: Quotation[];
  businessOwnerUid: string;
  onClose: () => void;
  onBooked: (message: string) => void;
}

type SortKey = 'lowest_price' | 'earliest_pickup';

export function QuotationCompareModal({
  open,
  shipment,
  quotations,
  businessOwnerUid,
  onClose,
  onBooked,
}: QuotationCompareModalProps) {
  const { t } = useTranslation();
  const [sortBy, setSortBy] = useState<SortKey>('lowest_price');
  const [selectedQuotation, setSelectedQuotation] = useState<Quotation | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sortedQuotations = useMemo(() => {
    return [...quotations].sort((a, b) => {
      if (sortBy === 'earliest_pickup') {
        return a.estimatedPickupDate.localeCompare(b.estimatedPickupDate);
      }
      return a.totalPrice - b.totalPrice;
    });
  }, [quotations, sortBy]);

  if (!shipment) {
    return null;
  }

  const canBookShipment =
    shipment.activeBookingId === null && isEligibleForQuotations(shipment.status);

  const handleConfirmBooking = async () => {
    if (!selectedQuotation) return;
    setError(null);
    setIsConfirming(true);

    try {
      await bookingService.confirmBookingFromQuotation(
        businessOwnerUid,
        shipment.id,
        selectedQuotation.id,
      );
      setSelectedQuotation(null);
      onBooked(t('marketplace.business.messages.bookingConfirmed'));
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('marketplace.errors.unexpected'));
    } finally {
      setIsConfirming(false);
    }
  };

  const handleModalClose = () => {
    if (isConfirming) return;
    setSelectedQuotation(null);
    setError(null);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleModalClose}
      title={t('marketplace.business.quotations.modalTitle', {
        code: shipment.shipmentCode,
      })}
      subtitle={`${shipment.pickupVillageTown} -> ${shipment.destinationVillageTown} · ${formatWeightKg(shipment.weightKg)}`}
      size="xl"
    >
      <div className="space-y-5">
        {error && (
          <AlertBanner tone="error" title={t('marketplace.errors.actionFailed')}>
            {error}
          </AlertBanner>
        )}

        {selectedQuotation ? (
          <div className="space-y-5 rounded-md border border-forest/30 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-4">
              <div className="space-y-1">
                <p className="font-mono-data text-xs font-semibold uppercase tracking-widest text-terracotta-hover">
                  {t('marketplace.business.bookingConfirm.eyebrow')}
                </p>
                <h3 className="font-display text-xl font-bold text-forest">
                  {t('marketplace.business.bookingConfirm.title')}
                </h3>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedQuotation(null)}
                disabled={isConfirming}
                leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
              >
                {t('marketplace.business.bookingConfirm.backToComparison')}
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 text-sm">
              <div className="rounded-md border border-hairline bg-sand-light p-4 space-y-2">
                <p className="font-mono-data text-[11px] uppercase text-charcoal-muted">
                  {t('marketplace.business.bookingConfirm.providerVehicle')}
                </p>
                <p className="font-display text-base font-bold text-forest">
                  {selectedQuotation.providerCompanyName}
                </p>
                <StatusBadge
                  domain="verification"
                  status={selectedQuotation.providerVerificationStatus}
                />
                <p className="text-xs text-charcoal">
                  {selectedQuotation.vehicleRegistration} ·{' '}
                  {t(`marketplace.vehicleTypes.${selectedQuotation.vehicleType}`)} (
                  {formatWeightKg(selectedQuotation.vehicleCapacityKg)})
                </p>
                <p className="font-mono-data text-xs text-charcoal-muted">
                  {t('marketplace.fields.estimatedPickup')}: {selectedQuotation.estimatedPickupDate}{' '}
                  · {t('marketplace.fields.estimatedDelivery')}:{' '}
                  {selectedQuotation.estimatedDeliveryDate}
                </p>
              </div>

              <div className="rounded-md border border-hairline bg-ivory p-4 space-y-2.5">
                <p className="font-mono-data text-[11px] uppercase text-charcoal-muted">
                  {t('marketplace.business.bookingConfirm.priceSummary')}
                </p>
                <div className="flex justify-between text-xs">
                  <span className="text-charcoal-muted">
                    {t('marketplace.fields.offeredPrice')}
                  </span>
                  <span className="font-mono-data text-charcoal">
                    {formatCurrencyINR(selectedQuotation.offeredPrice)}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-charcoal-muted">
                    {t('marketplace.fields.additionalCharges')}
                  </span>
                  <span className="font-mono-data text-charcoal">
                    {formatCurrencyINR(selectedQuotation.additionalCharges)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-hairline pt-2 text-base font-bold text-forest">
                  <span>{t('marketplace.fields.totalPrice')}</span>
                  <span className="font-mono-data">
                    {formatCurrencyINR(selectedQuotation.totalPrice)}
                  </span>
                </div>
              </div>
            </div>

            <AlertBanner tone="info" title={t('marketplace.business.bookingConfirm.noPaymentTitle')}>
              {t('marketplace.business.bookingConfirm.noPaymentBody')}
            </AlertBanner>

            <div className="flex flex-wrap justify-end gap-3 border-t border-hairline pt-4">
              <Button
                variant="secondary"
                onClick={() => setSelectedQuotation(null)}
                disabled={isConfirming}
              >
                {t('marketplace.actions.cancel')}
              </Button>
              <Button
                variant="accent"
                isLoading={isConfirming}
                onClick={() => {
                  void handleConfirmBooking();
                }}
                leftIcon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
              >
                {t('marketplace.business.bookingConfirm.confirmButton')}
              </Button>
            </div>
          </div>
        ) : sortedQuotations.length === 0 ? (
          <div className="rounded-md border border-hairline bg-white p-8 text-center text-sm text-charcoal-muted">
            {t('marketplace.business.quotations.empty')}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-charcoal-muted">
                {t('marketplace.business.quotations.countNote', {
                  count: sortedQuotations.length,
                })}
              </p>
              <div className="w-56">
                <Select
                  label={t('marketplace.filters.sortBy')}
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortKey)}
                  options={[
                    {
                      value: 'lowest_price',
                      label: t('marketplace.business.quotations.sortLowestPrice'),
                    },
                    {
                      value: 'earliest_pickup',
                      label: t('marketplace.business.quotations.sortEarliestPickup'),
                    },
                  ]}
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-md border border-hairline bg-white">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="border-b border-hairline bg-sand-light font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
                  <tr>
                    <th className="px-4 py-3">{t('marketplace.fields.provider')}</th>
                    <th className="px-4 py-3">{t('marketplace.fields.vehicle')}</th>
                    <th className="px-4 py-3">{t('marketplace.fields.schedule')}</th>
                    <th className="px-4 py-3">{t('marketplace.fields.pricingBreakdown')}</th>
                    <th className="px-4 py-3">{t('marketplace.fields.message')}</th>
                    <th className="px-4 py-3 text-right">{t('marketplace.fields.action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {sortedQuotations.map((q) => (
                    <tr key={q.id} className="align-top">
                      <td className="px-4 py-4 space-y-1.5">
                        <p className="font-display font-bold text-forest">
                          {q.providerCompanyName}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge
                            domain="verification"
                            status={q.providerVerificationStatus}
                          />
                          <StatusBadge domain="quotation" status={q.status} />
                        </div>
                        {typeof q.providerRating === 'number' && (
                          <p className="font-mono-data text-xs text-charcoal-muted">
                            {t('marketplace.fields.ratingValue', {
                              rating: q.providerRating.toFixed(1),
                            })}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-4 text-xs space-y-1">
                        <p className="font-semibold text-charcoal">
                          {t(`marketplace.vehicleTypes.${q.vehicleType}`)}
                        </p>
                        <p className="font-mono-data text-charcoal-muted">
                          {formatWeightKg(q.vehicleCapacityKg)}
                        </p>
                        <p className="font-mono-data text-charcoal-muted">
                          {q.vehicleRegistration}
                        </p>
                      </td>

                      <td className="px-4 py-4 font-mono-data text-xs space-y-1">
                        <p>
                          <span className="text-charcoal-muted">
                            {t('marketplace.fields.pickupShort')}:{' '}
                          </span>
                          {q.estimatedPickupDate}
                        </p>
                        <p>
                          <span className="text-charcoal-muted">
                            {t('marketplace.fields.deliveryShort')}:{' '}
                          </span>
                          {q.estimatedDeliveryDate}
                        </p>
                      </td>

                      <td className="px-4 py-4 font-mono-data text-xs space-y-1">
                        <p className="text-sm font-bold text-forest">
                          {formatCurrencyINR(q.totalPrice)}
                        </p>
                        <p className="text-charcoal-muted">
                          {t('marketplace.fields.baseShort')}: {formatCurrencyINR(q.offeredPrice)}
                        </p>
                        <p className="text-charcoal-muted">
                          {t('marketplace.fields.extraShort')}:{' '}
                          {formatCurrencyINR(q.additionalCharges)}
                        </p>
                      </td>

                      <td className="px-4 py-4 text-xs text-charcoal-muted max-w-xs">
                        {q.message || '—'}
                      </td>

                      <td className="px-4 py-4 text-right">
                        {q.status === 'pending' && canBookShipment ? (
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => setSelectedQuotation(q)}
                          >
                            {t('marketplace.business.actions.selectAndBook')}
                          </Button>
                        ) : (
                          <span className="font-mono-data text-xs text-charcoal-muted">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
