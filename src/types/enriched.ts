import type { Naehrwertangaben } from './app';

export type EnrichedNaehrwertangaben = Naehrwertangaben & {
  produktName: string;
};
