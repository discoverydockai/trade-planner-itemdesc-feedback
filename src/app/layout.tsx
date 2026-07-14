import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Providers } from "./providers";

const fedexSans = localFont({
  src: [
    { path: "../fonts/FedExSans_Lt.ttf", weight: "300", style: "normal" },
    { path: "../fonts/FedExSans_Rg.ttf", weight: "400", style: "normal" },
    { path: "../fonts/FedExSans_Md.ttf", weight: "500", style: "normal" },
    { path: "../fonts/FedExSans_Bd.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-fedex-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FedEx Clearance Playground",
  description: "Know before you ship — duties, tariffs, and landed costs",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={fedexSans.variable}>
      <body className="font-sans antialiased bg-white text-text-primary">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
