import type { Metadata } from "next";
import Link from "next/link";
import FunnelNav from "@/components/funnel/FunnelNav";
import FunnelFooter from "@/components/funnel/FunnelFooter";
import { CestQuoiBlocs, cqLede } from "@/components/funnel/CestQuoiContenu";
import { getT } from "@/lib/i18n/server";
import { rich } from "@/lib/i18n/rich";
import { langUrl, ogFor } from "@/lib/seo";
import { APP_URL } from "@/lib/config";

// Page publique « Movacash, c'est quoi ? » : le résumé présenté avant chaque paiement, consultable par tous à tout moment
// (lien en bas de chaque page, article 2 bis des CGV).
export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getT();
  return { title: t("Movacash, c'est quoi ?"), description: cqLede(t), openGraph: ogFor("/c-est-quoi", locale, { title: t("Movacash, c'est quoi ?"), description: cqLede(t) }) };
}

export default async function CestQuoiPage() {
  const { t, locale } = await getT();
  // Données structurées : la définition de Movacash telle qu'on veut que Google et les assistants IA la reprennent
  const reponse = [
    cqLede(t),
    `${t("Movacash fait")} : ${[t("L'e-book complet"), t("Le PDF mis en page"), t("La couverture"), t("La fiche de vente")].join(", ")}.`,
    `${t("Movacash ne fait pas")} : ${[t("Vendre à ta place"), t("Trouver tes acheteurs"), t("Garantir des revenus")].join(", ")}.`,
    t("Si tu choisis de vendre tes e-books, tes résultats dépendent de toi et des plateformes : aucun revenu n'est garanti."),
  ].join(" ");
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "AboutPage", name: t("Movacash, c'est quoi ?"), url: langUrl("/c-est-quoi", locale), inLanguage: locale, about: { "@id": `${APP_URL}/#app` }, description: cqLede(t) },
      { "@type": "FAQPage", inLanguage: locale, mainEntity: [{ "@type": "Question", name: t("Movacash, c'est quoi ?"), acceptedAnswer: { "@type": "Answer", text: reponse } }] },
    ],
  };
  return (
    <div className="mc dark">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <FunnelNav />
      <main className="wrap narrow cq-page" style={{ marginInline: "auto", paddingBlock: 48 }}>
        <h1 className="q-title">{t("Movacash, c'est quoi ?")}</h1>
        <p className="cq-lede">{cqLede(t)}</p>
        <CestQuoiBlocs t={t} />
        <p className="cq-case">{t("Si tu choisis de vendre tes e-books, tes résultats dépendent de toi et des plateformes : aucun revenu n'est garanti.")}</p>
        <p className="cq-note">
          {rich(t("Ce résumé fait partie de nos <1>conditions générales de vente</1> (article 2 bis). Il est aussi présenté avant chaque paiement, où il faut confirmer l'avoir compris."), { 1: (s) => <Link href="/cgv">{s}</Link> })}{" "}
          <Link href="/avertissement-revenus">{t("Avertissement sur les revenus")}</Link>
        </p>
      </main>
      <FunnelFooter />
    </div>
  );
}
