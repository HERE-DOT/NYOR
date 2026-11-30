/**
 * Lógica de precios y ofertas. Pesos colombianos ENTEROS. Sin dependencias: se prueba aislada.
 * Una oferta aplica solo dentro de su ventana de fechas (inicio/fin opcionales).
 */
export type OfferFields = {
  price_cop: number;
  offer_price_cop: number | null;
  offer_starts_at: string | null;
  offer_ends_at: string | null;
};

export type OfferStatus = "none" | "scheduled" | "active" | "expired";

export function offerStatus(p: OfferFields, now: Date): OfferStatus {
  if (p.offer_price_cop === null || p.offer_price_cop >= p.price_cop) return "none";
  const t = now.getTime();
  if (p.offer_starts_at && t < new Date(p.offer_starts_at).getTime()) return "scheduled";
  if (p.offer_ends_at && t >= new Date(p.offer_ends_at).getTime()) return "expired";
  return "active";
}

/** Porcentaje de descuento redondeado (1–99). */
export function discountPercent(price: number, offer: number): number {
  if (price <= 0 || offer >= price) return 0;
  return Math.min(99, Math.max(1, Math.round(((price - offer) / price) * 100)));
}

export type EffectivePrice = {
  /** Lo que paga el cliente hoy. */
  price: number;
  /** Precio normal tachado; solo si hay oferta vigente. */
  original: number | null;
  discountPct: number | null;
};

export function effectivePrice(p: OfferFields, now: Date): EffectivePrice {
  if (offerStatus(p, now) === "active" && p.offer_price_cop !== null) {
    return {
      price: p.offer_price_cop,
      original: p.price_cop,
      discountPct: discountPercent(p.price_cop, p.offer_price_cop),
    };
  }
  return { price: p.price_cop, original: null, discountPct: null };
}

/** Precio de oferta a partir de un % de descuento. Redondea al múltiplo de $100 más cercano hacia abajo. */
export function offerFromPercent(price: number, percent: number): number | null {
  if (!Number.isInteger(price) || price <= 0) return null;
  if (!Number.isFinite(percent) || percent < 1 || percent > 95) return null;
  const raw = price * (1 - percent / 100);
  const rounded = Math.floor(raw / 100) * 100;
  const offer = rounded >= 100 ? rounded : Math.floor(raw);
  return offer >= 1 && offer < price ? offer : null;
}
