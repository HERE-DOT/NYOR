"use client";

import {
  createContext,
  startTransition,
  useActionState,
  useContext,
  type ComponentProps,
  type ReactNode,
} from "react";
import { useFormStatus } from "react-dom";
import { idle, type ActionState } from "@/app/admin/actions-shared";
import { cn } from "@/lib/cn";
import { adminButton, type AdminTone } from "./styles";

/* ───────── Botones ───────── */

type Tone = AdminTone;

/** Estado "enviando" de un ActionForm (useFormStatus no lo ve porque el envío es programático). */
const PendingContext = createContext(false);

function useIsPending() {
  const status = useFormStatus();
  const manual = useContext(PendingContext);
  return status.pending || manual;
}

export function SubmitButton({
  children,
  tone = "primary",
  className,
  pendingText = "Guardando…",
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
  pendingText?: string;
}) {
  const pending = useIsPending();
  return (
    <button type="submit" disabled={pending} className={adminButton(tone, className)}>
      {pending ? pendingText : children}
    </button>
  );
}

/** Botón que pide confirmación antes de enviar (borrados). */
export function ConfirmSubmit({
  children,
  message,
  className,
}: {
  children: ReactNode;
  message: string;
  className?: string;
}) {
  const pending = useIsPending();
  return (
    <button
      type="submit"
      disabled={pending}
      className={adminButton("danger", className)}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}

/* ───────── Formularios con mensaje de resultado ───────── */

export function StatusMessage({ state }: { state: ActionState }) {
  if (!state.message) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={cn(
        "rounded-2xl px-4 py-3 text-sm",
        state.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-900",
      )}
    >
      {state.message}
    </p>
  );
}

/**
 * <form> conectado a una acción del servidor. Muestra el resultado y los errores por campo.
 * El envío es programático para que React NO vacíe los campos cuando hay un error de validación.
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  children: (state: ActionState) => ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, idle);
  return (
    <PendingContext.Provider value={pending}>
      <form
        className={className}
        // Tras un guardado exitoso en formularios de "crear", se remonta para quedar en blanco.
        key={
          resetOnSuccess && state.ok ? `ok-${state.message}-${state.nonce ?? ""}` : "form"
        }
        onSubmit={(e) => {
          e.preventDefault();
          const submitter = (e.nativeEvent as SubmitEvent).submitter;
          const data = new FormData(e.currentTarget, submitter);
          startTransition(() => formAction(data));
        }}
      >
        {children(state)}
      </form>
    </PendingContext.Provider>
  );
}

/* ───────── Campos ───────── */

export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string;
  htmlFor: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && !error ? <p className="text-chocolate/80 mt-1.5 text-xs">{hint}</p> : null}
      {error ? (
        <p id={`${htmlFor}-error`} className="mt-1.5 text-xs font-medium text-red-800">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export const inputClass =
  "w-full rounded-2xl border border-chocolate/30 bg-white px-4 py-2.5 text-base text-chocolate placeholder:text-chocolate/75 focus-visible:border-chocolate";

export function TextInput(props: ComponentProps<"input">) {
  return <input {...props} className={cn(inputClass, props.className)} />;
}

export function Select(props: ComponentProps<"select">) {
  return <select {...props} className={cn(inputClass, "pr-8", props.className)} />;
}

export function Textarea(props: ComponentProps<"textarea">) {
  return <textarea {...props} className={cn(inputClass, "min-h-28", props.className)} />;
}

export function Switch({
  name,
  label,
  hint,
  defaultChecked,
}: {
  name: string;
  label: string;
  hint?: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className="bg-chocolate/25 peer-checked:bg-chocolate peer-focus-visible:outline-chocolate relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5"
      />
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {hint ? <span className="text-chocolate/80 block text-xs">{hint}</span> : null}
      </span>
    </label>
  );
}

/* ───────── Piezas visuales ───────── */

export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "ok" | "warn" | "rosa" | "off";
  children: ReactNode;
}) {
  const t = {
    neutral: "bg-chocolate/10 text-chocolate",
    ok: "bg-emerald-100 text-emerald-900",
    warn: "bg-amber-100 text-amber-900",
    rosa: "bg-rosa/40 text-chocolate",
    off: "bg-stone-200 text-stone-700",
  }[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        t,
      )}
    >
      {children}
    </span>
  );
}

export function Card({
  title,
  description,
  children,
  className,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "border-chocolate/15 rounded-3xl border bg-white/70 p-5 sm:p-7",
        className,
      )}
    >
      {title ? <h2 className="font-serif text-2xl">{title}</h2> : null}
      {description ? (
        <p className="text-chocolate/80 mt-1 mb-5 text-sm">{description}</p>
      ) : null}
      {title && !description ? <div className="mb-5" /> : null}
      {children}
    </section>
  );
}
