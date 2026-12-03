"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { deleteImage, registerImages, setMainImage } from "../../actions";
import { ConfirmSubmit, SubmitButton } from "@/components/admin/ui";
import { cn } from "@/lib/cn";
import { PRODUCT_IMAGES_BUCKET } from "@/lib/supabase/config";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { ALLOWED_IMAGE_TYPES, MAX_IMAGES_PER_PRODUCT } from "@/lib/validation/catalog";

type Img = { id: string; url: string };

const MAX_SIDE = 1600;
const MAX_RAW_BYTES = 25 * 1024 * 1024;

/** Reduce la foto a máx. 1600 px y la convierte a WebP (o JPEG si el navegador no soporta WebP). */
async function compress(file: File): Promise<{ blob: Blob; ext: "webp" | "jpg" }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const toBlob = (type: string, q: number) =>
    new Promise<Blob | null>((res) => canvas.toBlob(res, type, q));
  const webp = await toBlob("image/webp", 0.85);
  if (webp && webp.type === "image/webp") return { blob: webp, ext: "webp" };
  const jpg = await toBlob("image/jpeg", 0.88);
  if (!jpg) throw new Error("blob");
  return { blob: jpg, ext: "jpg" };
}

export function ImageManager({
  productId,
  images,
  highlight,
}: {
  productId: string;
  images: Img[];
  highlight?: boolean;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState<string[]>([]);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [dragging, setDragging] = useState(false);

  const remaining = MAX_IMAGES_PER_PRODUCT - images.length;

  async function handleFiles(list: FileList | File[]) {
    const files = Array.from(list);
    if (files.length === 0 || busy) return;
    setMessage(null);
    setNotes([]);
    if (files.length > remaining) {
      setMessage({
        ok: false,
        text: `Solo caben ${remaining} foto${remaining === 1 ? "" : "s"} más (máximo ${MAX_IMAGES_PER_PRODUCT}).`,
      });
      return;
    }
    setBusy(true);
    const supabase = createBrowserSupabase();
    const uploaded: string[] = [];
    const problems: string[] = [];

    for (const file of files) {
      if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
        problems.push(
          `«${file.name}»: usa JPG, PNG o WebP (las fotos HEIC del iPhone no sirven; en Ajustes de la cámara elige «Más compatible»).`,
        );
        continue;
      }
      if (file.size > MAX_RAW_BYTES) {
        problems.push(`«${file.name}»: pesa demasiado (máx. 25 MB).`);
        continue;
      }
      try {
        const { blob, ext } = await compress(file);
        const path = `products/${productId}/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage
          .from(PRODUCT_IMAGES_BUCKET)
          .upload(path, blob, {
            contentType: blob.type,
            cacheControl: "31536000",
            upsert: false,
          });
        if (error) throw error;
        uploaded.push(path);
      } catch {
        problems.push(
          `«${file.name}»: no se pudo subir. Revisa tu conexión y que tu sesión siga activa.`,
        );
      }
    }

    if (uploaded.length > 0) {
      const result = await registerImages(productId, uploaded);
      setMessage({ ok: result.ok, text: result.message });
    } else if (problems.length === 0) {
      setMessage({ ok: false, text: "No se seleccionó ninguna foto." });
    }
    setNotes(problems);
    setBusy(false);
    if (input.current) input.current.value = "";
    router.refresh();
  }

  return (
    <section
      aria-labelledby="fotos-titulo"
      className={cn(
        "rounded-3xl border bg-white/70 p-5 sm:p-7",
        highlight ? "border-dorado ring-dorado/40 ring-4" : "border-chocolate/15",
      )}
    >
      <h2 id="fotos-titulo" className="font-serif text-2xl">
        Fotos
      </h2>
      <p className="text-chocolate/80 mt-1 mb-5 text-sm">
        La primera foto es la principal. Se reducen y optimizan solas. Hasta{" "}
        {MAX_IMAGES_PER_PRODUCT} fotos.
      </p>

      {images.length > 0 ? (
        <ul className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {images.map((img, i) => (
            <li
              key={img.id}
              className="border-chocolate/15 overflow-hidden rounded-2xl border bg-white"
            >
              <div className="bg-marfil relative aspect-square">
                <Image
                  src={img.url}
                  alt={`Foto ${i + 1}`}
                  fill
                  sizes="200px"
                  className="object-cover"
                />
                {i === 0 ? (
                  <span className="bg-chocolate text-marfil absolute top-2 left-2 rounded-full px-2.5 py-0.5 text-xs">
                    Principal
                  </span>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2 p-2">
                {i !== 0 ? (
                  <form action={setMainImage}>
                    <input type="hidden" name="id" value={img.id} />
                    <SubmitButton
                      tone="ghost"
                      pendingText="…"
                      className="min-h-9 px-3 text-xs"
                    >
                      Hacer principal
                    </SubmitButton>
                  </form>
                ) : null}
                <form action={deleteImage}>
                  <input type="hidden" name="id" value={img.id} />
                  <ConfirmSubmit
                    message="¿Eliminar esta foto?"
                    className="min-h-9 px-3 text-xs"
                  >
                    Quitar
                  </ConfirmSubmit>
                </form>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {remaining > 0 ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void handleFiles(e.dataTransfer.files);
          }}
          className={cn(
            "rounded-3xl border-2 border-dashed p-8 text-center transition-colors",
            dragging ? "border-dorado bg-dorado/10" : "border-chocolate/30",
          )}
        >
          <p className="font-medium">
            {busy ? "Subiendo fotos…" : "Arrastra tus fotos aquí"}
          </p>
          <p className="text-chocolate/80 mt-1 text-sm">
            JPG, PNG o WebP · o elige desde tu celular/computador
          </p>
          <input
            ref={input}
            id="fotos-input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="sr-only"
            disabled={busy}
            onChange={(e) => e.target.files && void handleFiles(e.target.files)}
          />
          <label
            htmlFor="fotos-input"
            className={cn(
              "bg-rosa text-chocolate hover:bg-rosa/80 mt-4 inline-flex min-h-11 cursor-pointer items-center rounded-full px-6 text-sm font-medium has-[:focus-visible]:outline-2",
              busy && "pointer-events-none opacity-50",
            )}
          >
            Elegir fotos
          </label>
        </div>
      ) : (
        <p className="text-chocolate/80 text-sm">
          Llegaste al máximo de fotos. Quita alguna para subir otra.
        </p>
      )}

      <div aria-live="polite" className="mt-4 space-y-2">
        {message ? (
          <p
            className={cn(
              "rounded-2xl px-4 py-3 text-sm",
              message.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-900",
            )}
          >
            {message.text}
          </p>
        ) : null}
        {notes.map((n) => (
          <p key={n} className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {n}
          </p>
        ))}
      </div>
    </section>
  );
}
