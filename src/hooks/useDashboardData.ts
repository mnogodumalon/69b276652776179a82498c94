import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Produkte, Zutaten, Allergene, Naehrwertangaben } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [produkte, setProdukte] = useState<Produkte[]>([]);
  const [zutaten, setZutaten] = useState<Zutaten[]>([]);
  const [allergene, setAllergene] = useState<Allergene[]>([]);
  const [naehrwertangaben, setNaehrwertangaben] = useState<Naehrwertangaben[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [produkteData, zutatenData, allergeneData, naehrwertangabenData] = await Promise.all([
        LivingAppsService.getProdukte(),
        LivingAppsService.getZutaten(),
        LivingAppsService.getAllergene(),
        LivingAppsService.getNaehrwertangaben(),
      ]);
      setProdukte(produkteData);
      setZutaten(zutatenData);
      setAllergene(allergeneData);
      setNaehrwertangaben(naehrwertangabenData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const produkteMap = useMemo(() => {
    const m = new Map<string, Produkte>();
    produkte.forEach(r => m.set(r.record_id, r));
    return m;
  }, [produkte]);

  return { produkte, setProdukte, zutaten, setZutaten, allergene, setAllergene, naehrwertangaben, setNaehrwertangaben, loading, error, fetchAll, produkteMap };
}