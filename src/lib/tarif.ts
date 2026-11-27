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

export type DaekningKey =
  | "ansvar" | "delkasko" | "kasko" | "glas" | "friskade"
  | "foererplads" | "parkeringsskade" | "ung_foerer" | "vejhjaelp";

export interface Daekning {
  key: DaekningKey;
  label: string;
  kort: string;
  lang: string;
  obligatorisk?: boolean;
  /** "kasko"-gruppen: delkasko og kasko udelukker hinanden */
  gruppe?: "kasko";
  kraeverKasko?: boolean;
  type: "grund" | "tilvalg";
}

export const DAEKNINGER: Daekning[] = [
  { key: "ansvar", label: "Ansvar", type: "grund", obligatorisk: true,
    kort: "Lovpligtig. Dækker skade på andre.",
    lang: "Lovpligtig forsikring der dækker skader, du som fører forvolder på andre personer eller deres ting. Dækker ikke skader på din egen bil." },
  { key: "delkasko", label: "Delkasko", type: "grund", gruppe: "kasko",
    kort: "Brand, tyveri og glasskade.",
    lang: "Dækker brand, tyveri, røveri og glasskader på din egen bil. Et godt valg til ældre biler, hvor fuld kasko ikke kan betale sig." },
  { key: "kasko", label: "Kasko", type: "grund", gruppe: "kasko",
    kort: "Fuld dækning af din egen bil.",
    lang: "Fuld dækning af skader på din egen bil – også selvforskyldte skader, hærværk, påkørsler og uheld uden modpart. Indeholder også delkasko." },
  { key: "glas", label: "Glas", type: "tilvalg", kraeverKasko: true,
    kort: "Reparation eller udskiftning af ruder.",
    lang: "Reparation eller udskiftning af bilens ruder ved stenslag eller brud. Stenslag repareres typisk uden selvrisiko." },
  { key: "friskade", label: "Friskade", type: "tilvalg", kraeverKasko: true,
    kort: "Skade uden modpart.",
    lang: "Dækker skader på bilen uden modpart – fx påkørsel af dyr, væltede genstande eller hvis du selv kører ind i noget." },
  { key: "foererplads", label: "Førerplads", type: "tilvalg",
    kort: "Personskade til føreren.",
    lang: "Personskadedækning til føreren af bilen ved et trafikuheld – også selvforskyldt. Dækker fx behandling, tabt arbejdsfortjeneste og varigt mén." },
  { key: "parkeringsskade", label: "Parkeringsskade", type: "tilvalg", kraeverKasko: true,
    kort: "Skader på parkeret bil.",
    lang: "Dækker skader på din parkerede bil uden modpart – fx ridser, buler eller hærværk – uden at det påvirker dit skadefrie forløb." },
  { key: "ung_foerer", label: "Ung fører", type: "tilvalg",
    kort: "Tillæg for førere under 25 år.",
    lang: "Tillæg der gør det muligt for førere under 25 år at køre bilen uden forhøjet selvrisiko ved skade." },
  { key: "vejhjaelp", label: "Vejhjælp", type: "tilvalg",
    kort: "Hjælp ved nedbrud 24/7.",
    lang: "Hjælp ved nedbrud, fladt batteri, punktering, brændstofmangel og udelukkelse – 24 timer i døgnet, hele året, i Danmark og det meste af Europa." },
];

// ---------- Faktorer ----------
export const SATSER = {
  /** Grundpræmie = dagsværdi × denne sats */
  grundpraemieAfDagsvaerdi: 0.008,
  kaskoMinimum: 3000,
  delkaskoAndelAfGrund: 0.5,
  delkaskoMinimum: 1500,
  ansvarMaks: 1500,
  ansvarAndelAfKasko: 0.2,
  /** Stats- og miljøafgift som andel af ansvarspræmien */
  statsafgiftAfAnsvar: 0.429,
  parkeringsskadeGrundlag: 2000,
  parkeringsskadeAndel: 0.15,
  eliteRabatFaktor: 0.9,
  faste: { glas: 468, friskade: 1140, foererplads: 468, ung_foerer: 468, vejhjaelp: 600 },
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
  const delkasko = Math.max(SATSER.delkaskoMinimum, grund * sr * dk * SATSER.delkaskoAndelAfGrund);
  const ansvar = Math.min(SATSER.ansvarMaks, kasko * SATSER.ansvarAndelAfKasko);
  const parkering = SATSER.parkeringsskadeGrundlag * sr * dk * SATSER.parkeringsskadeAndel;

  const aarlig: Record<DaekningKey, number> = {
    ansvar, delkasko, kasko, parkeringsskade: parkering, ...SATSER.faste,
  };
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
  const fjernKaskoTilvalg = () => DAEKNINGER.filter((x) => x.kraeverKasko).forEach((x) => n.delete(x.key));
  if (n.has(key)) {
    n.delete(key);
    if (key === "kasko") fjernKaskoTilvalg();
    return { valgte: n };
  }
  if (d.kraeverKasko && !n.has("kasko")) return { valgte, besked: `${d.label} kræver, at du har valgt Kasko.` };
  if (d.gruppe === "kasko") {
    DAEKNINGER.filter((x) => x.gruppe === "kasko").forEach((x) => n.delete(x.key));
    // Rettelse ift. prototypen: skift fra kasko til delkasko fjerner også tilvalg, der kræver kasko
    if (key !== "kasko") fjernKaskoTilvalg();
  }
  n.add(key);
  return { valgte: n };
}

export const kr = (n: number) => new Intl.NumberFormat("da-DK").format(Math.round(n));
/** Beløb med øre: 219,79 */
export const kr2 = (n: number) => new Intl.NumberFormat("da-DK", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
