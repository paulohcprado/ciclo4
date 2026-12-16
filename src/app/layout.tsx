import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ciclo4 — Ciclos PDSA/PDCA de 4 Semanas para PMEs",
  description:
    "Plataforma simples e visual para PMEs descobrirem problemas, priorizarem com números primos e rodarem MVPs em 1 mês.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen bg-[#F4F5F7] font-sans text-zinc-950 antialiased selection:bg-zinc-900 selection:text-white">
        {children}
      </body>
    </html>
  );
}
