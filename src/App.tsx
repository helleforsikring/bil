import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Side, Sidebar, MobilFremdrift, type SidebarTrin } from "@/components/Ramme";
import { Knap } from "@/components/ui";
import { TRIN, erUdfyldt, foersteMangler, gem, hent, opsummering, valider, type Fejl, type Svar, type TrinKey } from "@/lib/state";
import { TrinBil, TrinDaekninger, TrinDig, TrinKoersel, TrinSkader, TrinVaerdi, type TrinProps } from "@/steps/Trin";
import { KurvHoejre, KurvVenstre, PrisHoejre, PrisVenstre } from "@/steps/Pris";

type FlowTrin = (typeof TRIN)[number]["key"];
const KOMPONENT: Record<FlowTrin, (p: TrinProps) => JSX.Element> = {
  bil: TrinBil, vaerdi: TrinVaerdi, dig: TrinDig, skader: TrinSkader, koersel: TrinKoersel, daekninger: TrinDaekninger,
};
const ALLE: TrinKey[] = [...TRIN.map((t) => t.key), "pris", "kurv"];
const erFlow = (t: TrinKey): t is FlowTrin => t !== "pris" && t !== "kurv";

const fraUrl = (): TrinKey => {
  const t = new URLSearchParams(location.search).get("trin") as TrinKey | null;
  return t && ALLE.includes(t) ? t : "bil";
};

/** Man kan ikke springe frem forbi et trin, der ikke er udfyldt. Kurven kan altid åbnes. */
function tilladt(t: TrinKey, s: Svar): TrinKey {
  if (t === "kurv") return t;
  const mangler = foersteMangler(s);
  return ALLE.indexOf(t) > ALLE.indexOf(mangler) + (mangler === "daekninger" ? 1 : 0) ? mangler : t;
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
    if (i > svarNu.current.naaet && t !== "kurv") set({ naaet: i });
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

  const sidebarTrin: SidebarTrin[] = TRIN.map((t, i) => ({
    key: t.key, titel: t.titel,
    status: t.key === trin ? "aktuelt" : i <= s.naaet && erUdfyldt(t.key, s) && i <= ALLE.indexOf(foersteMangler(s)) ? "udfyldt" : "afventer",
    opsummering: opsummering(t.key, s),
  }));

  let venstre: JSX.Element;
  let hoejre: JSX.Element | null;
  if (trin === "pris") {
    venstre = <PrisVenstre s={s} gaaTil={(t) => gaaTil(t)} />;
    hoejre = <PrisHoejre s={s} laegIKurv={() => { set({ iKurv: true }); gaaTil("kurv"); }} />;
  } else if (trin === "kurv") {
    venstre = <KurvVenstre s={s} gaaTil={(t) => gaaTil(t)} fjern={() => set({ iKurv: false })} />;
    hoejre = <KurvHoejre s={s} />;
  } else {
    const Komponent = KOMPONENT[trin];
    venstre = (
      <>
        <MobilFremdrift nr={idx + 1} antal={TRIN.length} titel={TRIN[idx].titel} />
        <section className="flex-1"><Komponent s={s} set={set} fejl={fejl} /></section>
        <div className="mt-10 flex items-center justify-between gap-4 border-t border-linje pt-6">
          {idx > 0 ? (
            <Knap variant="link" onClick={() => gaaTil(ALLE[idx - 1])} className="no-underline hover:underline"><ArrowLeft className="h-4 w-4" /> Tilbage</Knap>
          ) : <span />}
          <Knap onClick={naeste} disabled={afvist}>
            {trin === "daekninger" ? "Beregn din pris" : "Næste"} <ArrowRight className="h-4 w-4" />
          </Knap>
        </div>
      </>
    );
    hoejre = <Sidebar trin={sidebarTrin} onVaelg={(k) => gaaTil(k as TrinKey)} />;
  }

  return (
    <Side kurvAntal={s.iKurv ? 1 : 0} onKurv={() => gaaTil("kurv")} visBeregnKnap={trin === "kurv"}>
      <div className="mx-auto grid max-w-[77.5rem] gap-6 px-4 py-6 md:px-8 lg:grid-cols-[minmax(0,1fr)_23rem] lg:py-10">
        <div ref={kortRef} className="flex flex-col rounded-kort bg-white p-6 sm:p-10 lg:min-h-[36rem]">{venstre}</div>
        <div className={erFlow(trin) ? "hidden lg:block" : ""}>
          <div className="lg:sticky lg:top-32">{hoejre}</div>
        </div>
      </div>
    </Side>
  );
}
