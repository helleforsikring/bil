import { useId, type ReactNode, type InputHTMLAttributes, type ButtonHTMLAttributes } from "react";
import { AlertCircle, Info } from "lucide-react";

const FOKUS = "outline-none focus-visible:shadow-fokus";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

/** Pille-valg som på helleforsikring.dk (radioknapper stylet som piller) */
export function Piller<K extends string>({
  label, hjaelp, valg, vaerdi, onVaelg, navn, deaktiveret,
}: {
  label: string;
  hjaelp?: ReactNode;
  valg: readonly { key: K; label: string }[];
  vaerdi: K | null;
  onVaelg: (k: K) => void;
  navn: string;
  deaktiveret?: boolean;
}) {
  return (
    <fieldset className="mt-8 first:mt-0" disabled={deaktiveret}>
      <legend className={cx("text-brod font-medium", hjaelp ? "mb-1" : "mb-3", deaktiveret ? "text-blomme-daempet" : "text-blomme")}>{label}</legend>
      {hjaelp && <p className="mb-3 text-[15px] leading-[1.375rem] text-blomme-daempet">{hjaelp}</p>}
      <div className="flex flex-wrap gap-2.5">
        {valg.map((v) => {
          const id = `${navn}-${v.key}`;
          return (
            <label key={v.key} htmlFor={id}
              className={cx(
                "relative inline-flex min-h-12 cursor-pointer select-none items-center justify-center rounded-pille border-[1.5px] px-[22px] py-2 text-center text-knap transition-colors",
                vaerdi === v.key ? "border-blomme bg-blomme text-white" : "border-linje bg-white text-blomme hover:bg-lavendel",
                "has-[:disabled]:cursor-not-allowed has-[:disabled]:border-linje has-[:disabled]:bg-creme has-[:disabled]:text-blomme-daempet",
                "has-[:focus-visible]:shadow-fokus",
              )}>
              <input id={id} type="radio" name={navn} value={v.key} checked={vaerdi === v.key}
                onChange={() => onVaelg(v.key)} className="sr-only" />
              {v.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function Felt({
  label, hjaelp, fejl, suffix, className, ...rest
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hjaelp?: ReactNode; fejl?: string | null; suffix?: string }) {
  const id = useId();
  return (
    <div className={cx("mt-6 first:mt-0", className)}>
      <label htmlFor={id} className="mb-2 block text-brod font-medium text-blomme">{label}</label>
      <div className="relative">
        <input id={id} aria-invalid={!!fejl} aria-describedby={hjaelp || fejl ? `${id}-h` : undefined}
          className={cx(
            "h-14 w-full rounded-2xl border-[1.5px] bg-white px-4 text-brod text-blomme placeholder:text-blomme-daempet/70",
            fejl ? "border-fejl" : "border-linje hover:border-blomme-daempet",
            "outline-none focus:border-blomme focus:shadow-[0_0_0_3px_#F3E8F5]",
            suffix && "pr-14",
          )}
          {...rest} />
        {suffix && <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-brod text-blomme-daempet">{suffix}</span>}
      </div>
      <div id={`${id}-h`}>
        {hjaelp && <p className="mt-2 text-[15px] leading-[1.375rem] text-blomme-daempet">{hjaelp}</p>}
        {fejl && <FejlTekst>{fejl}</FejlTekst>}
      </div>
    </div>
  );
}

export function Vaelger({
  label, valg, value, onChange, fejl,
}: { label: string; valg: string[]; value: string; onChange: (v: string) => void; fejl?: string | null }) {
  const id = useId();
  return (
    <div className="mt-6 first:mt-0">
      <label htmlFor={id} className="mb-2 block text-brod font-medium text-blomme">{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}
        className={cx("h-14 w-full rounded-2xl border-[1.5px] bg-white px-4 text-brod text-blomme outline-none focus:border-blomme",
          fejl ? "border-fejl" : "border-linje")}>
        <option value="">Vælg</option>
        {valg.map((v) => <option key={v} value={v}>{v}</option>)}
      </select>
      {fejl && <FejlTekst>{fejl}</FejlTekst>}
    </div>
  );
}

export function FejlTekst({ children }: { children: ReactNode }) {
  return (
    <p className="mt-2 flex items-start gap-1.5 text-[15px] leading-[1.375rem] text-fejl" role="alert">
      <AlertCircle className="mt-[3px] h-4 w-4 shrink-0" /> {children}
    </p>
  );
}

export function Boks({ tone = "lavendel", titel, children, className }: { tone?: "lavendel" | "fejl" | "creme"; titel?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cx(
      "flex items-start gap-3 rounded-2xl px-5 py-4 text-[15px] leading-[1.375rem]",
      tone === "lavendel" && "bg-lavendel text-blomme",
      tone === "creme" && "bg-creme text-blomme",
      tone === "fejl" && "bg-[#FDECEA] text-fejl",
      className,
    )}>
      {tone === "fejl" ? <AlertCircle className="mt-[3px] h-4 w-4 shrink-0" /> : <Info className="mt-[3px] h-4 w-4 shrink-0" />}
      <div>{titel && <p className="mb-1 text-brod font-medium">{titel}</p>}{children}</div>
    </div>
  );
}

export function Knap({ variant = "primaer", className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primaer" | "sekundaer" | "link" }) {
  return (
    <button type="button"
      className={cx(
        "inline-flex items-center justify-center gap-2.5 text-knap transition disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primaer" && "h-14 rounded-pille bg-blomme px-[26.5px] text-white hover:opacity-90",
        variant === "sekundaer" && "h-14 rounded-pille px-[26.5px] text-blomme ring-2 ring-inset ring-pink hover:bg-lavendel",
        variant === "link" && "text-blomme underline-offset-4 hover:underline",
        FOKUS, className,
      )}
      {...rest} />
  );
}
