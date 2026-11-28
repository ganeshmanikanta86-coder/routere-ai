import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { useTranslation } from 'react-i18next';
import type { GeocodedPoint, RouteOption } from '@/types';
import { cn } from '@/utils/cn';

interface RouteMapProps {
  origin: GeocodedPoint | null;
  destination: GeocodedPoint | null;
  routes: readonly RouteOption[];
  selectedRouteId: string;
  onSelectRoute?: (routeId: string) => void;
  extraPolyline?: [number, number][];
  heightClassName?: string;
}

export function RouteMap({
  origin,
  destination,
  routes,
  selectedRouteId,
  onSelectRoute,
  extraPolyline,
  heightClassName = 'h-80 sm:h-96',
}: RouteMapProps) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [20.5937, 78.9629], // India geographic center
      zoom: 5,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    const bounds = L.latLngBounds([]);

    // Render non-selected alternative routes first (muted dashed)
    for (const route of routes) {
      if (route.id === selectedRouteId || route.geometry.length === 0) continue;
      const line = L.polyline(route.geometry, {
        color: '#4A5860',
        weight: 4,
        opacity: 0.55,
        dashArray: '6 6',
      }).addTo(layerGroup);

      if (onSelectRoute) {
        line.on('click', () => onSelectRoute(route.id));
      }
      route.geometry.forEach((pt) => bounds.extend(pt));
    }

    // Render selected route (Forest Green #183D35)
    const activeRoute = routes.find((r) => r.id === selectedRouteId) ?? routes[0];
    if (activeRoute && activeRoute.geometry.length > 0) {
      L.polyline(activeRoute.geometry, {
        color: '#183D35',
        weight: 5,
        opacity: 0.95,
      }).addTo(layerGroup);
      activeRoute.geometry.forEach((pt) => bounds.extend(pt));
    }

    // Optional consolidated / return-with-cargo polyline (Terracotta #D97745)
    if (extraPolyline && extraPolyline.length > 0) {
      L.polyline(extraPolyline, {
        color: '#D97745',
        weight: 4,
        opacity: 0.9,
      }).addTo(layerGroup);
      extraPolyline.forEach((pt) => bounds.extend(pt));
    }

    if (origin) {
      L.circleMarker([origin.lat, origin.lon], {
        radius: 8,
        color: '#FFFFFF',
        weight: 2,
        fillColor: '#183D35',
        fillOpacity: 1,
      })
        .bindPopup(
          `<strong>${t('intelligenceUI.map.pickupMarker')}</strong><br/>${origin.displayName}`,
        )
        .addTo(layerGroup);
      bounds.extend([origin.lat, origin.lon]);
    }

    if (destination) {
      L.circleMarker([destination.lat, destination.lon], {
        radius: 8,
        color: '#FFFFFF',
        weight: 2,
        fillColor: '#D97745',
        fillOpacity: 1,
      })
        .bindPopup(
          `<strong>${t('intelligenceUI.map.destinationMarker')}</strong><br/>${destination.displayName}`,
        )
        .addTo(layerGroup);
      bounds.extend([destination.lat, destination.lon]);
    }

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [36, 36] });
    }
  }, [origin, destination, routes, selectedRouteId, extraPolyline, onSelectRoute, t]);

  return (
    <div className="overflow-hidden rounded-md border border-hairline bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-sand-light px-4 py-2 text-xs">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-forest" aria-hidden="true" />
            <span>{t('intelligenceUI.map.pickupMarker')}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-terracotta" aria-hidden="true" />
            <span>{t('intelligenceUI.map.destinationMarker')}</span>
          </span>
        </div>
        <span className="font-mono-data text-[11px] text-charcoal-muted">
          OSM / OSRM
        </span>
      </div>
      <div ref={containerRef} className={cn('w-full z-0', heightClassName)} />
    </div>
  );
}
