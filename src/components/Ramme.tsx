import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, Check, ChevronDown, ChevronRight, Info, Menu, Phone, ShoppingBag, X } from "lucide-react";
import helleLogo from "@/assets/helle-logo-blomme.svg";
import helleLockupPink from "@/assets/helle-lockup-pink.svg";
import { cx } from "./ui";

export const HELLE = "https://www.helleforsikring.dk";
export const BIL_IKON = `${HELLE}/brand/shared/ikoner-3d/bil.webp`;
const TELEFON = "70 80 74 60";
const EMAIL = "info@helleforsikring.dk";
const FOKUS = "outline-none focus-visible:shadow-fokus";

// Links aflæst fra helleforsikring.dk (nov. 2026)
const FORSIKRINGER: [string, string][] = [
  ["Indboforsikring", "/forsikring/indbo"],
  ["Ulykkesforsikring", "/forsikring/ulykke"],
  ["Huslejeforsikring", "/forsikring/husleje"],
  ["Ejerudgift-Vedligeholdelsesforsikring", "/forsikring/ejerudgift"],
  ["Ejerskifteforsikring", "/forsikring/ejerskifte"],
  ["Udvidet Garanti til Bil", "/forsikring/garanti-bil"],
];
const NAV: [string, string][] = [
  ["Kontakt", "/kontakt"],
  ["Anmeld skade", "/anmeld-skade"],
  ["Om Helle", "/om-helle"],
  ["For partner", "/bliv-partner"],
];
const FOOTER: { titel: string; links: [string, string][] }[] = [
  { titel: "Forsikringer", links: [...FORSIKRINGER, ["Alle forsikringer", "/forsikring"]] },
  { titel: "Hjælp", links: [["Anmeld skade", "/anmeld-skade"], ["Mit Helle", "/mit-helle"], ["Hjælp og kontakt", "/kontakt"], ["Spørgsmål og svar", "/kontakt#spoergsmaal-og-svar"], ["Klager", "/kontakt#klager"]] },
  { titel: "Helle", links: [["Om Helle", "/om-helle"], ["Bliv partner", "/bliv-partner"]] },
  { titel: "Dokumenter", links: [["Betingelser og vilkår", "/betingelser-og-vilkaar"], ["Persondatapolitik", "/persondatapolitik"], ["Cookies", "/cookies"], ["Cookie-indstillinger", "/cookies"]] },
];

function useLuk(ref: React.RefObject<HTMLElement>, aaben: boolean, luk: () => void) {
  useEffect(() => {
    if (!aaben) return;
    const klik = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) luk(); };
    const tast = (e: KeyboardEvent) => { if (e.key === "Escape") luk(); };
    document.addEventListener("mousedown", klik);
    document.addEventListener("keydown", tast);
    return () => { document.removeEventListener("mousedown", klik); document.removeEventListener("keydown", tast); };
  }, [ref, aaben, luk]);
}

function Header({ kurvAntal, onKurv, visBeregnKnap }: { kurvAntal: number; onKurv: () => void; visBeregnKnap: boolean }) {
  const [mega, setMega] = useState(false);
  const [beregn, setBeregn] = useState(false);
  const beregnRef = useRef<HTMLDivElement>(null);
  useLuk(beregnRef, beregn, () => setBeregn(false));
  const [mobil, setMobil] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useLuk(ref, mega, () => setMega(false));
  return (
    <>
      <div className="bg-blomme px-4 py-2 text-center text-[15px] text-white">
        LEA hedder nu Helle.{" "}
        <a href={`${HELLE}/lea-hedder-nu-helle`} className="ml-1 inline-flex items-center gap-1 font-semibold text-pink underline-offset-4 hover:underline">
          Læs mere <ArrowRight className="h-3.5 w-3.5" />
        </a>
      </div>
    <header className="sticky top-0 z-30 px-4 pt-4 xl:px-8">
        <div ref={ref} className="relative mx-auto w-full max-w-[86rem] rounded-[22px] bg-white px-5 py-3 shadow-[0_.5rem_2rem_0_rgba(50,17,52,.08)] md:px-10 md:py-0">
          <div className="flex items-center gap-5 md:h-[76px]">
            <a href={HELLE} className={`shrink-0 rounded-xl ${FOKUS}`} aria-label="Helle — forside">
              <img src={helleLogo} alt="Helle" className="h-8 w-auto md:h-[42px]" />
            </a>
            <nav className={cx("hidden min-w-0 flex-1 items-center justify-center whitespace-nowrap lg:flex", visBeregnKnap ? "gap-5 xl:gap-7" : "gap-8")} aria-label="Hovedmenu">
              <button type="button" onClick={() => setMega(!mega)} aria-expanded={mega}
                className={cx("inline-flex h-11 items-center gap-1 rounded-xl px-1 text-[17px] text-blomme underline-offset-[6px] hover:underline", mega && "underline", FOKUS)}>
                Forsikringer <ChevronDown className={cx("h-4 w-4 transition-transform", mega && "rotate-180")} />
              </button>
              {NAV.map(([t, h]) => (
                <a key={h} href={`${HELLE}${h}`} className={`inline-flex h-11 items-center rounded-xl px-1 text-[17px] text-blomme underline-offset-[6px] hover:underline ${FOKUS}`}>{t}</a>
              ))}
            </nav>
            <div className="ml-auto flex shrink-0 items-center gap-3 md:gap-4">
              <a href={`${HELLE}/mit-helle`}
                className={`hidden h-[46px] items-center justify-center rounded-full px-6 text-base font-medium text-blomme ring-2 ring-inset ring-pink transition hover:bg-lavendel md:inline-flex ${FOKUS}`}>
                Mit Helle
              </a>
              <button type="button" onClick={onKurv} aria-label={`Kurv${kurvAntal ? `, ${kurvAntal} vare` : ", tom"}`}
                className={`relative flex h-10 w-10 items-center justify-center rounded-full bg-lavendel text-blomme transition hover:opacity-80 ${FOKUS}`}>
                <ShoppingBag className="h-[18px] w-[18px]" />
                {kurvAntal > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-blomme px-1 text-[10px] font-semibold text-white">{kurvAntal}</span>
                )}
              </button>
              {visBeregnKnap && (
                <div ref={beregnRef} className="relative hidden md:block">
                  <button type="button" onClick={() => setBeregn(!beregn)} aria-expanded={beregn}
                    className={`inline-flex h-[50px] items-center gap-2.5 rounded-full bg-blomme px-[26px] text-[17px] font-medium text-white transition hover:opacity-90 ${FOKUS}`}>
                    Beregn din pris <ChevronDown className={cx("h-5 w-5 transition-transform", beregn && "rotate-180")} />
                  </button>
                  {beregn && (
                    <ul className="absolute right-0 top-full z-40 mt-3 w-72 overflow-hidden rounded-2xl bg-white py-2 shadow-[0_1rem_2.5rem_0_rgba(50,17,52,.14)]">
                      {[["Indboforsikring", "/forsikring/indbo/beregn"], ["Ulykkesforsikring", "/forsikring/ulykke/beregn"], ["Huslejeforsikring", "/forsikring/husleje/beregn"]].map(([t, h]) => (
                        <li key={h}><a href={`${HELLE}${h}`} className="flex items-center justify-between px-5 py-3 text-base hover:bg-lavendel">{t} <ChevronRight className="h-4 w-4" /></a></li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              <button type="button" aria-label="Menu" aria-expanded={mobil} onClick={() => setMobil(!mobil)}
                className="flex h-10 w-10 items-center justify-center rounded-full text-blomme lg:hidden">
                {mobil ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            </div>
          </div>

          {mega && (
            <div className="absolute left-0 right-0 top-full z-40 mt-3 hidden gap-6 rounded-[1.5rem] bg-white p-6 shadow-[0_1rem_2.5rem_0_rgba(50,17,52,.14)] lg:grid lg:grid-cols-[1fr_18rem]">
              <div>
                <p className="mb-4 text-[13px] font-medium uppercase tracking-[0.06em] text-blomme-daempet">Forsikringer</p>
                <ul className="grid grid-cols-2 gap-3">
                  {FORSIKRINGER.map(([t, h]) => (
                    <li key={h}>
                      <a href={`${HELLE}${h}`} className={`flex items-center justify-between rounded-[0.875rem] bg-creme px-6 py-4 text-base text-blomme transition hover:bg-lavendel ${FOKUS}`}>
                        {t} <ChevronRight className="h-4 w-4 shrink-0" />
                      </a>
                    </li>
                  ))}
                </ul>
                <a href={`${HELLE}/forsikring`} className={`mt-5 inline-flex items-center gap-2 rounded-lg text-[15px] text-blomme underline-offset-4 hover:underline ${FOKUS}`}>
                  Alle forsikringer <ArrowRight className="h-4 w-4" />
                </a>
              </div>
              <div className="flex flex-col gap-3 rounded-[1.25rem] bg-lavendel p-6">
                <p className="text-[1.375rem] font-semibold leading-7">Brug for hjælp?</p>
                <p className="text-[15px] leading-[1.375rem] text-blomme-daempet">Ring til os, så hjælper vi dig med at finde den rette forsikring.</p>
                <a href="tel:+4570807460" className={`inline-flex items-center gap-2 rounded-lg text-[15px] font-medium text-blomme hover:underline ${FOKUS}`}>
                  <Phone className="h-4 w-4" /> Ring {TELEFON}
                </a>
              </div>
            </div>
          )}

          {mobil && (
            <nav className="mt-4 flex flex-col gap-3 border-t border-linje pt-4 lg:hidden" aria-label="Mobilmenu">
              <p className="text-[13px] font-medium uppercase tracking-[0.06em] text-blomme-daempet">Forsikringer</p>
              {FORSIKRINGER.map(([t, h]) => <a key={h} href={`${HELLE}${h}`} className="text-base text-blomme">{t}</a>)}
              <div className="my-1 border-t border-linje" />
              {NAV.map(([t, h]) => <a key={h} href={`${HELLE}${h}`} className="text-base text-blomme">{t}</a>)}
              <a href={`${HELLE}/mit-helle`} className="text-base font-medium text-blomme">Mit Helle</a>
            </nav>
          )}
        </div>
      {mega && <div className="fixed inset-0 -z-10 bg-blomme/25" aria-hidden="true" />}
    </header>
    </>
  );
}

function Footer() {
  return (
    <footer className="bg-blomme py-16 text-white md:py-20">
      <div className="mx-auto w-full max-w-[77.5rem] px-5 md:px-10 xl:px-0">
        <div className="grid gap-12 lg:grid-cols-[300px_1fr] lg:gap-10">
          <div>
            <a href={HELLE} aria-label="Helle — forside"><img src={helleLockupPink} alt="Helle forsikring" className="h-[90px] w-auto" /></a>
            <p className="mt-6 max-w-[300px] text-[15px] leading-[1.375rem] text-white/85">
              Helle er forsikringsformidler. Vi formidler forsikringer fra de forsikringsselskaber, vi samarbejder med, og gør det nemt at finde, forstå og købe den rette.
            </p>
            <div className="mt-6 flex gap-4 text-[15px]">
              <a href="https://www.instagram.com/helleforsikring" className="text-pink underline underline-offset-4 hover:no-underline">Instagram</a>
              <a href="https://www.linkedin.com/company/lea-forsikring/posts/?feedView=all" className="text-pink underline underline-offset-4 hover:no-underline">LinkedIn</a>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-14 gap-y-10">
            {FOOTER.map((kol) => (
              <div key={kol.titel}>
                <h2 className="mb-4 text-[13px] font-medium uppercase tracking-[0.06em] text-pink">{kol.titel}</h2>
                <ul className="space-y-3 text-[15px] leading-[1.375rem]">
                  {kol.links.map(([t, h]) => (
                    <li key={t}><a href={`${HELLE}${h}`} className="hover:underline underline-offset-4">{t}</a></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-16 border-t border-white pt-16 text-[15px] leading-[1.375rem] text-white/75">
          <p>Helle Forsikringsformidling A/S · Strandgade 12, 1401 København K · CVR 45418669 · Forsikringsformidler registreret hos Finanstilsynet, FT-nr. 48105</p>
          <p>
            <a href="tel:+4570807460" className="hover:text-white">{TELEFON}</a>{" · "}
            <a href={`mailto:${EMAIL}`} className="hover:text-white">{EMAIL}</a>{" · "}© Helle Forsikringsformidling A/S
          </p>
        </div>
      </div>
    </footer>
  );
}

export function Side({ children, kurvAntal, onKurv, visBeregnKnap = false }: { children: ReactNode; kurvAntal: number; onKurv: () => void; visBeregnKnap?: boolean }) {
  return (
    <div className="flex min-h-screen flex-col bg-creme font-sans text-brod text-blomme">
      <Header kurvAntal={kurvAntal} onKurv={onKurv} visBeregnKnap={visBeregnKnap} />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

export interface SidebarTrin { key: string; titel: string; status: "udfyldt" | "aktuelt" | "afventer"; opsummering?: string }

export function Sidebar({ trin, onVaelg }: { trin: SidebarTrin[]; onVaelg: (key: string) => void }) {
  return (
    <aside className="flex w-full flex-col rounded-kort bg-white p-8">
      <div className="flex items-center gap-4 border-b border-linje pb-6">
        <img src={BIL_IKON} alt="" className="h-14 w-14 object-contain" />
        <div>
          <p className="text-[13px] font-medium uppercase tracking-[0.06em] text-blomme-daempet">Din beregning</p>
          <p className="text-knap">Bilforsikring</p>
        </div>
      </div>
      <ol className="mt-6 space-y-5">
        {trin.map((t, i) => {
          const klikbar = t.status === "udfyldt";
          const Inner = (
            <>
              <span className={cx(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[15px] font-medium",
                t.status === "aktuelt" && "bg-blomme text-white",
                t.status === "udfyldt" && "bg-lavendel text-blomme",
                t.status === "afventer" && "border-[1.5px] border-linje text-blomme-daempet",
              )}>
                {t.status === "udfyldt" ? <Check className="h-4 w-4" /> : i + 1}
              </span>
              <span className="min-w-0 pt-1 text-left">
                <span className={cx("block leading-tight", t.status === "afventer" ? "text-blomme-daempet" : "text-blomme")}>
                  <span className="sr-only">Trin {i + 1}, {t.status === "udfyldt" ? "udfyldt" : t.status === "aktuelt" ? "aktuelt" : "ikke åbnet endnu"}: </span>
                  {t.titel}
                </span>
                {t.opsummering && t.status === "udfyldt" && (
                  <span className="mt-1 block truncate text-[14px] leading-5 text-blomme-daempet">{t.opsummering}</span>
                )}
              </span>
            </>
          );
          return (
            <li key={t.key}>
              {klikbar ? (
                <button type="button" onClick={() => onVaelg(t.key)}
                  className="group flex w-full items-start gap-4 rounded-xl outline-none hover:[&_span.block:first-child]:underline focus-visible:shadow-fokus">
                  {Inner}
                </button>
              ) : <div className="flex items-start gap-4" aria-current={t.status === "aktuelt" ? "step" : undefined}>{Inner}</div>}
            </li>
          );
        })}
      </ol>
      <div className="mt-10 flex items-start gap-2.5 rounded-2xl bg-lavendel px-5 py-4 text-[15px] leading-[1.375rem]">
        <Info className="mt-[3px] h-4 w-4 shrink-0" /> Din pris vises, når du har svaret på alle spørgsmål.
      </div>
      <p className="mt-4 text-center text-[15px] text-blomme-daempet">
        Brug for hjælp? <a href="tel:+4570807460" className="font-medium text-blomme underline underline-offset-4 hover:no-underline">Ring mig op</a>
      </p>
    </aside>
  );
}

/** Kompakt fremdrift til mobil (sidebaren skjules under lg) */
export function MobilFremdrift({ nr, antal, titel }: { nr: number; antal: number; titel: string }) {
  return (
    <div className="mb-6 lg:hidden">
      <div className="mb-2 flex justify-between text-[15px] text-blomme-daempet">
        <span>Trin {nr} af {antal}</span><span>{titel}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-linje">
        <div className="h-full rounded-full bg-blomme transition-all" style={{ width: `${(nr / antal) * 100}%` }} />
      </div>
    </div>
  );
}
