import { useState, type ReactNode } from "react";
import { ArrowRight, Check, ChevronDown, Download, FileText, Pencil } from "lucide-react";
import type { Svar, TrinKey } from "@/lib/state";
import { KOERSEL, MED_I_KASKO, SELVRISIKO, UDVIDET_INDHOLD, kr2, type Pris } from "@/lib/tarif";
import { BIL_IKON, HELLE } from "@/components/Ramme";
import { Boks, Knap, cx } from "@/components/ui";
import { prisFor } from "./Trin";

/**
 * Dokumenter til bilforsikring. Der findes endnu ingen PDF'er — udvikleren
 * indsætter rigtige links her (href: null vises som "kommer snart").
 */
export const DOKUMENTER: { titel: string; undertitel: string; href: string | null }[] = [
  { titel: "Forsikringsbetingelser", undertitel: "PDF · Bilforsikring", href: null },
  { titel: "IPID for Bilforsikring", undertitel: "PDF · Produktinformation", href: null },
];
const FORHAANDSINFO = { titel: "Helle Forhåndsinformation", href: null as string | null };

const OEJEBRYN = "text-[13px] font-medium uppercase tracking-[0.06em] text-blomme-daempet";
const bilNavn = (s: Svar) => [s.bil?.make, s.bil?.model].filter(Boolean).join(" ");
const bilUnder = (s: Svar) => [bilNavn(s), s.bil?.registration_number].filter(Boolean).join(" · ");
const md = (p: Pris) => p.totalAarPraecis / 12;

// ------------------------------------------------------------ fælles dele
function Tilbage({ onClick }: { onClick: () => void }) {
  return (
    <div className="mt-10 border-t border-linje pt-6">
      <Knap variant="link" onClick={onClick} className="no-underline hover:underline"><ArrowRight className="h-4 w-4 rotate-180" /> Tilbage</Knap>
    </div>
  );
}

function Raekke({ t, v }: { t: string; v: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-linje py-2.5 text-[15px] leading-[1.375rem]">
      <span>{t}</span><span className="text-right font-medium">{v}</span>
    </div>
  );
}

/** Dækninger og tilvalg i to kolonner — som "Din pris på Indboforsikring" */
function Daekningsoversigt({ s }: { s: Svar }) {
  const valgte = new Set(s.valgte);
  const ok = <Check className="ml-auto h-4 w-4" aria-label="Med" />;
  const fra = <span className="font-normal text-blomme-daempet">Fravalgt</span>;
  const kasko = valgte.has("kasko");
  const udvidet = valgte.has("udvidet");
  return (
    <div className="grid gap-x-9 gap-y-6 sm:grid-cols-2">
      <div>
        <p className={cx(OEJEBRYN, "mb-1")}>Dækninger</p>
        <Raekke t="Selvrisiko" v={SELVRISIKO.find((x) => x.key === s.selvrisiko)?.label} />
        <Raekke t="Årlig kørsel" v={KOERSEL.find((x) => x.key === s.koersel)?.label} />
        <Raekke t="Ansvarsforsikring" v={ok} />
        <Raekke t="Kasko" v={kasko ? ok : fra} />
        {kasko && MED_I_KASKO.map((m) => <Raekke key={m.label} t={m.label} v={ok} />)}
      </div>
      <div>
        <p className={cx(OEJEBRYN, "mb-1")}>Tilvalg</p>
        <Raekke t="Udvidet bildækning" v={udvidet ? ok : fra} />
        {udvidet && UDVIDET_INDHOLD.map((u) => <Raekke key={u.label} t={u.label} v={ok} />)}
      </div>
    </div>
  );
}

function Prisspecifikation({ p }: { p: Pris }) {
  return (
    <div className="mt-2">
      {p.linjer.filter((l) => l.valgt).map((l) => <Raekke key={l.key} t={l.label} v={`${kr2(l.aar)} kr./år`} />)}
      <Raekke t="Stats- og miljøafgift" v={`${kr2(p.statsafgift)} kr./år`} />
      <div className="flex justify-between pt-3 text-[15px] font-medium"><span>I alt</span><span>{kr2(p.totalAarPraecis)} kr./år</span></div>
    </div>
  );
}

function Dokumentkort({ d }: { d: (typeof DOKUMENTER)[number] }) {
  const inner = (
    <>
      <FileText className="h-5 w-5 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block text-knap leading-6">{d.titel}</span>
        <span className="block text-[14px] text-blomme-daempet">{d.href ? d.undertitel : `${d.undertitel} · kommer snart`}</span>
      </span>
      <Download className="h-5 w-5 shrink-0" />
    </>
  );
  const kls = "flex items-center gap-4 rounded-2xl border-[1.5px] border-linje bg-white px-5 py-4 text-blomme";
  return d.href
    ? <a href={d.href} target="_blank" rel="noopener noreferrer" className={cx(kls, "transition hover:bg-lavendel outline-none focus-visible:shadow-fokus")}>{inner}</a>
    : <div className={cx(kls, "opacity-70")} title="Dokumentet tilføjes af udvikleren">{inner}</div>;
}

// ------------------------------------------------------------ Din pris
export function PrisVenstre({ s, gaaTil }: { s: Svar; gaaTil: (t: TrinKey) => void }) {
  return (
    <>
      <p className={OEJEBRYN}>Bilforsikring</p>
      <h1 tabIndex={-1} className="mt-2 text-[2rem] font-bold leading-[2.375rem] outline-none lg:text-h2">Din pris på Bilforsikring</h1>
      <p className="mt-2.5 text-[1rem] leading-[1.5625rem] text-blomme-daempet lg:mt-3 lg:text-lead">Prisen reflekterer de valg, du har foretaget i prisberegneren.</p>

      <div className="mt-6 rounded-[1.5rem] bg-creme p-5 sm:p-6">
        <div className="mb-5 flex items-start gap-4">
          <img src={BIL_IKON} alt="" className="h-12 w-12 shrink-0 object-contain" />
          <div className="min-w-0 flex-1">
            <p className="text-[1.25rem] leading-7">Bilforsikring</p>
            <p className="text-[14px] text-blomme-daempet">{bilUnder(s)}</p>
          </div>
          <button type="button" onClick={() => gaaTil("daekninger")}
            className="inline-flex items-center gap-1.5 rounded-lg text-[15px] outline-none hover:underline underline-offset-4 focus-visible:shadow-fokus">
            <Pencil className="h-3.5 w-3.5" /> Ret
          </button>
        </div>
        <Daekningsoversigt s={s} />
      </div>
      <Tilbage onClick={() => gaaTil("daekninger")} />
    </>
  );
}

export function PrisHoejre({ s, laegIKurv }: { s: Svar; laegIKurv: () => void }) {
  const p = prisFor(s);
  if (!p) return null;
  return (
    <aside className="flex flex-col rounded-kort bg-white p-6 sm:p-8">
      <div className="rounded-[1.5rem] bg-lavendel p-6">
        <p className={OEJEBRYN}>Din pris</p>
        <p className="mt-2 flex items-baseline gap-x-2 whitespace-nowrap">
          <span className="text-[clamp(1.75rem,3vw,2.25rem)] font-bold leading-none tracking-tight">{kr2(md(p))} kr.</span>
          <span className="text-brod">/måned</span>
        </p>
        <p className="mt-4 text-[15px] text-blomme-daempet">{kr2(p.totalAarPraecis)} kr./år</p>
      </div>
      <Knap onClick={laegIKurv} className="mt-4 w-full">Læg i kurv <ArrowRight className="h-4 w-4" /></Knap>
      <p className="mt-5 text-[14px] leading-[1.375rem] text-blomme-daempet">
        Helle tilbyder generel rådgivning omkring de udbudte og solgte forsikringsprodukter, som vi repræsenterer på vegne af de forsikringsselskaber vi formidler for.
      </p>
      <h2 className="mb-3 mt-6 text-[1.25rem] leading-7">Vigtige dokumenter</h2>
      <div className="grid gap-3">{DOKUMENTER.map((d) => <Dokumentkort key={d.titel} d={d} />)}</div>
      <p className="mt-5 text-[14px] leading-5 text-blomme-daempet">
        Har du spørgsmål? Skriv til<br /><a href="mailto:info@helleforsikring.dk" className="text-blomme hover:underline">info@helleforsikring.dk</a>
      </p>
    </aside>
  );
}

// ------------------------------------------------------------ Kurv
export function KurvVenstre({ s, gaaTil, fjern }: { s: Svar; gaaTil: (t: TrinKey) => void; fjern: () => void }) {
  const [detaljer, setDetaljer] = useState(false);
  const p = prisFor(s);
  return (
    <>
      <p className={OEJEBRYN}>Kurv</p>
      <h1 tabIndex={-1} className="mt-2 text-[2rem] font-bold leading-[2.375rem] outline-none lg:text-h2">Din indkøbskurv</h1>

      {!s.iKurv || !p ? (
        <div className="mt-6 rounded-[1.5rem] bg-creme p-6">
          <p>Din kurv er tom.</p>
          <Knap variant="link" className="mt-3" onClick={() => gaaTil("bil")}>Beregn pris på bilforsikring <ArrowRight className="h-4 w-4" /></Knap>
        </div>
      ) : (
        <>
          <div className="mt-6 rounded-[1.5rem] bg-creme p-5 sm:p-6">
            <div className="flex items-start gap-4">
              <img src={BIL_IKON} alt="" className="h-12 w-12 shrink-0 object-contain" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <p className="text-[1.25rem] leading-7">Bilforsikring</p>
                  <p className="text-[1.25rem] leading-7">{kr2(md(p))} kr./måned</p>
                </div>
                <p className="text-[14px] text-blomme-daempet">{bilUnder(s)}</p>
                <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[15px]">
                  <button type="button" onClick={() => gaaTil("pris")} className="rounded outline-none hover:underline focus-visible:shadow-fokus">Ret</button>
                  <button type="button" onClick={fjern} className="rounded outline-none hover:underline focus-visible:shadow-fokus">Fjern</button>
                  <button type="button" onClick={() => setDetaljer(!detaljer)} aria-expanded={detaljer}
                    className="inline-flex items-center gap-1 rounded outline-none hover:underline focus-visible:shadow-fokus">
                    {detaljer ? "Skjul detaljer" : "Vis detaljer"} <ChevronDown className={cx("h-4 w-4 transition-transform", detaljer && "rotate-180")} />
                  </button>
                </div>
              </div>
            </div>
            {detaljer && <div className="mt-6 border-t border-linje pt-5"><Daekningsoversigt s={s} /></div>}
          </div>

          <h2 className="mb-3 mt-8 text-[1.25rem] leading-7">Vigtige dokumenter</h2>
          <div className="grid gap-2 text-[15px] sm:grid-cols-[12rem_1fr]">
            <span className="text-blomme-daempet">Bilforsikring</span>
            <span className="flex flex-wrap gap-x-6 gap-y-1">
              {[...DOKUMENTER.map((d) => ({ titel: d.titel.replace(" for Bilforsikring", ""), href: d.href })), FORHAANDSINFO].map((d) => (
                d.href
                  ? <a key={d.titel} href={d.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 border-b border-blomme hover:border-transparent">{d.titel} <Download className="h-3.5 w-3.5" /></a>
                  : <span key={d.titel} title="Dokumentet tilføjes af udvikleren" className="inline-flex items-center gap-1 border-b border-blomme/40 opacity-70">{d.titel} <Download className="h-3.5 w-3.5" /></span>
              ))}
            </span>
          </div>
        </>
      )}
      <Tilbage onClick={() => gaaTil("pris")} />
    </>
  );
}

const BEREGNERE: [string, string][] = [
  ["Indboforsikring", "/forsikring/indbo/beregn"],
  ["Ulykkesforsikring", "/forsikring/ulykke/beregn"],
  ["Huslejeforsikring", "/forsikring/husleje/beregn"],
];

export function KurvHoejre({ s }: { s: Svar }) {
  const [flere, setFlere] = useState(false);
  const [spec, setSpec] = useState(false);
  const [mitid, setMitid] = useState(false);
  const p = s.iKurv ? prisFor(s) : null;
  return (
    <aside className="flex flex-col rounded-kort bg-white p-6 sm:p-8">
      <h2 className="text-[1.375rem] leading-7">Dine valg</h2>
      {p ? (
        <div className="mt-4 flex justify-between border-b border-linje pb-3 text-[15px]"><span>Bilforsikring</span><span>{kr2(md(p))} kr./måned</span></div>
      ) : <p className="mt-4 text-[15px] text-blomme-daempet">Ingen forsikringer i kurven.</p>}
      <div className="mt-5 flex items-start justify-between rounded-2xl bg-lavendel px-5 py-4">
        <span className="pt-1">Total</span>
        <span className="text-right">
          <span className="text-[1.75rem] font-bold leading-none">{p ? kr2(md(p)) : "0,00"}</span> <span>kr./måned</span>
          <span className="mt-1 block text-[14px] text-blomme-daempet">{p ? kr2(p.totalAarPraecis) : "0,00"} kr./år</span>
        </span>
      </div>
      <Knap className="mt-5 w-full" disabled={!p} onClick={() => setMitid(true)}>Fortsæt med MitID <ArrowRight className="h-4 w-4" /></Knap>
      {mitid && <Boks className="mt-3">Skabelon: MitID-login, personoplysninger og betaling bygges af udvikleren.</Boks>}
      <div className="mt-3">
        <Knap variant="sekundaer" className="w-full !ring-blomme" onClick={() => setFlere(!flere)} aria-expanded={flere}>
          Vælg flere forsikringer <ChevronDown className={cx("h-4 w-4 transition-transform", flere && "rotate-180")} />
        </Knap>
        {flere && (
          <ul className="mt-2 overflow-hidden rounded-2xl border-[1.5px] border-linje">
            {BEREGNERE.map(([t, h]) => (
              <li key={h}><a href={`${HELLE}${h}`} className="flex items-center justify-between px-5 py-3 text-[15px] hover:bg-lavendel">{t} <ArrowRight className="h-4 w-4" /></a></li>
            ))}
          </ul>
        )}
      </div>
      {p && (
        <>
          <button type="button" onClick={() => setSpec(!spec)} aria-expanded={spec}
            className="mx-auto mt-5 rounded text-[15px] outline-none hover:underline underline-offset-4 focus-visible:shadow-fokus">
            Se hvad prisen indeholder
          </button>
          {spec && <Prisspecifikation p={p} />}
        </>
      )}
    </aside>
  );
}
