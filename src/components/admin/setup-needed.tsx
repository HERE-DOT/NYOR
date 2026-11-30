import { Card } from "./ui";

/** Se muestra cuando todavía no se han configurado las variables de Supabase. */
export function SetupNeeded() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-16">
      <Card title="Falta conectar la base de datos">
        <p>
          El panel está listo, pero aún no tiene conexión con Supabase. Sigue la guía{" "}
          <strong>docs/GUIA_SUPABASE.md</strong> (incluida en el proyecto) y agrega estas
          dos variables en Vercel (Settings → Environment Variables) y en tu{" "}
          <code>.env.local</code>:
        </p>
        <ul className="mt-4 list-disc space-y-1 pl-6">
          <li>
            <code>NEXT_PUBLIC_SUPABASE_URL</code>
          </li>
          <li>
            <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>
          </li>
        </ul>
        <p className="mt-4 text-sm">
          Después vuelve a desplegar el proyecto. Nunca pegues llaves secretas en el chat.
        </p>
      </Card>
    </div>
  );
}
