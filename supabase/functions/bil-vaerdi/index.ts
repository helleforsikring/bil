// Supabase Edge Function: bil-vaerdi
// Estimerer bilens dagsværdi (tjekbil -> bilbasen -> formel) og nypris (DMR -> segment-estimat).
// Porteret 1:1 fra Lovable-prototypen (src/lib/estimate-value.functions.ts), nov. 2026.
// Input:  EstimateInput   Output: EstimateResult

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

export interface EstimateInput {
  plate?: string;
  make?: string;
  model?: string;
  variant?: string;
  first_registration?: string;
  model_year?: string;
  propulsion?: string;
  dmr_new_price?: number;
}

export interface EstimateResult {
  estimated_value: number;
  source: "bilbasen" | "estimat" | "tjekbil";
  listing_url: string;
  samples: number;
  matched_model: boolean;
  make_label?: string;
  model_label?: string;
  estimated_new_price: number;
  new_price_source: "dmr" | "estimat" | "none";
}

// ---------------------------------------------------------------------------
// Slug & URL hjælpere
// ---------------------------------------------------------------------------

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/æ/g, "ae")
    .replace(/ø/g, "oe")
    .replace(/å/g, "aa")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function deriveYear(input: EstimateInput): number | undefined {
  if (input.model_year) {
    const m = input.model_year.match(/\d{4}/);
    if (m) return Number(m[0]);
  }
  if (input.first_registration) {
    const all = input.first_registration.match(/\d{4}/g);
    if (all && all.length) return Number(all[all.length - 1]);
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// Model-mapping pr. mærke → bilbasen-slug
// Nøgle = første "ord-blok" fra DMR's modelfelt, lowercase.
// ---------------------------------------------------------------------------

type ModelMap = Record<string, string>;

const MODEL_MAPS: Record<string, ModelMap> = {
  "mercedes-benz": {
    a: "a-klasse",
    b: "b-klasse",
    c: "c-klasse",
    e: "e-klasse",
    s: "s-klasse",
    cla: "cla",
    cls: "cls",
    glc: "glc",
    gla: "gla",
    glb: "glb",
    gle: "gle",
    gls: "gls",
    vito: "vito",
    sprinter: "sprinter",
    citan: "citan",
  },
  mercedes: {
    a: "a-klasse", b: "b-klasse", c: "c-klasse", e: "e-klasse", s: "s-klasse",
    cla: "cla", cls: "cls", glc: "glc", gla: "gla", glb: "glb", gle: "gle",
  },
  bmw: {
    // 1-serie
    "114": "1-serie", "116": "1-serie", "118": "1-serie", "120": "1-serie", "125": "1-serie", "128": "1-serie", "130": "1-serie", "135": "1-serie", "140": "1-serie",
    // 2-serie
    "216": "2-serie", "218": "2-serie", "220": "2-serie", "225": "2-serie", "228": "2-serie", "230": "2-serie", "235": "2-serie", "240": "2-serie",
    // 3-serie
    "316": "3-serie", "318": "3-serie", "320": "3-serie", "323": "3-serie", "325": "3-serie", "328": "3-serie", "330": "3-serie", "335": "3-serie", "340": "3-serie",
    // 4-serie
    "418": "4-serie", "420": "4-serie", "425": "4-serie", "428": "4-serie", "430": "4-serie", "435": "4-serie", "440": "4-serie",
    // 5-serie
    "518": "5-serie", "520": "5-serie", "523": "5-serie", "525": "5-serie", "528": "5-serie", "530": "5-serie", "535": "5-serie", "540": "5-serie", "545": "5-serie", "550": "5-serie",
    // 6/7/8
    "630": "6-serie", "640": "6-serie", "650": "6-serie",
    "725": "7-serie", "728": "7-serie", "730": "7-serie", "735": "7-serie", "740": "7-serie", "745": "7-serie", "750": "7-serie", "760": "7-serie",
    "840": "8-serie", "850": "8-serie",
  },
  audi: {
    a1: "a1", a3: "a3", a4: "a4", a5: "a5", a6: "a6", a7: "a7", a8: "a8",
    q2: "q2", q3: "q3", q5: "q5", q7: "q7", q8: "q8",
    tt: "tt", rs3: "rs3", rs4: "rs4", rs6: "rs6", s3: "s3", s4: "s4", s5: "s5",
    "e-tron": "e-tron",
  },
  vw: { golf: "golf", passat: "passat", polo: "polo", tiguan: "tiguan", touran: "touran", touareg: "touareg", up: "up", caddy: "caddy", arteon: "arteon", "t-roc": "t-roc", "t-cross": "t-cross", "id3": "id-3", "id4": "id-4", "id5": "id-5" },
  volkswagen: { golf: "golf", passat: "passat", polo: "polo", tiguan: "tiguan", touran: "touran", touareg: "touareg", up: "up", caddy: "caddy", arteon: "arteon", "t-roc": "t-roc", "t-cross": "t-cross" },
  peugeot: { "107": "107", "108": "108", "205": "205", "206": "206", "207": "207", "208": "208", "307": "307", "308": "308", "407": "407", "508": "508", "2008": "2008", "3008": "3008", "5008": "5008" },
};

function firstToken(s: string): string {
  return s.trim().split(/[\s,/]+/)[0] ?? "";
}

function mapModelSlug(makeSlug: string, model: string): string | null {
  const map = MODEL_MAPS[makeSlug];
  const first = firstToken(model).toLowerCase();
  if (!first) return null;
  if (map && map[first]) return map[first];
  // Hvis det første token udelukkende er bogstaver (fx "Golf", "Tiguan") –
  // brug det direkte. Hvis det er tal/motorkode ("220", "1.4"), giv op.
  if (/^[a-zæøå][a-zæøå-]*$/i.test(first)) return slugify(first);
  return null;
}

function buildUrl(makeSlug: string, modelSlug: string | null, year?: number): string {
  const path = modelSlug ? `${makeSlug}/${modelSlug}` : makeSlug;
  const base = `https://www.bilbasen.dk/brugt/bil/${path}`;
  if (year) return `${base}?yearfrom=${year}&yearto=${year}`;
  return base;
}

// ---------------------------------------------------------------------------
// Segment-baseret nyprisestimat
// ---------------------------------------------------------------------------

const LUXURY = new Set(["ferrari","lamborghini","rolls-royce","bentley","aston-martin","mclaren","maserati","porsche"]);
const PREMIUM = new Set(["audi","bmw","mercedes-benz","mercedes","lexus","volvo","jaguar","land-rover","range-rover","tesla","genesis","alfa-romeo","polestar","cadillac","infiniti"]);
const BUDGET = new Set(["dacia","suzuki","fiat","lada","chevrolet","smart","mg","ssangyong"]);

function estimateNewPrice(make?: string): number {
  if (!make) return 400_000;
  const m = slugify(make);
  if (LUXURY.has(m)) return 1_500_000;
  if (PREMIUM.has(m)) return 650_000;
  if (BUDGET.has(m)) return 250_000;
  return 400_000;
}

function depreciate(newPrice: number, age: number): number {
  if (age <= 0) return newPrice;
  let value = newPrice * 0.8;
  for (let i = 1; i < age; i++) value *= 0.88;
  const floor = newPrice * 0.08;
  return Math.max(floor, value);
}

// ---------------------------------------------------------------------------
// Bilbasen-scraping (best effort)
// ---------------------------------------------------------------------------

function extractPrices(html: string): number[] {
  const prices: number[] = [];
  const re = /(\d{1,3}(?:\.\d{3})+|\d{5,7})\s*kr\.?/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const n = Number(m[1].replace(/\./g, ""));
    if (Number.isFinite(n) && n >= 15_000 && n <= 5_000_000) prices.push(n);
  }
  return prices;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function removeOutliers(values: number[]): number[] {
  if (values.length < 4) return values;
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.floor(sorted.length * 0.75)];
  const iqr = q3 - q1;
  return sorted.filter((v) => v >= q1 - 1.5 * iqr && v <= q3 + 1.5 * iqr);
}

async function tryBilbasen(url: string): Promise<number[] | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "Accept-Language": "da-DK,da;q=0.9,en;q=0.8",
      },
      signal: controller.signal,
      redirect: "follow",
    });
    if (!res.ok) return null;
    const html = await res.text();
    const prices = extractPrices(html).slice(0, 60);
    if (prices.length < 3) return null;
    return removeOutliers(prices);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// Tjekbil-scraping (best effort) – "Robottens vurdering" lav ende
// ---------------------------------------------------------------------------

async function fetchWithTimeout(url: string, init: RequestInit, ms: number): Promise<Response | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: controller.signal, redirect: "follow" });
  } catch (err) {
    console.error("[tjekbil] netværksfejl:", url, err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function tryTjekbil(plate: string): Promise<{ low: number; url: string } | null> {
  const cleaned = plate.replace(/\s+/g, "").toUpperCase();
  const overviewUrl = `https://www.tjekbil.dk/nummerplade/${encodeURIComponent(cleaned)}/overblik`;
  const dmrUrl = `https://www.tjekbil.dk/api/v3/dmr/regnr/${encodeURIComponent(cleaned)}`;

  const commonHeaders: HeadersInit = {
    "User-Agent":
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    Accept: "application/json,text/plain,*/*",
    "Accept-Language": "da-DK,da;q=0.9,en;q=0.8",
    Referer: overviewUrl,
  };

  try {
    const dmrRes = await fetchWithTimeout(dmrUrl, { headers: commonHeaders }, 5000);
    console.log("[tjekbil] DMR-URL:", dmrUrl, "status:", dmrRes?.status);
    if (!dmrRes || !dmrRes.ok) return null;
    const dmrJson = (await dmrRes.json()) as { basic?: { koeretoejId?: number | string } };
    const dmrId = dmrJson?.basic?.koeretoejId;
    console.log("[tjekbil] dmrId fundet:", dmrId);
    if (!dmrId) return null;

    const valUrl = `https://www.tjekbil.dk/api/v3/valuation/valuationdmr?dmrId=${encodeURIComponent(String(dmrId))}`;
    const valRes = await fetchWithTimeout(
      valUrl,
      { method: "POST", headers: { ...commonHeaders, "Content-Type": "application/json" }, body: "{}" },
      5000,
    );
    console.log("[tjekbil] Valuation-URL:", valUrl, "status:", valRes?.status);
    if (!valRes || !valRes.ok) {
      if (valRes) {
        const txt = await valRes.text();
        console.log("[tjekbil] Valuation-fejlrespons (første 2000):\n", txt.slice(0, 2000));
      }
      return null;
    }
    const valJson = (await valRes.json()) as { low?: number; high?: number; failedMessage?: string | null };
    console.log("[tjekbil] Vurderingssvar:", JSON.stringify(valJson).slice(0, 500));

    const low = typeof valJson.low === "number" ? valJson.low : 0;
    if (!Number.isFinite(low) || low < 1000 || low > 5_000_000) {
      console.log("[tjekbil] Ingen brugbar 'low' i svaret");
      return null;
    }
    console.log("[tjekbil] Lav ende af Robottens vurdering:", low);
    return { low, url: overviewUrl };
  } catch (err) {
    console.error("[tjekbil] fejl:", err);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Server function
// ---------------------------------------------------------------------------

/**
 * Restværdi-faktor med samme kurve som depreciate():
 * år 0 = 1.00, år 1 = 0.80, derefter ×0.88 pr. år, bundgrænse 0.08.
 */
function residualFactor(age: number): number {
  if (age <= 0) return 1;
  let f = 0.8;
  for (let i = 1; i < age; i++) f *= 0.88;
  return Math.max(0.08, f);
}

function deriveNewPrice(
  dayValue: number,
  age: number,
  dmrNewPrice: number | undefined,
  make: string | undefined,
  source: EstimateResult["source"],
): { value: number; source: "dmr" | "estimat" | "none" } {
  if (dmrNewPrice && dmrNewPrice > 0) {
    return { value: Math.round(dmrNewPrice / 1000) * 1000, source: "dmr" };
  }

  // Segmentbaseret gæt ud fra mærke (fallback / bundgrænse).
  const segment = estimateNewPrice(make);

  // Tjekbils "low" er en engros-vurdering og undervurderer typisk dagsværdien
  // kraftigt for ældre biler — derfor er den ikke et pålideligt grundlag for
  // at rekonstruere nyprisen. Brug segment-estimatet i stedet.
  if (source === "tjekbil" || dayValue <= 0) {
    return { value: Math.round(segment / 1000) * 1000, source: "estimat" };
  }

  const f = residualFactor(age);
  const raw = dayValue / f;
  // Aldrig lavere end både dagsværdien og segment-estimatet.
  const value = Math.max(raw, dayValue, segment);
  return { value: Math.round(value / 1000) * 1000, source: "estimat" };
}


async function estimateValue(data: EstimateInput): Promise<EstimateResult> {
    const year = deriveYear(data);
    const makeSlug = data.make ? slugify(data.make) : "";
    const modelSlug = data.make && data.model ? mapModelSlug(makeSlug, data.model) : null;

    const narrowUrl = makeSlug ? buildUrl(makeSlug, modelSlug, year) : "";
    const broadUrl = makeSlug ? buildUrl(makeSlug, null, year) : "";
    const now = new Date().getFullYear();
    const age = year ? Math.max(0, now - year) : 5;

    let base: Omit<EstimateResult, "estimated_new_price" | "new_price_source"> | null = null;

    // 0) Forsøg tjekbil "Robottens vurdering" (lav ende) hvis vi har en nummerplade
    if (data.plate && data.plate.trim().length > 0) {
      try {
        const tjekbil = await tryTjekbil(data.plate);
        if (tjekbil && tjekbil.low > 0) {
          base = {
            estimated_value: Math.round(tjekbil.low / 1000) * 1000,
            source: "tjekbil",
            listing_url: tjekbil.url,
            samples: 1,
            matched_model: Boolean(modelSlug),
            make_label: data.make,
            model_label: modelSlug ? firstToken(data.model ?? "") : undefined,
          };
        }
      } catch (err) {
        console.error("estimate-value: tjekbil-fejl", err);
      }
    }

    // 1) Forsøg smal URL (mærke + model)
    if (!base && narrowUrl && modelSlug) {
      try {
        const prices = await tryBilbasen(narrowUrl);
        if (prices && prices.length >= 3) {
          base = {
            estimated_value: Math.round(median(prices) / 1000) * 1000,
            source: "bilbasen",
            listing_url: narrowUrl,
            samples: prices.length,
            matched_model: true,
            make_label: data.make,
            model_label: firstToken(data.model ?? ""),
          };
        }
      } catch (err) {
        console.error("estimate-value: smal bilbasen-fejl", err);
      }
    }

    // 2) Fallback: kun mærke + årgang
    if (!base && broadUrl) {
      try {
        const prices = await tryBilbasen(broadUrl);
        if (prices && prices.length >= 3) {
          base = {
            estimated_value: Math.round(median(prices) / 1000) * 1000,
            source: "bilbasen",
            listing_url: broadUrl,
            samples: prices.length,
            matched_model: false,
            make_label: data.make,
          };
        }
      } catch (err) {
        console.error("estimate-value: bred bilbasen-fejl", err);
      }
    }

    // 3) Formel-fallback for dagsværdi
    if (!base) {
      const formelNyPris = estimateNewPrice(data.make);
      const value = depreciate(formelNyPris, age);
      base = {
        estimated_value: Math.round(value / 1000) * 1000,
        source: "estimat",
        listing_url: narrowUrl || broadUrl || "https://www.bilbasen.dk/brugt/bil",
        samples: 0,
        matched_model: Boolean(modelSlug),
        make_label: data.make,
        model_label: modelSlug ? firstToken(data.model ?? "") : undefined,
      };
    }

    const newPrice = deriveNewPrice(base.estimated_value, age, data.dmr_new_price, data.make, base.source);

    return {
      ...base,
      estimated_new_price: newPrice.value,
      new_price_source: newPrice.source,
    };
  }

const str = (v: unknown) => (typeof v === "string" ? v : undefined);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const json = (status: number, b: unknown) =>
    new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
  try {
    const i = await req.json().catch(() => ({}));
    const data: EstimateInput = {
      plate: str(i?.plate), make: str(i?.make), model: str(i?.model), variant: str(i?.variant),
      first_registration: str(i?.first_registration), model_year: str(i?.model_year), propulsion: str(i?.propulsion),
      dmr_new_price: typeof i?.dmr_new_price === "number" && Number.isFinite(i.dmr_new_price) ? i.dmr_new_price : undefined,
    };
    return json(200, await estimateValue(data));
  } catch (e) {
    console.error("bil-vaerdi fejl", e);
    return json(500, { error: "Værdiestimat fejlede" });
  }
});
