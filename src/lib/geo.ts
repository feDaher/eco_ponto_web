import type { LatLng, MapBounds } from '@/types/api';

export const DEFAULT_CENTER: LatLng = { lat: -20.2577, lng: -42.0336 };
export const DEFAULT_ZOOM = 14;

export function distanceKm(a: LatLng, b: LatLng) {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatDistance(km: number) {
  return km < 1
    ? `${Math.round(km * 1000)} m`
    : `${km.toFixed(1).replace('.', ',')} km`;
}

export function isInBounds({ lat, lng }: LatLng, bounds: MapBounds) {
  const inLat = lat <= bounds.north && lat >= bounds.south;
  const inLng =
    bounds.west <= bounds.east
      ? lng >= bounds.west && lng <= bounds.east
      : lng >= bounds.west || lng <= bounds.east;
  return inLat && inLng;
}

export function boundsCenter(b: MapBounds): LatLng {
  const east = b.east < b.west ? b.east + 360 : b.east;
  return {
    lat: (b.north + b.south) / 2,
    lng: (((east + b.west) / 2 + 540) % 360) - 180,
  };
}

export function getDirectionsUrl({ lat, lng }: LatLng) {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

export function getMapUrl({ lat, lng }: LatLng) {
  const params = new URLSearchParams({ api: '1', query: `${lat},${lng}` });
  return `https://www.google.com/maps/search/?${params}`;
}

const coordinateFormat = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 6,
  maximumFractionDigits: 6,
});

export function formatCoordinates({ lat, lng }: LatLng) {
  return `${coordinateFormat.format(lat)}, ${coordinateFormat.format(lng)}`;
}
