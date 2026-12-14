import type { Metadata } from "next";
import "../globals.css";

// Layout raíz del panel (la web pública tiene el suyo en [lang]/layout.tsx).
export const metadata: Metadata = {
  title: "Panel · Aspasia Olive",
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
