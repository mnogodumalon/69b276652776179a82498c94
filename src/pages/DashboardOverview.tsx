import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichNaehrwertangaben } from '@/lib/enrich';
import type { Produkte, Naehrwertangaben } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { StatCard } from '@/components/StatCard';
import { ProdukteDialog } from '@/components/dialogs/ProdukteDialog';
import { NaehrwertangabenDialog } from '@/components/dialogs/NaehrwertangabenDialog';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import {
  AlertCircle, Plus, Search, Leaf, Package, Wheat, FlaskConical,
  Pencil, Trash2, ChevronRight, X, ShieldCheck, Vegan, Eye,
} from 'lucide-react';

// Produkttyp → color mapping
const PRODUKTTYP_COLORS: Record<string, string> = {
  konserven_fertiggerichte: 'bg-amber-100 text-amber-800 border-amber-200',
  getreide_muesli: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  pasta_nudeln: 'bg-orange-100 text-orange-800 border-orange-200',
  snacks_suesswaren: 'bg-pink-100 text-pink-800 border-pink-200',
  getraenke: 'bg-blue-100 text-blue-800 border-blue-200',
  aufstriche_saucen: 'bg-red-100 text-red-800 border-red-200',
  milchprodukte_alternativen: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  sonstiges: 'bg-gray-100 text-gray-700 border-gray-200',
};

const CATEGORY_ORDER = [
  'konserven_fertiggerichte', 'getreide_muesli', 'pasta_nudeln', 'snacks_suesswaren',
  'getraenke', 'aufstriche_saucen', 'milchprodukte_alternativen', 'sonstiges',
];

export default function DashboardOverview() {
  const {
    produkte, zutaten, allergene, naehrwertangaben,
    produkteMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedNaehrwerte = enrichNaehrwertangaben(naehrwertangaben, { produkteMap });

  // --- State (ALL hooks before any early return) ---
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [selectedProdukt, setSelectedProdukt] = useState<Produkte | null>(null);
  const [produktDialog, setProduktDialog] = useState(false);
  const [editProdukt, setEditProdukt] = useState<Produkte | null>(null);
  const [deleteProdukt, setDeleteProdukt] = useState<Produkte | null>(null);
  const [naehrwertDialog, setNaehrwertDialog] = useState(false);
  const [editNaehrwert, setEditNaehrwert] = useState<Naehrwertangaben | null>(null);
  const [deleteNaehrwert, setDeleteNaehrwert] = useState<Naehrwertangaben | null>(null);
  const [showDetail, setShowDetail] = useState(false);

  // Derived data
  const filteredProdukte = useMemo(() => {
    let list = produkte;
    if (activeCategory) list = list.filter(p => p.fields.produkttyp?.key === activeCategory);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(p =>
        p.fields.produktname?.toLowerCase().includes(q) ||
        p.fields.marke?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [produkte, activeCategory, search]);

  const kategorienMitCount = useMemo(() => {
    const counts: Record<string, number> = {};
    produkte.forEach(p => {
      const k = p.fields.produkttyp?.key ?? 'sonstiges';
      counts[k] = (counts[k] ?? 0) + 1;
    });
    return counts;
  }, [produkte]);

  const selectedNaehrwerte = useMemo(() => {
    if (!selectedProdukt) return null;
    return enrichedNaehrwerte.find(n => {
      const id = extractRecordId(n.fields.produkt);
      return id === selectedProdukt.record_id;
    }) ?? null;
  }, [selectedProdukt, enrichedNaehrwerte]);

  const bioCertCount = useMemo(() => produkte.filter(p => p.fields.bio_zertifiziert).length, [produkte]);
  const veganCount = useMemo(() => produkte.filter(p => p.fields.vegan).length, [produkte]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  // ---- Handlers ----
  const handleOpenProdukt = (p: Produkte) => {
    setSelectedProdukt(p);
    setShowDetail(true);
  };

  const handleCreateProdukt = async (fields: Produkte['fields']) => {
    await LivingAppsService.createProdukteEntry(fields);
    fetchAll();
  };

  const handleEditProdukt = async (fields: Produkte['fields']) => {
    if (!editProdukt) return;
    await LivingAppsService.updateProdukteEntry(editProdukt.record_id, fields);
    fetchAll();
  };

  const handleDeleteProdukt = async () => {
    if (!deleteProdukt) return;
    await LivingAppsService.deleteProdukteEntry(deleteProdukt.record_id);
    if (selectedProdukt?.record_id === deleteProdukt.record_id) {
      setSelectedProdukt(null);
      setShowDetail(false);
    }
    setDeleteProdukt(null);
    fetchAll();
  };

  const handleCreateNaehrwert = async (fields: Naehrwertangaben['fields']) => {
    await LivingAppsService.createNaehrwertangabenEntry(fields);
    fetchAll();
  };

  const handleEditNaehrwert = async (fields: Naehrwertangaben['fields']) => {
    if (!editNaehrwert) return;
    await LivingAppsService.updateNaehrwertangabenEntry(editNaehrwert.record_id, fields);
    fetchAll();
  };

  const handleDeleteNaehrwert = async () => {
    if (!deleteNaehrwert) return;
    await LivingAppsService.deleteNaehrwertangabenEntry(deleteNaehrwert.record_id);
    setDeleteNaehrwert(null);
    fetchAll();
  };

  return (
    <div className="space-y-6">
      {/* Header + KPI row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Produktkatalog</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {produkte.length} Produkte · {zutaten.length} Zutaten · {allergene.length} Allergene
          </p>
        </div>
        <Button
          className="gap-2 shrink-0"
          onClick={() => { setEditProdukt(null); setProduktDialog(true); }}
        >
          <Plus size={16} />
          Neues Produkt
        </Button>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Produkte gesamt"
          value={String(produkte.length)}
          description="im Katalog"
          icon={<Package size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Bio-zertifiziert"
          value={String(bioCertCount)}
          description={`von ${produkte.length}`}
          icon={<ShieldCheck size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Vegan"
          value={String(veganCount)}
          description="Produkte"
          icon={<Leaf size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Zutaten"
          value={String(zutaten.length)}
          description={`${zutaten.filter(z => z.fields.bio_qualitaet).length} in Bio-Qualität`}
          icon={<Wheat size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Category filter pills */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setActiveCategory(null)}
          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
            activeCategory === null
              ? 'bg-primary text-primary-foreground border-primary'
              : 'bg-background text-muted-foreground border-border hover:border-primary/50'
          }`}
        >
          Alle ({produkte.length})
        </button>
        {CATEGORY_ORDER.filter(k => kategorienMitCount[k] > 0).map(k => {
          const label = LOOKUP_LABELS[k] ?? k;
          const count = kategorienMitCount[k];
          const colorClass = PRODUKTTYP_COLORS[k];
          return (
            <button
              key={k}
              onClick={() => setActiveCategory(activeCategory === k ? null : k)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                activeCategory === k
                  ? colorClass + ' border-current'
                  : 'bg-background text-muted-foreground border-border hover:border-primary/50'
              }`}
            >
              {label} ({count})
            </button>
          );
        })}
      </div>

      {/* Search + main grid */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Produkt oder Marke suchen …"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        {search && (
          <Button variant="ghost" size="icon" onClick={() => setSearch('')}>
            <X size={16} />
          </Button>
        )}
      </div>

      {/* Product grid + detail panel */}
      <div className={`grid gap-4 ${showDetail ? 'lg:grid-cols-[1fr_380px]' : 'grid-cols-1'}`}>
        {/* Product grid */}
        <div>
          {filteredProdukte.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-center border rounded-2xl bg-muted/20">
              <Package size={32} className="text-muted-foreground/40" />
              <div>
                <p className="font-medium text-foreground">Keine Produkte gefunden</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {search ? 'Suchbegriff ändern' : 'Erstelle dein erstes Produkt'}
                </p>
              </div>
              {!search && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => { setEditProdukt(null); setProduktDialog(true); }}
                >
                  <Plus size={14} className="mr-1.5" />
                  Produkt hinzufügen
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {filteredProdukte.map(p => (
                <ProductCard
                  key={p.record_id}
                  produkt={p}
                  isSelected={selectedProdukt?.record_id === p.record_id}
                  onClick={() => handleOpenProdukt(p)}
                  onEdit={() => { setEditProdukt(p); setProduktDialog(true); }}
                  onDelete={() => setDeleteProdukt(p)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Detail panel */}
        {showDetail && selectedProdukt && (
          <ProductDetail
            produkt={selectedProdukt}
            naehrwert={selectedNaehrwerte}
            onClose={() => { setShowDetail(false); setSelectedProdukt(null); }}
            onEdit={() => { setEditProdukt(selectedProdukt); setProduktDialog(true); }}
            onDelete={() => setDeleteProdukt(selectedProdukt)}
            onAddNaehrwert={() => {
              setEditNaehrwert(null);
              setNaehrwertDialog(true);
            }}
            onEditNaehrwert={(n) => { setEditNaehrwert(n); setNaehrwertDialog(true); }}
            onDeleteNaehrwert={(n) => setDeleteNaehrwert(n)}
          />
        )}
      </div>

      {/* Dialogs */}
      <ProdukteDialog
        open={produktDialog}
        onClose={() => { setProduktDialog(false); setEditProdukt(null); }}
        onSubmit={editProdukt ? handleEditProdukt : handleCreateProdukt}
        defaultValues={editProdukt?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['Produkte']}
      />

      <NaehrwertangabenDialog
        open={naehrwertDialog}
        onClose={() => { setNaehrwertDialog(false); setEditNaehrwert(null); }}
        onSubmit={editNaehrwert ? handleEditNaehrwert : handleCreateNaehrwert}
        defaultValues={editNaehrwert
          ? { ...editNaehrwert.fields }
          : selectedProdukt
          ? { produkt: createRecordUrl(APP_IDS.PRODUKTE, selectedProdukt.record_id) }
          : undefined
        }
        produkteList={[...produkteMap.values()]}
        enablePhotoScan={AI_PHOTO_SCAN['Naehrwertangaben']}
      />

      <ConfirmDialog
        open={!!deleteProdukt}
        title="Produkt löschen"
        description={`„${deleteProdukt?.fields.produktname}" wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.`}
        onConfirm={handleDeleteProdukt}
        onClose={() => setDeleteProdukt(null)}
      />

      <ConfirmDialog
        open={!!deleteNaehrwert}
        title="Nährwertangaben löschen"
        description="Nährwertangaben für dieses Produkt wirklich löschen?"
        onConfirm={handleDeleteNaehrwert}
        onClose={() => setDeleteNaehrwert(null)}
      />
    </div>
  );
}

// ---- Lookup label map ----
const LOOKUP_LABELS: Record<string, string> = {
  konserven_fertiggerichte: 'Konserven',
  getreide_muesli: 'Getreide & Müsli',
  pasta_nudeln: 'Pasta & Nudeln',
  snacks_suesswaren: 'Snacks',
  getraenke: 'Getränke',
  aufstriche_saucen: 'Aufstriche',
  milchprodukte_alternativen: 'Milchprodukte',
  sonstiges: 'Sonstiges',
};

// ---- ProductCard ----
function ProductCard({
  produkt,
  isSelected,
  onClick,
  onEdit,
  onDelete,
}: {
  produkt: Produkte;
  isSelected: boolean;
  onClick: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const typeKey = produkt.fields.produkttyp?.key ?? 'sonstiges';
  const typeLabel = produkt.fields.produkttyp?.label ?? 'Sonstiges';
  const colorClass = PRODUKTTYP_COLORS[typeKey] ?? PRODUKTTYP_COLORS.sonstiges;

  return (
    <div
      className={`group relative rounded-2xl border bg-card p-4 cursor-pointer transition-all hover:shadow-md ${
        isSelected ? 'border-primary ring-2 ring-primary/20 shadow-md' : 'border-border hover:border-primary/40'
      }`}
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-foreground truncate leading-tight">{produkt.fields.produktname ?? '—'}</p>
          {produkt.fields.marke && (
            <p className="text-xs text-muted-foreground mt-0.5 truncate">{produkt.fields.marke}</p>
          )}
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <button
            className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
            onClick={e => { e.stopPropagation(); onEdit(); }}
            title="Bearbeiten"
          >
            <Pencil size={13} />
          </button>
          <button
            className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
            onClick={e => { e.stopPropagation(); onDelete(); }}
            title="Löschen"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2 flex-wrap">
        <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${colorClass}`}>
          {typeLabel}
        </span>
        {produkt.fields.bio_zertifiziert && (
          <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-800 border border-green-200 font-medium flex items-center gap-1">
            <Leaf size={10} />Bio
          </span>
        )}
        {produkt.fields.vegan && (
          <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 font-medium">
            Vegan
          </span>
        )}
        {produkt.fields.vegetarisch && !produkt.fields.vegan && (
          <span className="text-xs px-2 py-0.5 rounded-full bg-lime-100 text-lime-800 border border-lime-200 font-medium">
            Vegetarisch
          </span>
        )}
      </div>

      {produkt.fields.gewicht && (
        <p className="mt-2 text-xs text-muted-foreground">
          {produkt.fields.gewicht} g/ml
          {produkt.fields.verpackungsart && ` · ${produkt.fields.verpackungsart.label}`}
        </p>
      )}

      <div className="mt-2 flex items-center gap-1 text-xs text-primary font-medium opacity-0 group-hover:opacity-100 transition-opacity">
        <Eye size={12} />
        Details ansehen
      </div>
    </div>
  );
}

// ---- ProductDetail ----
function ProductDetail({
  produkt,
  naehrwert,
  onClose,
  onEdit,
  onDelete,
  onAddNaehrwert,
  onEditNaehrwert,
  onDeleteNaehrwert,
}: {
  produkt: Produkte;
  naehrwert: ReturnType<typeof enrichNaehrwertangaben>[0] | null;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onAddNaehrwert: () => void;
  onEditNaehrwert: (n: Naehrwertangaben) => void;
  onDeleteNaehrwert: (n: Naehrwertangaben) => void;
}) {
  const typeKey = produkt.fields.produkttyp?.key ?? 'sonstiges';
  const typeLabel = produkt.fields.produkttyp?.label ?? '—';
  const colorClass = PRODUKTTYP_COLORS[typeKey] ?? PRODUKTTYP_COLORS.sonstiges;

  return (
    <div className="rounded-2xl border bg-card overflow-hidden flex flex-col max-h-[80vh] lg:max-h-none sticky top-4">
      {/* Detail header */}
      <div className="flex items-start justify-between p-5 border-b gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="font-bold text-lg leading-tight">{produkt.fields.produktname ?? '—'}</h2>
          {produkt.fields.marke && (
            <p className="text-sm text-muted-foreground mt-0.5">{produkt.fields.marke}</p>
          )}
          <div className="flex flex-wrap gap-1.5 mt-2">
            <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${colorClass}`}>
              {typeLabel}
            </span>
            {produkt.fields.bio_zertifiziert && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-800 border border-green-200 font-medium flex items-center gap-1">
                <Leaf size={10} />Bio
              </span>
            )}
            {produkt.fields.vegan && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 font-medium">
                Vegan
              </span>
            )}
            {produkt.fields.vegetarisch && !produkt.fields.vegan && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-lime-100 text-lime-800 border border-lime-200 font-medium">
                Vegetarisch
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onEdit} title="Bearbeiten">
            <Pencil size={14} />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={onDelete} title="Löschen">
            <Trash2 size={14} />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onClose} title="Schließen">
            <X size={14} />
          </Button>
        </div>
      </div>

      <div className="overflow-y-auto flex-1 p-5 space-y-5">
        {/* Product info */}
        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">Produktinfo</h3>
          <div className="grid grid-cols-2 gap-2">
            {produkt.fields.gewicht && (
              <InfoItem label="Gewicht/Volumen" value={`${produkt.fields.gewicht} g/ml`} />
            )}
            {produkt.fields.verpackungsart && (
              <InfoItem label="Verpackung" value={produkt.fields.verpackungsart.label} />
            )}
            {produkt.fields.zubereitungszeit && (
              <InfoItem label="Zubereitungszeit" value={produkt.fields.zubereitungszeit} />
            )}
          </div>
          {produkt.fields.zubereitungsanleitung && (
            <div className="mt-3 p-3 rounded-xl bg-muted/40 text-sm text-muted-foreground whitespace-pre-line">
              {produkt.fields.zubereitungsanleitung}
            </div>
          )}
        </section>

        {/* Nutritional values */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
              <FlaskConical size={13} />
              Nährwertangaben
            </h3>
            {naehrwert ? (
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => onEditNaehrwert(naehrwert)}
                  title="Nährwerte bearbeiten"
                >
                  <Pencil size={12} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-destructive hover:text-destructive"
                  onClick={() => onDeleteNaehrwert(naehrwert)}
                  title="Nährwerte löschen"
                >
                  <Trash2 size={12} />
                </Button>
              </div>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs gap-1"
                onClick={onAddNaehrwert}
              >
                <Plus size={12} />
                Hinzufügen
              </Button>
            )}
          </div>

          {naehrwert ? (
            <NutritionTable naehrwert={naehrwert} />
          ) : (
            <div className="flex flex-col items-center justify-center py-8 gap-2 rounded-xl border-2 border-dashed border-border text-center">
              <FlaskConical size={24} className="text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">Noch keine Nährwertangaben</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

// ---- InfoItem ----
function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted/40 p-3">
      <p className="text-xs text-muted-foreground mb-0.5">{label}</p>
      <p className="text-sm font-medium text-foreground">{value}</p>
    </div>
  );
}

// ---- NutritionTable ----
function NutritionTable({ naehrwert }: { naehrwert: ReturnType<typeof enrichNaehrwertangaben>[0] }) {
  const f = naehrwert.fields;
  const rows = [
    { label: 'Brennwert', value: f.brennwert_kj != null ? `${f.brennwert_kj} kJ / ${f.brennwert_kcal ?? '—'} kcal` : null },
    { label: 'Fett', value: f.fett != null ? `${f.fett} g` : null },
    { label: 'davon gesättigte Fettsäuren', value: f.davon_gesaettigte_fettsaeuren != null ? `${f.davon_gesaettigte_fettsaeuren} g` : null, indent: true },
    { label: 'Kohlenhydrate', value: f.kohlenhydrate != null ? `${f.kohlenhydrate} g` : null },
    { label: 'davon Zucker', value: f.davon_zucker != null ? `${f.davon_zucker} g` : null, indent: true },
    { label: 'Ballaststoffe', value: f.ballaststoffe != null ? `${f.ballaststoffe} g` : null },
    { label: 'Eiweiß', value: f.eiweiss != null ? `${f.eiweiss} g` : null },
    { label: 'Salz', value: f.salz != null ? `${f.salz} g` : null },
  ].filter(r => r.value !== null);

  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground">Keine Werte eingetragen.</p>;
  }

  return (
    <div className="rounded-xl border overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-muted/40">
            <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground">Nährstoff</th>
            <th className="text-right px-3 py-2 text-xs font-medium text-muted-foreground">pro 100g</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className={`border-t ${i % 2 === 0 ? '' : 'bg-muted/20'}`}>
              <td className={`px-3 py-2 text-foreground ${(row as { indent?: boolean }).indent ? 'pl-6 text-muted-foreground' : ''}`}>
                {row.label}
              </td>
              <td className="px-3 py-2 text-right font-medium tabular-nums">{row.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---- Skeleton & Error ----
function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <div className="flex gap-2">
        {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-8 w-24 rounded-full" />)}
      </div>
      <Skeleton className="h-10 rounded-xl" />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-36 rounded-2xl" />)}
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <AlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
