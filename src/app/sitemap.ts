import type { MetadataRoute } from "next";

const BASE = "https://industrial-copilot.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/dashboard", "/simulator", "/assets", "/history", "/about"].map(path => ({ url: `${BASE}${path}`, changeFrequency: "monthly" }));
}
