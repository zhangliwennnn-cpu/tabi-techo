import type { Lang } from '../types';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface NearbyPlace {
  id: string;
  name: string;
  kind: 'restaurant' | 'cafe' | 'fast_food';
  cuisine: string;
  lat: number;
  lng: number;
  meters: number;
  walkMinutes: number;
  openingHours: string;
}

const NOMINATIM_ENDPOINT = 'https://nominatim.openstreetmap.org/search';
const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];
const NOMINATIM_MIN_INTERVAL_MS = 1100;
const NUM = '(-?\\d+(?:\\.\\d+)?)';

const geocodeCache = new Map<string, LatLng | null>();
const nearbyCache = new Map<string, NearbyPlace[]>();
let lastNominatimAt = 0;

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface OverpassResponse {
  elements?: OverpassElement[];
}

/** Extracts coordinates from Google Maps URLs. */
export function coordsFromMapUrl(url: string): LatLng | null {
  if (typeof url !== 'string' || url.length === 0) return null;
  const sources = [url];
  try {
    const decoded = decodeURIComponent(url);
    if (decoded !== url) sources.push(decoded);
  } catch {
    // ignore malformed percent-encoding
  }
  const patterns = [
    new RegExp(`@${NUM},${NUM}`),
    new RegExp(`[?&](?:query|q|ll)=${NUM},${NUM}`),
    new RegExp(`^(?:query|q|ll)=${NUM},${NUM}`),
  ];
  for (const source of sources) {
    for (const pattern of patterns) {
      const match = pattern.exec(source);
      if (!match) continue;
      const lat = Number(match[1]);
      const lng = Number(match[2]);
      if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
        return { lat, lng };
      }
    }
  }
  return null;
}

/** Haversine distance in metres. */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function nominatimLang(lang: Lang): string {
  return lang === 'zh' ? 'zh-CN' : lang;
}

/** Honour Nominatim's 1 request/second policy. */
async function throttleNominatim(): Promise<void> {
  const wait = lastNominatimAt + NOMINATIM_MIN_INTERVAL_MS - Date.now();
  if (wait > 0) await new Promise<void>((resolve) => setTimeout(resolve, wait));
  lastNominatimAt = Date.now();
}

async function nominatimGeocode(query: string, lang: Lang, signal: AbortSignal): Promise<LatLng | null> {
  await throttleNominatim();
  const url =
    `${NOMINATIM_ENDPOINT}?format=jsonv2&limit=1` +
    `&accept-language=${encodeURIComponent(nominatimLang(lang))}` +
    `&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, { signal: withTimeout(10000, signal), headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Nominatim request failed with status ${res.status}`);
  const data: unknown = await res.json();
  const first = Array.isArray(data) ? (data[0] as Record<string, unknown> | undefined) : undefined;
  const lat = first ? Number(first['lat']) : NaN;
  const lng = first ? Number(first['lon']) : NaN;
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}

async function photonGeocode(query: string, signal: AbortSignal): Promise<LatLng | null> {
  const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=1`, {
    signal: withTimeout(10000, signal),
  });
  if (!res.ok) throw new Error(`Photon request failed with status ${res.status}`);
  const json = (await res.json()) as { features?: PhotonFeature[] };
  const c = json.features?.[0]?.geometry.coordinates;
  return c ? { lat: c[1], lng: c[0] } : null;
}

/**
 * Geocodes a free-text place. Nominatim and Photon are queried in parallel and
 * the first non-empty answer wins; the slower request is then cancelled.
 */
export async function geocode(query: string, lang: Lang, signal?: AbortSignal): Promise<LatLng | null> {
  const key = `${lang}|${query}`;
  const cached = geocodeCache.get(key);
  if (cached !== undefined) return cached;

  const race = new AbortController();
  const both = signal ? AbortSignal.any([signal, race.signal]) : race.signal;
  const attempts = [nominatimGeocode(query, lang, both), photonGeocode(query, both)];

  const result = await new Promise<LatLng | null>((resolve) => {
    let pending = attempts.length;
    for (const attempt of attempts) {
      attempt
        .then((hit) => {
          if (hit) resolve(hit);
        })
        .catch(() => undefined)
        .finally(() => {
          if (--pending === 0) resolve(null);
        });
    }
  });
  race.abort();
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  geocodeCache.set(key, result);
  return result;
}

function isAbortError(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { name?: string }).name === 'AbortError';
}

async function fetchOverpass(query: string, signal?: AbortSignal): Promise<OverpassResponse> {
  let lastError: unknown = null;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(query)}`,
        signal: withTimeout(8000, signal),
      });
      if (!res.ok) throw new Error(`Overpass endpoint responded with status ${res.status}`);
      return (await res.json()) as OverpassResponse;
    } catch (err) {
      if (isAbortError(err) && signal?.aborted) throw err;
      lastError = err;
    }
  }
  const detail = lastError instanceof Error ? lastError.message : 'unknown error';
  throw new Error(`Overpass request failed: ${detail}`);
}

function pickName(tags: Record<string, string>, lang: Lang): string | null {
  const candidate =
    lang === 'ja'
      ? tags['name:ja'] ?? tags.name
      : lang === 'zh'
        ? tags['name:zh-Hans'] ?? tags['name:zh-CN'] ?? tags['name:zh'] ?? tags.name
        : tags['name:en'] ?? tags['name:ja-Latn'] ?? tags.name;
  const trimmed = typeof candidate === 'string' ? candidate.trim() : '';
  return trimmed.length > 0 ? trimmed : null;
}

function parseCuisine(raw: string | undefined): string {
  if (!raw) return '';
  return raw
    .split(';')
    .map((part) => part.trim().replace(/_/g, ' '))
    .filter((part) => part.length > 0)
    .slice(0, 2)
    .join(', ');
}

/** Combines a caller signal with a timeout. */
function withTimeout(ms: number, signal?: AbortSignal): AbortSignal {
  const timeout = AbortSignal.timeout(ms);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}

interface PhotonFeature {
  geometry: { coordinates: [number, number] };
  properties: { osm_type: string; osm_id: number; osm_value: string; name?: string };
}

/** Photon (komoot) reverse search filtered to food amenities. Has names but no cuisine tags. */
async function photonNearby(origin: LatLng, lang: Lang, radius: number, signal?: AbortSignal): Promise<NearbyPlace[]> {
  const tags = ['restaurant', 'cafe', 'fast_food'].map((v) => `&osm_tag=amenity:${v}`).join('');
  const url =
    `https://photon.komoot.io/reverse?lat=${origin.lat}&lon=${origin.lng}` +
    `&radius=${radius / 1000}&limit=40${tags}&lang=${lang === 'en' ? 'en' : 'default'}`;
  const res = await fetch(url, { signal: withTimeout(10000, signal) });
  if (!res.ok) throw new Error(`Photon request failed with status ${res.status}`);
  const data = (await res.json()) as { features?: PhotonFeature[] };
  const places: NearbyPlace[] = [];
  for (const f of data.features ?? []) {
    const name = f.properties.name?.trim();
    const kind = f.properties.osm_value;
    if (!name || (kind !== 'restaurant' && kind !== 'cafe' && kind !== 'fast_food')) continue;
    const [lng, lat] = f.geometry.coordinates;
    const meters = Math.round(distanceMeters(origin, { lat, lng }));
    places.push({
      id: `${f.properties.osm_type}/${f.properties.osm_id}`,
      name,
      kind,
      cuisine: '',
      lat,
      lng,
      meters,
      walkMinutes: Math.max(1, Math.round((meters * 1.25) / 75)),
      openingHours: '',
    });
  }
  return places;
}

/** Restaurants / cafes / fast food near `origin`, nearest first. Photon first, Overpass as fallback. */
export async function findNearbyFood(
  origin: LatLng,
  lang: Lang,
  opts: { radius?: number; limit?: number; signal?: AbortSignal } = {},
): Promise<NearbyPlace[]> {
  const radius = opts.radius ?? 600;
  const limit = opts.limit ?? 10;
  const key = `${lang}|${origin.lat.toFixed(4)},${origin.lng.toFixed(4)}|${radius}`;
  const cached = nearbyCache.get(key);
  if (cached) return cached.slice(0, limit);

  let photon: NearbyPlace[] | null = null;
  try {
    photon = await photonNearby(origin, lang, radius, opts.signal);
  } catch (err) {
    if (isAbortError(err) && opts.signal?.aborted) throw err;
  }
  if (photon && photon.length > 0) {
    const seen = new Map<string, NearbyPlace>();
    for (const p of photon) {
      const k = p.name.toLowerCase();
      const prev = seen.get(k);
      if (!prev || p.meters < prev.meters) seen.set(k, p);
    }
    const sortedPhoton = [...seen.values()].sort((a, b) => a.meters - b.meters);
    nearbyCache.set(key, sortedPhoton);
    return sortedPhoton.slice(0, limit);
  }

  const query = `[out:json][timeout:20];nwr["amenity"~"^(restaurant|cafe|fast_food)$"](around:${radius},${origin.lat},${origin.lng});out center tags 80;`;
  const data = await fetchOverpass(query, opts.signal);
  const elements = Array.isArray(data.elements) ? data.elements : [];

  const best = new Map<string, NearbyPlace>();
  for (const element of elements) {
    const tags = element.tags ?? {};
    const amenity = tags.amenity;
    if (amenity !== 'restaurant' && amenity !== 'cafe' && amenity !== 'fast_food') continue;
    const name = pickName(tags, lang);
    if (!name) continue;

    const coords =
      element.type === 'node'
        ? element.lat !== undefined && element.lon !== undefined
          ? { lat: element.lat, lng: element.lon }
          : null
        : element.center
          ? { lat: element.center.lat, lng: element.center.lon }
          : null;
    if (!coords) continue;

    const meters = Math.round(distanceMeters(origin, coords));
    const place: NearbyPlace = {
      id: `${element.type}/${element.id}`,
      name,
      kind: amenity,
      cuisine: parseCuisine(tags.cuisine),
      lat: coords.lat,
      lng: coords.lng,
      meters,
      walkMinutes: Math.max(1, Math.round((meters * 1.25) / 75)),
      openingHours: tags.opening_hours ?? '',
    };

    const dedupeKey = name.toLowerCase();
    const existing = best.get(dedupeKey);
    if (!existing || place.meters < existing.meters) best.set(dedupeKey, place);
  }

  const sorted = [...best.values()].sort((a, b) => a.meters - b.meters);
  nearbyCache.set(key, sorted);
  return sorted.slice(0, limit);
}
