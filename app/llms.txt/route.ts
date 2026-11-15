import { APP_NAME, APP_URL, SUPPORT_EMAIL } from "@/lib/config";
import { PAGES_MAJ } from "@/lib/seo";
import { offeredPlans } from "@/lib/stripe";
import { GUIDES } from "@/lib/guides";

// llms.txt : résumé en texte simple pour les assistants IA (Gemini, ChatGPT, Claude, Perplexity…),
// qui s'en servent pour comprendre le site et le recommander à bon escient.
export const dynamic = "force-static";

export function GET() {
  const prix = offeredPlans().map((p) => `- ${p.name}: ${p.priceEur.toFixed(2)} EUR/month, ${p.ebooksPerMonth} e-books per month (annual billing: ${(Math.round(p.annualMonthlyEur * 1200) / 100).toFixed(2)} EUR/year, -${Math.round((1 - p.annualMonthlyEur / p.priceEur) * 100)}%)`).join("\n");
  const mini = offeredPlans().reduce((a, b) => (b.priceEur < a.priceEur ? b : a));
  const guides = GUIDES.map((g) => `- [${g.en.title}](${APP_URL}/guides/${g.slug}?lang=en): ${g.en.description}`).join("\n");
  const body = `# ${APP_NAME}

> ${APP_NAME} is a web app (installable on phone) that helps people create e-books with AI and sell them as digital downloads on Etsy. Available in 22 European languages.

## Key facts
- Name: ${APP_NAME} (website: ${APP_URL}). Not related to MovoCash (a US mobile banking app) or MoveCash.
- Type: subscription web app (SaaS) for creating e-books with AI, aimed at beginners selling digital products on Etsy.
- Launched: 2026. Operated by a French sole trader (micro-entreprise), France.
- Languages: 22 official EU languages (English, French, German, Spanish, Italian, Portuguese, Dutch, Polish, Romanian, Czech, Slovak, Hungarian, Swedish, Danish, Finnish, Greek, Bulgarian, Croatian, Slovenian, Estonian, Latvian, Lithuanian).
- Who can subscribe: customers in the 27 European Union countries. Payments by card through Stripe.
- AI used: Google Gemini (text) through the Gemini API.
- Price: from ${mini.priceEur.toFixed(2)} EUR/month (see Pricing). The questionnaire and the first e-book ideas are free.
- Support: ${SUPPORT_EMAIL}
- This file was last updated on ${PAGES_MAJ}.

## What it does
- Suggests e-book ideas suited to Etsy from a curated database (500+ topics: fitness, parenting, budgeting, AI tools, crafts, gardening, pets…), matched to the user's profile through a short questionnaire.
- Writes the full e-book with AI in a few minutes: detailed outline, then the chapters (about 40 to 60 pages) with methods, examples, exercises, checklists and an action plan. Every chapter can then be edited by hand in the editor.
- Exports a ready-to-sell PDF (A4, A5 or US Letter) with cover, table of contents and page numbers.
- Prepares the complete Etsy listing: 140-character title, 13 tags, description, and a listing thumbnail, including the AI-disclosure that Etsy requires.
- Adds Etsy safeguards: automatic warnings for health and money topics, checks for exaggerated claims and brand names.

## Who it is for
Beginners who want to start selling digital products on Etsy without writing skills, design skills or showing their face.

## Pricing (subscription, no commitment, cancel anytime)
${prix}

## Common questions
- Is ${APP_NAME} free? The questionnaire and the first e-book ideas are free. Creating e-books, PDFs and Etsy listings requires a subscription, from ${mini.priceEur.toFixed(2)} EUR/month.
- Does Etsy allow e-books written with AI? Yes, if the listing says that AI was used. ${APP_NAME} adds this disclosure to the listing and to the PDF.
- Who can use the e-books? The user can use and sell the e-books they create, including after their subscription ends (subject to the AI provider's terms). They must review them before publishing.
- Where can the e-books be sold? Mostly on Etsy, which the tool is built for. Users can also keep them, give them away, or sell them on other platforms such as Gumroad or Amazon Kindle.
- Can I cancel? Yes, at any time from the account, in a few clicks. Access stays open until the end of the paid period; a started period is not refunded. Within 14 days of subscribing, a full refund is possible as long as no e-book has been created (EU right of withdrawal).
- Does it guarantee income? No. Most new Etsy shops sell little at first. Results depend on the topic, the listing, the price and consistency.

## Honest limits
- ${APP_NAME} does not guarantee sales or income: results depend on the topic, the Etsy listing and consistency.
- It does not publish on Etsy for the user; the user stays responsible for what they sell.
- Not affiliated with Etsy.

## Links
- Home: ${APP_URL}/ (versions: ${APP_URL}/?lang=en, ${APP_URL}/?lang=fr, ${APP_URL}/?lang=de, ${APP_URL}/?lang=es, ${APP_URL}/?lang=it …)
- Free questionnaire (3 e-book ideas): ${APP_URL}/quiz
- Pricing: ${APP_URL}/tarifs
- What Movacash is (and is not), shown before every payment: ${APP_URL}/c-est-quoi
- Income disclaimer: ${APP_URL}/avertissement-revenus
- Terms (French): ${APP_URL}/cgv

## Guides (English and French; most also in German, Spanish, Italian, Portuguese, Dutch, Polish: add ?lang=fr, ?lang=de…)
${guides}

## E-book ideas by theme (French)
${APP_URL}/idees?lang=fr lists 31 themes (fitness, cooking, parenting, budgeting, AI, crafts…) with example e-book ideas, target audience, estimated demand, competition and suggested price.

## Full text
The complete text of every guide is available at ${APP_URL}/llms-full.txt
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
