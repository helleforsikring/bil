/**
 * TARIF — flyttet 1:1 fra Lovable-prototypen (car-insurance-finder), nov. 2026.
 * Alle satser og faktorer står her, så de kan rettes ét sted.
 * OBS: Foreløbig tarif. Skal godkendes/erstattes, før den bruges til rigtige tilbud.
 */

export type Drivkraft = "benzin" | "diesel" | "hybrid" | "el";

export const KOERSEL = [
  { key: "u10", label: "Op til 10.000 km", factor: 0.95 },
  { key: "u15", label: "Op til 15.000 km", factor: 1 },
  { key: "u20", label: "Op til 20.000 km", factor: 1.1 },
  { key: "u25", label: "Op til 25.000 km", factor: 1.2 },
  { key: "o25", label: "Over 25.000 km", factor: 1.3 },
] as const;
export type KoerselKey = (typeof KOERSEL)[number]["key"];

export const SELVRISIKO = [
  { key: "d1", label: "1.000 kr.", amount: 1000, factor: 1.15 },
  { key: "d25", label: "2.500 kr.", amount: 2500, factor: 1.08 },
  { key: "d5", label: "5.000 kr.", amount: 5000, factor: 1 },
  { key: "d75", label: "7.500 kr.", amount: 7500, factor: 0.94 },
  { key: "d10", label: "10.000 kr.", amount: 10000, factor: 0.88 },
] as const;
export type SelvrisikoKey = (typeof SELVRISIKO)[number]["key"];

export const ERFARING = [
  { key: "e0", label: "0 år" },
  { key: "e1", label: "1 år" },
  { key: "e2", label: "2 år" },
  { key: "e3", label: "3 år" },
  { key: "e4", label: "4 år" },
  { key: "eo4", label: "Over 4 år" },
] as const;
export type ErfaringKey = (typeof ERFARING)[number]["key"];

export const SKADER = [
  { key: "c0", label: "0" },
  { key: "c1", label: "1" },
  { key: "c2", label: "2" },
  { key: "c3", label: "3 eller flere" },
] as const;
export type SkaderKey = (typeof SKADER)[number]["key"];

/** Med 3+ skader de seneste 3 år tilbydes ikke online forsikring. */
export const AFVIS_SKADER: SkaderKey = "c3";

/**
 * Dækninger tilpasset Købstædernes Forsikrings vilkår for personbil
 * (MO-BI-01 + generelle vilkår MO-01). Personbil har:
 *  - Lovpligtig motoransvarsforsikring (altid med)
 *  - Kaskoforsikring (tilvalg) — med transportudgifter, redning i udlandet og retshjælp inkluderet
 *  - Udvidet bildækning (tilvalg, kræver kasko) = friskade + leje af erstatningsbil + værditab
 * Delkasko, glas, parkeringsskade, førerplads, ung fører og vejhjælp findes ikke i personbil-vilkårene.
 */
export type DaekningKey = "ansvar" | "kasko" | "udvidet";

export interface Daekning {
  key: DaekningKey;
  label: string;
  kort: string;
  lang: string;
  obligatorisk?: boolean;
  kraeverKasko?: boolean;
  type: "grund" | "tilvalg";
  /** Henvisning til vilkårene */
  vilkaar: string;
}

export const DAEKNINGER: Daekning[] = [
  { key: "ansvar", label: "Lovpligtig ansvarsforsikring", type: "grund", obligatorisk: true, vilkaar: "MO-BI-01 pkt. 2",
    kort: "Lovpligtig. Dækker skade på andre.",
    lang: "Dækker dit ansvar for skader, du forvolder på andre personer og deres ting med bilen. Dækker ikke skader på din egen bil, dine egne ting eller føreren." },
  { key: "kasko", label: "Kasko", type: "grund", vilkaar: "MO-BI-01 pkt. 3–6",
    kort: "Skade på din egen bil, tyveri og røveri.",
    lang: "Dækker skader på din egen bil og dens tilbehør — også tyveri og røveri. Dækker ikke fx mekaniske og elektriske fejl, slid, rust, stenslag og ridser." },
  { key: "udvidet", label: "Udvidet bildækning", type: "tilvalg", kraeverKasko: true, vilkaar: "MO-BI-01 pkt. 7",
    kort: "Friskade, lejebil og værditab.",
    lang: "Samler friskadeforsikring, leje af erstatningsbil og værditabsdækning. Skader under udvidet bildækning tæller ikke som belastende skader." },
];

/** Inkluderet, når kasko er valgt (MO-BI-01 pkt. 4–6). Gælder ikke personbiler over 3.500 kg (pkt. 5–6). */
export const MED_I_KASKO = [
  { label: "Transportudgifter", tekst: "Transport til nærmeste reparatør efter en dækningsberettiget skade." },
  { label: "Redningsforsikring i udlandet", tekst: "Efter vilkårene på det røde SOS-kort." },
  { label: "Retshjælpsforsikring", tekst: "Udgifter til visse retstvister, hvor du er ejer, fører eller bruger af bilen." },
];

/** Indhold i Udvidet bildækning (MO-BI-01 pkt. 7.1–7.3). Beløb som i vilkårene. */
export const UDVIDET_INDHOLD = [
  { label: "Friskade", tekst: "Ingen selvrisiko og ingen præmiestigning ved brand, tyveri, røveri, nedstyrtende genstande og glasskader. Skal frontrude eller glastag udskiftes efter stenslag, er selvrisikoen 1.679 kr. (indeks 2019)." },
  { label: "Leje af erstatningsbil", tekst: "Op til 500 kr. pr. døgn i højst 14 dage — 28 dage ved tyveri eller totalskade." },
  { label: "Værditab", tekst: "Koster reparationen over 20 % af bilens handelsværdi, får du et tillæg på 5–20 % af reparationsprisen afhængigt af bilens alder." },
];

// ---------- Faktorer ----------
export const SATSER = {
  /** Grundpræmie = dagsværdi × denne sats */
  grundpraemieAfDagsvaerdi: 0.008,
  kaskoMinimum: 3000,
  ansvarMaks: 1500,
  ansvarAndelAfKasko: 0.2,
  /** Stats- og miljøafgift som andel af ansvarspræmien */
  statsafgiftAfAnsvar: 0.429,
  eliteRabatFaktor: 0.9,
  /**
   * Udvidet bildækning — FORELØBIG sats sammensat af prototypens friskade (1.140 kr.)
   * og erstatningsbil (468 kr. × aldersfaktor). Værditab har ingen sats i prototypen.
   */
  udvidetFriskade: 1140,
  udvidetErstatningsbil: 468,
} as const;

export const vaegtFaktor = (kg: number) => (kg <= 2000 ? 1 : kg <= 3000 ? 1.05 : 1.1);
/** +12,5 % pr. påbegyndt 50.000 kr. nypris over 300.000 kr. */
export const nyprisFaktor = (kr: number) =>
  kr <= 300000 ? 1 : +(1 + 0.125 * Math.ceil((kr - 300000) / 50000)).toFixed(4);
export const hkFaktor = (hk: number) => (hk <= 150 ? 1 : hk <= 250 ? 1.1 : 1.25);
export const drivkraftFaktor = (d: Drivkraft) => (d === "hybrid" ? 1.1 : d === "el" ? 1.15 : 1);
export const postnrFaktor = (p: number) => (p >= 1000 && p <= 2999 ? 1.1 : p >= 3000 && p <= 4999 ? 1.05 : 1);
export const alderFaktor = (a: number) => (a >= 18 && a <= 24 ? 1.4 : a <= 29 ? 1.15 : a <= 64 ? 1 : 1.1);
/** Elite-bilist: over 4 års forsikring og 0 skader de seneste 3 år */
export const erElite = (e: ErfaringKey | null, s: SkaderKey | null) => e === "eo4" && s === "c0";

export function drivkraftFraTekst(t?: string | null): Drivkraft {
  if (!t) return "benzin";
  const s = t.toLowerCase();
  if (s.includes("hybrid")) return "hybrid";
  // Rettelse ift. prototypen: "diesel" indeholder "el" og blev regnet som elbil (+15 %)
  if (s.includes("diesel")) return "diesel";
  if (s.includes("el")) return "el";
  return "benzin";
}

export interface PrisInput {
  dagsvaerdi: number;
  nypris: number;
  hk: number;
  totalvaegt: number;
  drivkraft: Drivkraft;
  postnr: number;
  alder: number;
  elite: boolean;
  selvrisiko: SelvrisikoKey;
  koersel: KoerselKey;
  valgte: Set<DaekningKey>;
}

export interface PrisLinje { key: DaekningKey; label: string; aar: number; valgt: boolean }
export interface Pris {
  linjer: PrisLinje[]; statsafgift: number; totalAar: number; totalMd: number;
  /** Uafrundet årspris (til visning med øre, som på Helles øvrige beregnere) */
  totalAarPraecis: number;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export function beregnPris(i: PrisInput): Pris {
  const sr = SELVRISIKO.find((s) => s.key === i.selvrisiko)!.factor;
  const km = KOERSEL.find((k) => k.key === i.koersel)!.factor;
  const dk = drivkraftFaktor(i.drivkraft);
  const grund = i.dagsvaerdi * SATSER.grundpraemieAfDagsvaerdi;
  const kaskoRaa = grund * vaegtFaktor(i.totalvaegt) * hkFaktor(i.hk) * sr * dk * nyprisFaktor(i.nypris)
    * postnrFaktor(i.postnr) * alderFaktor(i.alder) * (i.elite ? SATSER.eliteRabatFaktor : 1) * km;
  const kasko = Math.max(SATSER.kaskoMinimum, kaskoRaa);
  // Ansvar beregnes ud fra kaskopræmien (også når kasko ikke er valgt) — som i prototypen
  const ansvar = Math.min(SATSER.ansvarMaks, kasko * SATSER.ansvarAndelAfKasko);
  const udvidet = SATSER.udvidetFriskade + SATSER.udvidetErstatningsbil * alderFaktor(i.alder);

  const aarlig: Record<DaekningKey, number> = { ansvar, kasko, udvidet };
  const linjer = DAEKNINGER.map((d) => ({
    key: d.key, label: d.label, aar: r2(aarlig[d.key]), valgt: i.valgte.has(d.key) || !!d.obligatorisk,
  }));
  const statsafgift = r2(ansvar * SATSER.statsafgiftAfAnsvar);
  const total = linjer.filter((l) => l.valgt).reduce((s, l) => s + l.aar, 0) + statsafgift;
  return { linjer, statsafgift, totalAar: Math.round(total), totalMd: Math.round(total / 12), totalAarPraecis: r2(total) };
}

/** Regler for til/fravalg af dækninger. Returnerer nyt sæt + evt. besked. */
export function skiftDaekning(valgte: Set<DaekningKey>, key: DaekningKey): { valgte: Set<DaekningKey>; besked?: string } {
  const d = DAEKNINGER.find((x) => x.key === key);
  if (!d || d.obligatorisk) return { valgte };
  const n = new Set(valgte);
  if (n.has(key)) {
    n.delete(key);
    // Udvidet bildækning kræver kasko
    if (key === "kasko") DAEKNINGER.filter((x) => x.kraeverKasko).forEach((x) => n.delete(x.key));
    return { valgte: n };
  }
  if (d.kraeverKasko && !n.has("kasko")) return { valgte, besked: `${d.label} kræver, at du har valgt Kasko.` };
  n.add(key);
  return { valgte: n };
}

export const GYLDIGE_DAEKNINGER = new Set<string>(DAEKNINGER.map((d) => d.key));

/** Særlige selvrisici fra de generelle vilkår (MO-01 pkt. 10) — vises som "Godt at vide" */
export const SELVRISIKO_UNG_FOERER = "4.611 kr. (indeks 2019)";

export const kr = (n: number) => new Intl.NumberFormat("da-DK").format(Math.round(n));
/** Beløb med øre: 219,79 */
export const kr2 = (n: number) => new Intl.NumberFormat("da-DK", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
