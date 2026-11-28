import { useState } from 'react';
import { Pencil, Plus, Power } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, StatusBadge } from '@/components/ui';
import { vehicleService } from '@/services';
import type { Vehicle } from '@/types';
import { formatWeightKg } from '@/utils/formatters';
import { VehicleFormModal } from './VehicleFormModal';

interface VehicleManagementTabProps {
  providerUid: string;
  vehicles: Vehicle[];
  onUpdated: (message: string) => void;
  onError: (message: string) => void;
}

export function VehicleManagementTab({
  providerUid,
  vehicles,
  onUpdated,
  onError,
}: VehicleManagementTabProps) {
  const { t } = useTranslation();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const handleToggleActive = async (vehicle: Vehicle) => {
    setTogglingId(vehicle.id);
    try {
      await vehicleService.setVehicleActiveState(vehicle.id, !vehicle.isActive);
      onUpdated(
        vehicle.isActive
          ? t('marketplace.provider.messages.vehicleDeactivated')
          : t('marketplace.provider.messages.vehicleActivated'),
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : t('marketplace.errors.unexpected'));
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-charcoal-muted">
          {t('marketplace.provider.vehicles.subtitle')}
        </p>
        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            setEditingVehicle(null);
            setModalOpen(true);
          }}
          leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
        >
          {t('marketplace.provider.vehicles.addButton')}
        </Button>
      </div>

      {vehicles.length === 0 ? (
        <div className="rounded-md border border-hairline bg-white p-10 text-center space-y-3">
          <p className="font-display text-lg font-bold text-forest">
            {t('marketplace.provider.vehicles.emptyTitle')}
          </p>
          <p className="mx-auto max-w-md text-sm text-charcoal-muted">
            {t('marketplace.provider.vehicles.emptyBody')}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border border-hairline bg-white">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-hairline bg-sand-light font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
              <tr>
                <th className="px-4 py-3">
                  {t('marketplace.provider.vehicles.registrationNumber')}
                </th>
                <th className="px-4 py-3">{t('marketplace.fields.vehicleType')}</th>
                <th className="px-4 py-3">{t('marketplace.provider.vehicles.maxCapacityKg')}</th>
                <th className="px-4 py-3">{t('marketplace.fields.dimensions')}</th>
                <th className="px-4 py-3">{t('marketplace.provider.vehicles.serviceArea')}</th>
                <th className="px-4 py-3">{t('marketplace.fields.status')}</th>
                <th className="px-4 py-3 text-right">{t('marketplace.fields.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {vehicles.map((vehicle) => (
                <tr key={vehicle.id}>
                  <td className="px-4 py-4 font-mono-data text-xs font-bold text-forest">
                    {vehicle.registrationNumber}
                  </td>
                  <td className="px-4 py-4 text-xs">
                    <p className="font-medium text-charcoal">
                      {t(`marketplace.vehicleTypes.${vehicle.vehicleType}`)}
                    </p>
                    <p className="text-charcoal-muted">
                      {t(`marketplace.fuelTypes.${vehicle.fuelType}`)}
                    </p>
                  </td>
                  <td className="px-4 py-4 font-mono-data text-xs font-semibold text-charcoal">
                    {formatWeightKg(vehicle.maxLoadCapacityKg)}
                  </td>
                  <td className="px-4 py-4 font-mono-data text-xs text-charcoal-muted">
                    {vehicle.dimensionsCm.length} × {vehicle.dimensionsCm.width} ×{' '}
                    {vehicle.dimensionsCm.height} cm
                  </td>
                  <td className="px-4 py-4 text-xs text-charcoal">{vehicle.serviceArea}</td>
                  <td className="px-4 py-4">
                    <StatusBadge
                      domain="vehicle"
                      status={vehicle.isActive ? vehicle.availabilityStatus : 'inactive'}
                    />
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingVehicle(vehicle);
                          setModalOpen(true);
                        }}
                        aria-label={t('marketplace.provider.vehicles.editTitle')}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        isLoading={togglingId === vehicle.id}
                        onClick={() => {
                          void handleToggleActive(vehicle);
                        }}
                        aria-label={
                          vehicle.isActive
                            ? t('marketplace.provider.vehicles.deactivate')
                            : t('marketplace.provider.vehicles.activate')
                        }
                      >
                        <Power
                          className={
                            vehicle.isActive ? 'h-4 w-4 text-terracotta-hover' : 'h-4 w-4 text-forest'
                          }
                        />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <VehicleFormModal
          key={editingVehicle?.id ?? 'new-vehicle'}
          open={modalOpen}
          onClose={() => {
            setModalOpen(false);
            setEditingVehicle(null);
          }}
          providerUid={providerUid}
          editingVehicle={editingVehicle}
          onSaved={onUpdated}
        />
      )}
    </div>
  );
}
