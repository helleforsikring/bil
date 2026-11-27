import type { BilOpslag, VaerdiEstimat } from "./opslag";
import { aargang } from "./opslag";
import {
  AFVIS_SKADER, ERFARING, GYLDIGE_DAEKNINGER, KOERSEL, SELVRISIKO, SKADER, erElite, kr,
  type DaekningKey, type Drivkraft, type ErfaringKey, type KoerselKey, type SelvrisikoKey, type SkaderKey,
} from "./tarif";

export interface Svar {
  plade: string;
  bil: BilOpslag | null;
  manuel: boolean;
  estimat: VaerdiEstimat | null;
  dagsvaerdi: string;
  nypris: string;
  hk: string;
  totalvaegt: string;
  drivkraft: Drivkraft | "";
  forsikringsselskab: string;
  alder: string;
  postnr: string;
  by: string | null;
  erfaring: ErfaringKey | null;
  skader: SkaderKey | null;
  koersel: KoerselKey | null;
  selvrisiko: SelvrisikoKey | null;
  valgte: DaekningKey[];
  /** Længste trin (indeks) kunden har nået — styrer ✓ i sidebaren */
  naaet: number;
  /** Lagt i kurven */
  iKurv: boolean;
}

export const TOMT: Svar = {
  plade: "", bil: null, manuel: false, estimat: null,
  dagsvaerdi: "", nypris: "", hk: "", totalvaegt: "", drivkraft: "", forsikringsselskab: "",
  alder: "", postnr: "", by: null,
  erfaring: null, skader: null, koersel: null, selvrisiko: null,
  valgte: ["ansvar"],
  naaet: 0,
  iKurv: false,
};

export const TRIN = [
  { key: "bil", titel: "Din bil" },
  { key: "vaerdi", titel: "Bilens værdi" },
  { key: "dig", titel: "Om dig" },
  { key: "skader", titel: "Erfaring og skader" },
  { key: "koersel", titel: "Kørsel og selvrisiko" },
  { key: "daekninger", titel: "Dækninger" },
] as const;
export type TrinKey = (typeof TRIN)[number]["key"] | "pris" | "kurv";

export type Fejl = Partial<Record<string, string>>;

const heltal = (s: string) => (/^\d+$/.test(s.trim()) ? Number(s.trim()) : NaN);

export function valider(trin: TrinKey, s: Svar): Fejl {
  const f: Fejl = {};
  switch (trin) {
    case "bil": {
      if (!s.bil) { f.plade = "Søg din bil frem, eller udfyld bilens oplysninger"; break; }
      if (s.manuel) {
        if (!s.bil.make?.trim()) f.make = "Angiv bilens mærke";
        if (!s.bil.model?.trim()) f.model = "Angiv bilens model";
        const y = heltal(s.bil.model_year ?? "");
        if (!(y >= 1950 && y <= new Date().getFullYear() + 1)) f.model_year = "Angiv årgang med 4 cifre";
        if (!s.drivkraft) f.drivkraft = "Vælg drivkraft";
      } else if (!s.drivkraft) f.drivkraft = "Vælg drivkraft";
      break;
    }
    case "vaerdi": {
      if (!(heltal(s.dagsvaerdi) > 0)) f.dagsvaerdi = "Angiv bilens dagsværdi";
      if (!(heltal(s.nypris) > 0)) f.nypris = "Angiv bilens nypris";
      const hk = heltal(s.hk);
      if (!(hk >= 30 && hk <= 2000)) f.hk = "Angiv hestekræfter mellem 30 og 2.000";
      if (!(heltal(s.totalvaegt) > 0)) f.totalvaegt = "Angiv bilens totalvægt";
      break;
    }
    case "dig": {
      const a = heltal(s.alder);
      if (!s.alder) f.alder = "Angiv din alder";
      else if (!Number.isFinite(a)) f.alder = "Ugyldig alder";
      else if (a < 18) f.alder = "Du skal være mindst 18 år";
      else if (a > 100) f.alder = "Angiv en gyldig alder";
      const p = heltal(s.postnr);
      if (!/^\d{4}$/.test(s.postnr)) f.postnr = "Postnummer skal være 4 cifre";
      else if (p < 1000 || p > 9999) f.postnr = "Postnummer skal være mellem 1000 og 9999";
      break;
    }
    case "skader":
      if (!s.erfaring) f.erfaring = "Vælg hvor mange år du har haft bilforsikring";
      if (!s.skader) f.skader = "Vælg antal skader";
      else if (s.skader === AFVIS_SKADER) f.skader = "afvist";
      break;
    case "koersel":
      if (!s.koersel) f.koersel = "Vælg forventet kørsel";
      if (!s.selvrisiko) f.selvrisiko = "Vælg selvrisiko";
      break;
    case "daekninger":
    case "pris":
    case "kurv":
      break;
  }
  return f;
}

export const erUdfyldt = (t: TrinKey, s: Svar) => Object.keys(valider(t, s)).length === 0;

/** Første trin, der ikke er udfyldt (eller "pris" hvis alt er klar) */
export function foersteMangler(s: Svar): TrinKey {
  for (const t of TRIN) if (t.key !== "daekninger" && !erUdfyldt(t.key, s)) return t.key;
  return "daekninger";
}

export function opsummering(t: TrinKey, s: Svar): string | undefined {
  if (!erUdfyldt(t, s)) return undefined;
  switch (t) {
    case "bil":
      return [[s.bil?.make, s.bil?.model].filter(Boolean).join(" "), s.bil?.registration_number || aargang(s.bil ?? {})]
        .filter(Boolean).join(" · ");
    case "vaerdi":
      return `Dagsværdi ${kr(Number(s.dagsvaerdi))} kr.`;
    case "dig":
      return `${s.alder} år · ${s.postnr}${s.by ? ` ${s.by}` : ""}`;
    case "skader": {
      const e = ERFARING.find((x) => x.key === s.erfaring)?.label;
      const sk = SKADER.find((x) => x.key === s.skader)?.label;
      return `${e} · ${sk} skader${erElite(s.erfaring, s.skader) ? " · Elite-bilist" : ""}`;
    }
    case "koersel":
      return `${KOERSEL.find((x) => x.key === s.koersel)?.label} · selvrisiko ${SELVRISIKO.find((x) => x.key === s.selvrisiko)?.label}`;
    case "daekninger":
      return [s.valgte.includes("kasko") ? "Ansvar og kasko" : "Kun ansvar", s.valgte.includes("udvidet") && "Udvidet bildækning"].filter(Boolean).join(" · ");
  }
  return undefined;
}

const LAGER = "helle-bil-beregning";
export function hent(): Svar {
  try {
    const raw = sessionStorage.getItem(LAGER);
    if (!raw) return TOMT;
    const s = { ...TOMT, ...JSON.parse(raw) } as Svar;
    // Ryd gamle dækningsnøgler (fx delkasko/glas fra en tidligere version)
    s.valgte = s.valgte.filter((k) => GYLDIGE_DAEKNINGER.has(k));
    if (!s.valgte.includes("ansvar")) s.valgte.unshift("ansvar");
    return s;
  } catch {
    return TOMT;
  }
}
export function gem(s: Svar) {
  try { sessionStorage.setItem(LAGER, JSON.stringify(s)); } catch { /* ignorer */ }
}
