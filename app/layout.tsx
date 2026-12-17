import type { Metadata, Viewport } from "next";
import { AppInstallation, ConnectionStatus } from "./pwa";
import "./globals.css";

export const metadata: Metadata = {
  title: "FixHome",
  icons: { apple: { url: "/pwa/v1/apple-touch-icon.png", sizes: "180x180" } },
  appleWebApp: { capable: true, title: "FixHome" },
  description: "Shërbime mirëmbajtjeje dhe riparimi për shtëpinë tuaj.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#115e59",
};

// Set Albanian as the document language for public and protected pages.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="sq" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <ConnectionStatus />
        <AppInstallation>{children}</AppInstallation>
      </body>
    </html>
  );
}
