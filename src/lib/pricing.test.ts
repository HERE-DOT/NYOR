import { describe, expect, it } from "vitest";
import {
  discountPercent,
  effectivePrice,
  offerFromPercent,
  offerStatus,
} from "./pricing";

const base = {
  price_cop: 100_000,
  offer_price_cop: 80_000,
  offer_starts_at: null,
  offer_ends_at: null,
};
const now = new Date("2026-11-18T12:00:00Z");

describe("offerStatus", () => {
  it("sin precio de oferta no hay oferta", () => {
    expect(offerStatus({ ...base, offer_price_cop: null }, now)).toBe("none");
  });
  it("una oferta mayor o igual al precio se ignora", () => {
    expect(offerStatus({ ...base, offer_price_cop: 100_000 }, now)).toBe("none");
  });
  it("sin fechas está activa", () => {
    expect(offerStatus(base, now)).toBe("active");
  });
  it("programada si aún no empieza", () => {
    expect(offerStatus({ ...base, offer_starts_at: "2026-11-19T00:00:00Z" }, now)).toBe(
      "scheduled",
    );
  });
  it("vencida cuando llega la fecha de fin (límite exclusivo)", () => {
    expect(offerStatus({ ...base, offer_ends_at: "2026-11-18T12:00:00Z" }, now)).toBe(
      "expired",
    );
  });
  it("activa dentro de la ventana", () => {
    expect(
      offerStatus(
        {
          ...base,
          offer_starts_at: "2026-11-01T00:00:00Z",
          offer_ends_at: "2026-12-01T00:00:00Z",
        },
        now,
      ),
    ).toBe("active");
  });
});

describe("effectivePrice", () => {
  it("con oferta activa cobra la oferta y muestra el precio original", () => {
    expect(effectivePrice(base, now)).toEqual({
      price: 80_000,
      original: 100_000,
      discountPct: 20,
    });
  });
  it("con oferta vencida cobra el precio normal", () => {
    const vencida = { ...base, offer_ends_at: "2026-11-01T00:00:00Z" };
    expect(effectivePrice(vencida, now)).toEqual({
      price: 100_000,
      original: null,
      discountPct: null,
    });
  });
});

describe("discountPercent", () => {
  it("redondea y acota", () => {
    expect(discountPercent(30_000, 20_000)).toBe(33);
    expect(discountPercent(100_000, 99_999)).toBe(1);
    expect(discountPercent(100_000, 100_000)).toBe(0);
  });
});

describe("offerFromPercent", () => {
  it("calcula el precio y lo baja al múltiplo de $100", () => {
    expect(offerFromPercent(100_000, 20)).toBe(80_000);
    expect(offerFromPercent(59_900, 15)).toBe(50_900);
  });
  it("rechaza porcentajes inválidos o precios no enteros", () => {
    expect(offerFromPercent(100_000, 0)).toBeNull();
    expect(offerFromPercent(100_000, 96)).toBeNull();
    expect(offerFromPercent(100.5, 10)).toBeNull();
    expect(offerFromPercent(0, 10)).toBeNull();
  });
  it("el resultado siempre es menor que el precio", () => {
    for (const price of [150, 1_000, 12_345, 999_999]) {
      for (const pct of [1, 5, 50, 95]) {
        const o = offerFromPercent(price, pct);
        if (o !== null) expect(o).toBeLessThan(price);
      }
    }
  });
});
