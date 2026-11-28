import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AlertBanner, Button, Input, Select, StatusBadge } from '@/components/ui';
import { CARGO_CATEGORIES, VEHICLE_TYPES } from '@/constants/marketplace';
import type {
  CargoCategory,
  ProviderProfile,
  Quotation,
  Shipment,
  Vehicle,
  VehicleType,
} from '@/types';
import { formatWeightKg } from '@/utils/formatters';

interface CargoMarketplaceTabProps {
  shipments: Shipment[];
  providerProfile: ProviderProfile | null;
  vehicles: Vehicle[];
  providerQuotations: Quotation[];
  onGoToProfile: () => void;
  onGoToVehicles: () => void;
  onSelectShipmentForQuote: (shipment: Shipment) => void;
  onEditExistingQuote: (quotation: Quotation, shipment: Shipment) => void;
}

type MarketplaceSort = 'newest' | 'pickup_soonest' | 'weight_desc';

export function CargoMarketplaceTab({
  shipments,
  providerProfile,
  vehicles,
  providerQuotations,
  onGoToProfile,
  onGoToVehicles,
  onSelectShipmentForQuote,
  onEditExistingQuote,
}: CargoMarketplaceTabProps) {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [vehicleFilter, setVehicleFilter] = useState<'all' | VehicleType>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | CargoCategory>('all');
  const [sortBy, setSortBy] = useState<MarketplaceSort>('newest');

  const pendingQuoteByShipment = useMemo(() => {
    const map: Record<string, Quotation> = {};
    for (const q of providerQuotations) {
      if (q.status === 'pending') {
        map[q.shipmentId] = q;
      }
    }
    return map;
  }, [providerQuotations]);

  const filteredShipments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const matched = shipments.filter((item) => {
      if (vehicleFilter !== 'all' && item.requiredVehicleType !== vehicleFilter) return false;
      if (categoryFilter !== 'all' && item.cargoCategory !== categoryFilter) return false;
      if (!query) return true;
      const haystack = [
        item.shipmentCode,
        item.title,
        item.pickupVillageTown,
        item.pickupDistrict,
        item.pickupState,
        item.destinationVillageTown,
        item.destinationDistrict,
        item.destinationState,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });

    return [...matched].sort((a, b) => {
      if (sortBy === 'pickup_soonest') {
        return a.pickupDate.localeCompare(b.pickupDate);
      }
      if (sortBy === 'weight_desc') {
        return b.weightKg - a.weightKg;
      }
      return 0;
    });
  }, [shipments, searchQuery, vehicleFilter, categoryFilter, sortBy]);

  const activeVehicles = vehicles.filter((v) => v.isActive);

  return (
    <div className="space-y-5">
      {!providerProfile && (
        <AlertBanner tone="warning" title={t('marketplace.provider.marketplace.profileMissingTitle')}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{t('marketplace.provider.marketplace.profileMissingBody')}</span>
            <Button variant="primary" size="sm" onClick={onGoToProfile}>
              {t('marketplace.provider.tabs.profile')}
            </Button>
          </div>
        </AlertBanner>
      )}

      {providerProfile && activeVehicles.length === 0 && (
        <AlertBanner tone="warning" title={t('marketplace.provider.marketplace.noVehicleTitle')}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{t('marketplace.provider.marketplace.noVehicleBody')}</span>
            <Button variant="primary" size="sm" onClick={onGoToVehicles}>
              {t('marketplace.provider.tabs.vehicles')}
            </Button>
          </div>
        </AlertBanner>
      )}

      <div className="grid gap-3 rounded-md border border-hairline bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          label={t('marketplace.filters.search')}
          placeholder={t('marketplace.provider.marketplace.searchPlaceholder')}
          leftIcon={<Search className="h-4 w-4" />}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <Select
          label={t('marketplace.fields.requiredVehicleType')}
          value={vehicleFilter}
          onChange={(e) => setVehicleFilter(e.target.value as 'all' | VehicleType)}
          options={[
            { value: 'all', label: t('marketplace.filters.allVehicles') },
            ...VEHICLE_TYPES.map((vt) => ({
              value: vt,
              label: t(`marketplace.vehicleTypes.${vt}`),
            })),
          ]}
        />
        <Select
          label={t('marketplace.fields.cargoCategory')}
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'all' | CargoCategory)}
          options={[
            { value: 'all', label: t('marketplace.filters.allCategories') },
            ...CARGO_CATEGORIES.map((cat) => ({
              value: cat,
              label: t(`marketplace.categories.${cat}`),
            })),
          ]}
        />
        <Select
          label={t('marketplace.filters.sortBy')}
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as MarketplaceSort)}
          options={[
            { value: 'newest', label: t('marketplace.filters.sortNewest') },
            { value: 'pickup_soonest', label: t('marketplace.filters.sortPickupSoonest') },
            { value: 'weight_desc', label: t('marketplace.filters.sortWeightDesc') },
          ]}
        />
      </div>

      {filteredShipments.length === 0 ? (
        <div className="rounded-md border border-hairline bg-white p-10 text-center space-y-2">
          <p className="font-display text-lg font-bold text-forest">
            {t('marketplace.provider.marketplace.emptyTitle')}
          </p>
          <p className="mx-auto max-w-md text-sm text-charcoal-muted">
            {t('marketplace.provider.marketplace.emptyBody')}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border border-hairline bg-white">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="border-b border-hairline bg-sand-light font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
              <tr>
                <th className="px-4 py-3">{t('marketplace.fields.shipment')}</th>
                <th className="px-4 py-3">{t('marketplace.fields.route')}</th>
                <th className="px-4 py-3">{t('marketplace.fields.cargo')}</th>
                <th className="px-4 py-3">{t('marketplace.fields.requiredVehicleType')}</th>
                <th className="px-4 py-3">{t('marketplace.fields.dates')}</th>
                <th className="px-4 py-3">{t('marketplace.fields.status')}</th>
                <th className="px-4 py-3 text-right">{t('marketplace.fields.action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filteredShipments.map((shipment) => {
                const existingQuote = pendingQuoteByShipment[shipment.id];
                return (
                  <tr key={shipment.id} className="hover:bg-sand-light/40 transition-colors">
                    <td className="px-4 py-4">
                      <p className="font-mono-data text-xs font-semibold text-terracotta-hover">
                        {shipment.shipmentCode}
                      </p>
                      <p className="font-display font-bold text-forest">{shipment.title}</p>
                      <p className="text-xs text-charcoal-muted">
                        {t(`marketplace.categories.${shipment.cargoCategory}`)}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-xs">
                      <p className="font-medium text-charcoal">
                        {shipment.pickupVillageTown}, {shipment.pickupDistrict},{' '}
                        {shipment.pickupState}
                      </p>
                      <p className="text-charcoal-muted">
                        → {shipment.destinationVillageTown}, {shipment.destinationDistrict},{' '}
                        {shipment.destinationState}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-xs">
                      <p className="font-mono-data font-semibold text-charcoal">
                        {formatWeightKg(shipment.weightKg)}
                      </p>
                      <p className="text-charcoal-muted">
                        {t(`marketplace.loadTypes.${shipment.loadType}`)} · {shipment.packageCount}{' '}
                        pkg
                      </p>
                    </td>
                    <td className="px-4 py-4 text-xs text-charcoal">
                      {t(`marketplace.vehicleTypes.${shipment.requiredVehicleType}`)}
                    </td>
                    <td className="px-4 py-4 font-mono-data text-xs text-charcoal-muted">
                      <p>{shipment.pickupDate}</p>
                      <p>→ {shipment.deliveryDeadline}</p>
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge domain="shipment" status={shipment.status} />
                    </td>
                    <td className="px-4 py-4 text-right">
                      {existingQuote ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => onEditExistingQuote(existingQuote, shipment)}
                        >
                          {t('marketplace.provider.actions.editQuote')}
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="primary"
                          disabled={!providerProfile || activeVehicles.length === 0}
                          onClick={() => onSelectShipmentForQuote(shipment)}
                        >
                          {t('marketplace.provider.actions.submitQuote')}
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
