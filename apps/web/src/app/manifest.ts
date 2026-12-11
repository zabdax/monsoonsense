import type { MetadataRoute } from "next";

export const dynamic = "force-static"; // static export: written once at build time

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "MonsoonSense: monsoon onset and planting decisions",
    short_name: "MonsoonSense",
    description:
      "When is it safe to plant rainfed Aman rice? Onset probabilities, false onsets and planting decisions for Bangladesh. Research software.",
    lang: "en",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#f7f7f5",
    theme_color: "#4b5a63", // same as the viewport theme: the app pages' sky
    categories: ["education", "weather", "science"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      { name: "Observatory", url: "/app/observatory/" },
      { name: "Onset forecast", url: "/app/forecast/" },
      { name: "Decision lab", url: "/app/decision/" },
    ],
  };
}
