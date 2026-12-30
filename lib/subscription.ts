import { one } from "./db";
import { getPlan, isAdmin, isFilmMode, PLANS, type Plan } from "./config";
import type { User } from "./auth";
import { makeT, type T } from "./i18n/t";

const now = () => Math.floor(Date.now() / 1000);
const DAY = 86400;

export function hasActiveSubscription(user: User | null) {
  if (!user || !getPlan(user.plan)) return false;
  const end = user.current_period_end ?? 0;
  if (["active", "trialing"].includes(user.sub_status)) {
    // Abonnement de démo : se renouvelle tout seul tant qu'il n'est pas résilié
    if (user.is_demo_sub) return !user.cancel_at_period_end || end > now();
    // Petite marge si le webhook de renouvellement arrive en retard
    return !end || end + 3 * DAY > now();
  }
  // Paiement en échec : Stripe retente pendant quelques jours, l'accès est conservé en attendant
  if (user.sub_status === "past_due") return end + 7 * DAY > now();
  return false;
}

// Admin en accès libre (réglage par défaut) : ni abonnement, ni quota, ni limite de photos.
// Il retrouve les limites d'un client quand il choisit « Voir le site avec l'abonnement » dans Admin.
export function adminIllimite(user: User | null) {
  return Boolean(user && isAdmin(user.email) && !user.admin_simule);
}

// Admin en simulation (mode tournage) : e-books illimités, quel que soit l'abonnement simulé (aucun, Mini, Starter, Pro).
// Rien n'est envoyé à l'API, donc aucun coût.
export function adminSansLimite(user: User | null) {
  return Boolean(user && (adminIllimite(user) || isFilmMode(user)));
}

// Accès aux outils de l'atelier : abonnement actif, ou admin en accès libre ou en simulation
export function hasAccess(user: User | null) {
  return hasActiveSubscription(user) || adminSansLimite(user);
}

export type SubState = "none" | "active" | "canceling" | "past_due" | "ended";

export function subState(user: User): SubState {
  if (hasActiveSubscription(user)) {
    if (user.sub_status === "past_due") return "past_due";
    return user.cancel_at_period_end ? "canceling" : "active";
  }
  return user.plan ? "ended" : "none";
}

// Offre qui fixe le quota : après un passage à une offre inférieure, le quota de l'ancienne offre reste acquis jusqu'à la fin de la période payée.
export function quotaPlan(user: User): Plan | undefined {
  const plan = getPlan(user.plan);
  const held = user.quota_plan_until && user.quota_plan_until > now() ? getPlan(user.quota_plan) : undefined;
  if (held && (!plan || held.ebooksPerMonth > plan.ebooksPerMonth)) return held;
  return plan;
}

export function monthStart(d = new Date()) {
  return Math.floor(new Date(d.getFullYear(), d.getMonth(), 1).getTime() / 1000);
}

export function nextMonthStart(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 1);
}

export async function getUsage(user: User) {
  const plan = quotaPlan(user);
  const r = await one<{ n: number }>("SELECT COUNT(*) AS n FROM generations WHERE user_id = ? AND created_at >= ?", [user.id, monthStart()]);
  const used = r?.n ?? 0;
  if (adminIllimite(user)) return { used, limit: 0, remaining: Number.MAX_SAFE_INTEGER, resetsOn: nextMonthStart(), unlimited: true };
  // Limite fixée à la main dans l'onglet Admin, sinon celle de la formule
  const limit = hasActiveSubscription(user) ? user.quota_override ?? plan?.ebooksPerMonth ?? 0 : 0;
  return { used, limit, remaining: Math.max(0, limit - used), resetsOn: nextMonthStart(), unlimited: false };
}

export async function canCreateEbook(user: User, t: T = makeT({})): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (adminSansLimite(user)) return { ok: true };
  if (!hasActiveSubscription(user)) return { ok: false, reason: t("Un abonnement actif est nécessaire pour générer des e-books.") };
  const u = await getUsage(user);
  if (u.remaining <= 0) {
    const better = PLANS.find((p) => p.ebooksPerMonth > u.limit);
    return {
      ok: false,
      reason: better
        ? t("Quota du mois atteint ({n} e-books). Il se renouvelle le 1er du mois, ou passe à l'offre {plan} ({m} e-books par mois) depuis la page Abonnement.", { n: u.limit, plan: better.name, m: better.ebooksPerMonth })
        : t("Quota du mois atteint ({n} e-books). Il se renouvelle le 1er du mois.", { n: u.limit }),
    };
  }
  return { ok: true };
}
