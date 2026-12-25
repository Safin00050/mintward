import type { Metadata } from "next";
import {
  JetBrains_Mono,
  Outfit,
  Plus_Jakarta_Sans,
} from "next/font/google";
import Footer from "@/components/Footer";
import GeometricLiveCanvas from "@/components/GeometricLiveCanvas";
import Navbar from "@/components/Navbar";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  weight: ["500", "600", "700", "800"],
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700"],
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  icons: { icon: "/mintward-logo.svg" },
  title: "Mintward | Multi Chain Token Security and Live DEX Liquidity Proof",
  description:
    "Inspect any EVM token across Ethereum, Base, Arbitrum, BNB Smart Chain, Polygon, and Optimism with dual source GoPlus Security and DexScreener verification ready for Primus zkTLS.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} ${jakarta.variable} ${jetbrains.variable}`}
    >
      <body className="relative min-h-screen bg-[#EFEFEF] text-neutral-950 antialiased selection:bg-[#F35613]/20 selection:text-neutral-950">
        <GeometricLiveCanvas />
        <Navbar />
        <main className="relative z-10">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
