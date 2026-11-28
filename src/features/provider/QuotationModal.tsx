import { useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertBanner, Button, Input, Modal, Select, Textarea } from '@/components/ui';
import { quotationService } from '@/services';
import type { ProviderProfile, Quotation, Shipment, Vehicle } from '@/types';
import { formatWeightKg } from '@/utils/formatters';

interface QuotationModalProps {
  open: boolean;
  onClose: () => void;
  providerProfile: ProviderProfile | null;
  vehicles: Vehicle[];
  shipment: Shipment | null;
  editingQuotation: Quotation | null;
  onSaved: (message: string) => void;
}

export function QuotationModal({
  open,
  onClose,
  providerProfile,
  vehicles,
  shipment,
  editingQuotation,
  onSaved,
}: QuotationModalProps) {
  const { t } = useTranslation();

  const targetWeightKg = shipment?.weightKg ?? null;
  const eligibleVehicles = useMemo(
    () =>
      vehicles.filter(
        (v) => v.isActive && (targetWeightKg === null || v.maxLoadCapacityKg >= targetWeightKg),
      ),
    [vehicles, targetWeightKg],
  );

  const [vehicleId, setVehicleId] = useState(
    editingQuotation?.vehicleId ?? eligibleVehicles[0]?.id ?? '',
  );
  const [offeredPrice, setOfferedPrice] = useState(
    editingQuotation ? String(editingQuotation.offeredPrice) : '',
  );
  const [additionalCharges, setAdditionalCharges] = useState(
    editingQuotation ? String(editingQuotation.additionalCharges) : '0',
  );
  const [estimatedPickupDate, setEstimatedPickupDate] = useState(
    editingQuotation?.estimatedPickupDate ?? shipment?.pickupDate ?? '',
  );
  const [estimatedDeliveryDate, setEstimatedDeliveryDate] = useState(
    editingQuotation?.estimatedDeliveryDate ?? shipment?.deliveryDeadline ?? '',
  );
  const [message, setMessage] = useState(editingQuotation?.message ?? '');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedVehicle = eligibleVehicles.find((v) => v.id === vehicleId) ?? null;
  const totalPreview =
    (Number(offeredPrice) || 0) + (Number(additionalCharges) || 0);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!providerProfile) {
      setError(t('marketplace.provider.quotations.profileRequired'));
      return;
    }

    if (!selectedVehicle) {
      setError(t('marketplace.provider.quotations.noEligibleVehicle'));
      return;
    }

    const base = Number(offeredPrice);
    const extra = Number(additionalCharges || 0);
    if (!Number.isFinite(base) || base <= 0 || !Number.isFinite(extra) || extra < 0) {
      setError(t('marketplace.validation.invalidPrice'));
      return;
    }
    if (!estimatedPickupDate || !estimatedDeliveryDate) {
      setError(t('marketplace.validation.completeRequiredFields'));
      return;
    }
    if (estimatedDeliveryDate < estimatedPickupDate) {
      setError(t('marketplace.validation.deadlineBeforePickup'));
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingQuotation) {
        await quotationService.updateQuotation(
          editingQuotation,
          selectedVehicle,
          targetWeightKg,
          {
            vehicleId: selectedVehicle.id,
            offeredPrice: base,
            additionalCharges: extra,
            estimatedPickupDate,
            estimatedDeliveryDate,
            message,
          },
        );
        onSaved(t('marketplace.provider.messages.quotationUpdated'));
      } else if (shipment) {
        await quotationService.submitQuotation(providerProfile, selectedVehicle, shipment, {
          shipmentId: shipment.id,
          vehicleId: selectedVehicle.id,
          offeredPrice: base,
          additionalCharges: extra,
          estimatedPickupDate,
          estimatedDeliveryDate,
          message,
        });
        onSaved(t('marketplace.provider.messages.quotationSubmitted'));
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('marketplace.errors.unexpected'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const titleCode = editingQuotation?.shipmentCode ?? shipment?.shipmentCode ?? '';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        editingQuotation
          ? t('marketplace.provider.quotations.editTitle', { code: titleCode })
          : t('marketplace.provider.quotations.submitTitle', { code: titleCode })
      }
      subtitle={
        shipment
          ? `${shipment.pickupVillageTown} -> ${shipment.destinationVillageTown} · ${formatWeightKg(shipment.weightKg)}`
          : editingQuotation?.shipmentTitle
      }
      size="lg"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {error && (
          <AlertBanner tone="error" title={t('marketplace.errors.validationTitle')}>
            {error}
          </AlertBanner>
        )}

        {eligibleVehicles.length === 0 ? (
          <AlertBanner tone="warning" title={t('marketplace.provider.quotations.noVehicleTitle')}>
            {t('marketplace.provider.quotations.noEligibleVehicle')}
          </AlertBanner>
        ) : (
          <Select
            label={t('marketplace.provider.quotations.selectVehicle')}
            value={vehicleId}
            onChange={(e) => setVehicleId(e.target.value)}
            options={eligibleVehicles.map((v) => ({
              value: v.id,
              label: `${v.registrationNumber} · ${t(`marketplace.vehicleTypes.${v.vehicleType}`)} (${formatWeightKg(v.maxLoadCapacityKg)})`,
            }))}
          />
        )}

        {shipment &&
          selectedVehicle &&
          selectedVehicle.vehicleType !== shipment.requiredVehicleType && (
            <AlertBanner
              tone="info"
              title={t('marketplace.provider.quotations.vehicleTypeNoticeTitle')}
            >
              {t('marketplace.provider.quotations.vehicleTypeNoticeBody', {
                requested: t(`marketplace.vehicleTypes.${shipment.requiredVehicleType}`),
                selected: t(`marketplace.vehicleTypes.${selectedVehicle.vehicleType}`),
              })}
            </AlertBanner>
          )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t('marketplace.fields.offeredPriceINR')}
            type="number"
            min="1"
            step="any"
            value={offeredPrice}
            onChange={(e) => setOfferedPrice(e.target.value)}
            required
          />
          <Input
            label={t('marketplace.fields.additionalChargesINR')}
            type="number"
            min="0"
            step="any"
            value={additionalCharges}
            onChange={(e) => setAdditionalCharges(e.target.value)}
          />
        </div>

        <div className="rounded-md border border-hairline bg-sand-light px-4 py-2.5 flex items-center justify-between text-sm">
          <span className="font-medium text-charcoal">{t('marketplace.fields.totalPrice')}</span>
          <span className="font-mono-data text-base font-bold text-forest">
            ₹{totalPreview.toLocaleString('en-IN')}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t('marketplace.fields.estimatedPickup')}
            type="date"
            value={estimatedPickupDate}
            onChange={(e) => setEstimatedPickupDate(e.target.value)}
            required
          />
          <Input
            label={t('marketplace.fields.estimatedDelivery')}
            type="date"
            value={estimatedDeliveryDate}
            onChange={(e) => setEstimatedDeliveryDate(e.target.value)}
            required
          />
        </div>

        <Textarea
          label={t('marketplace.fields.message')}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={t('marketplace.provider.quotations.messagePlaceholder')}
        />

        <div className="flex justify-end gap-3 border-t border-hairline pt-4">
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            {t('marketplace.actions.cancel')}
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            disabled={eligibleVehicles.length === 0 || !providerProfile}
          >
            {editingQuotation
              ? t('marketplace.actions.saveChanges')
              : t('marketplace.provider.quotations.submitButton')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
