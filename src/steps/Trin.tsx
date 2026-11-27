import { useState } from "react";
import { CheckCircle2, ExternalLink, Loader2, Search } from "lucide-react";
import type { Fejl, Svar } from "@/lib/state";
import {
  AFVIS_SKADER, DAEKNINGER, ERFARING, KOERSEL, SELVRISIKO, SKADER,
  beregnPris, drivkraftFraTekst, erElite, kr, skiftDaekning, type DaekningKey, type Drivkraft,
} from "@/lib/tarif";
import { OpslagIkkeKlar, aargang, bynavn, estimerVaerdi, slaaBilOp, tal } from "@/lib/opslag";
import { Boks, Felt, FejlTekst, Knap, Piller, Vaelger, cx } from "@/components/ui";

export interface TrinProps {
  s: Svar;
  set: (p: Partial<Svar> | ((s: Svar) => Partial<Svar>)) => void;
  fejl: Fejl;
}

export function Overskrift({ titel, tekst }: { titel: string; tekst?: string }) {
  return (
    <div className="mb-8">
      <h1 tabIndex={-1} className="text-[2rem] font-bold leading-[2.375rem] text-blomme outline-none lg:text-h2">{titel}</h1>
      {tekst && <p className="mt-2.5 text-[1rem] leading-[1.5625rem] text-blomme-daempet lg:mt-3 lg:text-lead">{tekst}</p>}
    </div>
  );
}

const kunTal = (v: string, max = 9) => v.replace(/\D/g, "").slice(0, max);
const DRIVKRAFT_VALG = ["Benzin", "Diesel", "Hybrid", "El"];

// ---------------------------------------------------------------- 1. Bil
export function TrinBil({ s, set, fejl }: TrinProps) {
  const [soeger, setSoeger] = useState(false);
  const [besked, setBesked] = useState<{ tone: "fejl" | "lavendel"; tekst: string } | null>(null);

  async function soeg() {
    const plade = s.plade.toUpperCase().replace(/\s+/g, "");
    if (plade.length < 2) { setBesked({ tone: "fejl", tekst: "Indtast nummerpladen" }); return; }
    setSoeger(true); setBesked(null);
    try {
      const bil = await slaaBilOp(plade);
      if (!bil.found) {
        set({ bil: null, manuel: false });
        setBesked({ tone: "fejl", tekst: "Vi kunne ikke finde bilen. Tjek nummerpladen, eller udfyld bilens oplysninger selv." });
        return;
      }
      const hk = typeof bil.horsepower === "number" && bil.horsepower >= 30 && bil.horsepower <= 2000 ? bil.horsepower : undefined;
      set({
        bil, manuel: false, estimat: null,
        drivkraft: bil.propulsion ? drivkraftFraTekst(bil.propulsion) : "",
        hk: hk ? String(hk) : "",
        totalvaegt: String(tal(bil.total_weight) ?? 2000),
        forsikringsselskab: bil.insurance_company ?? "",
        dagsvaerdi: "", nypris: "",
      });
      // Værdiestimat i baggrunden — udfylder trin 2
      estimerVaerdi(bil).then((e) => set((cur) => cur.bil?.registration_number !== bil.registration_number ? {} : {
        estimat: e,
        dagsvaerdi: e.estimated_value && e.estimated_value > 0 ? String(e.estimated_value) : cur.dagsvaerdi,
        nypris: e.estimated_new_price && e.estimated_new_price > 0 ? String(e.estimated_new_price) : cur.nypris,
      })).catch(() => { /* kunden udfylder selv */ });
    } catch (e) {
      if (e instanceof OpslagIkkeKlar) {
        manuel(plade);
        setBesked({ tone: "lavendel", tekst: "Vi kan ikke slå nummerpladen op lige nu. Udfyld bilens oplysninger herunder." });
      } else {
        setBesked({ tone: "fejl", tekst: "Opslaget i Motorregistret fejlede. Prøv igen, eller udfyld bilens oplysninger selv." });
      }
    } finally {
      setSoeger(false);
    }
  }

  function manuel(plade = "") {
    setBesked(null);
    set({
      manuel: true, estimat: null,
      bil: { found: true, registration_number: plade, make: "", model: "", model_year: "", propulsion: "" },
      drivkraft: "", hk: "", totalvaegt: "", dagsvaerdi: "", nypris: "", forsikringsselskab: "",
    });
  }

  const opdaterBil = (p: Partial<NonNullable<Svar["bil"]>>) => set((cur) => ({ bil: cur.bil ? { ...cur.bil, ...p } : cur.bil }));

  return (
    <>
      <Overskrift titel="Hvilken bil skal forsikres?" tekst="Indtast nummerpladen, så henter vi bilens oplysninger fra Motorregistret." />

      {!s.manuel && (
        <>
          <label htmlFor="plade" className="mb-2 block text-brod font-medium">Nummerplade</label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input id="plade" value={s.plade} maxLength={7} placeholder="AB12345" autoComplete="off"
              onChange={(e) => set({ plade: e.target.value.toUpperCase().replace(/[^A-ZÆØÅ0-9]/g, "").slice(0, 7) })}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); soeg(); } }}
              aria-invalid={!!fejl.plade}
              className={cx("h-14 w-full rounded-2xl border-[1.5px] bg-white px-4 text-[1.375rem] font-bold uppercase tracking-[0.12em] outline-none focus:border-blomme sm:max-w-[16rem]",
                fejl.plade ? "border-fejl" : "border-linje")} />
            <Knap onClick={soeg} disabled={soeger} className="sm:w-auto">
              {soeger ? <Loader2 className="h-5 w-5 animate-spin" /> : <Search className="h-5 w-5" />} Find bil
            </Knap>
          </div>
          {fejl.plade && !s.bil && <FejlTekst>{fejl.plade}</FejlTekst>}
          <Knap variant="link" className="mt-4" onClick={() => manuel(s.plade)}>Kender du ikke nummerpladen?</Knap>
        </>
      )}

      {besked && <Boks tone={besked.tone} className="mt-6">{besked.tekst}</Boks>}

      {s.bil && !s.manuel && (
        <div className="mt-8 rounded-2xl border-[1.5px] border-linje p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[13px] font-medium uppercase tracking-[0.06em] text-blomme-daempet">Bil fundet · {s.bil.registration_number}</p>
              <p className="mt-1 text-[1.375rem] font-semibold leading-7">{[s.bil.make, s.bil.model].filter(Boolean).join(" ") || "Ukendt model"}</p>
            </div>
            <CheckCircle2 className="h-7 w-7 shrink-0 text-ok" aria-label="Verificeret i Motorregistret" />
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-[15px] leading-[1.375rem] sm:grid-cols-3">
            <Info t="Årgang" v={aargang(s.bil)} />
            <Info t="Drivkraft" v={s.bil.propulsion} />
            <Info t="Hestekræfter" v={s.bil.horsepower ? `${s.bil.horsepower} HK` : undefined} />
            <Info t="Seneste syn" v={s.bil.last_inspection_date} />
            <Info t="Nuværende selskab" v={s.bil.insurance_company} />
          </dl>
          {!s.bil.propulsion && (
            <Vaelger label="Drivkraft mangler i Motorregistret — vælg selv" valg={DRIVKRAFT_VALG}
              value={s.drivkraft ? s.drivkraft[0].toUpperCase() + s.drivkraft.slice(1) : ""}
              onChange={(v) => set({ drivkraft: v ? drivkraftFraTekst(v) : "" })} fejl={fejl.drivkraft} />
          )}
          <Knap variant="link" className="mt-5" onClick={() => { set({ bil: null, plade: "" }); setBesked(null); }}>Ikke din bil? Søg igen</Knap>
        </div>
      )}

      {s.manuel && s.bil && (
        <div className="mt-2">
          <div className="grid gap-x-5 sm:grid-cols-2 [&>*]:mt-6">
            <Felt label="Mærke" placeholder="fx Volkswagen" value={s.bil.make ?? ""} onChange={(e) => opdaterBil({ make: e.target.value })} fejl={fejl.make} />
            <Felt label="Model" placeholder="fx Golf" value={s.bil.model ?? ""} onChange={(e) => opdaterBil({ model: e.target.value })} fejl={fejl.model} />
            <Felt label="Årgang" inputMode="numeric" placeholder="fx 2018" value={s.bil.model_year ?? ""}
              onChange={(e) => opdaterBil({ model_year: kunTal(e.target.value, 4) })} fejl={fejl.model_year} />
            <Vaelger label="Drivkraft" valg={DRIVKRAFT_VALG} value={s.bil.propulsion ?? ""}
              onChange={(v) => { opdaterBil({ propulsion: v }); set({ drivkraft: v ? drivkraftFraTekst(v) : "" }); }} fejl={fejl.drivkraft} />
          </div>
          <Felt className="!mt-6" label="Nuværende forsikringsselskab (valgfrit)" placeholder="fx Tryg" value={s.forsikringsselskab}
            onChange={(e) => set({ forsikringsselskab: e.target.value })} />
          <Knap variant="link" className="mt-6" onClick={() => set({ manuel: false, bil: null })}>Søg på nummerplade i stedet</Knap>
        </div>
      )}
    </>
  );
}

function Info({ t, v }: { t: string; v?: string }) {
  return (
    <div>
      <dt className="text-blomme-daempet">{t}</dt>
      <dd className="font-medium">{v || "–"}</dd>
    </div>
  );
}

// ---------------------------------------------------------------- 2. Værdi
export function TrinVaerdi({ s, set, fejl }: TrinProps) {
  const e = s.estimat;
  const henter = !!s.bil && !s.manuel && !e && !s.dagsvaerdi;
  const kildeDagsvaerdi = !e ? undefined
    : e.source === "tjekbil" ? "Estimeret ud fra tjekbils vurdering. Ret, hvis det ikke passer."
    : e.source === "bilbasen" ? `Estimeret ud fra ${e.samples} ${e.make_label ?? ""}${e.matched_model && e.model_label ? ` ${e.model_label}` : ""}-annoncer på Bilbasen. Ret, hvis det ikke passer.`
    : "Vejledende estimat. Tjek gerne mod aktuelle priser.";
  return (
    <>
      <Overskrift titel="Bilens værdi" tekst="Værdien bruges til at beregne prisen. Vi har udfyldt det, vi kunne — ret, hvis noget ikke passer." />
      {henter && <Boks className="mb-6"><span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Henter estimat af bilens værdi …</span></Boks>}
      <div className="grid gap-x-5 sm:grid-cols-2 [&>*]:!mt-6 [&>*:nth-child(-n+2)]:sm:!mt-0 [&>*:first-child]:!mt-0">
        <Felt label="Dagsværdi" inputMode="numeric" suffix="kr." value={s.dagsvaerdi ? kr(Number(s.dagsvaerdi)) : ""}
          onChange={(ev) => set({ dagsvaerdi: kunTal(ev.target.value) })} fejl={fejl.dagsvaerdi}
          hjaelp={<>{kildeDagsvaerdi ?? "Hvad bilen kan sælges for i dag."}{e && e.source !== "tjekbil" && e.listing_url && (
            <> <a href={e.listing_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-blomme underline underline-offset-2">Se biler på Bilbasen <ExternalLink className="h-3 w-3" /></a></>)}</>} />
        <Felt label="Nypris" inputMode="numeric" suffix="kr." value={s.nypris ? kr(Number(s.nypris)) : ""}
          onChange={(ev) => set({ nypris: kunTal(ev.target.value) })} fejl={fejl.nypris}
          hjaelp={e?.new_price_source === "dmr" ? "Hentet fra Motorregistret." : e ? "Vejledende estimat af bilens nypris. Ret, hvis det ikke passer." : "Hvad bilen kostede som ny."} />
        <Felt label="Hestekræfter" inputMode="numeric" suffix="HK" value={s.hk}
          onChange={(ev) => set({ hk: kunTal(ev.target.value, 4) })} fejl={fejl.hk}
          hjaelp={s.bil?.horsepower && !s.manuel ? "Hentet fra Motorregistret." : undefined} />
        <Felt label="Totalvægt" inputMode="numeric" suffix="kg" value={s.totalvaegt}
          onChange={(ev) => set({ totalvaegt: kunTal(ev.target.value, 5) })} fejl={fejl.totalvaegt}
          hjaelp={s.bil?.total_weight && !s.manuel ? "Hentet fra Motorregistret." : "Står i registreringsattesten."} />
      </div>
    </>
  );
}

// ---------------------------------------------------------------- 3. Om dig
export function TrinDig({ s, set, fejl }: TrinProps) {
  async function postnr(v: string) {
    const p = kunTal(v, 4);
    set({ postnr: p, by: null });
    if (p.length === 4) {
      const by = await bynavn(p);
      set((cur) => (cur.postnr === p ? { by } : {}));
    }
  }
  return (
    <>
      <Overskrift titel="Om dig" tekst="Din alder og din adresse hjælper os med at finde den rette pris." />
      <Felt label="Hvor gammel er du?" inputMode="numeric" placeholder="Indtast din alder" suffix="år" value={s.alder}
        onChange={(e) => set({ alder: kunTal(e.target.value, 3) })} fejl={fejl.alder} className="sm:max-w-xs" />
      <Felt label="Hvilket postnummer bor du på?" inputMode="numeric" placeholder="fx 2300" value={s.postnr}
        onChange={(e) => postnr(e.target.value)} fejl={fejl.postnr} className="sm:max-w-xs"
        hjaelp={s.by ? s.by : s.postnr.length === 4 && !fejl.postnr ? " " : undefined} />
    </>
  );
}

// ---------------------------------------------------------------- 4. Skader
export function TrinSkader({ s, set, fejl }: TrinProps) {
  return (
    <>
      <Overskrift titel="Erfaring og skader" tekst="Din erfaring som bilist har betydning for prisen." />
      <Piller navn="erfaring" label="Hvor mange år har du haft egen bilforsikring?" valg={ERFARING} vaerdi={s.erfaring} onVaelg={(k) => set({ erfaring: k })} />
      {fejl.erfaring && <FejlTekst>{fejl.erfaring}</FejlTekst>}
      <Piller navn="skader" label="Hvor mange skader har du haft de seneste 3 år?" valg={SKADER} vaerdi={s.skader} onVaelg={(k) => set({ skader: k })} />
      {fejl.skader && fejl.skader !== "afvist" && <FejlTekst>{fejl.skader}</FejlTekst>}
      {s.skader === AFVIS_SKADER && (
        <Boks tone="fejl" className="mt-6">Med 3 eller flere skader inden for de seneste 3 år kan vi desværre ikke tilbyde dig en bilforsikring online. Kontakt os for en individuel vurdering.</Boks>
      )}
      {erElite(s.erfaring, s.skader) && (
        <Boks className="mt-6"><strong className="font-medium">Du er Elite-bilist.</strong> Du får 10 % rabat på kasko, fordi du har kørt skadefrit i over 4 år.</Boks>
      )}
    </>
  );
}

// ---------------------------------------------------------------- 5. Kørsel
export function TrinKoersel({ s, set, fejl }: TrinProps) {
  return (
    <>
      <Overskrift titel="Kørsel og selvrisiko" tekst="Jo mindre du kører, og jo højere selvrisiko du vælger, desto lavere bliver prisen." />
      <Piller navn="koersel" label="Hvor meget forventer du at køre om året?" valg={KOERSEL} vaerdi={s.koersel} onVaelg={(k) => set({ koersel: k })} />
      {fejl.koersel && <FejlTekst>{fejl.koersel}</FejlTekst>}
      <Piller navn="selvrisiko" label="Hvor stor selvrisiko ønsker du?" valg={SELVRISIKO} vaerdi={s.selvrisiko} onVaelg={(k) => set({ selvrisiko: k })} />
      {fejl.selvrisiko && <FejlTekst>{fejl.selvrisiko}</FejlTekst>}
    </>
  );
}

// ---------------------------------------------------------------- 6. Dækninger
export function prisFor(s: Svar) {
  if (!s.selvrisiko || !s.koersel) return null;
  return beregnPris({
    dagsvaerdi: Number(s.dagsvaerdi), nypris: Number(s.nypris), hk: Number(s.hk), totalvaegt: Number(s.totalvaegt),
    drivkraft: (s.drivkraft || "benzin") as Drivkraft, postnr: Number(s.postnr), alder: Number(s.alder),
    elite: erElite(s.erfaring, s.skader), selvrisiko: s.selvrisiko, koersel: s.koersel, valgte: new Set(s.valgte),
  });
}

export function TrinDaekninger({ s, set }: TrinProps) {
  const [besked, setBesked] = useState<string | null>(null);
  const pris = prisFor(s);
  const valgte = new Set(s.valgte);
  const skift = (k: DaekningKey) => {
    const r = skiftDaekning(valgte, k);
    setBesked(r.besked ?? null);
    set({ valgte: [...r.valgte] });
  };
  const kort = (k: DaekningKey) => {
    const d = DAEKNINGER.find((x) => x.key === k)!;
    const valgt = valgte.has(k) || !!d.obligatorisk;
    const laast = d.kraeverKasko && !valgte.has("kasko");
    const linje = pris?.linjer.find((l) => l.key === k);
    const erRadio = d.gruppe === "kasko";
    return (
      <label key={k} className={cx(
        "flex cursor-pointer items-start gap-4 rounded-2xl border-[1.5px] p-5 transition-colors has-[:focus-visible]:shadow-fokus",
        valgt ? "border-blomme bg-lavendel/60" : "border-linje bg-white hover:bg-lavendel/40",
        d.obligatorisk && "cursor-default", laast && "opacity-60",
      )}>
        <input type="checkbox" className="sr-only" checked={valgt} disabled={d.obligatorisk}
          onChange={() => skift(k)} aria-describedby={`${k}-lang`} />
        <span aria-hidden="true" className={cx(
          "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center border-[1.5px]",
          erRadio ? "rounded-full" : "rounded-md",
          valgt ? "border-blomme bg-blomme text-white" : "border-linje bg-white",
        )}>
          {valgt && (erRadio ? <span className="h-2 w-2 rounded-full bg-white" /> : <svg viewBox="0 0 12 10" className="h-3 w-3"><path d="M1 5l3.5 3.5L11 1" fill="none" stroke="currentColor" strokeWidth="2" /></svg>)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="font-medium">{d.label}{d.obligatorisk && <span className="ml-2 rounded-pille bg-white px-2 py-0.5 text-[12px] uppercase tracking-[0.06em] text-blomme-daempet">Lovpligtig</span>}</span>
            {linje && <span className="whitespace-nowrap text-[15px]">{kr(linje.aar)} kr./år</span>}
          </span>
          <span id={`${k}-lang`} className="mt-1 block text-[15px] leading-[1.375rem] text-blomme-daempet">{d.lang}{laast && " Kræver Kasko."}</span>
        </span>
      </label>
    );
  };
  return (
    <>
      <Overskrift titel="Vælg dækninger" tekst="Ansvar er lovpligtig og altid med. Vælg derefter, hvor godt din egen bil skal være dækket." />
      <h2 className="mb-3 text-[13px] font-medium uppercase tracking-[0.06em] text-blomme-daempet">Grunddækning</h2>
      <div className="grid gap-3">{DAEKNINGER.filter((d) => d.type === "grund").map((d) => kort(d.key))}</div>
      <h2 className="mb-3 mt-8 text-[13px] font-medium uppercase tracking-[0.06em] text-blomme-daempet">Tilvalg</h2>
      <div className="grid gap-3 sm:grid-cols-2">{DAEKNINGER.filter((d) => d.type === "tilvalg").map((d) => kort(d.key))}</div>
      {besked && <Boks tone="fejl" className="mt-6">{besked}</Boks>}
    </>
  );
}
