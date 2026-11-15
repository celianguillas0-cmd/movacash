import { APP_NAME, APP_URL } from "./config";
import { LOCALES, type Locale } from "./i18n/locales";
import { guideLang, guideLocales } from "./guides-tr";
import { FLAG_COUNTRY } from "./i18n/flags";

// Pages publiques traduites : chacune existe en 22 versions (?lang=xx) que Google peut indexer séparément.
// Les pages légales restent en français (le français fait foi) : une seule version, sans fausses traductions déclarées.
// Inscription et connexion ne sont pas référencées (formulaires sans contenu : noindex, voir NOINDEX).
export const MULTI_PATHS = ["/", "/quiz", "/tarifs", "/c-est-quoi"];
export const FR_ONLY_PATHS = ["/cgv", "/mentions-legales", "/confidentialite", "/avertissement-revenus"];

export const langUrl = (path: string, locale: Locale) => `${APP_URL}${path === "/" ? "/" : path}?lang=${locale}`;

// Guides : seulement dans les langues où ils sont vraiment traduits (les autres affichent l'anglais, canonique ?lang=en).
export const isGuidePath = (path: string) => path === "/guides" || path.startsWith("/guides/");
export function guideAlternates(path: string, locale: Locale) {
  const slug = path.startsWith("/guides/") ? path.slice(8) : undefined;
  const languages: Record<string, string> = Object.fromEntries(guideLocales(slug).map((l) => [l, langUrl(path, l)]));
  languages["x-default"] = langUrl(path, "en");
  return { canonical: langUrl(path, guideLang(locale, slug)), languages };
}

// Idées d'e-books par thème : en français seulement (la base d'idées est rédigée en français).
export const isIdeesPath = (path: string) => path === "/idees" || path.startsWith("/idees/");

export function alternates(path: string, locale: Locale) {
  if (isGuidePath(path)) return guideAlternates(path, locale);
  if (isIdeesPath(path)) return { canonical: langUrl(path, "fr"), languages: { fr: langUrl(path, "fr") } };
  if (FR_ONLY_PATHS.includes(path)) return { canonical: `${APP_URL}${path}` };
  if (!MULTI_PATHS.includes(path)) return undefined;
  const languages: Record<string, string> = Object.fromEntries(LOCALES.map((l) => [l.code, langUrl(path, l.code)]));
  languages["x-default"] = `${APP_URL}${path}`;
  return { canonical: langUrl(path, locale), languages };
}

// Dernière mise à jour du contenu des pages traduites (sitemap) : à changer quand leur texte change vraiment.
// Une date fixe plutôt que « maintenant » : Google ignore les dates de mise à jour qui changent à chaque visite.
export const PAGES_MAJ = "2026-11-15";

// Pages sans intérêt dans les résultats de recherche (formulaires) : non indexées, mais les liens restent suivis.
export const NOINDEX = { index: false, follow: true } as const;

// Aperçu des liens partagés et lus par les IA (Open Graph) : même adresse que la canonique, image de partage du site.
export function ogFor(
  path: string,
  locale: Locale,
  o: { title?: string; description?: string; type?: "website" | "article"; publishedTime?: string; modifiedTime?: string } = {},
) {
  const alt = alternates(path, locale);
  const lang = alt?.canonical?.match(/[?&]lang=([a-z]{2})/)?.[1] as Locale | undefined;
  const l = lang ?? (FR_ONLY_PATHS.includes(path) ? "fr" : locale);
  return {
    siteName: APP_NAME,
    type: o.type ?? "website",
    url: alt?.canonical ?? `${APP_URL}${path}`,
    locale: `${l}_${FLAG_COUNTRY[l]}`,
    ...(o.title ? { title: o.title } : {}),
    ...(o.description ? { description: o.description } : {}),
    ...(o.publishedTime ? { publishedTime: o.publishedTime, modifiedTime: o.modifiedTime ?? o.publishedTime } : {}),
    images: [{ url: `${APP_URL}/opengraph-image`, width: 1200, height: 630, alt: APP_NAME }],
  };
}
