import type { MetadataRoute } from "next";
import { getTemplates } from "@/lib/content";
import { SITE_URL } from "./site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const templates = await getTemplates();
  const routes = [
    "/",
    "/brand-kit",
    "/docs/setup",
    "/docs/update",
    ...templates.map((tpl) => `/t/${tpl.slug}`),
  ];
  return routes.map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: "monthly",
    priority: path === "/" ? 1 : 0.7,
  }));
}
