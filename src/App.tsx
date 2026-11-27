import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Side, Sidebar, MobilFremdrift, type SidebarTrin } from "@/components/Ramme";
import { Knap } from "@/components/ui";
import { TRIN, TOMT, erUdfyldt, foersteMangler, gem, hent, opsummering, valider, type Fejl, type Svar, type TrinKey } from "@/lib/state";
import { kr } from "@/lib/tarif";
import { TrinBil, TrinDaekninger, TrinDig, TrinKoersel, TrinSkader, TrinVaerdi, prisFor, type TrinProps } from "@/steps/Trin";
import { Pris } from "@/steps/Pris";

const KOMPONENT: Record<Exclude<TrinKey, "pris">, (p: TrinProps) => JSX.Element> = {
  bil: TrinBil, vaerdi: TrinVaerdi, dig: TrinDig, skader: TrinSkader, koersel: TrinKoersel, daekninger: TrinDaekninger,
};
const ALLE: TrinKey[] = [...TRIN.map((t) => t.key), "pris"];

const fraUrl = (): TrinKey => {
  const t = new URLSearchParams(location.search).get("trin") as TrinKey | null;
  return t && ALLE.includes(t) ? t : "bil";
};

/** Man kan ikke springe frem forbi et trin, der ikke er udfyldt */
function tilladt(t: TrinKey, s: Svar): TrinKey {
  const mangler = foersteMangler(s);
  const iMangler = ALLE.indexOf(mangler);
  return ALLE.indexOf(t) > iMangler ? mangler : t;
}

export default function App() {
  const [s, setS] = useState<Svar>(hent);
  const [trin, setTrin] = useState<TrinKey>(() => tilladt(fraUrl(), hent()));
  const [visFejl, setVisFejl] = useState(false);
  const kortRef = useRef<HTMLDivElement>(null);
  const svarNu = useRef(s);
  svarNu.current = s;

  const set: TrinProps["set"] = useCallback((p) => {
    setS((cur) => {
      const n = { ...cur, ...(typeof p === "function" ? p(cur) : p) };
      gem(n);
      return n;
    });
  }, []);

  const gaaTil = useCallback((t: TrinKey, push = true) => {
    setTrin(t);
    setVisFejl(false);
    const i = ALLE.indexOf(t);
    if (i > svarNu.current.naaet) set({ naaet: i });
    const url = new URL(location.href);
    url.searchParams.set("trin", t);
    if (push) history.pushState({ trin: t }, "", url); else history.replaceState({ trin: t }, "", url);
    window.scrollTo({ top: 0, behavior: "smooth" });
    requestAnimationFrame(() => kortRef.current?.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true }));
  }, [set]);

  useEffect(() => {
    gaaTil(trin, false);
    const onPop = () => { setTrin(tilladt(fraUrl(), svarNu.current)); setVisFejl(false); };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const idx = ALLE.indexOf(trin);
  const fejl: Fejl = visFejl ? valider(trin, s) : {};
  const afvist = trin === "skader" && s.skader === "c3";

  function naeste() {
    if (!erUdfyldt(trin, s)) { setVisFejl(true); return; }
    gaaTil(ALLE[idx + 1]);
  }
  function tilbage() {
    if (idx > 0) gaaTil(ALLE[idx - 1]);
  }
  function nulstil() {
    setS(TOMT); gem(TOMT); gaaTil("bil");
  }

  const sidebarTrin: SidebarTrin[] = TRIN.map((t, i) => ({
    key: t.key, titel: t.titel,
    status: t.key === trin ? "aktuelt" : i <= s.naaet && erUdfyldt(t.key, s) && i <= ALLE.indexOf(foersteMangler(s)) ? "udfyldt" : "afventer",
    opsummering: opsummering(t.key, s),
  }));

  const pris = (trin === "daekninger" || trin === "pris") && foersteMangler(s) === "daekninger" ? prisFor(s) : null;
  const prisTekst = pris
    ? <><span className="block text-blomme-daempet">Din pris</span><span className="text-[1.375rem] font-semibold">{kr(pris.totalMd)} kr./md.</span><span className="block text-blomme-daempet">{kr(pris.totalAar)} kr./år inkl. afgifter</span></>
    : "Din pris vises, når du har svaret på alle spørgsmål.";

  const Komponent = trin === "pris" ? null : KOMPONENT[trin];
  const titel = trin === "pris" ? "Din pris" : TRIN[idx].titel;

  return (
    <Side>
      <div className="mx-auto grid max-w-[77.5rem] gap-6 px-4 py-6 md:px-8 lg:grid-cols-[minmax(0,1fr)_23rem] lg:py-10">
        <div ref={kortRef} className="flex flex-col rounded-kort bg-white p-6 sm:p-10 lg:min-h-[38rem]">
          <MobilFremdrift nr={Math.min(idx + 1, TRIN.length)} antal={TRIN.length} titel={titel} />
          <section className="flex-1">
            {Komponent ? <Komponent s={s} set={set} fejl={fejl} /> : <Pris s={s} gaaTil={(t) => gaaTil(t)} nulstil={nulstil} />}
          </section>
          {trin !== "pris" && (
            <div className="mt-10 flex items-center justify-between gap-4 border-t border-linje pt-6">
              {idx > 0 ? (
                <Knap variant="link" onClick={tilbage} className="no-underline hover:underline"><ArrowLeft className="h-4 w-4" /> Tilbage</Knap>
              ) : <span />}
              <Knap onClick={naeste} disabled={afvist}>
                {trin === "daekninger" ? "Se din pris" : "Næste"} <ArrowRight className="h-4 w-4" />
              </Knap>
            </div>
          )}
        </div>
        <div className="hidden lg:block">
          <div className="sticky top-28">
            <Sidebar trin={sidebarTrin} onVaelg={(k) => gaaTil(k as TrinKey)} prisTekst={prisTekst} />
          </div>
        </div>
        {pris && trin === "daekninger" && (
          <div className="sticky bottom-0 -mx-4 border-t border-linje bg-white px-5 py-3 lg:hidden">
            <div className="flex items-baseline justify-between"><span className="text-[15px] text-blomme-daempet">Din pris</span><span className="text-[1.25rem] font-semibold">{kr(pris.totalMd)} kr./md.</span></div>
          </div>
        )}
      </div>
    </Side>
  );
}
