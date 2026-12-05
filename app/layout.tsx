import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FixHome",
  description: "Shërbime mirëmbajtjeje dhe riparimi për shtëpinë tuaj.",
};

// Set Albanian as the document language for public and protected pages.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="sq" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
