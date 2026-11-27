import { Pencil, RotateCcw } from "lucide-react";
import { TRIN, opsummering, type Svar, type TrinKey } from "@/lib/state";
import { kr } from "@/lib/tarif";
import { Knap } from "@/components/ui";
import { Overskrift, prisFor } from "./Trin";

export function Pris({ s, gaaTil, nulstil }: { s: Svar; gaaTil: (t: TrinKey) => void; nulstil: () => void }) {
  const pris = prisFor(s);
  if (!pris) return null;
  const valgte = pris.linjer.filter((l) => l.valgt);
  return (
    <>
      <Overskrift titel="Din pris" tekst={`Bilforsikring til ${[s.bil?.make, s.bil?.model].filter(Boolean).join(" ")}${s.bil?.registration_number ? ` (${s.bil.registration_number})` : ""}.`} />

      <div className="rounded-kort bg-lavendel p-6 sm:p-8">
        <p className="text-[15px] text-blomme-daempet">Pris pr. måned</p>
        <p className="mt-1 flex items-baseline gap-2">
          <span className="text-[3rem] font-bold leading-none tracking-tight">{kr(pris.totalMd)} kr.</span>
          <span className="text-lead text-blomme-daempet">/md.</span>
        </p>
        <p className="mt-3 text-[15px] text-blomme-daempet">Svarer til {kr(pris.totalAar)} kr. om året inkl. stats- og miljøafgift.</p>
      </div>

      <h2 className="mb-3 mt-10 text-[13px] font-medium uppercase tracking-[0.06em] text-blomme-daempet">Det har du valgt</h2>
      <table className="w-full text-[15px] leading-[1.375rem]">
        <tbody>
          {valgte.map((l) => (
            <tr key={l.key} className="border-b border-linje">
              <td className="py-3">{l.label}</td>
              <td className="py-3 text-right tabular-nums">{kr(l.aar)} kr./år</td>
            </tr>
          ))}
          <tr className="border-b border-linje text-blomme-daempet">
            <td className="py-3">Stats- og miljøafgift</td>
            <td className="py-3 text-right tabular-nums">{kr(pris.statsafgift)} kr./år</td>
          </tr>
          <tr className="font-medium">
            <td className="pt-4">I alt</td>
            <td className="pt-4 text-right tabular-nums">{kr(pris.totalAar)} kr./år</td>
          </tr>
        </tbody>
      </table>

      <h2 className="mb-3 mt-10 text-[13px] font-medium uppercase tracking-[0.06em] text-blomme-daempet">Dine svar</h2>
      <ul className="divide-y divide-linje rounded-2xl border-[1.5px] border-linje">
        {TRIN.map((t) => (
          <li key={t.key} className="flex items-center justify-between gap-4 px-5 py-3.5">
            <span className="min-w-0">
              <span className="block text-[15px] font-medium">{t.titel}</span>
              <span className="block truncate text-[14px] text-blomme-daempet">{opsummering(t.key, s)}</span>
            </span>
            <button type="button" onClick={() => gaaTil(t.key)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg text-[15px] font-medium outline-none hover:underline underline-offset-4 focus-visible:shadow-fokus">
              <Pencil className="h-3.5 w-3.5" /> Ret
            </button>
          </li>
        ))}
      </ul>

      <p className="mt-8 text-[14px] leading-5 text-blomme-daempet">
        Prisen er vejledende og forudsætter accept af Helles betingelser. Helle Forsikringsformidling A/S er forsikringsformidler.
      </p>

      <div className="mt-6 rounded-2xl border-[1.5px] border-dashed border-blomme-daempet/50 px-5 py-4 text-[15px] leading-[1.375rem] text-blomme-daempet">
        <strong className="font-medium text-blomme">Skabelon:</strong> Her fortsætter flowet til tilbud/køb (personoplysninger, accept og betaling) som på Helles øvrige beregnere. Det bygges af udvikleren — se README.
      </div>

      <div className="mt-8">
        <Knap variant="sekundaer" onClick={nulstil}><RotateCcw className="h-4 w-4" /> Start forfra</Knap>
      </div>
    </>
  );
}
