// AUTOMATICALLY GENERATED SERVICE
import { APP_IDS, LOOKUP_OPTIONS, FIELD_TYPES } from '@/types/app';
import type { Produkte, Zutaten, Allergene, Naehrwertangaben } from '@/types/app';

// Base Configuration
const API_BASE_URL = 'https://my.living-apps.de/rest';

// --- HELPER FUNCTIONS ---
export function extractRecordId(url: unknown): string | null {
  if (!url) return null;
  if (typeof url !== 'string') return null;
  const match = url.match(/([a-f0-9]{24})$/i);
  return match ? match[1] : null;
}

export function createRecordUrl(appId: string, recordId: string): string {
  return `https://my.living-apps.de/rest/apps/${appId}/records/${recordId}`;
}

async function callApi(method: string, endpoint: string, data?: any) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',  // Nutze Session Cookies für Auth
    body: data ? JSON.stringify(data) : undefined
  });
  if (!response.ok) throw new Error(await response.text());
  // DELETE returns often empty body or simple status
  if (method === 'DELETE') return true;
  return response.json();
}

/** Upload a file to LivingApps. Returns the file URL for use in record fields. */
export async function uploadFile(file: File | Blob, filename?: string): Promise<string> {
  const formData = new FormData();
  formData.append('file', file, filename ?? (file instanceof File ? file.name : 'upload'));
  const res = await fetch(`${API_BASE_URL}/files`, {
    method: 'POST',
    credentials: 'include',
    body: formData,
  });
  if (!res.ok) throw new Error(`File upload failed: ${res.status}`);
  const data = await res.json();
  return data.url;
}

function enrichLookupFields<T extends { fields: Record<string, unknown> }>(
  records: T[], entityKey: string
): T[] {
  const opts = LOOKUP_OPTIONS[entityKey];
  if (!opts) return records;
  return records.map(r => {
    const fields = { ...r.fields };
    for (const [fieldKey, options] of Object.entries(opts)) {
      const val = fields[fieldKey];
      if (typeof val === 'string') {
        const m = options.find(o => o.key === val);
        fields[fieldKey] = m ?? { key: val, label: val };
      } else if (Array.isArray(val)) {
        fields[fieldKey] = val.map(v => {
          if (typeof v === 'string') {
            const m = options.find(o => o.key === v);
            return m ?? { key: v, label: v };
          }
          return v;
        });
      }
    }
    return { ...r, fields } as T;
  });
}

/** Normalize fields for API writes: strip lookup objects to keys, fix date formats. */
export function cleanFieldsForApi(
  fields: Record<string, unknown>,
  entityKey: string
): Record<string, unknown> {
  const clean: Record<string, unknown> = { ...fields };
  for (const [k, v] of Object.entries(clean)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && 'key' in v) clean[k] = (v as any).key;
    if (Array.isArray(v)) clean[k] = v.map((item: any) => item && typeof item === 'object' && 'key' in item ? item.key : item);
  }
  const types = FIELD_TYPES[entityKey];
  if (types) {
    for (const [k, ft] of Object.entries(types)) {
      const val = clean[k];
      if (typeof val !== 'string' || !val) continue;
      if (ft === 'date/datetimeminute') clean[k] = val.slice(0, 16);
      else if (ft === 'date/date') clean[k] = val.slice(0, 10);
    }
  }
  return clean;
}

let _cachedUserProfile: Record<string, unknown> | null = null;

export async function getUserProfile(): Promise<Record<string, unknown>> {
  if (_cachedUserProfile) return _cachedUserProfile;
  const raw = await callApi('GET', '/user');
  const skip = new Set(['id', 'image', 'lang', 'gender', 'title', 'fax', 'menus', 'initials']);
  const data: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v != null && !skip.has(k)) data[k] = v;
  }
  _cachedUserProfile = data;
  return data;
}

export class LivingAppsService {
  // --- PRODUKTE ---
  static async getProdukte(): Promise<Produkte[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.PRODUKTE}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as Produkte[];
    return enrichLookupFields(records, 'produkte');
  }
  static async getProdukteEntry(id: string): Promise<Produkte | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.PRODUKTE}/records/${id}`);
    const record = { record_id: data.id, ...data } as Produkte;
    return enrichLookupFields([record], 'produkte')[0];
  }
  static async createProdukteEntry(fields: Produkte['fields']) {
    return callApi('POST', `/apps/${APP_IDS.PRODUKTE}/records`, { fields });
  }
  static async updateProdukteEntry(id: string, fields: Partial<Produkte['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.PRODUKTE}/records/${id}`, { fields });
  }
  static async deleteProdukteEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.PRODUKTE}/records/${id}`);
  }

  // --- ZUTATEN ---
  static async getZutaten(): Promise<Zutaten[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.ZUTATEN}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as Zutaten[];
    return enrichLookupFields(records, 'zutaten');
  }
  static async getZutatenEntry(id: string): Promise<Zutaten | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.ZUTATEN}/records/${id}`);
    const record = { record_id: data.id, ...data } as Zutaten;
    return enrichLookupFields([record], 'zutaten')[0];
  }
  static async createZutatenEntry(fields: Zutaten['fields']) {
    return callApi('POST', `/apps/${APP_IDS.ZUTATEN}/records`, { fields });
  }
  static async updateZutatenEntry(id: string, fields: Partial<Zutaten['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.ZUTATEN}/records/${id}`, { fields });
  }
  static async deleteZutatenEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.ZUTATEN}/records/${id}`);
  }

  // --- ALLERGENE ---
  static async getAllergene(): Promise<Allergene[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.ALLERGENE}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as Allergene[];
    return enrichLookupFields(records, 'allergene');
  }
  static async getAllergeneEntry(id: string): Promise<Allergene | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.ALLERGENE}/records/${id}`);
    const record = { record_id: data.id, ...data } as Allergene;
    return enrichLookupFields([record], 'allergene')[0];
  }
  static async createAllergeneEntry(fields: Allergene['fields']) {
    return callApi('POST', `/apps/${APP_IDS.ALLERGENE}/records`, { fields });
  }
  static async updateAllergeneEntry(id: string, fields: Partial<Allergene['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.ALLERGENE}/records/${id}`, { fields });
  }
  static async deleteAllergeneEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.ALLERGENE}/records/${id}`);
  }

  // --- NAEHRWERTANGABEN ---
  static async getNaehrwertangaben(): Promise<Naehrwertangaben[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.NAEHRWERTANGABEN}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as Naehrwertangaben[];
    return enrichLookupFields(records, 'naehrwertangaben');
  }
  static async getNaehrwertangabenEntry(id: string): Promise<Naehrwertangaben | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.NAEHRWERTANGABEN}/records/${id}`);
    const record = { record_id: data.id, ...data } as Naehrwertangaben;
    return enrichLookupFields([record], 'naehrwertangaben')[0];
  }
  static async createNaehrwertangabenEntry(fields: Naehrwertangaben['fields']) {
    return callApi('POST', `/apps/${APP_IDS.NAEHRWERTANGABEN}/records`, { fields });
  }
  static async updateNaehrwertangabenEntry(id: string, fields: Partial<Naehrwertangaben['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.NAEHRWERTANGABEN}/records/${id}`, { fields });
  }
  static async deleteNaehrwertangabenEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.NAEHRWERTANGABEN}/records/${id}`);
  }

}