import { describe, expect, it } from "vitest";
import { beregnPris, drivkraftFraTekst, erElite, nyprisFaktor, skiftDaekning, type DaekningKey } from "./tarif";

const basis = {
  dagsvaerdi: 81000, nypris: 400000, hk: 90, totalvaegt: 1729, drivkraft: "diesel" as const,
  postnr: 2300, alder: 35, elite: false, selvrisiko: "d5" as const, koersel: "u15" as const,
};

describe("beregnPris", () => {
  it("kun ansvar: kasko-minimum 3.000 → ansvar 600 + afgift 257,40", () => {
    const p = beregnPris({ ...basis, valgte: new Set<DaekningKey>(["ansvar"]) });
    expect(p.linjer.find((l) => l.key === "ansvar")!.aar).toBe(600);
    expect(p.statsafgift).toBe(257.4);
    expect(p.totalAar).toBe(857);
  });
  it("ansvar loftes på 1.500 kr.", () => {
    const p = beregnPris({ ...basis, dagsvaerdi: 2_000_000, valgte: new Set<DaekningKey>(["ansvar"]) });
    expect(p.linjer.find((l) => l.key === "ansvar")!.aar).toBe(1500);
  });
  it("nypris over 300.000 giver +12,5 % pr. påbegyndt 50.000", () => {
    expect(nyprisFaktor(300000)).toBe(1);
    expect(nyprisFaktor(300001)).toBe(1.125);
    expect(nyprisFaktor(400000)).toBe(1.25);
  });
});

describe("regler", () => {
  it("diesel regnes ikke som el (rettet fejl fra prototypen)", () => {
    expect(drivkraftFraTekst("Diesel")).toBe("diesel");
    expect(drivkraftFraTekst("El")).toBe("el");
    expect(drivkraftFraTekst("Benzin/El (Plug-in hybrid)")).toBe("hybrid");
  });
  it("elite = over 4 år og 0 skader", () => {
    expect(erElite("eo4", "c0")).toBe(true);
    expect(erElite("e4", "c0")).toBe(false);
  });
  it("udvidet bildækning kræver kasko og fjernes med kasko", () => {
    let v = new Set<DaekningKey>(["ansvar"]);
    expect(skiftDaekning(v, "udvidet").besked).toBeTruthy();
    v = skiftDaekning(v, "kasko").valgte;
    v = skiftDaekning(v, "udvidet").valgte;
    expect(v.has("udvidet")).toBe(true);
    v = skiftDaekning(v, "kasko").valgte;
    expect([...v]).toEqual(["ansvar"]);
  });
  it("udvidet bildækning = 1.140 + 468 × aldersfaktor", () => {
    const p = beregnPris({ ...basis, alder: 22, valgte: new Set<DaekningKey>(["ansvar", "kasko", "udvidet"]) });
    expect(p.linjer.find((l) => l.key === "udvidet")!.aar).toBeCloseTo(1140 + 468 * 1.4, 2);
  });
  it("ansvar kan ikke fravælges", () => {
    expect(skiftDaekning(new Set<DaekningKey>(["ansvar"]), "ansvar").valgte.has("ansvar")).toBe(true);
  });
});
