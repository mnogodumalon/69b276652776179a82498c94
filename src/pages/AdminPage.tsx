import { useState, useMemo, useCallback } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { Produkte, Zutaten, Allergene, Naehrwertangaben } from '@/types/app';
import { LivingAppsService, extractRecordId, cleanFieldsForApi } from '@/services/livingAppsService';
import { ProdukteDialog } from '@/components/dialogs/ProdukteDialog';
import { ProdukteViewDialog } from '@/components/dialogs/ProdukteViewDialog';
import { ZutatenDialog } from '@/components/dialogs/ZutatenDialog';
import { ZutatenViewDialog } from '@/components/dialogs/ZutatenViewDialog';
import { AllergeneDialog } from '@/components/dialogs/AllergeneDialog';
import { AllergeneViewDialog } from '@/components/dialogs/AllergeneViewDialog';
import { NaehrwertangabenDialog } from '@/components/dialogs/NaehrwertangabenDialog';
import { NaehrwertangabenViewDialog } from '@/components/dialogs/NaehrwertangabenViewDialog';
import { BulkEditDialog } from '@/components/dialogs/BulkEditDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { PageShell } from '@/components/PageShell';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Pencil, Trash2, Plus, Filter, X, ArrowUpDown, ArrowUp, ArrowDown, Search, Copy, FileText } from 'lucide-react';

// Field metadata per entity for bulk edit and column filters
const PRODUKTE_FIELDS = [
  { key: 'produktname', label: 'Produktname', type: 'string/text' },
  { key: 'marke', label: 'Marke', type: 'string/text' },
  { key: 'produkttyp', label: 'Produkttyp', type: 'lookup/select', options: [{ key: 'konserven_fertiggerichte', label: 'Konserven & Fertiggerichte' }, { key: 'getreide_muesli', label: 'Getreide & Müsli' }, { key: 'pasta_nudeln', label: 'Pasta & Nudeln' }, { key: 'snacks_suesswaren', label: 'Snacks & Süßwaren' }, { key: 'getraenke', label: 'Getränke' }, { key: 'aufstriche_saucen', label: 'Aufstriche & Saucen' }, { key: 'milchprodukte_alternativen', label: 'Milchprodukte & Alternativen' }, { key: 'sonstiges', label: 'Sonstiges' }] },
  { key: 'gewicht', label: 'Gewicht/Volumen (in g/ml)', type: 'number' },
  { key: 'zubereitungszeit', label: 'Zubereitungszeit', type: 'string/text' },
  { key: 'zubereitungsanleitung', label: 'Zubereitungsanleitung', type: 'string/textarea' },
  { key: 'vegan', label: 'Vegan', type: 'bool' },
  { key: 'vegetarisch', label: 'Vegetarisch', type: 'bool' },
  { key: 'bio_zertifiziert', label: 'Bio-zertifiziert', type: 'bool' },
  { key: 'verpackungsart', label: 'Verpackungsart', type: 'lookup/select', options: [{ key: 'beutel', label: 'Beutel' }, { key: 'dose', label: 'Dose' }, { key: 'glas', label: 'Glas' }, { key: 'karton', label: 'Karton' }, { key: 'flasche', label: 'Flasche' }] },
  { key: 'produktbild', label: 'Produktbild', type: 'file' },
];
const ZUTATEN_FIELDS = [
  { key: 'zutat_name', label: 'Zutat', type: 'string/text' },
  { key: 'zutat_kategorie', label: 'Kategorie', type: 'lookup/select', options: [{ key: 'gemuese', label: 'Gemüse' }, { key: 'getreide', label: 'Getreide' }, { key: 'gewuerze', label: 'Gewürze' }, { key: 'oele_fette', label: 'Öle & Fette' }, { key: 'milchprodukte', label: 'Milchprodukte' }, { key: 'huelsenfruechte', label: 'Hülsenfrüchte' }, { key: 'sonstiges', label: 'Sonstiges' }] },
  { key: 'bio_qualitaet', label: 'Bio-Qualität', type: 'bool' },
];
const ALLERGENE_FIELDS = [
  { key: 'allergen_name', label: 'Allergen', type: 'string/text' },
  { key: 'allergen_code', label: 'Allergen-Code', type: 'string/text' },
  { key: 'beschreibung', label: 'Beschreibung', type: 'string/textarea' },
];
const NAEHRWERTANGABEN_FIELDS = [
  { key: 'produkt', label: 'Produkt', type: 'applookup/select', targetEntity: 'produkte', targetAppId: 'PRODUKTE', displayField: 'produktname' },
  { key: 'brennwert_kj', label: 'Brennwert (kJ)', type: 'number' },
  { key: 'brennwert_kcal', label: 'Brennwert (kcal)', type: 'number' },
  { key: 'fett', label: 'Fett (g)', type: 'number' },
  { key: 'davon_gesaettigte_fettsaeuren', label: 'davon gesättigte Fettsäuren (g)', type: 'number' },
  { key: 'kohlenhydrate', label: 'Kohlenhydrate (g)', type: 'number' },
  { key: 'davon_zucker', label: 'davon Zucker (g)', type: 'number' },
  { key: 'ballaststoffe', label: 'Ballaststoffe (g)', type: 'number' },
  { key: 'eiweiss', label: 'Eiweiß (g)', type: 'number' },
  { key: 'salz', label: 'Salz (g)', type: 'number' },
];

const ENTITY_TABS = [
  { key: 'produkte', label: 'Produkte', pascal: 'Produkte' },
  { key: 'zutaten', label: 'Zutaten', pascal: 'Zutaten' },
  { key: 'allergene', label: 'Allergene', pascal: 'Allergene' },
  { key: 'naehrwertangaben', label: 'Nährwertangaben', pascal: 'Naehrwertangaben' },
] as const;

type EntityKey = typeof ENTITY_TABS[number]['key'];

export default function AdminPage() {
  const data = useDashboardData();
  const { loading, error, fetchAll } = data;

  const [activeTab, setActiveTab] = useState<EntityKey>('produkte');
  const [selectedIds, setSelectedIds] = useState<Record<EntityKey, Set<string>>>(() => ({
    produkte: new Set(),
    zutaten: new Set(),
    allergene: new Set(),
    naehrwertangaben: new Set(),
  }));
  const [filters, setFilters] = useState<Record<EntityKey, Record<string, string>>>(() => ({
    produkte: {},
    zutaten: {},
    allergene: {},
    naehrwertangaben: {},
  }));
  const [showFilters, setShowFilters] = useState(false);
  const [dialogState, setDialogState] = useState<{ entity: EntityKey; record: any } | null>(null);
  const [createEntity, setCreateEntity] = useState<EntityKey | null>(null);
  const [deleteTargets, setDeleteTargets] = useState<{ entity: EntityKey; ids: string[] } | null>(null);
  const [bulkEditOpen, setBulkEditOpen] = useState<EntityKey | null>(null);
  const [viewState, setViewState] = useState<{ entity: EntityKey; record: any } | null>(null);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [sortKey, setSortKey] = useState('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [search, setSearch] = useState('');

  const getRecords = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'produkte': return (data as any).produkte as Produkte[] ?? [];
      case 'zutaten': return (data as any).zutaten as Zutaten[] ?? [];
      case 'allergene': return (data as any).allergene as Allergene[] ?? [];
      case 'naehrwertangaben': return (data as any).naehrwertangaben as Naehrwertangaben[] ?? [];
      default: return [];
    }
  }, [data]);

  const getLookupLists = useCallback((entity: EntityKey) => {
    const lists: Record<string, any[]> = {};
    switch (entity) {
      case 'naehrwertangaben':
        lists.produkteList = (data as any).produkte ?? [];
        break;
    }
    return lists;
  }, [data]);

  const getApplookupDisplay = useCallback((entity: EntityKey, fieldKey: string, url?: unknown) => {
    if (!url) return '—';
    const id = extractRecordId(url);
    if (!id) return '—';
    const lists = getLookupLists(entity);
    void fieldKey; // ensure used for noUnusedParameters
    if (entity === 'naehrwertangaben' && fieldKey === 'produkt') {
      const match = (lists.produkteList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.produktname ?? '—';
    }
    return String(url);
  }, [getLookupLists]);

  const getFieldMeta = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'produkte': return PRODUKTE_FIELDS;
      case 'zutaten': return ZUTATEN_FIELDS;
      case 'allergene': return ALLERGENE_FIELDS;
      case 'naehrwertangaben': return NAEHRWERTANGABEN_FIELDS;
      default: return [];
    }
  }, []);

  const getFilteredRecords = useCallback((entity: EntityKey) => {
    const records = getRecords(entity);
    const s = search.toLowerCase();
    const searched = !s ? records : records.filter((r: any) => {
      return Object.values(r.fields).some((v: any) => {
        if (v == null) return false;
        if (Array.isArray(v)) return v.some((item: any) => typeof item === 'object' && item !== null && 'label' in item ? String((item as any).label).toLowerCase().includes(s) : String(item).toLowerCase().includes(s));
        if (typeof v === 'object' && 'label' in (v as any)) return String((v as any).label).toLowerCase().includes(s);
        return String(v).toLowerCase().includes(s);
      });
    });
    const entityFilters = filters[entity] ?? {};
    const fieldMeta = getFieldMeta(entity);
    return searched.filter((r: any) => {
      return fieldMeta.every((fm: any) => {
        const fv = entityFilters[fm.key];
        if (!fv || fv === '') return true;
        const val = r.fields?.[fm.key];
        if (fm.type === 'bool') {
          if (fv === 'true') return val === true;
          if (fv === 'false') return val !== true;
          return true;
        }
        if (fm.type === 'lookup/select' || fm.type === 'lookup/radio') {
          const label = val && typeof val === 'object' && 'label' in val ? val.label : '';
          return String(label).toLowerCase().includes(fv.toLowerCase());
        }
        if (fm.type.includes('multiplelookup')) {
          if (!Array.isArray(val)) return false;
          return val.some((item: any) => String(item?.label ?? '').toLowerCase().includes(fv.toLowerCase()));
        }
        if (fm.type.includes('applookup')) {
          const display = getApplookupDisplay(entity, fm.key, val);
          return String(display).toLowerCase().includes(fv.toLowerCase());
        }
        return String(val ?? '').toLowerCase().includes(fv.toLowerCase());
      });
    });
  }, [getRecords, filters, getFieldMeta, getApplookupDisplay, search]);

  function toggleSort(key: string) {
    if (sortKey === key) {
      if (sortDir === 'asc') setSortDir('desc');
      else { setSortKey(''); setSortDir('asc'); }
    } else { setSortKey(key); setSortDir('asc'); }
  }

  function sortRecords<T extends { fields: Record<string, any> }>(recs: T[]): T[] {
    if (!sortKey) return recs;
    return [...recs].sort((a, b) => {
      let va: any = a.fields[sortKey], vb: any = b.fields[sortKey];
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === 'object' && 'label' in va) va = va.label;
      if (typeof vb === 'object' && 'label' in vb) vb = vb.label;
      if (typeof va === 'number' && typeof vb === 'number') return sortDir === 'asc' ? va - vb : vb - va;
      return sortDir === 'asc' ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
    });
  }

  const toggleSelect = useCallback((entity: EntityKey, id: string) => {
    setSelectedIds(prev => {
      const next = { ...prev, [entity]: new Set(prev[entity]) };
      if (next[entity].has(id)) next[entity].delete(id);
      else next[entity].add(id);
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback((entity: EntityKey) => {
    const filtered = getFilteredRecords(entity);
    setSelectedIds(prev => {
      const allSelected = filtered.every((r: any) => prev[entity].has(r.record_id));
      const next = { ...prev, [entity]: new Set(prev[entity]) };
      if (allSelected) {
        filtered.forEach((r: any) => next[entity].delete(r.record_id));
      } else {
        filtered.forEach((r: any) => next[entity].add(r.record_id));
      }
      return next;
    });
  }, [getFilteredRecords]);

  const clearSelection = useCallback((entity: EntityKey) => {
    setSelectedIds(prev => ({ ...prev, [entity]: new Set() }));
  }, []);

  const getServiceMethods = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'produkte': return {
        create: (fields: any) => LivingAppsService.createProdukteEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateProdukteEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteProdukteEntry(id),
      };
      case 'zutaten': return {
        create: (fields: any) => LivingAppsService.createZutatenEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateZutatenEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteZutatenEntry(id),
      };
      case 'allergene': return {
        create: (fields: any) => LivingAppsService.createAllergeneEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateAllergeneEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteAllergeneEntry(id),
      };
      case 'naehrwertangaben': return {
        create: (fields: any) => LivingAppsService.createNaehrwertangabenEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateNaehrwertangabenEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteNaehrwertangabenEntry(id),
      };
      default: return null;
    }
  }, []);

  async function handleCreate(entity: EntityKey, fields: any) {
    const svc = getServiceMethods(entity);
    if (!svc) return;
    await svc.create(fields);
    fetchAll();
    setCreateEntity(null);
  }

  async function handleUpdate(fields: any) {
    if (!dialogState) return;
    const svc = getServiceMethods(dialogState.entity);
    if (!svc) return;
    await svc.update(dialogState.record.record_id, fields);
    fetchAll();
    setDialogState(null);
  }

  async function handleBulkDelete() {
    if (!deleteTargets) return;
    const svc = getServiceMethods(deleteTargets.entity);
    if (!svc) return;
    setBulkLoading(true);
    try {
      for (const id of deleteTargets.ids) {
        await svc.remove(id);
      }
      clearSelection(deleteTargets.entity);
      fetchAll();
    } finally {
      setBulkLoading(false);
      setDeleteTargets(null);
    }
  }

  async function handleBulkClone() {
    const svc = getServiceMethods(activeTab);
    if (!svc) return;
    setBulkLoading(true);
    try {
      const records = getRecords(activeTab);
      const ids = Array.from(selectedIds[activeTab]);
      for (const id of ids) {
        const rec = records.find((r: any) => r.record_id === id);
        if (!rec) continue;
        const clean = cleanFieldsForApi(rec.fields, activeTab);
        await svc.create(clean as any);
      }
      clearSelection(activeTab);
      fetchAll();
    } finally {
      setBulkLoading(false);
    }
  }

  async function handleBulkEdit(fieldKey: string, value: any) {
    if (!bulkEditOpen) return;
    const svc = getServiceMethods(bulkEditOpen);
    if (!svc) return;
    setBulkLoading(true);
    try {
      const ids = Array.from(selectedIds[bulkEditOpen]);
      for (const id of ids) {
        await svc.update(id, { [fieldKey]: value });
      }
      clearSelection(bulkEditOpen);
      fetchAll();
    } finally {
      setBulkLoading(false);
      setBulkEditOpen(null);
    }
  }

  function updateFilter(entity: EntityKey, fieldKey: string, value: string) {
    setFilters(prev => ({
      ...prev,
      [entity]: { ...prev[entity], [fieldKey]: value },
    }));
  }

  function clearEntityFilters(entity: EntityKey) {
    setFilters(prev => ({ ...prev, [entity]: {} }));
  }

  const activeFilterCount = useMemo(() => {
    const f = filters[activeTab] ?? {};
    return Object.values(f).filter(v => v && v !== '').length;
  }, [filters, activeTab]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4">
        <p className="text-destructive">{error.message}</p>
        <Button onClick={fetchAll}>Erneut versuchen</Button>
      </div>
    );
  }

  const filtered = getFilteredRecords(activeTab);
  const sel = selectedIds[activeTab];
  const allFiltered = filtered.every((r: any) => sel.has(r.record_id)) && filtered.length > 0;
  const fieldMeta = getFieldMeta(activeTab);

  return (
    <PageShell
      title="Verwaltung"
      subtitle="Alle Daten verwalten"
      action={
        <Button onClick={() => setCreateEntity(activeTab)} className="shrink-0">
          <Plus className="h-4 w-4 mr-2" /> Hinzufügen
        </Button>
      }
    >
      <div className="flex gap-2 flex-wrap">
        {ENTITY_TABS.map(tab => {
          const count = getRecords(tab.key).length;
          return (
            <button
              key={tab.key}
              onClick={() => { setActiveTab(tab.key); setSearch(''); setSortKey(''); setSortDir('asc'); fetchAll(); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                activeTab === tab.key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {tab.label}
              <Badge variant="secondary" className="ml-1 text-xs">{count}</Badge>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Suchen..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
          <Button variant="outline" size="sm" onClick={() => setShowFilters(f => !f)} className="gap-2">
            <Filter className="h-4 w-4" />
            Filtern
            {activeFilterCount > 0 && (
              <Badge variant="secondary" className="ml-1">{activeFilterCount}</Badge>
            )}
          </Button>
          {activeFilterCount > 0 && (
            <Button variant="ghost" size="sm" onClick={() => clearEntityFilters(activeTab)}>
              Filter zurücksetzen
            </Button>
          )}
        </div>
        {sel.size > 0 && (
          <div className="flex items-center gap-2 bg-muted/60 rounded-lg px-3 py-1.5">
            <span className="text-sm font-medium">{sel.size} ausgewählt</span>
            <Button variant="outline" size="sm" onClick={() => setBulkEditOpen(activeTab)}>
              <Pencil className="h-3.5 w-3.5 mr-1" /> Feld bearbeiten
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleBulkClone()}>
              <Copy className="h-3.5 w-3.5 mr-1" /> Kopieren
            </Button>
            <Button variant="destructive" size="sm" onClick={() => setDeleteTargets({ entity: activeTab, ids: Array.from(sel) })}>
              <Trash2 className="h-3.5 w-3.5 mr-1" /> Ausgewählte löschen
            </Button>
            <Button variant="ghost" size="sm" onClick={() => clearSelection(activeTab)}>
              <X className="h-3.5 w-3.5 mr-1" /> Auswahl aufheben
            </Button>
          </div>
        )}
      </div>

      {showFilters && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 p-4 rounded-lg border bg-muted/30">
          {fieldMeta.map((fm: any) => (
            <div key={fm.key} className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">{fm.label}</label>
              {fm.type === 'bool' ? (
                <Select value={filters[activeTab]?.[fm.key] ?? ''} onValueChange={v => updateFilter(activeTab, fm.key, v === 'all' ? '' : v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Alle" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alle</SelectItem>
                    <SelectItem value="true">Ja</SelectItem>
                    <SelectItem value="false">Nein</SelectItem>
                  </SelectContent>
                </Select>
              ) : fm.type === 'lookup/select' || fm.type === 'lookup/radio' ? (
                <Select value={filters[activeTab]?.[fm.key] ?? ''} onValueChange={v => updateFilter(activeTab, fm.key, v === 'all' ? '' : v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Alle" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alle</SelectItem>
                    {fm.options?.map((o: any) => (
                      <SelectItem key={o.key} value={o.label}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  className="h-8 text-xs"
                  placeholder="Filtern..."
                  value={filters[activeTab]?.[fm.key] ?? ''}
                  onChange={e => updateFilter(activeTab, fm.key, e.target.value)}
                />
              )}
            </div>
          ))}
        </div>
      )}

      <div className="rounded-lg border bg-card overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  checked={allFiltered}
                  onCheckedChange={() => toggleSelectAll(activeTab)}
                />
              </TableHead>
              {fieldMeta.map((fm: any) => (
                <TableHead key={fm.key} className="cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort(fm.key)}>
                  <span className="inline-flex items-center gap-1">
                    {fm.label}
                    {sortKey === fm.key ? (sortDir === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />) : <ArrowUpDown size={14} className="opacity-30" />}
                  </span>
                </TableHead>
              ))}
              <TableHead className="w-24">Aktionen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortRecords(filtered).map((record: any) => (
              <TableRow key={record.record_id} className={`transition-colors cursor-pointer ${sel.has(record.record_id) ? "bg-primary/5" : "hover:bg-muted/50"}`} onClick={(e) => { if ((e.target as HTMLElement).closest('button, [role="checkbox"]')) return; setViewState({ entity: activeTab, record }); }}>
                <TableCell>
                  <Checkbox
                    checked={sel.has(record.record_id)}
                    onCheckedChange={() => toggleSelect(activeTab, record.record_id)}
                  />
                </TableCell>
                {fieldMeta.map((fm: any) => {
                  const val = record.fields?.[fm.key];
                  if (fm.type === 'bool') {
                    return (
                      <TableCell key={fm.key}>
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                          val ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                        }`}>
                          {val ? 'Ja' : 'Nein'}
                        </span>
                      </TableCell>
                    );
                  }
                  if (fm.type === 'lookup/select' || fm.type === 'lookup/radio') {
                    return <TableCell key={fm.key}><Badge variant="secondary">{val?.label ?? '—'}</Badge></TableCell>;
                  }
                  if (fm.type.includes('multiplelookup')) {
                    return <TableCell key={fm.key}>{Array.isArray(val) ? val.map((v: any) => v?.label ?? v).join(', ') : '—'}</TableCell>;
                  }
                  if (fm.type.includes('applookup')) {
                    return <TableCell key={fm.key}>{getApplookupDisplay(activeTab, fm.key, val)}</TableCell>;
                  }
                  if (fm.type.includes('date')) {
                    return <TableCell key={fm.key}>{val ?? '—'}</TableCell>;
                  }
                  if (fm.type.startsWith('file')) {
                    return (
                      <TableCell key={fm.key}>
                        {val ? (
                          <div className="relative h-8 w-8 rounded bg-muted overflow-hidden">
                            <img src={val} alt="" className="h-full w-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
                          </div>
                        ) : '—'}
                      </TableCell>
                    );
                  }
                  if (fm.type === 'string/textarea') {
                    return <TableCell key={fm.key} className="max-w-xs"><span className="truncate block">{val ?? '—'}</span></TableCell>;
                  }
                  if (fm.type === 'geo') {
                    return (
                      <TableCell key={fm.key} className="max-w-[200px]">
                        <span className="truncate block" title={val ? `${val.lat}, ${val.long}` : undefined}>
                          {val?.info ?? (val ? `${val.lat?.toFixed(4)}, ${val.long?.toFixed(4)}` : '—')}
                        </span>
                      </TableCell>
                    );
                  }
                  return <TableCell key={fm.key}>{val ?? '—'}</TableCell>;
                })}
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => setDialogState({ entity: activeTab, record })}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteTargets({ entity: activeTab, ids: [record.record_id] })}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={fieldMeta.length + 2} className="text-center py-16 text-muted-foreground">
                  Keine Ergebnisse gefunden.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {(createEntity === 'produkte' || dialogState?.entity === 'produkte') && (
        <ProdukteDialog
          open={createEntity === 'produkte' || dialogState?.entity === 'produkte'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'produkte' ? handleUpdate : (fields: any) => handleCreate('produkte', fields)}
          defaultValues={dialogState?.entity === 'produkte' ? dialogState.record?.fields : undefined}
          enablePhotoScan={AI_PHOTO_SCAN['Produkte']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Produkte']}
        />
      )}
      {(createEntity === 'zutaten' || dialogState?.entity === 'zutaten') && (
        <ZutatenDialog
          open={createEntity === 'zutaten' || dialogState?.entity === 'zutaten'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'zutaten' ? handleUpdate : (fields: any) => handleCreate('zutaten', fields)}
          defaultValues={dialogState?.entity === 'zutaten' ? dialogState.record?.fields : undefined}
          enablePhotoScan={AI_PHOTO_SCAN['Zutaten']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Zutaten']}
        />
      )}
      {(createEntity === 'allergene' || dialogState?.entity === 'allergene') && (
        <AllergeneDialog
          open={createEntity === 'allergene' || dialogState?.entity === 'allergene'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'allergene' ? handleUpdate : (fields: any) => handleCreate('allergene', fields)}
          defaultValues={dialogState?.entity === 'allergene' ? dialogState.record?.fields : undefined}
          enablePhotoScan={AI_PHOTO_SCAN['Allergene']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Allergene']}
        />
      )}
      {(createEntity === 'naehrwertangaben' || dialogState?.entity === 'naehrwertangaben') && (
        <NaehrwertangabenDialog
          open={createEntity === 'naehrwertangaben' || dialogState?.entity === 'naehrwertangaben'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'naehrwertangaben' ? handleUpdate : (fields: any) => handleCreate('naehrwertangaben', fields)}
          defaultValues={dialogState?.entity === 'naehrwertangaben' ? dialogState.record?.fields : undefined}
          produkteList={(data as any).produkte ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['Naehrwertangaben']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Naehrwertangaben']}
        />
      )}
      {viewState?.entity === 'produkte' && (
        <ProdukteViewDialog
          open={viewState?.entity === 'produkte'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'produkte', record: r }); }}
        />
      )}
      {viewState?.entity === 'zutaten' && (
        <ZutatenViewDialog
          open={viewState?.entity === 'zutaten'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'zutaten', record: r }); }}
        />
      )}
      {viewState?.entity === 'allergene' && (
        <AllergeneViewDialog
          open={viewState?.entity === 'allergene'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'allergene', record: r }); }}
        />
      )}
      {viewState?.entity === 'naehrwertangaben' && (
        <NaehrwertangabenViewDialog
          open={viewState?.entity === 'naehrwertangaben'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'naehrwertangaben', record: r }); }}
          produkteList={(data as any).produkte ?? []}
        />
      )}

      <BulkEditDialog
        open={!!bulkEditOpen}
        onClose={() => setBulkEditOpen(null)}
        onApply={handleBulkEdit}
        fields={bulkEditOpen ? getFieldMeta(bulkEditOpen) : []}
        selectedCount={bulkEditOpen ? selectedIds[bulkEditOpen].size : 0}
        loading={bulkLoading}
        lookupLists={bulkEditOpen ? getLookupLists(bulkEditOpen) : {}}
      />

      <ConfirmDialog
        open={!!deleteTargets}
        onClose={() => setDeleteTargets(null)}
        onConfirm={handleBulkDelete}
        title="Ausgewählte löschen"
        description={`Sollen ${deleteTargets?.ids.length ?? 0} Einträge wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden.`}
      />
    </PageShell>
  );
}