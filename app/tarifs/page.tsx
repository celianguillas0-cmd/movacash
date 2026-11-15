import { redirect } from "next/navigation";
import type { Metadata } from "next";
import FunnelNav from "@/components/funnel/FunnelNav";
import FunnelFooter from "@/components/funnel/FunnelFooter";
import Paywall from "@/components/funnel/Paywall";
import { getCurrentUser } from "@/lib/auth";
import { hasActiveSubscription } from "@/lib/subscription";
import { annualAvailable, offeredPlans } from "@/lib/stripe";
import { countIdeas } from "@/lib/ideas";
import { canPayFromHere, getT } from "@/lib/i18n/server";
import { fmtEur } from "@/lib/i18n/t";
import { langUrl, ogFor } from "@/lib/seo";
import { APP_NAME, APP_URL, isStripeConfigured } from "@/lib/config";

export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getT();
  const plans = offeredPlans();
  const title = t("Tarifs : crée tes e-books Etsy avec l'IA dès {prix} par mois", { prix: fmtEur(Math.min(...plans.map((p) => p.priceEur)), locale) });
  const description = t("Formules sans engagement, de {min} à {max} e-books par mois, PDF prêt à vendre et fiche Etsy complète. −50 % en annuel.", { min: Math.min(...plans.map((p) => p.ebooksPerMonth)), max: Math.max(...plans.map((p) => p.ebooksPerMonth)) });
  return { title, description, openGraph: ogFor("/tarifs", locale, { title, description }) };
}

export const dynamic = "force-dynamic";

export default async function Tarifs({ searchParams }: { searchParams: Promise<{ canceled?: string }> }) {
  const user = await getCurrentUser();
  // Déjà abonné : on change d'offre depuis « Mon abonnement », pas depuis la page de vente
  if (hasActiveSubscription(user)) redirect("/app/abonnement");
  const { t, locale } = await getT();
  const payable = await canPayFromHere();
  const plans = offeredPlans();
  const faq: [string, string][] = [
    [t("Que se passe-t-il si je résilie ?"), t("Tu gardes l'accès jusqu'à la fin de la période payée, puis tu n'es plus prélevé. Tes PDF déjà téléchargés restent à toi.")],
    [t("Je peux vendre les e-books au prix que je veux ?"), t("Oui, c'est toi qui fixes ton prix. Movacash te donne un prix conseillé (estimé) pour chaque sujet.")],
    [t("Et si je ne fais aucune vente ?"), t("C'est possible : l'abonnement paie l'outil, pas un résultat. C'est pour ça qu'on te conseille de commencer par la plus petite offre et de publier régulièrement.")],
    [t("Le quota d'e-books se renouvelle quand ?"), t("Le 1er de chaque mois, y compris en formule annuelle. Les e-books non utilisés ne sont pas reportés.")],
  ];
  // Données structurées : les offres (prix mensuels et annuels) et la FAQ, lisibles par Google et les assistants IA
  const url = langUrl("/tarifs", locale);
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication", "@id": `${APP_URL}/#app`, name: APP_NAME, url: langUrl("/", locale), applicationCategory: "BusinessApplication", operatingSystem: "Web, iOS, Android",
        publisher: { "@id": `${APP_URL}/#org` },
        offers: plans.flatMap((p) => [
          { "@type": "Offer", name: `${p.name} (${t("Mensuel")})`, price: p.priceEur.toFixed(2), priceCurrency: "EUR", url, description: t("{n} e-books par mois", { n: p.ebooksPerMonth }), eligibleRegion: "EU",
            priceSpecification: { "@type": "UnitPriceSpecification", price: p.priceEur.toFixed(2), priceCurrency: "EUR", billingDuration: "P1M", referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitCode: "MON" } } },
          { "@type": "Offer", name: `${p.name} (${t("Annuel")})`, price: (Math.round(p.annualMonthlyEur * 1200) / 100).toFixed(2), priceCurrency: "EUR", url, description: t("{n} e-books par mois", { n: p.ebooksPerMonth }), eligibleRegion: "EU",
            priceSpecification: { "@type": "UnitPriceSpecification", price: (Math.round(p.annualMonthlyEur * 1200) / 100).toFixed(2), priceCurrency: "EUR", billingDuration: "P1Y", referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitCode: "ANN" } } },
        ]),
      },
      { "@type": "FAQPage", inLanguage: locale, mainEntity: faq.map(([q, r]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: r } })) },
    ],
  };
  const { canceled } = await searchParams;
  return (
    <div className="mc dark has-photo">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <div className="page-photo" aria-hidden="true" />
      <FunnelNav />
      <main className="wrap pw">
        <div className="pw-head">
          <p className="eyebrow">{t("Ton atelier d'e-books")}</p>
          <h1>{t("Débloque tes idées")} <em>{t("et crée ton premier e-book dès aujourd'hui.")}</em></h1>
          <p>{t("Accès immédiat à toute la base de {total} idées, au générateur, à l'export PDF et au kit Etsy. Sans engagement.", { total: await countIdeas() })}</p>
          {canceled && <p className="error" style={{ marginTop: 12 }}>{t("Paiement annulé : tu n'as pas été débité.")}</p>}
          {!payable && <p className="error" style={{ marginTop: 12 }}>{t("L'abonnement Movacash n'est pas encore disponible dans ton pays.")}</p>}
          {!isStripeConfigured() && <p className="dim" style={{ marginTop: 12 }}>{t("Mode démo : Stripe n'est pas encore branché, l'abonnement s'active sans paiement.")}</p>}
        </div>
        <Paywall
          plans={plans.map((p) => ({ id: p.id, name: p.name, monthly: p.priceEur, annual: p.annualMonthlyEur, ebooks: p.ebooksPerMonth, features: p.features, highlight: Boolean(p.highlight) }))}
          loggedIn={Boolean(user)}
          currentPlan={user && hasActiveSubscription(user) ? user.plan : null}
          annualAvailable={annualAvailable()}
        />
        <div className="trust"><span>{t("Accès immédiat")}</span><span>{t("Sans engagement")}</span><span>{t("Tes e-books t'appartiennent")}</span><span>{t("Paiement Stripe")}</span></div>
        <section className="narrow" style={{ margin: "56px auto 0" }}>
          <div className="faq">
            {faq.map(([q, r]) => <details key={q}><summary>{q}</summary><p>{r}</p></details>)}
          </div>
        </section>
      </main>
      <FunnelFooter />
    </div>
  );
}
