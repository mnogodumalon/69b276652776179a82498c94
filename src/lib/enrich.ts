import type { EnrichedNaehrwertangaben } from '@/types/enriched';
import type { Naehrwertangaben, Produkte } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface NaehrwertangabenMaps {
  produkteMap: Map<string, Produkte>;
}

export function enrichNaehrwertangaben(
  naehrwertangaben: Naehrwertangaben[],
  maps: NaehrwertangabenMaps
): EnrichedNaehrwertangaben[] {
  return naehrwertangaben.map(r => ({
    ...r,
    produktName: resolveDisplay(r.fields.produkt, maps.produkteMap, 'produktname'),
  }));
}
