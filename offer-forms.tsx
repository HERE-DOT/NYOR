"use client";

import { applyCategoryOffer, saveOffer } from "../../actions";
import {
  ActionForm,
  Field,
  Select,
  StatusMessage,
  SubmitButton,
  TextInput,
} from "@/components/admin/ui";
import type { ActionState } from "../../actions-shared";
import type { CategoryRow } from "@/lib/catalog/types";
import { isoToBogotaLocal } from "@/lib/validation/catalog";

type OfferDefaults = {
  mode?: "price" | "percent";
  value?: string;
  start?: string | null;
  end?: string | null;
};

function DateFields({ uid, defaults }: { uid: string; defaults?: OfferDefaults }) {
  return (
    <>
      <Field label="Empieza" htmlFor={`start-${uid}`} hint="Vacío = ya">
        <TextInput
          id={`start-${uid}`}
          name="start"
          type="datetime-local"
          defaultValue={isoToBogotaLocal(defaults?.start ?? null)}
        />
      </Field>
      <Field label="Termina" htmlFor={`end-${uid}`} hint="Vacío = sin fin">
        <TextInput
          id={`end-${uid}`}
          name="end"
          type="datetime-local"
          defaultValue={isoToBogotaLocal(defaults?.end ?? null)}
        />
      </Field>
    </>
  );
}

function ValueFields({ uid, defaults }: { uid: string; defaults?: OfferDefaults }) {
  return (
    <>
      <Field label="Tipo" htmlFor={`mode-${uid}`}>
        <Select id={`mode-${uid}`} name="mode" defaultValue={defaults?.mode ?? "percent"}>
          <option value="percent">% de descuento</option>
          <option value="price">Precio final (COP)</option>
        </Select>
      </Field>
      <Field label="Valor" htmlFor={`value-${uid}`} hint="Ej.: 20 (%) o 59900 ($)">
        <TextInput
          id={`value-${uid}`}
          name="value"
          required
          inputMode="numeric"
          defaultValue={defaults?.value ?? ""}
        />
      </Field>
    </>
  );
}

/** Editar la oferta de un producto que ya la tiene. */
export function EditOfferForm({
  productId,
  defaults,
}: {
  productId: string;
  defaults: OfferDefaults;
}) {
  return (
    <ActionForm
      action={saveOffer}
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[10rem_9rem_1fr_1fr_auto] lg:items-end"
    >
      {(state) => (
        <>
          <input type="hidden" name="id" value={productId} />
          <ValueFields uid={productId} defaults={defaults} />
          <DateFields uid={productId} defaults={defaults} />
          <SubmitButton tone="ghost">Guardar</SubmitButton>
          <div className="sm:col-span-2 lg:col-span-5">
            <StatusMessage state={state as ActionState} />
          </div>
        </>
      )}
    </ActionForm>
  );
}

/** Crear una oferta nueva eligiendo un producto. */
export function NewOfferForm({ products }: { products: { id: string; name: string }[] }) {
  return (
    <ActionForm action={saveOffer} resetOnSuccess className="grid gap-4 sm:grid-cols-2">
      {(state) => (
        <>
          <Field label="Producto" htmlFor="new-offer-product" className="sm:col-span-2">
            <Select id="new-offer-product" name="id" required defaultValue="">
              <option value="" disabled>
                Elige un producto…
              </option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
          <ValueFields uid="new" />
          <DateFields uid="new" />
          <div className="sm:col-span-2">
            <StatusMessage state={state} />
          </div>
          <div className="sm:col-span-2">
            <SubmitButton pendingText="Creando…">Crear oferta</SubmitButton>
          </div>
        </>
      )}
    </ActionForm>
  );
}

/** Aplicar un % a toda una categoría. */
export function CategoryOfferForm({ categories }: { categories: CategoryRow[] }) {
  return (
    <ActionForm
      action={applyCategoryOffer}
      resetOnSuccess
      className="grid gap-4 sm:grid-cols-2"
    >
      {(state) => (
        <>
          <Field label="Categoría" htmlFor="cat-offer-cat">
            <Select id="cat-offer-cat" name="categoryId" required defaultValue="">
              <option value="" disabled>
                Elige una categoría…
              </option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Descuento (%)" htmlFor="cat-offer-pct">
            <TextInput
              id="cat-offer-pct"
              name="percent"
              type="number"
              min={1}
              max={95}
              required
              placeholder="Ej.: 15"
            />
          </Field>
          <DateFields uid="cat" />
          <div className="sm:col-span-2">
            <StatusMessage state={state} />
          </div>
          <div className="sm:col-span-2">
            <SubmitButton pendingText="Aplicando…">
              Aplicar a toda la categoría
            </SubmitButton>
          </div>
        </>
      )}
    </ActionForm>
  );
}
