import type { Naehrwertangaben, Produkte } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Pencil } from 'lucide-react';

interface NaehrwertangabenViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: Naehrwertangaben | null;
  onEdit: (record: Naehrwertangaben) => void;
  produkteList: Produkte[];
}

export function NaehrwertangabenViewDialog({ open, onClose, record, onEdit, produkteList }: NaehrwertangabenViewDialogProps) {
  function getProdukteDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return produkteList.find(r => r.record_id === id)?.fields.produktname ?? '—';
  }

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nährwertangaben anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <Pencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Produkt</Label>
            <p className="text-sm">{getProdukteDisplayName(record.fields.produkt)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Brennwert (kJ)</Label>
            <p className="text-sm">{record.fields.brennwert_kj ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Brennwert (kcal)</Label>
            <p className="text-sm">{record.fields.brennwert_kcal ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Fett (g)</Label>
            <p className="text-sm">{record.fields.fett ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">davon gesättigte Fettsäuren (g)</Label>
            <p className="text-sm">{record.fields.davon_gesaettigte_fettsaeuren ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Kohlenhydrate (g)</Label>
            <p className="text-sm">{record.fields.kohlenhydrate ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">davon Zucker (g)</Label>
            <p className="text-sm">{record.fields.davon_zucker ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Ballaststoffe (g)</Label>
            <p className="text-sm">{record.fields.ballaststoffe ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Eiweiß (g)</Label>
            <p className="text-sm">{record.fields.eiweiss ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Salz (g)</Label>
            <p className="text-sm">{record.fields.salz ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}