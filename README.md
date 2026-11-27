# Helle Bilforsikring – beregner (skabelon)

Klikbar skabelon til bilforsikringsberegneren. Den er bygget i samme trin-for-trin-mønster som Helles øvrige beregnere på helleforsikring.dk (fx `/forsikring/indbo/beregn`). Den er udarbejdet som forlæg til udvikleren og er **ikke** i drift. Tariffen er foreløbig.

- **Live (GitHub Pages):** https://helleforsikring.github.io/bil/
- **Oprindelse:** Lovable-prototypen `car-insurance-finder`. Logik, tarif og opslag er flyttet 1:1. Rettelserne står nederst.

## Flow

Hvert trin har sin egen URL via `?trin=…`, så browserens tilbage-knap virker. Man kan ikke springe frem forbi et trin, der ikke er udfyldt. Svarene gemmes i `sessionStorage`.

| # | `?trin=` | Indhold | Validering |
|---|---|---|---|
| 1 | `bil` | Nummerplade → opslag i Motorregistret. "Kender du ikke nummerpladen?" giver manuel indtastning (mærke, model, årgang, drivkraft, nuværende selskab) | Bil fundet, eller alle manuelle felter udfyldt; drivkraft skal være kendt |
| 2 | `vaerdi` | Dagsværdi, nypris, HK, totalvægt – forudfyldt fra opslag/estimat | Alle > 0; HK 30–2.000 |
| 3 | `dig` | Alder, postnummer (bynavn fra indbygget liste `src/lib/postnumre.ts`, ellers DAWA) | Alder 18–100; postnr 1000–9999 |
| 4 | `skader` | År med egen bilforsikring (0–over 4), antal skader seneste 3 år | **3+ skader afvises** online; over 4 år og 0 skader giver Elite-bilist |
| 5 | `koersel` | Årlig kørsel (5 trin), selvrisiko (1.000–10.000 kr.) | Begge valgt |
| 6 | `daekninger` | "Kun ansvar" / "Ansvar og kasko" + tilvalget Udvidet bildækning (Nej/Ja) – se *Dækninger* nedenfor. **Ingen priser vises her** | Udvidet bildækning kræver kasko (låst ellers) |
| – | `pris` | **Din pris på Bilforsikring** – første sted prisen vises: dækninger/tilvalg, pris pr. måned/år med øre, "Læg i kurv", Vigtige dokumenter | – |
| – | `kurv` | **Din indkøbskurv** – Ret/Fjern/Vis detaljer, dokumentlinks, Dine valg + Total, "Fortsæt med MitID", "Vælg flere forsikringer", "Se hvad prisen indeholder". Kun til pynt/forlæg | – |

**Her mangler udvikleren at bygge:** den rigtige kurv (fælles med Helles øvrige produkter, `/api/cart`), MitID og køb (personoplysninger, samtykke, betaling, oprettelse i IBSuite), som på de øvrige beregnere.

**Dokumenter:** Der findes endnu ingen PDF'er til bilforsikring. Indsæt links i `DOKUMENTER` i `src/steps/Pris.tsx` (indtil da vises "kommer snart").

## Dækninger – tilpasset Købstædernes Forsikrings vilkår

Dækningerne følger KF's motorvilkår for personbil ([MO-01 / MO-BI-01](https://www.kfforsikring.dk/media/esxew4c2/kf-vilkaar-motor-mo-01-2105.pdf)):

| Dækning | Type | Vilkår |
|---|---|---|
| Lovpligtig motoransvarsforsikring | Altid med | MO-BI-01 pkt. 2 |
| Kasko | Valgfri | pkt. 3 |
| ↳ Transportudgifter, Redningsforsikring i udlandet (SOS), Retshjælpsforsikring | Med i kasko (ikke biler over 3.500 kg for redning/retshjælp) | pkt. 4–6 |
| Udvidet bildækning = Friskade + Leje af erstatningsbil + Værditab | Tilvalg, kræver kasko | pkt. 7 |

**Fjernet i forhold til prototypen**, fordi de ikke findes i personbil-vilkårene: delkasko, glas (dækkes af friskade i udvidet bildækning), selvstændig friskade, parkeringsskade (kun nævnt som belastende skade), førerplads (kun lastbil), ung fører (er en ekstra selvrisiko, ikke et tilvalg) og vejhjælp (kun nævnt for lastbil, campingvogn og MC – tilføj igen, hvis Helle sælger det separat).

**Godt at vide-boksen** på trin 5 gengiver to regler fra de generelle vilkår: delvis erstatning ved højere kørsel end oplyst (pkt. 7) og ekstra selvrisiko på 4.611 kr. (indeks 2019) for førere under 26 år (pkt. 10.1.5).

## Tarif (`src/lib/tarif.ts`)

Alle satser ligger ét sted i `SATSER`, og faktorerne ligger lige under.

```
grund      = dagsværdi × 0,008
kasko      = max(3.000, grund × vægt × HK × selvrisiko × drivkraft × nypris × postnr × alder × elite × kørsel)
ansvar     = min(1.500, kasko × 0,2)          (altid med – beregnes ud fra kasko, også uden kasko)
udvidet    = 1.140 + 468 × aldersfaktor       (FORELØBIG: prototypens friskade + erstatningsbil; værditab har ingen sats)
afgift     = ansvar × 0,429                    (stats- og miljøafgift)
total/år   = sum(valgte) + afgift ; pr. md. = total/12 (afrundet)
```

| Faktor | Værdier |
|---|---|
| Totalvægt | ≤2.000 kg: 1 · ≤3.000: 1,05 · ellers 1,1 |
| Nypris | ≤300.000: 1 · +12,5 % pr. påbegyndt 50.000 kr. derover |
| HK | ≤150: 1 · ≤250: 1,1 · ellers 1,25 |
| Drivkraft | benzin/diesel 1 · hybrid 1,1 · el 1,15 |
| Postnr | 1000–2999: 1,1 · 3000–4999: 1,05 · ellers 1 |
| Alder | 18–24: 1,4 · 25–29: 1,15 · 30–64: 1 · 65+: 1,1 |
| Elite | 0,9 |
| Selvrisiko | 1.000: 1,15 · 2.500: 1,08 · 5.000: 1 · 7.500: 0,94 · 10.000: 0,88 |
| Kørsel | ≤10.000 km: 0,95 · ≤15.000: 1 · ≤20.000: 1,1 · ≤25.000: 1,2 · over: 1,3 |

Ansvar/kasko-formlen er testet mod prototypens `calculateTariff` (2.000 tilfældige kombinationer, samme resultat). Udvidet bildækning er ny og skal prissættes.

## Opslag (Supabase Edge Functions)

Opslagene ligger i `supabase/functions/` og kører på Supabase-projektet `partners` (`qzmjktnsljivpavtdpqn`) i org'en helleforsikring. Frontenden kalder dem med den offentlige anon-nøgle fra `.env`.

### `bil-opslag` – Motorregistret
`POST { registration_number: "AB12345" }` →
```jsonc
{ "found": true, "registration_number": "AB12345", "make": "RENAULT", "model": "Captur dCi 90",
  "first_registration": "28-08-2013", "model_year": "…", "propulsion": "Diesel", "total_weight": "1729",
  "horsepower": 90, "new_price": 0, "last_inspection_date": "22-08-2025", "insurance_company": "TRYG FORSIKRING A/S", … }
```
Ikke fundet giver `{ "found": false }` med status 200. HK beregnes som kW × 1,35962 rundet op.

### `bil-vaerdi` – dagsværdi og nypris
`POST { plate, make, model, variant, first_registration, model_year, propulsion, dmr_new_price }` →
```jsonc
{ "estimated_value": 81000, "source": "tjekbil" /* | "bilbasen" | "estimat" */, "listing_url": "…",
  "samples": 1, "matched_model": true, "estimated_new_price": 400000, "new_price_source": "estimat" /* | "dmr" */ }
```
Rækkefølge for dagsværdi: tjekbil (lav ende af "Robottens vurdering") → median af Bilbasen-annoncer (model + årgang, derefter mærke + årgang) → formel (segment-nypris afskrevet 20 % år 1, derefter 12 % om året). Nypris tages fra DMR, hvis den findes. Ellers bruges et segmentestimat (luksus 1,5 mio. · premium 650.000 · budget 250.000 · øvrige 400.000).

> ⚠️ **Før drift:** Begge funktioner *skraber* sider uden aftale (motorregister.skat.dk, tjekbil.dks interne API og bilbasen.dk). Det kan gå i stykker uden varsel og kan stride mod sidernes vilkår. Til produktion bør I bruge en aftalt datakilde, fx en licenseret DMR-/værdi-API.

Deploy: `supabase functions deploy bil-opslag bil-vaerdi --project-ref qzmjktnsljivpavtdpqn`

## Rettelser i forhold til prototypen
1. **Diesel blev regnet som elbil.** `"diesel".includes("el")` gav +15 %. Nu tjekkes diesel først.
2. Dækninger og tilvalg er tilpasset KF's personbil-vilkår (se *Dækninger*).
3. Priser vises først i kurven – ikke under valg af dækninger (ønske fra Helle).
4. Branding er ændret fra LEA til Helle (logo, farver, DM Sans, tekst om Helle som forsikringsformidler).

## Kørsel lokalt
```
npm install
npm run dev     # http://localhost:8080
npm test
```
Push til `main` bygger og udgiver automatisk via `.github/workflows/deploy.yml`.
