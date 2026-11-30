"use client";

import { useState } from "react";
import { createProduct, updateProduct } from "../../actions";
import {
  ActionForm,
  Card,
  Field,
  Select,
  StatusMessage,
  SubmitButton,
  Switch,
  Textarea,
  TextInput,
} from "@/components/admin/ui";
import { ProductCard } from "@/components/shop/product-card";
import type { CategoryRow, ProductRow } from "@/lib/catalog/types";
import { formatCOP } from "@/lib/format";
import { discountPercent, offerFromPercent } from "@/lib/pricing";
import { isoToBogotaLocal, parsePesos } from "@/lib/validation/catalog";

function pesosOrNull(text: string): number | null {
  const n = parsePesos(text);
  return n === null || Number.isNaN(n) ? null : n;
}

export function ProductForm({
  categories,
  product,
  previewImage,
}: {
  categories: CategoryRow[];
  product?: ProductRow;
  previewImage?: { url: string; alt: string } | null;
}) {
  const [name, setName] = useState(product?.name ?? "");
  const [brand, setBrand] = useState(product?.brand ?? "");
  const [price, setPrice] = useState(product ? String(product.price_cop) : "");
  const [offer, setOffer] = useState(
    product?.offer_price_cop != null ? String(product.offer_price_cop) : "",
  );
  const [stock, setStock] = useState(String(product?.stock ?? 0));

  const priceN = pesosOrNull(price);
  const offerN = pesosOrNull(offer);
  const validOffer = priceN !== null && offerN !== null && offerN > 0 && offerN < priceN;

  const pricing = {
    price: validOffer ? offerN : (priceN ?? 0),
    original: validOffer ? priceN : null,
    discountPct: validOffer ? discountPercent(priceN, offerN) : null,
  };

  function applyPercent(value: string) {
    const pct = Number(value);
    if (priceN === null) return;
    const o = offerFromPercent(priceN, pct);
    if (o !== null) setOffer(String(o));
  }

  const action = product ? updateProduct : createProduct;

  return (
    <ActionForm action={action} className="grid gap-6 xl:grid-cols-[1fr_20rem]">
      {(state) => (
        <>
          <div className="space-y-6">
            {product ? <input type="hidden" name="id" value={product.id} /> : null}

            <Card title="Información">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  label="Nombre del producto"
                  htmlFor="name"
                  error={state.fieldErrors?.name?.[0]}
                  className="sm:col-span-2"
                >
                  <TextInput
                    id="name"
                    name="name"
                    required
                    maxLength={120}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej.: Perfume Rosé 100 ml"
                  />
                </Field>
                <Field
                  label="Marca"
                  htmlFor="brand"
                  hint="Opcional"
                  error={state.fieldErrors?.brand?.[0]}
                >
                  <TextInput
                    id="brand"
                    name="brand"
                    maxLength={60}
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                  />
                </Field>
                <Field
                  label="Categoría"
                  htmlFor="categoryId"
                  error={state.fieldErrors?.categoryId?.[0]}
                >
                  <Select
                    id="categoryId"
                    name="categoryId"
                    required
                    defaultValue={product?.category_id ?? ""}
                  >
                    <option value="" disabled>
                      Elige una categoría…
                    </option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                        {c.active ? "" : " (oculta)"}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field
                  label="Descripción"
                  htmlFor="description"
                  hint="Cuéntale a tu cliente de qué se trata: aroma, talla, materiales, cuidados…"
                  error={state.fieldErrors?.description?.[0]}
                  className="sm:col-span-2"
                >
                  <Textarea
                    id="description"
                    name="description"
                    maxLength={4000}
                    defaultValue={product?.description ?? ""}
                    rows={5}
                  />
                </Field>
              </div>
            </Card>

            <Card title="Precio y stock">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  label="Precio (COP)"
                  htmlFor="price"
                  hint={
                    priceN ? `= ${formatCOP(priceN)}` : "Pesos enteros, sin decimales"
                  }
                  error={state.fieldErrors?.price?.[0]}
                >
                  <TextInput
                    id="price"
                    name="price"
                    inputMode="numeric"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="120000"
                  />
                </Field>
                <Field
                  label="Unidades en stock"
                  htmlFor="stock"
                  error={state.fieldErrors?.stock?.[0]}
                >
                  <TextInput
                    id="stock"
                    name="stock"
                    type="number"
                    min={0}
                    max={100000}
                    required
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                  />
                </Field>
              </div>
            </Card>

            <Card
              title="Oferta"
              description="Opcional. Si dejas las fechas vacías, la oferta queda activa hasta que la quites."
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  label="Descuento rápido (%)"
                  htmlFor="pct"
                  hint="Calcula el precio de oferta por ti"
                >
                  <TextInput
                    id="pct"
                    type="number"
                    min={1}
                    max={95}
                    placeholder="Ej.: 20"
                    onChange={(e) => applyPercent(e.target.value)}
                    disabled={priceN === null}
                  />
                </Field>
                <Field
                  label="Precio de oferta (COP)"
                  htmlFor="offerPrice"
                  hint={
                    validOffer
                      ? `${pricing.discountPct}% menos · ${formatCOP(offerN)}`
                      : "Debe ser menor que el precio normal"
                  }
                  error={state.fieldErrors?.offerPrice?.[0]}
                >
                  <TextInput
                    id="offerPrice"
                    name="offerPrice"
                    inputMode="numeric"
                    value={offer}
                    onChange={(e) => setOffer(e.target.value)}
                    placeholder="Vacío = sin oferta"
                  />
                </Field>
                <Field
                  label="Empieza (hora Colombia)"
                  htmlFor="offerStartsAt"
                  error={state.fieldErrors?.offerStartsAt?.[0]}
                >
                  <TextInput
                    id="offerStartsAt"
                    name="offerStartsAt"
                    type="datetime-local"
                    defaultValue={isoToBogotaLocal(product?.offer_starts_at ?? null)}
                  />
                </Field>
                <Field
                  label="Termina (hora Colombia)"
                  htmlFor="offerEndsAt"
                  error={state.fieldErrors?.offerEndsAt?.[0]}
                >
                  <TextInput
                    id="offerEndsAt"
                    name="offerEndsAt"
                    type="datetime-local"
                    defaultValue={isoToBogotaLocal(product?.offer_ends_at ?? null)}
                  />
                </Field>
              </div>
            </Card>

            <Card title="Publicación">
              <div className="space-y-4">
                <Switch
                  name="active"
                  label="Publicado en la tienda"
                  hint="Si lo apagas, queda como borrador y nadie lo ve."
                  defaultChecked={product ? product.active : true}
                />
                <Switch
                  name="featured"
                  label="Destacado"
                  hint="Aparece primero en la tienda."
                  defaultChecked={product?.featured ?? false}
                />
              </div>
            </Card>

            <div className="space-y-3">
              <StatusMessage state={state} />
              <SubmitButton pendingText="Guardando…">
                {product ? "Guardar cambios" : "Crear producto y agregar fotos →"}
              </SubmitButton>
            </div>
          </div>

          <aside className="xl:sticky xl:top-8 xl:self-start">
            <p className="mb-3 text-sm font-medium">Así se verá en la tienda</p>
            <div className="max-w-xs">
              <ProductCard
                href={null}
                product={{
                  name: name.trim() || "Nombre del producto",
                  brand: brand.trim() || null,
                  image: previewImage ?? null,
                  pricing,
                  stock: Number(stock) || 0,
                }}
              />
            </div>
          </aside>
        </>
      )}
    </ActionForm>
  );
}
