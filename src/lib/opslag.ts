import { POSTNUMRE } from "./postnumre";

/**
 * Eksterne opslag.
 *
 * Nummerplade (Motorregistret) og værdiestimat kører som Supabase Edge Functions,
 * fordi de kræver hemmelige nøgler og ikke kan kaldes direkte fra browseren.
 * Datakontrakten er den samme som i Lovable-prototypen — se README.
 *
 * Er funktionerne ikke sat op endnu (ingen VITE_SUPABASE_URL), falder flowet
 * tilbage til manuel indtastning.
 */

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const FUNKTION_OPSLAG = "bil-opslag";
export const FUNKTION_VAERDI = "bil-vaerdi";

export class OpslagIkkeKlar extends Error {}

export interface BilOpslag {
  found: boolean;
  registration_number: string;
  make?: string;
  model?: string;
  variant?: string;
  first_registration?: string;
  model_year?: string;
  propulsion?: string;
  /** fx "2.040 kg" */
  total_weight?: string;
  horsepower?: number;
  new_price?: number;
  last_inspection_date?: string;
  insurance_company?: string;
}

export interface VaerdiEstimat {
  source: "tjekbil" | "bilbasen" | string;
  estimated_value?: number;
  estimated_new_price?: number;
  new_price_source?: "dmr" | "estimat" | "none";
  samples?: number;
  make_label?: string;
  model_label?: string;
  matched_model?: boolean;
  listing_url?: string;
}

async function kald<T>(navn: string, body: unknown): Promise<T> {
  if (!SUPABASE_URL || !SUPABASE_KEY) throw new OpslagIkkeKlar("Opslag er ikke sat op endnu");
  const res = await fetch(`${SUPABASE_URL}/functions/v1/${navn}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
    body: JSON.stringify(body),
  });
  if (res.status === 404) throw new OpslagIkkeKlar(`Funktionen ${navn} findes ikke`);
  if (!res.ok) throw new Error(`${navn} svarede ${res.status}`);
  return res.json() as Promise<T>;
}

export const slaaBilOp = (nummerplade: string) =>
  kald<BilOpslag>(FUNKTION_OPSLAG, { registration_number: nummerplade });

export const estimerVaerdi = (b: BilOpslag) =>
  kald<VaerdiEstimat>(FUNKTION_VAERDI, {
    plate: b.registration_number, make: b.make, model: b.model, variant: b.variant,
    first_registration: b.first_registration, model_year: b.model_year,
    propulsion: b.propulsion, dmr_new_price: b.new_price,
  });

/** "2.040 kg" → 2040 */
export function tal(t?: string | number | null): number | undefined {
  if (typeof t === "number") return Number.isFinite(t) ? t : undefined;
  if (!t) return undefined;
  const m = t.replace(/\./g, "").match(/(\d+)/);
  return m ? Number(m[1]) : undefined;
}

export function aargang(b: Pick<BilOpslag, "model_year" | "first_registration">): string | undefined {
  const y = b.model_year?.match(/\d{4}/)?.[0];
  if (y) return y;
  const all = b.first_registration?.match(/\d{4}/g);
  return all?.[all.length - 1];
}

/** Bynavn: først fra den indbyggede liste, ellers fra Danmarks Adresseregister (DAWA). */
export async function bynavn(postnr: string): Promise<string | null> {
  if (POSTNUMRE[postnr]) return POSTNUMRE[postnr];
  try {
    const r = await fetch(`https://api.dataforsyningen.dk/postnumre/${postnr}`);
    if (!r.ok) return null;
    const j = (await r.json()) as { navn?: string };
    return j.navn ?? null;
  } catch {
    return null;
  }
}
