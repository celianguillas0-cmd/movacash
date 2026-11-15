import type { Metadata } from "next";
import { getT } from "@/lib/i18n/server";
import LegalPage from "@/components/LegalPage";
import { APP_NAME } from "@/lib/config";
import { ogFor } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  // Contenu en français (le français fait foi) : une seule version référencée
  const description = "Movacash est un outil de création d'e-books : aucun revenu n'est garanti. Ce qui influence les ventes sur Etsy, et pourquoi beaucoup de boutiques vendent peu au début.";
  return { title: t("Avertissement sur les revenus"), description, openGraph: ogFor("/avertissement-revenus", "fr", { title: "Avertissement sur les revenus", description }) };
}

export default function IncomeDisclaimer() {
  return (
    <LegalPage title="Avertissement sur les revenus">
      <p>{APP_NAME} est un outil de création de contenu. Nous ne vendons pas d'opportunité de revenus et nous ne garantissons aucun gain.</p>
      <ul>
        <li>La plupart des boutiques en ligne réalisent peu ou pas de ventes au début ; certaines n'en réalisent jamais.</li>
        <li>Les résultats dépendent du sujet choisi, de la qualité et de la relecture de l'e-book, de la fiche produit, des visuels, du prix, de la concurrence, de la promotion et du temps investi.</li>
        <li>Etsy facture des frais (mise en vente, commission sur les ventes, frais de paiement) et peut modifier ses règles ou suspendre des annonces.</li>
        <li>Les exemples de prix (par exemple 5 à 10 € par e-book) sont des fourchettes observées pour ce type de produit, pas une estimation de vos revenus.</li>
      </ul>
      <p>Abonnez-vous si l'outil vous fait gagner du temps pour créer des produits de qualité, pas sur la base d'une promesse de revenus.</p>
    </LegalPage>
  );
}
