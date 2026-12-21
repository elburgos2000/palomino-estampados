import type { Metadata, Viewport } from "next";
import { Geist_Mono, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#09090b",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://palominostudio.co"),
  title: {
    default:
      "Palomino Studio | Estampados DTF, Sublimación HD y Estudio 2D en Bogotá",
    template: "%s | Palomino Studio Bogotá",
  },
  description:
    "Personaliza camisetas oversize, busos hoodie, mugs 11 oz, gorras trucker y termos en nuestro Estudio 2D con IA. Preprensa real a 300 DPI y envíos en Bogotá y toda Colombia.",
  keywords: [
    "estampados bogota",
    "sublimacion bogota",
    "camisetas personalizadas oversize",
    "busos personalizados colombia",
    "mugs personalizados 11 oz",
    "estampado dtf alta definicion",
    "gorras sublimadas",
    "estudio de diseño 2d",
    "palomino estampados",
  ],
  authors: [{ name: "Camilo Burgos Dev & BI / Palomino" }],
  openGraph: {
    type: "website",
    locale: "es_CO",
    siteName: "Palomino Studio",
    title:
      "Palomino Studio | Estampados DTF & Sublimación 2D-First en Bogotá",
    description:
      "Diseña en vivo sobre camisetas, busos, mugs, gorras y termos con plantillas de Anime, JDM, Momazos, Familia, Día del Padre y estudio IA.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Palomino Studio | Estampados & Sublimación HD",
    description:
      "Estudio 2D interactivo con separación de preprensa 300 DPI y envíos desde Bogotá.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  name: "Palomino Studio — Estampados & Sublimación HD",
  description:
    "Plataforma de estampados DTF y sublimación 2D-First en Bogotá, Colombia: camisetas oversize, busos hoodie, mugs 11 oz, gorras trucker y termos.",
  address: {
    "@type": "PostalAddress",
    addressLocality: "Bogotá",
    addressRegion: "Cundinamarca",
    addressCountry: "CO",
  },
  priceRange: "$$",
  currenciesAccepted: "COP",
  paymentAccepted: "Wompi, PSE, Nequi, Tarjeta de Crédito, Transferencia",
  areaServed: "Colombia",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es-CO"
      className={`${jakarta.variable} ${spaceGrotesk.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FAFAFA] text-[#09090B]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <CartProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <CartDrawer />
        </CartProvider>
      </body>
    </html>
  );
}
