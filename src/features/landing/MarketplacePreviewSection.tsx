import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, Container, Section, SectionHeader } from '@/components/ui';
import { LANDING_SECTION_IDS, ROUTES } from '@/configuration/routes';

interface LanePreviewTranslation {
  corridorCode: string;
  routeLabel: string;
  dispatchWindow: string;
  cargoProfile: string;
  vehicleClass: string;
  quoteStructure: string;
}

export function MarketplacePreviewSection() {
  const { t } = useTranslation();
  const lanes = t('marketplacePreview.lanes', {
    returnObjects: true,
  }) as LanePreviewTranslation[];

  return (
    <Section id={LANDING_SECTION_IDS.MARKETPLACE} tone="ivory">
      <Container>
        <SectionHeader
          eyebrow={t('marketplacePreview.eyebrow')}
          title={t('marketplacePreview.title')}
          description={t('marketplacePreview.description')}
          aside={
            <Button
              variant="primary"
              to={`${ROUTES.REGISTER}?role=BUSINESS_OWNER`}
              rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            >
              {t('marketplacePreview.cta')}
            </Button>
          }
        />

        <div className="mt-10 overflow-hidden rounded-md border border-hairline bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-sand-light px-5 py-3">
            <span className="font-mono-data text-xs font-semibold uppercase tracking-wider text-forest">
              {t('marketplacePreview.boardTitle')}
            </span>
            <span className="font-mono-data text-[11px] uppercase tracking-wider text-terracotta-hover">
              {t('marketplacePreview.boardNote')}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-hairline bg-ivory font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
                <tr>
                  <th scope="col" className="px-5 py-3.5 font-medium">
                    {t('marketplacePreview.columns.templateId')}
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-medium">
                    {t('marketplacePreview.columns.lane')}
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-medium">
                    {t('marketplacePreview.columns.cargo')}
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-medium">
                    {t('marketplacePreview.columns.vehicle')}
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-medium">
                    {t('marketplacePreview.columns.pricing')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {Array.isArray(lanes) &&
                  lanes.map((lane) => (
                    <tr key={lane.corridorCode} className="hover:bg-sand-light/45 transition-colors">
                      <td className="px-5 py-4 font-mono-data text-xs font-semibold text-terracotta-hover whitespace-nowrap">
                        {lane.corridorCode}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-display font-bold text-forest">{lane.routeLabel}</p>
                        <p className="text-xs text-charcoal-muted">{lane.dispatchWindow}</p>
                      </td>
                      <td className="px-5 py-4 text-charcoal">{lane.cargoProfile}</td>
                      <td className="px-5 py-4 text-charcoal-muted">{lane.vehicleClass}</td>
                      <td className="px-5 py-4 font-mono-data text-xs text-forest whitespace-nowrap">
                        {lane.quoteStructure}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </Container>
    </Section>
  );
}
