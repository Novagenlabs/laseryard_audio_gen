import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LaserYard Audio",
  description:
    "Audio memories etched in crystal. Upload audio, generate QR codes, and share moments that last forever.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"
  ),
  openGraph: {
    title: "LaserYard Audio",
    description: "Audio memories etched in crystal.",
    siteName: "LaserYard Audio",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <meta name="theme-color" content="#0a0a0f" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
      </head>
      <body className="grain-overlay min-h-screen">
        <div className="ambient-glow -top-64 -right-64" aria-hidden="true" />
        <div
          className="ambient-glow -bottom-64 -left-64"
          aria-hidden="true"
        />
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
