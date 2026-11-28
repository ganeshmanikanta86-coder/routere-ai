import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertBanner, Button, Input, Modal, Select, Textarea } from '@/components/ui';
import { CARGO_CATEGORIES, LOAD_TYPES, VEHICLE_TYPES } from '@/constants/marketplace';
import { shipmentService } from '@/services';
import type {
  CargoCategory,
  LoadType,
  ShipmentFormPayload,
  ShipmentWithPrivateDetails,
  UserProfile,
  VehicleType,
} from '@/types';

interface ShipmentFormModalProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  editingShipment: ShipmentWithPrivateDetails | null;
  onSaved: (message: string) => void;
}

interface FormState {
  title: string;
  cargoDescription: string;
  cargoCategory: CargoCategory;
  loadType: LoadType;
  pickupAddress: string;
  pickupVillageTown: string;
  pickupDistrict: string;
  pickupState: string;
  destinationAddress: string;
  destinationVillageTown: string;
  destinationDistrict: string;
  destinationState: string;
  weightKg: string;
  lengthCm: string;
  widthCm: string;
  heightCm: string;
  packageCount: string;
  requiredVehicleType: VehicleType;
  pickupDate: string;
  deliveryDeadline: string;
  specialHandling: string;
  contactPerson: string;
  contactPhone: string;
}

function createInitialState(
  profile: UserProfile,
  editing: ShipmentWithPrivateDetails | null,
): FormState {
  if (editing) {
    return {
      title: editing.title,
      cargoDescription: editing.cargoDescription,
      cargoCategory: editing.cargoCategory,
      loadType: editing.loadType,
      pickupAddress: editing.privateDetails?.pickupAddress ?? '',
      pickupVillageTown: editing.pickupVillageTown,
      pickupDistrict: editing.pickupDistrict,
      pickupState: editing.pickupState,
      destinationAddress: editing.privateDetails?.destinationAddress ?? '',
      destinationVillageTown: editing.destinationVillageTown,
      destinationDistrict: editing.destinationDistrict,
      destinationState: editing.destinationState,
      weightKg: String(editing.weightKg),
      lengthCm: String(editing.dimensionsCm.length),
      widthCm: String(editing.dimensionsCm.width),
      heightCm: String(editing.dimensionsCm.height),
      packageCount: String(editing.packageCount),
      requiredVehicleType: editing.requiredVehicleType,
      pickupDate: editing.pickupDate,
      deliveryDeadline: editing.deliveryDeadline,
      specialHandling: editing.specialHandling,
      contactPerson: editing.privateDetails?.contactPerson ?? profile.fullName,
      contactPhone: editing.privateDetails?.contactPhone ?? profile.phone,
    };
  }

  return {
    title: '',
    cargoDescription: '',
    cargoCategory: 'agricultural_produce',
    loadType: 'partial_load',
    pickupAddress: '',
    pickupVillageTown: '',
    pickupDistrict: '',
    pickupState: '',
    destinationAddress: '',
    destinationVillageTown: '',
    destinationDistrict: '',
    destinationState: '',
    weightKg: '',
    lengthCm: '',
    widthCm: '',
    heightCm: '',
    packageCount: '1',
    requiredVehicleType: 'lcv',
    pickupDate: '',
    deliveryDeadline: '',
    specialHandling: '',
    contactPerson: profile.fullName,
    contactPhone: profile.phone,
  };
}

export function ShipmentFormModal({
  open,
  onClose,
  profile,
  editingShipment,
  onSaved,
}: ShipmentFormModalProps) {
  const { t } = useTranslation();
  const [form, setForm] = useState<FormState>(() =>
    createInitialState(profile, editingShipment),
  );
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const updateField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (error) setError(null);
  };

  const validate = (): string | null => {
    const requiredTextFields: (keyof FormState)[] = [
      'title',
      'cargoDescription',
      'pickupAddress',
      'pickupVillageTown',
      'pickupDistrict',
      'pickupState',
      'destinationAddress',
      'destinationVillageTown',
      'destinationDistrict',
      'destinationState',
      'pickupDate',
      'deliveryDeadline',
      'contactPerson',
      'contactPhone',
    ];

    for (const field of requiredTextFields) {
      if (!form[field].trim()) {
        return t('marketplace.validation.completeRequiredFields');
      }
    }

    const weight = Number(form.weightKg);
    const length = Number(form.lengthCm);
    const width = Number(form.widthCm);
    const height = Number(form.heightCm);
    const packages = Number(form.packageCount);

    if (!Number.isFinite(weight) || weight <= 0) {
      return t('marketplace.validation.invalidWeight');
    }
    if (
      !Number.isFinite(length) ||
      length <= 0 ||
      !Number.isFinite(width) ||
      width <= 0 ||
      !Number.isFinite(height) ||
      height <= 0
    ) {
      return t('marketplace.validation.invalidDimensions');
    }
    if (!Number.isInteger(packages) || packages < 1) {
      return t('marketplace.validation.invalidPackages');
    }
    if (form.deliveryDeadline < form.pickupDate) {
      return t('marketplace.validation.deadlineBeforePickup');
    }
    return null;
  };

  const submitForm = async (targetStatus: 'draft' | 'open') => {
    const validationMsg = validate();
    if (validationMsg) {
      setError(validationMsg);
      return;
    }

    setError(null);
    setIsSaving(true);

    const payload: ShipmentFormPayload = {
      title: form.title,
      cargoDescription: form.cargoDescription,
      cargoCategory: form.cargoCategory,
      loadType: form.loadType,
      pickupAddress: form.pickupAddress,
      pickupVillageTown: form.pickupVillageTown,
      pickupDistrict: form.pickupDistrict,
      pickupState: form.pickupState,
      destinationAddress: form.destinationAddress,
      destinationVillageTown: form.destinationVillageTown,
      destinationDistrict: form.destinationDistrict,
      destinationState: form.destinationState,
      weightKg: Number(form.weightKg),
      lengthCm: Number(form.lengthCm),
      widthCm: Number(form.widthCm),
      heightCm: Number(form.heightCm),
      packageCount: Number(form.packageCount),
      requiredVehicleType: form.requiredVehicleType,
      pickupDate: form.pickupDate,
      deliveryDeadline: form.deliveryDeadline,
      specialHandling: form.specialHandling,
      contactPerson: form.contactPerson,
      contactPhone: form.contactPhone,
      targetStatus,
    };

    try {
      if (editingShipment) {
        await shipmentService.updateShipment(editingShipment, profile.uid, payload);
        onSaved(t('marketplace.business.messages.shipmentUpdated'));
      } else {
        await shipmentService.createShipment(profile.uid, payload);
        onSaved(
          targetStatus === 'draft'
            ? t('marketplace.business.messages.shipmentDraftSaved')
            : t('marketplace.business.messages.shipmentPublished'),
        );
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('marketplace.errors.unexpected'));
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublishSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitForm('open');
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        editingShipment
          ? t('marketplace.business.form.editTitle')
          : t('marketplace.business.form.createTitle')
      }
      subtitle={t('marketplace.business.form.subtitle')}
      size="xl"
    >
      <form onSubmit={handlePublishSubmit} noValidate className="space-y-6">
        {error && (
          <AlertBanner tone="error" title={t('marketplace.errors.validationTitle')}>
            {error}
          </AlertBanner>
        )}

        <div className="space-y-4">
          <h3 className="font-mono-data text-xs font-semibold uppercase tracking-widest text-terracotta-hover">
            {t('marketplace.business.form.sections.cargo')}
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={t('marketplace.fields.shipmentTitle')}
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder={t('marketplace.placeholders.shipmentTitle')}
              required
            />
            <Select
              label={t('marketplace.fields.cargoCategory')}
              value={form.cargoCategory}
              onChange={(e) => updateField('cargoCategory', e.target.value as CargoCategory)}
              options={CARGO_CATEGORIES.map((cat) => ({
                value: cat,
                label: t(`marketplace.categories.${cat}`),
              }))}
            />
          </div>

          <Textarea
            label={t('marketplace.fields.cargoDescription')}
            value={form.cargoDescription}
            onChange={(e) => updateField('cargoDescription', e.target.value)}
            placeholder={t('marketplace.placeholders.cargoDescription')}
            required
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label={t('marketplace.fields.loadType')}
              value={form.loadType}
              onChange={(e) => updateField('loadType', e.target.value as LoadType)}
              options={LOAD_TYPES.map((lt) => ({
                value: lt,
                label: t(`marketplace.loadTypes.${lt}`),
              }))}
            />
            <Select
              label={t('marketplace.fields.requiredVehicleType')}
              value={form.requiredVehicleType}
              onChange={(e) => updateField('requiredVehicleType', e.target.value as VehicleType)}
              options={VEHICLE_TYPES.map((vt) => ({
                value: vt,
                label: t(`marketplace.vehicleTypes.${vt}`),
              }))}
            />
          </div>
        </div>

        <div className="grid gap-6 border-t border-hairline pt-5 lg:grid-cols-2">
          <div className="space-y-4">
            <h3 className="font-mono-data text-xs font-semibold uppercase tracking-widest text-terracotta-hover">
              {t('marketplace.business.form.sections.pickup')}
            </h3>
            <Input
              label={t('marketplace.fields.pickupAddress')}
              value={form.pickupAddress}
              onChange={(e) => updateField('pickupAddress', e.target.value)}
              helperText={t('marketplace.business.form.privateAddressHint')}
              required
            />
            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                label={t('marketplace.fields.villageTown')}
                value={form.pickupVillageTown}
                onChange={(e) => updateField('pickupVillageTown', e.target.value)}
                required
              />
              <Input
                label={t('marketplace.fields.district')}
                value={form.pickupDistrict}
                onChange={(e) => updateField('pickupDistrict', e.target.value)}
                required
              />
              <Input
                label={t('marketplace.fields.state')}
                value={form.pickupState}
                onChange={(e) => updateField('pickupState', e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-mono-data text-xs font-semibold uppercase tracking-widest text-terracotta-hover">
              {t('marketplace.business.form.sections.destination')}
            </h3>
            <Input
              label={t('marketplace.fields.destinationAddress')}
              value={form.destinationAddress}
              onChange={(e) => updateField('destinationAddress', e.target.value)}
              helperText={t('marketplace.business.form.privateAddressHint')}
              required
            />
            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                label={t('marketplace.fields.villageTown')}
                value={form.destinationVillageTown}
                onChange={(e) => updateField('destinationVillageTown', e.target.value)}
                required
              />
              <Input
                label={t('marketplace.fields.district')}
                value={form.destinationDistrict}
                onChange={(e) => updateField('destinationDistrict', e.target.value)}
                required
              />
              <Input
                label={t('marketplace.fields.state')}
                value={form.destinationState}
                onChange={(e) => updateField('destinationState', e.target.value)}
                required
              />
            </div>
          </div>
        </div>

        <div className="space-y-4 border-t border-hairline pt-5">
          <h3 className="font-mono-data text-xs font-semibold uppercase tracking-widest text-terracotta-hover">
            {t('marketplace.business.form.sections.measurementsSchedule')}
          </h3>

          <div className="grid gap-4 sm:grid-cols-5">
            <Input
              label={t('marketplace.fields.weightKg')}
              type="number"
              min="1"
              step="any"
              value={form.weightKg}
              onChange={(e) => updateField('weightKg', e.target.value)}
              required
            />
            <Input
              label={t('marketplace.fields.lengthCm')}
              type="number"
              min="1"
              step="any"
              value={form.lengthCm}
              onChange={(e) => updateField('lengthCm', e.target.value)}
              required
            />
            <Input
              label={t('marketplace.fields.widthCm')}
              type="number"
              min="1"
              step="any"
              value={form.widthCm}
              onChange={(e) => updateField('widthCm', e.target.value)}
              required
            />
            <Input
              label={t('marketplace.fields.heightCm')}
              type="number"
              min="1"
              step="any"
              value={form.heightCm}
              onChange={(e) => updateField('heightCm', e.target.value)}
              required
            />
            <Input
              label={t('marketplace.fields.packageCount')}
              type="number"
              min="1"
              step="1"
              value={form.packageCount}
              onChange={(e) => updateField('packageCount', e.target.value)}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={t('marketplace.fields.pickupDate')}
              type="date"
              value={form.pickupDate}
              onChange={(e) => updateField('pickupDate', e.target.value)}
              required
            />
            <Input
              label={t('marketplace.fields.deliveryDeadline')}
              type="date"
              value={form.deliveryDeadline}
              onChange={(e) => updateField('deliveryDeadline', e.target.value)}
              required
            />
          </div>

          <Input
            label={t('marketplace.fields.specialHandling')}
            value={form.specialHandling}
            onChange={(e) => updateField('specialHandling', e.target.value)}
            placeholder={t('marketplace.placeholders.specialHandling')}
          />
        </div>

        <div className="space-y-4 border-t border-hairline pt-5">
          <h3 className="font-mono-data text-xs font-semibold uppercase tracking-widest text-terracotta-hover">
            {t('marketplace.business.form.sections.contact')}
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={t('marketplace.fields.contactPerson')}
              value={form.contactPerson}
              onChange={(e) => updateField('contactPerson', e.target.value)}
              required
            />
            <Input
              label={t('marketplace.fields.contactPhone')}
              type="tel"
              value={form.contactPhone}
              onChange={(e) => updateField('contactPhone', e.target.value)}
              required
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-hairline pt-5">
          <Button variant="ghost" onClick={onClose} disabled={isSaving}>
            {t('marketplace.actions.cancel')}
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              void submitForm('draft');
            }}
            disabled={isSaving}
          >
            {t('marketplace.actions.saveDraft')}
          </Button>
          <Button type="submit" variant="primary" isLoading={isSaving}>
            {editingShipment
              ? t('marketplace.actions.saveChanges')
              : t('marketplace.actions.publishShipment')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
