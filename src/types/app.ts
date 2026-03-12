// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Produkte {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    produktname?: string;
    marke?: string;
    produkttyp?: LookupValue;
    gewicht?: number;
    zubereitungszeit?: string;
    zubereitungsanleitung?: string;
    vegan?: boolean;
    vegetarisch?: boolean;
    bio_zertifiziert?: boolean;
    verpackungsart?: LookupValue;
    produktbild?: string;
  };
}

export interface Zutaten {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    zutat_name?: string;
    zutat_kategorie?: LookupValue;
    bio_qualitaet?: boolean;
  };
}

export interface Allergene {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    allergen_name?: string;
    allergen_code?: string;
    beschreibung?: string;
  };
}

export interface Naehrwertangaben {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    produkt?: string; // applookup -> URL zu 'Produkte' Record
    brennwert_kj?: number;
    brennwert_kcal?: number;
    fett?: number;
    davon_gesaettigte_fettsaeuren?: number;
    kohlenhydrate?: number;
    davon_zucker?: number;
    ballaststoffe?: number;
    eiweiss?: number;
    salz?: number;
  };
}

export const APP_IDS = {
  PRODUKTE: '69b2764c1eb53946ee1fb825',
  ZUTATEN: '69b276515392051bd8e3b8cf',
  ALLERGENE: '69b27652e5f5ce47dd33979c',
  NAEHRWERTANGABEN: '69b27652c77e9cc15a288802',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  produkte: {
    produkttyp: [{ key: "konserven_fertiggerichte", label: "Konserven & Fertiggerichte" }, { key: "getreide_muesli", label: "Getreide & Müsli" }, { key: "pasta_nudeln", label: "Pasta & Nudeln" }, { key: "snacks_suesswaren", label: "Snacks & Süßwaren" }, { key: "getraenke", label: "Getränke" }, { key: "aufstriche_saucen", label: "Aufstriche & Saucen" }, { key: "milchprodukte_alternativen", label: "Milchprodukte & Alternativen" }, { key: "sonstiges", label: "Sonstiges" }],
    verpackungsart: [{ key: "beutel", label: "Beutel" }, { key: "dose", label: "Dose" }, { key: "glas", label: "Glas" }, { key: "karton", label: "Karton" }, { key: "flasche", label: "Flasche" }],
  },
  zutaten: {
    zutat_kategorie: [{ key: "gemuese", label: "Gemüse" }, { key: "getreide", label: "Getreide" }, { key: "gewuerze", label: "Gewürze" }, { key: "oele_fette", label: "Öle & Fette" }, { key: "milchprodukte", label: "Milchprodukte" }, { key: "huelsenfruechte", label: "Hülsenfrüchte" }, { key: "sonstiges", label: "Sonstiges" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'produkte': {
    'produktname': 'string/text',
    'marke': 'string/text',
    'produkttyp': 'lookup/select',
    'gewicht': 'number',
    'zubereitungszeit': 'string/text',
    'zubereitungsanleitung': 'string/textarea',
    'vegan': 'bool',
    'vegetarisch': 'bool',
    'bio_zertifiziert': 'bool',
    'verpackungsart': 'lookup/select',
    'produktbild': 'file',
  },
  'zutaten': {
    'zutat_name': 'string/text',
    'zutat_kategorie': 'lookup/select',
    'bio_qualitaet': 'bool',
  },
  'allergene': {
    'allergen_name': 'string/text',
    'allergen_code': 'string/text',
    'beschreibung': 'string/textarea',
  },
  'naehrwertangaben': {
    'produkt': 'applookup/select',
    'brennwert_kj': 'number',
    'brennwert_kcal': 'number',
    'fett': 'number',
    'davon_gesaettigte_fettsaeuren': 'number',
    'kohlenhydrate': 'number',
    'davon_zucker': 'number',
    'ballaststoffe': 'number',
    'eiweiss': 'number',
    'salz': 'number',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateProdukte = StripLookup<Produkte['fields']>;
export type CreateZutaten = StripLookup<Zutaten['fields']>;
export type CreateAllergene = StripLookup<Allergene['fields']>;
export type CreateNaehrwertangaben = StripLookup<Naehrwertangaben['fields']>;