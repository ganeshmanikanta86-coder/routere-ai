import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertBanner, Button, Input, Modal, Select } from '@/components/ui';
import {
  FUEL_TYPES,
  VEHICLE_AVAILABILITY_OPTIONS,
  VEHICLE_TYPES,
} from '@/constants/marketplace';
import { vehicleService } from '@/services';
import type {
  FuelType,
  Vehicle,
  VehicleAvailabilityStatus,
  VehiclePayload,
  VehicleType,
} from '@/types';

interface VehicleFormModalProps {
  open: boolean;
  onClose: () => void;
  providerUid: string;
  editingVehicle: Vehicle | null;
  onSaved: (message: string) => void;
}

export function VehicleFormModal({
  open,
  onClose,
  providerUid,
  editingVehicle,
  onSaved,
}: VehicleFormModalProps) {
  const { t } = useTranslation();

  const [registrationNumber, setRegistrationNumber] = useState(
    editingVehicle?.registrationNumber ?? '',
  );
  const [vehicleType, setVehicleType] = useState<VehicleType>(
    editingVehicle?.vehicleType ?? 'lcv',
  );
  const [maxLoadCapacityKg, setMaxLoadCapacityKg] = useState(
    editingVehicle ? String(editingVehicle.maxLoadCapacityKg) : '',
  );
  const [lengthCm, setLengthCm] = useState(
    editingVehicle ? String(editingVehicle.dimensionsCm.length) : '',
  );
  const [widthCm, setWidthCm] = useState(
    editingVehicle ? String(editingVehicle.dimensionsCm.width) : '',
  );
  const [heightCm, setHeightCm] = useState(
    editingVehicle ? String(editingVehicle.dimensionsCm.height) : '',
  );
  const [fuelType, setFuelType] = useState<FuelType>(editingVehicle?.fuelType ?? 'diesel');
  const [serviceArea, setServiceArea] = useState(editingVehicle?.serviceArea ?? '');
  const [availabilityStatus, setAvailabilityStatus] = useState<VehicleAvailabilityStatus>(
    editingVehicle?.availabilityStatus ?? 'available',
  );
  const [isActive, setIsActive] = useState<boolean>(editingVehicle?.isActive ?? true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!registrationNumber.trim() || !serviceArea.trim()) {
      setError(t('marketplace.validation.completeRequiredFields'));
      return;
    }

    const cap = Number(maxLoadCapacityKg);
    const l = Number(lengthCm);
    const w = Number(widthCm);
    const h = Number(heightCm);

    if (!Number.isFinite(cap) || cap <= 0) {
      setError(t('marketplace.validation.invalidCapacity'));
      return;
    }
    if (!Number.isFinite(l) || l <= 0 || !Number.isFinite(w) || w <= 0 || !Number.isFinite(h) || h <= 0) {
      setError(t('marketplace.validation.invalidDimensions'));
      return;
    }

    setIsSaving(true);
    const payload: VehiclePayload = {
      registrationNumber,
      vehicleType,
      maxLoadCapacityKg: cap,
      lengthCm: l,
      widthCm: w,
      heightCm: h,
      fuelType,
      serviceArea,
      availabilityStatus,
      isActive,
    };

    try {
      if (editingVehicle) {
        await vehicleService.updateVehicle(editingVehicle.id, payload);
        onSaved(t('marketplace.provider.messages.vehicleUpdated'));
      } else {
        await vehicleService.createVehicle(providerUid, payload);
        onSaved(t('marketplace.provider.messages.vehicleAdded'));
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('marketplace.errors.unexpected'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        editingVehicle
          ? t('marketplace.provider.vehicles.editTitle')
          : t('marketplace.provider.vehicles.addTitle')
      }
      size="lg"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {error && (
          <AlertBanner tone="error" title={t('marketplace.errors.validationTitle')}>
            {error}
          </AlertBanner>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t('marketplace.provider.vehicles.registrationNumber')}
            value={registrationNumber}
            onChange={(e) => setRegistrationNumber(e.target.value)}
            placeholder="e.g. MH15 AB 4021"
            required
          />
          <Select
            label={t('marketplace.fields.vehicleType')}
            value={vehicleType}
            onChange={(e) => setVehicleType(e.target.value as VehicleType)}
            options={VEHICLE_TYPES.map((vt) => ({
              value: vt,
              label: t(`marketplace.vehicleTypes.${vt}`),
            }))}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <Input
            label={t('marketplace.provider.vehicles.maxCapacityKg')}
            type="number"
            min="1"
            step="any"
            value={maxLoadCapacityKg}
            onChange={(e) => setMaxLoadCapacityKg(e.target.value)}
            required
          />
          <Input
            label={t('marketplace.fields.lengthCm')}
            type="number"
            min="1"
            step="any"
            value={lengthCm}
            onChange={(e) => setLengthCm(e.target.value)}
            required
          />
          <Input
            label={t('marketplace.fields.widthCm')}
            type="number"
            min="1"
            step="any"
            value={widthCm}
            onChange={(e) => setWidthCm(e.target.value)}
            required
          />
          <Input
            label={t('marketplace.fields.heightCm')}
            type="number"
            min="1"
            step="any"
            value={heightCm}
            onChange={(e) => setHeightCm(e.target.value)}
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Select
            label={t('marketplace.provider.vehicles.fuelType')}
            value={fuelType}
            onChange={(e) => setFuelType(e.target.value as FuelType)}
            options={FUEL_TYPES.map((ft) => ({
              value: ft,
              label: t(`marketplace.fuelTypes.${ft}`),
            }))}
          />
          <Input
            label={t('marketplace.provider.vehicles.serviceArea')}
            value={serviceArea}
            onChange={(e) => setServiceArea(e.target.value)}
            placeholder="e.g. Nashik - Pune"
            required
          />
          <Select
            label={t('marketplace.provider.vehicles.availabilityStatus')}
            value={availabilityStatus}
            onChange={(e) =>
              setAvailabilityStatus(e.target.value as VehicleAvailabilityStatus)
            }
            options={VEHICLE_AVAILABILITY_OPTIONS.map((st) => ({
              value: st,
              label: t(`marketplace.statuses.vehicle.${st}`),
            }))}
          />
        </div>

        <label className="flex items-center gap-2.5 text-sm text-charcoal cursor-pointer">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border-hairline accent-forest"
          />
          <span>{t('marketplace.provider.vehicles.activeCheckbox')}</span>
        </label>

        <div className="flex justify-end gap-3 border-t border-hairline pt-4">
          <Button variant="ghost" onClick={onClose} disabled={isSaving}>
            {t('marketplace.actions.cancel')}
          </Button>
          <Button type="submit" variant="primary" isLoading={isSaving}>
            {editingVehicle
              ? t('marketplace.actions.saveChanges')
              : t('marketplace.provider.vehicles.addButton')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
