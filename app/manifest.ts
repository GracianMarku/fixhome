import type { MetadataRoute } from "next";

// Next.js publishes and links this manifest at /manifest.webmanifest.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FixHome — Mirëmbajtje dhe riparime për shtëpi",
    short_name: "FixHome",
    description: "Kërkoni shërbime mirëmbajtjeje dhe ndiqni riparimet në shtëpinë tuaj.",
    lang: "sq",
    start_url: "/",
    scope: "/",
    display: "standalone",
    theme_color: "#115e59",
    background_color: "#ffffff",
    icons: [
      { src: "/pwa/v1/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/pwa/v1/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/pwa/v1/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
