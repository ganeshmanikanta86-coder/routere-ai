import { useMemo, useState } from 'react';
import { Eye, Pencil, Search, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, ConfirmDialog, Input, Select, StatusBadge } from '@/components/ui';
import {
  isCancellableShipment,
  isEditableShipment,
  SHIPMENT_STATUSES,
} from '@/constants/marketplace';
import { shipmentService } from '@/services';
import type { Booking, Quotation, ShipmentStatus, ShipmentWithPrivateDetails } from '@/types';
import { formatWeightKg } from '@/utils/formatters';

interface BusinessShipmentsTabProps {
  shipments: ShipmentWithPrivateDetails[];
  quotationsByShipment: Record<string, Quotation[]>;
  bookingsByShipment: Record<string, Booking>;
  onCreateClick: () => void;
  onEditClick: (shipment: ShipmentWithPrivateDetails) => void;
  onViewDetails: (shipment: ShipmentWithPrivateDetails) => void;
  onCompareQuotes: (shipment: ShipmentWithPrivateDetails) => void;
  onCancelled: (message: string) => void;
  onError: (message: string) => void;
}

export function BusinessShipmentsTab({
  shipments,
  quotationsByShipment,
  bookingsByShipment,
  onCreateClick,
  onEditClick,
  onViewDetails,
  onCompareQuotes,
  onCancelled,
  onError,
}: BusinessShipmentsTabProps) {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ShipmentStatus>('all');
  const [cancellingShipment, setCancellingShipment] =
    useState<ShipmentWithPrivateDetails | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const filteredShipments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return shipments.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) {
        return false;
      }
      if (!query) return true;
      const haystack = [
        item.shipmentCode,
        item.id,
        item.title,
        item.destinationVillageTown,
        item.destinationDistrict,
        item.destinationState,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [shipments, searchQuery, statusFilter]);

  const handleConfirmCancel = async () => {
    if (!cancellingShipment) return;
    setIsCancelling(true);
    try {
      await shipmentService.cancelShipment(cancellingShipment);
      setCancellingShipment(null);
      onCancelled(t('marketplace.business.messages.shipmentCancelled'));
    } catch (err) {
      onError(err instanceof Error ? err.message : t('marketplace.errors.unexpected'));
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 rounded-md border border-hairline bg-white p-4 sm:grid-cols-12 sm:items-end">
        <div className="sm:col-span-7">
          <Input
            label={t('marketplace.filters.search')}
            placeholder={t('marketplace.business.searchPlaceholder')}
            leftIcon={<Search className="h-4 w-4" />}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="sm:col-span-5">
          <Select
            label={t('marketplace.filters.status')}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | ShipmentStatus)}
            options={[
              { value: 'all', label: t('marketplace.filters.allStatuses') },
              ...SHIPMENT_STATUSES.map((status) => ({
                value: status,
                label: t(`marketplace.statuses.shipment.${status}`),
              })),
            ]}
          />
        </div>
      </div>

      {filteredShipments.length === 0 ? (
        <div className="rounded-md border border-hairline bg-white p-10 text-center space-y-4">
          <p className="font-display text-lg font-bold text-forest">
            {shipments.length === 0
              ? t('marketplace.business.emptyShipmentsTitle')
              : t('marketplace.filters.noMatchesTitle')}
          </p>
          <p className="mx-auto max-w-md text-sm text-charcoal-muted">
            {shipments.length === 0
              ? t('marketplace.business.emptyShipmentsBody')
              : t('marketplace.filters.noMatchesBody')}
          </p>
          {shipments.length === 0 && (
            <Button variant="primary" onClick={onCreateClick}>
              {t('marketplace.business.actions.createShipment')}
            </Button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border border-hairline bg-white">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="border-b border-hairline bg-sand-light font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
              <tr>
                <th className="px-4 py-3">{t('marketplace.fields.shipment')}</th>
                <th className="px-4 py-3">{t('marketplace.fields.route')}</th>
                <th className="px-4 py-3">{t('marketplace.fields.cargo')}</th>
                <th className="px-4 py-3">{t('marketplace.fields.dates')}</th>
                <th className="px-4 py-3">{t('marketplace.fields.quotations')}</th>
                <th className="px-4 py-3">{t('marketplace.fields.status')}</th>
                <th className="px-4 py-3 text-right">{t('marketplace.fields.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filteredShipments.map((shipment) => {
                const quotes = quotationsByShipment[shipment.id] ?? [];
                const pendingCount = quotes.filter((q) => q.status === 'pending').length;
                const booking = bookingsByShipment[shipment.id];

                return (
                  <tr key={shipment.id} className="hover:bg-sand-light/40 transition-colors">
                    <td className="px-4 py-4">
                      <p className="font-mono-data text-xs font-semibold text-terracotta-hover">
                        {shipment.shipmentCode}
                      </p>
                      <p className="font-display font-bold text-forest">{shipment.title}</p>
                    </td>
                    <td className="px-4 py-4 text-xs">
                      <p className="font-medium text-charcoal">
                        {shipment.pickupVillageTown}, {shipment.pickupDistrict}
                      </p>
                      <p className="text-charcoal-muted">
                        → {shipment.destinationVillageTown}, {shipment.destinationDistrict}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-xs">
                      <p className="font-mono-data font-semibold text-charcoal">
                        {formatWeightKg(shipment.weightKg)}
                      </p>
                      <p className="text-charcoal-muted">
                        {t(`marketplace.loadTypes.${shipment.loadType}`)}
                      </p>
                    </td>
                    <td className="px-4 py-4 font-mono-data text-xs text-charcoal-muted">
                      <p>{shipment.pickupDate}</p>
                      <p>→ {shipment.deliveryDeadline}</p>
                    </td>
                    <td className="px-4 py-4">
                      <button
                        type="button"
                        onClick={() => onCompareQuotes(shipment)}
                        className="inline-flex items-center gap-1.5 rounded-sm border border-hairline bg-ivory px-2.5 py-1 font-mono-data text-xs font-semibold text-forest hover:border-forest cursor-pointer"
                      >
                        <span>{quotes.length}</span>
                        {pendingCount > 0 && (
                          <span className="text-terracotta-hover">
                            ({pendingCount} {t('marketplace.statuses.quotation.pending')})
                          </span>
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-4 space-y-1">
                      <StatusBadge domain="shipment" status={shipment.status} />
                      {booking && (
                        <div>
                          <StatusBadge domain="booking" status={booking.status} />
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        {quotes.length > 0 && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => onCompareQuotes(shipment)}
                          >
                            {t('marketplace.business.actions.compareQuotations')}
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onViewDetails(shipment)}
                          aria-label={t('marketplace.actions.viewDetails')}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {isEditableShipment(shipment.status) && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onEditClick(shipment)}
                            aria-label={t('marketplace.actions.editShipment')}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        )}
                        {isCancellableShipment(shipment.status) && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setCancellingShipment(shipment)}
                            aria-label={t('marketplace.actions.cancelShipment')}
                          >
                            <XCircle className="h-4 w-4 text-terracotta-hover" />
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
      )}

      <ConfirmDialog
        open={Boolean(cancellingShipment)}
        onClose={() => setCancellingShipment(null)}
        onConfirm={() => {
          void handleConfirmCancel();
        }}
        title={t('marketplace.business.cancelDialog.title')}
        description={t('marketplace.business.cancelDialog.description', {
          code: cancellingShipment?.shipmentCode ?? '',
        })}
        confirmLabel={t('marketplace.actions.cancelShipment')}
        cancelLabel={t('marketplace.actions.keepShipment')}
        isLoading={isCancelling}
        variant="accent"
      />
    </div>
  );
}
