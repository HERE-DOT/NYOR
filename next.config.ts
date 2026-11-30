import type { NextConfig } from "next";

/**
 * Cabeceras de seguridad básicas (Fase 1).
 * TODO: añadir Content-Security-Policy (dominios de Supabase: API y Storage) antes del lanzamiento.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
];

// Fotos de productos: solo desde el Storage público del proyecto Supabase de NYOR.
const supabaseUrl = (() => {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL
      ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL)
      : null;
  } catch {
    return null;
  }
})();

const nextConfig: NextConfig = {
  images: {
    remotePatterns: supabaseUrl
      ? [
          {
            protocol: supabaseUrl.protocol === "http:" ? "http" : "https",
            hostname: supabaseUrl.hostname,
            port: supabaseUrl.port,
            pathname: "/storage/v1/object/public/product-images/**",
          },
        ]
      : [],
    // Solo para pruebas locales contra un Supabase en localhost; en producción NO se define.
    dangerouslyAllowLocalIP: process.env.ALLOW_LOCAL_IMAGE_IP === "true",
    formats: ["image/avif", "image/webp"],
  },
  // Generado por create-next-app para esta versión de Next: modelo "Cache Components".
  // Los datos son dinámicos por defecto y solo se cachea lo que se marque con `use cache`.
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
