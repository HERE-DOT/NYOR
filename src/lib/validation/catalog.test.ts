import { describe, expect, it } from "vitest";
import {
  bogotaLocalToISO,
  imagePathSchema,
  isoToBogotaLocal,
  parsePesos,
  productSchema,
  slugify,
} from "./catalog";

const CAT = "11111111-1111-4111-8111-111111111111";
const valid = {
  name: "Perfume Rosa",
  brand: "",
  description: "",
  categoryId: CAT,
  price: "$ 120.000",
  offerPrice: "",
  offerStartsAt: "",
  offerEndsAt: "",
  stock: "5",
  active: true,
  featured: false,
};

describe("slugify", () => {
  it("quita tildes y símbolos", () => {
    expect(slugify("Perfumería & Moda")).toBe("perfumeria-y-moda");
    expect(slugify("  Crema   Hidratante 50ml! ")).toBe("crema-hidratante-50ml");
  });
  it("texto sin letras da vacío", () => {
    expect(slugify("¡¡¡")).toBe("");
  });
});

describe("parsePesos", () => {
  it("entiende separadores de miles", () => {
    expect(parsePesos("1.250.000")).toBe(1_250_000);
    expect(parsePesos("$ 59.900")).toBe(59_900);
    expect(parsePesos("45000")).toBe(45_000);
  });
  it("vacío es null; decimales y letras son inválidos", () => {
    expect(parsePesos("  ")).toBeNull();
    expect(parsePesos("1.500,50")).toBeNaN();
    expect(parsePesos("abc")).toBeNaN();
    expect(parsePesos("-5")).toBeNaN();
  });
});

describe("fechas en hora de Colombia", () => {
  it("convierte a UTC (+5 h) y vuelve", () => {
    expect(bogotaLocalToISO("2026-11-20T08:00")).toBe("2026-11-20T13:00:00.000Z");
    expect(isoToBogotaLocal("2026-11-20T13:00:00.000Z")).toBe("2026-11-20T08:00");
  });
  it("entradas inválidas dan null/vacío", () => {
    expect(bogotaLocalToISO("20/11/2026")).toBeNull();
    expect(bogotaLocalToISO("")).toBeNull();
    expect(isoToBogotaLocal(null)).toBe("");
  });
});

describe("productSchema", () => {
  it("acepta un producto válido y normaliza", () => {
    const r = productSchema.safeParse(valid);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.price).toBe(120_000);
      expect(r.data.brand).toBeNull();
      expect(r.data.offerPrice).toBeNull();
      expect(r.data.stock).toBe(5);
    }
  });
  it("rechaza precio vacío, con decimales o cero", () => {
    expect(productSchema.safeParse({ ...valid, price: "" }).success).toBe(false);
    expect(productSchema.safeParse({ ...valid, price: "10,5" }).success).toBe(false);
    expect(productSchema.safeParse({ ...valid, price: "0" }).success).toBe(false);
  });
  it("rechaza oferta mayor o igual al precio", () => {
    expect(productSchema.safeParse({ ...valid, offerPrice: "120.000" }).success).toBe(
      false,
    );
    expect(productSchema.safeParse({ ...valid, offerPrice: "100.000" }).success).toBe(
      true,
    );
  });
  it("rechaza fechas de oferta sin precio de oferta y ventana invertida", () => {
    expect(
      productSchema.safeParse({ ...valid, offerStartsAt: "2026-11-20T08:00" }).success,
    ).toBe(false);
    expect(
      productSchema.safeParse({
        ...valid,
        offerPrice: "100.000",
        offerStartsAt: "2026-11-21T08:00",
        offerEndsAt: "2026-11-20T08:00",
      }).success,
    ).toBe(false);
  });
  it("rechaza stock negativo, decimal, y categoría que no es uuid", () => {
    expect(productSchema.safeParse({ ...valid, stock: "-1" }).success).toBe(false);
    expect(productSchema.safeParse({ ...valid, stock: "2.5" }).success).toBe(false);
    expect(productSchema.safeParse({ ...valid, categoryId: "x" }).success).toBe(false);
  });
});

describe("imagePathSchema", () => {
  const id = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const file = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
  it("solo acepta rutas del propio producto", () => {
    expect(imagePathSchema(id).safeParse(`products/${id}/${file}.webp`).success).toBe(
      true,
    );
    expect(imagePathSchema(id).safeParse(`products/otro/${file}.webp`).success).toBe(
      false,
    );
    expect(imagePathSchema(id).safeParse(`products/${id}/../x.webp`).success).toBe(false);
    expect(imagePathSchema(id).safeParse(`products/${id}/${file}.svg`).success).toBe(
      false,
    );
  });
});
