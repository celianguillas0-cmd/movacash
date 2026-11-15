import type { MetadataRoute } from "next";
import { APP_URL } from "@/lib/config";
import { LOCALES } from "@/lib/i18n/locales";
import { FR_ONLY_PATHS, guideAlternates, langUrl, PAGES_MAJ } from "@/lib/seo";
import { GUIDES } from "@/lib/guides";
import { guideLocales } from "@/lib/guides-tr";
import { CATEGORIES } from "@/data/ideas-catalog.mjs";

// Pages publiques seulement : l'espace connecté et l'API ne sont pas référencés.
// Chaque page traduite est déclarée dans ses 22 langues, avec les liens hreflang entre elles.
// Inscription et connexion n'y sont plus (formulaires, non référencés). Les dates sont celles des vrais changements de contenu.
const PAGES: [string, number][] = [
  ["/", 1],
  ["/quiz", 0.9],
  ["/tarifs", 0.8],
  ["/c-est-quoi", 0.5],
];

export default function sitemap(): MetadataRoute.Sitemap {
  const maj = new Date(PAGES_MAJ);
  const traduites = PAGES.flatMap(([path, priority]) => {
    const languages = Object.fromEntries(LOCALES.map((l) => [l.code, langUrl(path, l.code)]));
    return LOCALES.map((l) => ({ url: langUrl(path, l.code), lastModified: maj, changeFrequency: "weekly" as const, priority, alternates: { languages } }));
  });
  const legales = FR_ONLY_PATHS.map((path) => ({ url: `${APP_URL}${path}`, lastModified: maj, changeFrequency: "yearly" as const, priority: 0.1 }));
  const guides = ["/guides", ...GUIDES.map((g) => `/guides/${g.slug}`)].flatMap((path) => {
    const { languages } = guideAlternates(path, "fr");
    const modif = GUIDES.find((g) => path.endsWith(g.slug))?.date;
    const { "x-default": _defaut, ...langues } = languages;
    return guideLocales(path.startsWith("/guides/") ? path.slice(8) : undefined).map((l) => ({ url: languages[l], lastModified: new Date(modif ?? GUIDES.reduce((d, g) => (g.date > d ? g.date : d), "")), changeFrequency: "monthly" as const, priority: 0.7, alternates: { languages: langues } }));
  });
  // Idées par thème : en français seulement
  const idees = ["/idees", ...CATEGORIES.map((c: { slug: string }) => `/idees/${c.slug}`)].map((path) => ({ url: langUrl(path, "fr"), lastModified: maj, changeFrequency: "weekly" as const, priority: path === "/idees" ? 0.8 : 0.6 }));
  return [...traduites, ...guides, ...idees, ...legales];
}
