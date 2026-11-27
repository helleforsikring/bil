// Supabase Edge Function: bil-opslag
// Slår en nummerplade op i Motorregistret (motorregister.skat.dk).
// Porteret 1:1 fra Lovable-prototypen (src/lib/dmr.functions.ts), nov. 2026.
// Input:  { registration_number: "AB12345" }
// Output: DmrResult (se interface nedenfor). Ikke fundet => { found: false } med status 200.

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
const BASE = "https://motorregister.skat.dk";
const START_URL = `${BASE}/dmr-kerne/koeretoejdetaljer/visKoeretoej`;
const REGEX_PLATE = /^[A-ZÆØÅ0-9]{2,7}$/;

export interface DmrResult {
  found: boolean;
  registration_number?: string;
  make?: string;
  model?: string;
  variant?: string;
  vin?: string;
  type?: string;
  first_registration?: string;
  color?: string;
  model_year?: string;
  use?: string;
  propulsion?: string;
  fuel_consumption?: string;
  total_weight?: string;
  vehicle_weight?: string;
  body_type?: string;
  doors?: string;
  largest_power_kw?: string;
  horsepower?: number;
  last_inspection_date?: string;
  last_inspection_result?: string;
  insurance_company?: string;
  new_price?: number;
}

function parseDkkAmount(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const m = value.match(/(\d{1,3}(?:\.\d{3})+|\d{4,8})(?:,\d+)?/);
  if (!m) return undefined;
  const n = Number(m[1].replace(/\./g, ""));
  return Number.isFinite(n) && n >= 10_000 && n <= 10_000_000 ? n : undefined;
}

class CookieJar {
  private jar = new Map<string, string>();
  ingest(setCookieHeader: string | null) {
    if (!setCookieHeader) return;
    // Multiple Set-Cookie headers may be folded with comma; split carefully
    const parts = setCookieHeader.split(/,(?=[^;]+?=)/);
    for (const part of parts) {
      const first = part.split(";")[0].trim();
      const eq = first.indexOf("=");
      if (eq > 0) {
        const name = first.slice(0, eq).trim();
        const value = first.slice(eq + 1).trim();
        if (name) this.jar.set(name, value);
      }
    }
  }
  setJsessionId(id: string) {
    this.jar.set("JSESSIONID", id);
  }
  header() {
    return Array.from(this.jar.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join("; ");
  }
  get(name: string) {
    return this.jar.get(name);
  }
}

function extractJsessionFromUrl(url: string): string | null {
  const m = url.match(/;jsessionid=([^?#/]+)/i);
  return m ? m[1] : null;
}

async function followRedirects(
  initialUrl: string,
  init: RequestInit,
  jar: CookieJar,
  maxHops = 10,
): Promise<{ response: Response; finalUrl: string }> {
  let url = initialUrl;
  for (let i = 0; i < maxHops; i++) {
    const headers: Record<string, string> = {
      "User-Agent": UA,
      Accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
      "Accept-Language": "da-DK,da;q=0.9,en;q=0.8",
      ...((init.headers as Record<string, string>) || {}),
    };
    const cookieHeader = jar.header();
    if (cookieHeader) headers["Cookie"] = cookieHeader;

    const res = await fetch(url, { ...init, headers, redirect: "manual" });
    for (const c of (res.headers as Headers & { getSetCookie?: () => string[] }).getSetCookie?.() ?? [res.headers.get("set-cookie") ?? ""]) jar.ingest(c);
    const js = extractJsessionFromUrl(url);
    if (js) jar.setJsessionId(js);

    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) return { response: res, finalUrl: url };
      url = new URL(loc, url).toString();
      const js2 = extractJsessionFromUrl(url);
      if (js2) jar.setJsessionId(js2);
      // After first redirect, switch to GET if 303
      if (res.status === 303) {
        init = { method: "GET" };
      } else if (init.method === "POST") {
        init = { method: "GET" };
      }
      continue;
    }
    return { response: res, finalUrl: url };
  }
  throw new Error("Too many redirects");
}

function extractLabelValue(html: string, label: string): string | undefined {
  // Pattern: <label>...Label...</label> ... <span class="value">VALUE</span>
  // We use a forgiving regex that finds the label text then the next value span
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(
    `${escaped}[\\s\\S]{0,400}?(?:colValue[^>]*>\\s*<span[^>]*>|<span[^>]*class=["'][^"']*\\bvalue\\b[^"']*["'][^>]*>)([\\s\\S]*?)<\\/span>`,
    "i",
  );
  const m = html.match(re);
  if (!m) return undefined;
  return m[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim() || undefined;
}

function extractById(html: string, id: string): string | undefined {
  const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`id=["']${escaped}["'][^>]*>([\\s\\S]*?)<\\/[a-z]+>`, "i");
  const m = html.match(re);
  if (!m) return undefined;
  return m[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim() || undefined;
}

function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&aelig;/gi, "æ")
    .replace(/&oslash;/gi, "ø")
    .replace(/&aring;/gi, "å");
}

function extractMakeModelFromGoogleLink(html: string): { make?: string; model?: string } {
  const m = html.match(/images\.google\.com\/images\?q=([^"'&]+)/i);
  if (!m) return {};
  try {
    const decoded = decodeURIComponent(m[1].replace(/\+/g, " "));
    const cleaned = decodeHtmlEntities(decoded).trim();
    const parts = cleaned.split(/\s+/);
    if (parts.length === 0) return {};
    const make = parts[0];
    const model = parts.slice(1).join(" ");
    return { make, model: model || undefined };
  } catch {
    return {};
  }
}

function parseMakeModelVariantField(value: string): {
  make?: string;
  model?: string;
  variant?: string;
} {
  const parts = value.split(",").map((p) => p.trim()).filter(Boolean);
  return { make: parts[0], model: parts[1], variant: parts.slice(2).join(", ") || undefined };
}


async function dmrLookup(data: { registration_number: string }): Promise<DmrResult> {
    const plate = data.registration_number;
    const jar = new CookieJar();

    // Step 1: GET start page, follow redirects
    const start = await followRedirects(START_URL, { method: "GET" }, jar);
    const startHtml = await start.response.text();

    // Extract token & form action
    const tokenMatch = startHtml.match(/value="([^"]+)"\s+name="dmrFormToken"/);
    if (!tokenMatch) {
      console.error("DMR: dmrFormToken ikke fundet");
      throw new Error("Kunne ikke hente DMR-token");
    }
    const dmrFormToken = tokenMatch[1];

    const formActionMatch = startHtml.match(/<form[^>]+action="([^"]+)"/i);
    if (!formActionMatch) {
      console.error("DMR: form action ikke fundet");
      throw new Error("Kunne ikke finde DMR-formular");
    }
    let actionPath = formActionMatch[1].replace(/&amp;/g, "&");

    // Insert ;jsessionid= before query-string if missing
    const jsess = jar.get("JSESSIONID");
    if (jsess && !/;jsessionid=/i.test(actionPath)) {
      const qIdx = actionPath.indexOf("?");
      if (qIdx >= 0) {
        actionPath =
          actionPath.slice(0, qIdx) + `;jsessionid=${jsess}` + actionPath.slice(qIdx);
      } else {
        actionPath = `${actionPath};jsessionid=${jsess}`;
      }
    }

    const actionUrl = actionPath.startsWith("http")
      ? actionPath
      : new URL(actionPath, start.finalUrl).toString();

    // Step 2: POST search form
    const body = new URLSearchParams();
    body.append("dmrFormToken", dmrFormToken);
    body.append("soegeord", plate);
    body.append("soegekriterie:", "REGISTRERINGSNUMMER");
    // The Søg button field: name equals the action-path, value "Søg"
    body.append(actionPath.split(";")[0], "Søg");

    const post = await followRedirects(
      actionUrl,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Referer: start.finalUrl,
          Origin: BASE,
        },
        body: body.toString(),
      },
      jar,
    );
    const resultHtml = await post.response.text();
    const resultUrl = post.finalUrl;

    if (/Ingen køretøjer fundet/i.test(resultHtml)) {
      return { found: false, registration_number: plate };
    }

    // Parse page 1
    const result: DmrResult = {
      found: true,
      registration_number: plate,
    };

    const mm = extractMakeModelFromGoogleLink(resultHtml);
    if (mm.make) result.make = mm.make;
    if (mm.model) result.model = mm.model;
    if (!result.make) {
      const fallback = extractLabelValue(resultHtml, "Mærke, Model, Variant");
      if (fallback) {
        const parsed = parseMakeModelVariantField(fallback);
        if (!result.make) result.make = parsed.make;
        if (!result.model) result.model = parsed.model;
        if (!result.variant) result.variant = parsed.variant;
      }
    }

    result.vin = extractLabelValue(resultHtml, "Stelnummer");
    result.first_registration = extractLabelValue(resultHtml, "Første registrerings");
    result.color = extractLabelValue(resultHtml, "Farve");
    result.model_year = extractLabelValue(resultHtml, "Modelår");
    result.type = extractLabelValue(resultHtml, "Art");
    result.use = extractLabelValue(resultHtml, "Anvendelse");

    // Helper for additional pages
    const fetchPage = async (pageIndex: number): Promise<string | null> => {
      try {
        const sep = resultUrl.includes("?") ? "&" : "?";
        const url = `${resultUrl}${sep}_eventId=customPage&_pageIndex=${pageIndex}`;
        const r = await followRedirects(
          url,
          { method: "GET", headers: { Referer: resultUrl } },
          jar,
        );
        return await r.response.text();
      } catch (e) {
        console.error(`DMR: kunne ikke hente page ${pageIndex}`, e);
        return null;
      }
    };

    // Page 1 (teknisk)
    try {
      const html1 = await fetchPage(1);
      if (html1) {
        result.propulsion = extractLabelValue(html1, "Drivkraft");
        result.fuel_consumption = extractLabelValue(html1, "Brændstofforbrug");
        result.total_weight = extractLabelValue(html1, "Totalvægt");
        result.vehicle_weight = extractLabelValue(html1, "Egenvægt");
        result.body_type = extractLabelValue(html1, "Karrosseri");
        result.doors = extractLabelValue(html1, "Antal døre");
        result.largest_power_kw = extractLabelValue(html1, "Største effekt");
        if (result.largest_power_kw) {
          // Parse e.g. "85 kW", "85,5 kW" eller "110.0 kW" — både komma og punktum er decimaltegn
          const normalized = result.largest_power_kw.replace(",", ".");
          const m = normalized.match(/(\d+(?:\.\d+)?)/);
          if (m) {
            const kw = parseFloat(m[1]);
            if (!Number.isNaN(kw) && kw > 0) {
              result.horsepower = Math.ceil(kw * 1.35962);
            }
          }
        }
      }
    } catch (e) {
      console.error("DMR: parse-fejl teknisk side", e);
    }

    // Page 2 (syn)
    try {
      const html2 = await fetchPage(2);
      if (html2) {
        result.last_inspection_date = extractById(html2, "lblDatoForSyn");
        result.last_inspection_result = extractById(html2, "lblResultat");
      }
    } catch (e) {
      console.error("DMR: parse-fejl syn-side", e);
    }

    // Page 3 (forsikring)
    try {
      const html3 = await fetchPage(3);
      if (html3) {
        let company = extractById(html3, "lblSelskab");
        if (!company) {
          const m =
            html3.match(/Forsikringsselskab[^<]*<[^>]+>([^<]+)</i) ||
            html3.match(/Selskab:\s*<[^>]+>([^<]+)</i);
          if (m) company = m[1].trim();
        }
        result.insurance_company = company;
      }
    } catch (e) {
      console.error("DMR: parse-fejl forsikring-side", e);
    }

    // Forsøg at finde nypris/afgiftspligtig værdi på alle hentede sider + ekstra sider
    try {
      const candidates: string[] = [resultHtml];
      const html1Extra = await fetchPage(1);
      if (html1Extra) candidates.push(html1Extra);
      const html4 = await fetchPage(4);
      if (html4) candidates.push(html4);
      const html5 = await fetchPage(5);
      if (html5) candidates.push(html5);
      const labels = [
        "Nyprisen",
        "Beregnet nypris",
        "Beregnet nyvognspris",
        "Nyvognspris",
        "Afgiftspligtig værdi",
        "Nypris",
      ];
      outer: for (const html of candidates) {
        for (const lbl of labels) {
          const n = parseDkkAmount(extractLabelValue(html, lbl));
          if (n) {
            result.new_price = n;
            break outer;
          }
        }
      }
    } catch (e) {
      console.error("DMR: parse-fejl nypris", e);
    }

    return result;
  }

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const json = (status: number, b: unknown) =>
    new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
  try {
    const input = await req.json().catch(() => ({}));
    if (typeof input?.registration_number !== "string") return json(400, { error: "registration_number er påkrævet" });
    const plate = input.registration_number.toUpperCase().replace(/\s+/g, "");
    if (!REGEX_PLATE.test(plate)) return json(400, { error: "Ugyldigt nummerpladeformat" });
    return json(200, await dmrLookup({ registration_number: plate }));
  } catch (e) {
    console.error("bil-opslag fejl", e);
    return json(502, { error: "Opslag i Motorregistret fejlede" });
  }
});
