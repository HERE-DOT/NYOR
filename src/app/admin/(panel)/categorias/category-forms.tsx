"use client";

import { createCategory, deleteCategory, updateCategory } from "../../actions";
import {
  ActionForm,
  ConfirmSubmit,
  Field,
  StatusMessage,
  SubmitButton,
  Switch,
  TextInput,
} from "@/components/admin/ui";
import type { CategoryRow } from "@/lib/catalog/types";

export function NewCategoryForm() {
  return (
    <ActionForm
      action={createCategory}
      resetOnSuccess
      className="grid gap-4 sm:grid-cols-[1fr_8rem_auto] sm:items-end"
    >
      {(state) => (
        <>
          <Field
            label="Nombre de la categoría"
            htmlFor="new-name"
            error={state.fieldErrors?.name?.[0]}
          >
            <TextInput
              id="new-name"
              name="name"
              required
              maxLength={60}
              placeholder="Ej.: Perfumería"
            />
          </Field>
          <Field label="Orden" htmlFor="new-order" hint="Menor = primero">
            <TextInput
              id="new-order"
              name="sortOrder"
              type="number"
              min={0}
              max={9999}
              defaultValue={100}
            />
          </Field>
          <input type="hidden" name="active" value="on" />
          <SubmitButton pendingText="Creando…">Crear</SubmitButton>
          <div className="sm:col-span-3">
            <StatusMessage state={state} />
          </div>
        </>
      )}
    </ActionForm>
  );
}

export function CategoryRowForm({
  category,
  productCount,
}: {
  category: CategoryRow;
  productCount: number;
}) {
  return (
    <li className="border-chocolate/15 rounded-3xl border bg-white/70 p-4 sm:p-5">
      <ActionForm
        action={updateCategory}
        className="grid gap-4 sm:grid-cols-[1fr_7rem_auto_auto] sm:items-end"
      >
        {(state) => (
          <>
            <input type="hidden" name="id" value={category.id} />
            <Field
              label="Nombre"
              htmlFor={`name-${category.id}`}
              error={state.fieldErrors?.name?.[0]}
            >
              <TextInput
                id={`name-${category.id}`}
                name="name"
                defaultValue={category.name}
                required
                maxLength={60}
              />
            </Field>
            <Field label="Orden" htmlFor={`order-${category.id}`}>
              <TextInput
                id={`order-${category.id}`}
                name="sortOrder"
                type="number"
                min={0}
                max={9999}
                defaultValue={category.sort_order}
              />
            </Field>
            <div className="pb-2.5">
              <Switch name="active" label="Visible" defaultChecked={category.active} />
            </div>
            <SubmitButton tone="ghost">Guardar</SubmitButton>
            <div className="sm:col-span-4">
              <StatusMessage state={state} />
            </div>
          </>
        )}
      </ActionForm>
      <div className="border-chocolate/10 mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-3">
        <p className="text-chocolate/80 text-sm">
          {productCount === 0
            ? "Sin productos"
            : `${productCount} producto${productCount === 1 ? "" : "s"}`}
          {" · "}
          <span className="text-chocolate/80">
            enlace: /tienda?categoria={category.slug}
          </span>
        </p>
        <ActionForm action={deleteCategory}>
          {(state) => (
            <div className="flex flex-wrap items-center gap-3">
              <input type="hidden" name="id" value={category.id} />
              <ConfirmSubmit
                message={`¿Eliminar la categoría «${category.name}»? No se puede deshacer.`}
              >
                Eliminar
              </ConfirmSubmit>
              <StatusMessage state={state} />
            </div>
          )}
        </ActionForm>
      </div>
    </li>
  );
}
