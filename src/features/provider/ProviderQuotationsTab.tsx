import { useMemo, useState } from 'react';
import { Pencil, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, ConfirmDialog, Select, StatusBadge } from '@/components/ui';
import { QUOTATION_STATUSES } from '@/constants/marketplace';
import { quotationService } from '@/services';
import type { Quotation, QuotationStatus } from '@/types';
import { formatCurrencyINR } from '@/utils/formatters';

interface ProviderQuotationsTabProps {
  quotations: Quotation[];
  onEditQuotation: (quotation: Quotation) => void;
  onUpdated: (message: string) => void;
  onError: (message: string) => void;
}

export function ProviderQuotationsTab({
  quotations,
  onEditQuotation,
  onUpdated,
  onError,
}: ProviderQuotationsTabProps) {
  const { t } = useTranslation();
  const [statusFilter, setStatusFilter] = useState<'all' | QuotationStatus>('all');
  const [withdrawingQuote, setWithdrawingQuote] = useState<Quotation | null>(null);
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  const filteredQuotations = useMemo(() => {
    if (statusFilter === 'all') return quotations;
    return quotations.filter((q) => q.status === statusFilter);
  }, [quotations, statusFilter]);

  const handleConfirmWithdraw = async () => {
    if (!withdrawingQuote) return;
    setIsWithdrawing(true);
    try {
      await quotationService.withdrawQuotation(withdrawingQuote);
      setWithdrawingQuote(null);
      onUpdated(t('marketplace.provider.messages.quotationWithdrawn'));
    } catch (err) {
      onError(err instanceof Error ? err.message : t('marketplace.errors.unexpected'));
    } finally {
      setIsWithdrawing(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-md border border-hairline bg-white p-4">
        <p className="text-sm text-charcoal-muted">
          {t('marketplace.provider.quotations.listSubtitle')}
        </p>
        <div className="w-56">
          <Select
            label={t('marketplace.filters.status')}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | QuotationStatus)}
            options={[
              { value: 'all', label: t('marketplace.filters.allStatuses') },
              ...QUOTATION_STATUSES.map((st) => ({
                value: st,
                label: t(`marketplace.statuses.quotation.${st}`),
              })),
            ]}
          />
        </div>
      </div>

      {filteredQuotations.length === 0 ? (
        <div className="rounded-md border border-hairline bg-white p-10 text-center space-y-2">
          <p className="font-display text-lg font-bold text-forest">
            {t('marketplace.provider.quotations.emptyTitle')}
          </p>
          <p className="mx-auto max-w-md text-sm text-charcoal-muted">
            {t('marketplace.provider.quotations.emptyBody')}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border border-hairline bg-white">
          <table className="w-full min-w-[840px] text-left text-sm">
            <thead className="border-b border-hairline bg-sand-light font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
              <tr>
                <th className="px-4 py-3">{t('marketplace.fields.shipment')}</th>
                <th className="px-4 py-3">{t('marketplace.fields.vehicle')}</th>
                <th className="px-4 py-3">{t('marketplace.fields.schedule')}</th>
                <th className="px-4 py-3">{t('marketplace.fields.totalPrice')}</th>
                <th className="px-4 py-3">{t('marketplace.fields.status')}</th>
                <th className="px-4 py-3 text-right">{t('marketplace.fields.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filteredQuotations.map((q) => (
                <tr key={q.id}>
                  <td className="px-4 py-4">
                    <p className="font-mono-data text-xs font-semibold text-terracotta-hover">
                      {q.shipmentCode}
                    </p>
                    <p className="font-display font-bold text-forest">{q.shipmentTitle}</p>
                  </td>
                  <td className="px-4 py-4 text-xs">
                    <p className="font-mono-data font-semibold text-charcoal">
                      {q.vehicleRegistration}
                    </p>
                    <p className="text-charcoal-muted">
                      {t(`marketplace.vehicleTypes.${q.vehicleType}`)}
                    </p>
                  </td>
                  <td className="px-4 py-4 font-mono-data text-xs text-charcoal-muted">
                    <p>{q.estimatedPickupDate}</p>
                    <p>→ {q.estimatedDeliveryDate}</p>
                  </td>
                  <td className="px-4 py-4 font-mono-data font-bold text-forest">
                    {formatCurrencyINR(q.totalPrice)}
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge domain="quotation" status={q.status} />
                  </td>
                  <td className="px-4 py-4">
                    {q.status === 'pending' ? (
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onEditQuotation(q)}
                          aria-label={t('marketplace.provider.actions.editQuote')}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setWithdrawingQuote(q)}
                          aria-label={t('marketplace.provider.actions.withdrawQuote')}
                        >
                          <XCircle className="h-4 w-4 text-terracotta-hover" />
                        </Button>
                      </div>
                    ) : (
                      <div className="text-right font-mono-data text-xs text-charcoal-muted">
                        —
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(withdrawingQuote)}
        onClose={() => setWithdrawingQuote(null)}
        onConfirm={() => {
          void handleConfirmWithdraw();
        }}
        title={t('marketplace.provider.withdrawDialog.title')}
        description={t('marketplace.provider.withdrawDialog.description', {
          code: withdrawingQuote?.shipmentCode ?? '',
        })}
        confirmLabel={t('marketplace.provider.actions.withdrawQuote')}
        cancelLabel={t('marketplace.actions.cancel')}
        isLoading={isWithdrawing}
        variant="accent"
      />
    </div>
  );
}
