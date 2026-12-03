/** Resultado estándar de las acciones del panel (se muestra al usuario tal cual). */
export type ActionState = {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string[] | undefined>;
  /** Distingue dos éxitos con el mismo texto (para reiniciar formularios). */
  nonce?: number;
};

export const idle: ActionState = { ok: false, message: "" };
