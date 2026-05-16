import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "STMA - Lunch",
  description: "Sistema de gestión de maquila de papel",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
