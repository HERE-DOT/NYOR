"use client";

import { signIn } from "../actions";
import {
  ActionForm,
  Field,
  StatusMessage,
  SubmitButton,
  TextInput,
} from "@/components/admin/ui";

export function LoginForm() {
  return (
    <ActionForm action={signIn} className="space-y-5">
      {(state) => (
        <>
          <Field label="Correo" htmlFor="email" error={state.fieldErrors?.email?.[0]}>
            <TextInput
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              required
              aria-describedby={state.fieldErrors?.email ? "email-error" : undefined}
            />
          </Field>
          <Field
            label="Contraseña"
            htmlFor="password"
            error={state.fieldErrors?.password?.[0]}
          >
            <TextInput
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </Field>
          <StatusMessage state={state} />
          <SubmitButton className="w-full" pendingText="Entrando…">
            Entrar
          </SubmitButton>
        </>
      )}
    </ActionForm>
  );
}
