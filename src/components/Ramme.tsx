import type { ReactNode } from "react";
import { Check, Phone } from "lucide-react";
import helleLogo from "@/assets/helle-logo-blomme.svg";
import { cx } from "./ui";

export const HELLE = "https://www.helleforsikring.dk";
export const BIL_IKON = `${HELLE}/brand/shared/ikoner-3d/bil.webp`;

export function Side({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-creme font-sans text-brod text-blomme">
      <div className="bg-blomme px-4 py-2 text-center text-[15px] text-white">
        Skabelon til udvikling · <span className="text-pink">priser er foreløbige og ikke bindende</span>
      </div>
      <header className="sticky top-0 z-30 bg-white shadow-[0_.5rem_2rem_0_rgba(50,17,52,.06)]">
        <div className="mx-auto flex h-16 max-w-[86rem] items-center justify-between px-5 md:h-20 md:px-10">
          <a href={HELLE} className="rounded-lg outline-none focus-visible:shadow-fokus" aria-label="Helle — forside">
            <img src={helleLogo} alt="Helle" className="h-8 w-auto md:h-10" />
          </a>
          <a href={`${HELLE}/kontakt`} className="inline-flex items-center gap-2 rounded-lg text-knap text-blomme outline-none hover:underline underline-offset-4 focus-visible:shadow-fokus">
            <Phone className="h-4 w-4" /> Kontakt
          </a>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="bg-blomme px-5 py-8 text-center text-[15px] text-white/75">
        © Helle Forsikringsformidling A/S · Helle er forsikringsformidler
      </footer>
    </div>
  );
}

export interface SidebarTrin { key: string; titel: string; status: "udfyldt" | "aktuelt" | "afventer"; opsummering?: string }

export function Sidebar({ trin, onVaelg, prisTekst }: {
  trin: SidebarTrin[];
  onVaelg: (key: string) => void;
  prisTekst: ReactNode;
}) {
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
      <div className="mt-8 rounded-2xl bg-lavendel px-5 py-4 text-[15px] leading-[1.375rem]">{prisTekst}</div>
      <a href={`${HELLE}/kontakt`} className="mt-5 inline-flex items-center gap-2 text-[15px] text-blomme hover:underline underline-offset-4">
        Brug for hjælp? <span className="font-medium">Kontakt os</span>
      </a>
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
