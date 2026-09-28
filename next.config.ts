import type { NextConfig } from "next";

// Лимит тела Server Action должен вмещать картинку максимального размера и остальные поля формы.
const maxUploadMb = Number(process.env.MAX_UPLOAD_MB ?? 5) || 5;

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Самодостаточная сборка для Docker (NEXT_OUTPUT=standalone задаёт Dockerfile):
  // .next/standalone содержит сервер и нужные node_modules. Локально работает обычный next start.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  // sharp и pg — нативные/серверные пакеты, их не нужно бандлить.
  serverExternalPackages: ["sharp", "pg", "rate-limiter-flexible"],
  images: {
    // Оптимизировать разрешено только загруженные посетителями картинки
    localPatterns: [{ pathname: "/uploads/**", search: "" }],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: `${Math.ceil(maxUploadMb) + 1}mb`,
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
