import crypto from "node:crypto";
import { z } from "zod";
import { run } from "@/lib/db";
import { fail, ok, withUser } from "@/lib/api";
import { isAdmin } from "@/lib/config";
import { getUserById, sha256 } from "@/lib/auth";
import { activateDemoSubscription, stopSubscriptionNow } from "@/lib/stripe";
import { APP_NAME, APP_URL } from "@/lib/config";
import { isEmailConfigured, sendEmail, signature } from "@/lib/email";
import { monthStart } from "@/lib/subscription";
import { deleteAccountData } from "@/lib/account";

type Ctx = { params: Promise<{ id: string }> };

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("ban") }),
  z.object({ action: z.literal("unban") }),
  // null = revenir à la limite de la formule
  z.object({ action: z.literal("quota"), value: z.number().int().min(0).max(10000).nullable() }),
  z.object({ action: z.literal("offer"), plan: z.enum(["mini", "starter", "pro", "business"]) }),
  z.object({ action: z.literal("unoffer") }),
  // Remet à zéro le compteur d'e-books du mois (les e-books restent)
  z.object({ action: z.literal("reset_usage") }),
  // Déconnecte le compte sur tous ses appareils
  z.object({ action: z.literal("logout") }),
  // Lien de nouveau mot de passe (1 h) : envoyé par e-mail si possible, et montré à l'admin
  z.object({ action: z.literal("reset_link") }),
  z.object({ action: z.literal("rename"), name: z.string().trim().max(100) }),
  // Arrête tout de suite l'abonnement Stripe payant (sans remboursement)
  z.object({ action: z.literal("stop_stripe") }),
  z.object({ action: z.literal("delete"), confirm: z.literal("SUPPRIMER") }),
]);

// Gestion d'un compte depuis l'onglet Admin (réservé à l'adresse admin).
export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  return withUser(async (admin) => {
    if (!isAdmin(admin.email)) return fail("Introuvable", 404);
    const parsed = schema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return fail("Action invalide");
    const target = await getUserById(Number(id));
    if (!target) return fail("Compte introuvable", 404);
    const d = parsed.data;
    if ((d.action === "ban" || d.action === "delete") && isAdmin(target.email)) return fail("Impossible sur un compte admin.");
    switch (d.action) {
      case "ban":
        // La version de session change : le compte est déconnecté partout immédiatement
        await run("UPDATE users SET banned = 1, session_version = session_version + 1 WHERE id = ?", [target.id]);
        break;
      case "unban":
        await run("UPDATE users SET banned = 0 WHERE id = ?", [target.id]);
        break;
      case "quota":
        await run("UPDATE users SET quota_override = ? WHERE id = ?", [d.value, target.id]);
        break;
      case "offer":
        if (target.stripe_subscription_id && !target.is_demo_sub && ["active", "trialing", "past_due"].includes(target.sub_status))
          return fail("Ce compte paie déjà un abonnement Stripe : change plutôt sa limite d'e-books.");
        await activateDemoSubscription(target.id, d.plan);
        break;
      case "unoffer":
        if (!target.is_demo_sub) return fail("Ce compte n'a pas de formule offerte.");
        await run("UPDATE users SET sub_status = 'canceled', current_period_end = unixepoch(), cancel_at_period_end = 0 WHERE id = ?", [target.id]);
        break;
      case "reset_usage":
        await run("DELETE FROM generations WHERE user_id = ? AND created_at >= ?", [target.id, monthStart()]);
        break;
      case "logout":
        await run("UPDATE users SET session_version = session_version + 1 WHERE id = ?", [target.id]);
        break;
      case "rename":
        await run("UPDATE users SET name = ? WHERE id = ?", [d.name, target.id]);
        break;
      case "reset_link": {
        const token = crypto.randomBytes(32).toString("base64url");
        await run("INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, unixepoch() + 3600)", [sha256(token), target.id]);
        const link = `${APP_URL}/mot-de-passe/nouveau?token=${token}`;
        const envoye = isEmailConfigured();
        if (envoye)
          await sendEmail(
            target.email,
            `${APP_NAME} : choisis un nouveau mot de passe`,
            `Bonjour${target.name ? ` ${target.name}` : ""},\n\nVoici un lien pour choisir un nouveau mot de passe (valable 1 heure) :\n${link}\n\nSi tu n'as rien demandé, ignore cet e-mail : ton mot de passe ne change pas.${signature}`
          );
        return ok({ link, envoye });
      }
      case "stop_stripe":
        if (!target.stripe_subscription_id || target.is_demo_sub || !["active", "trialing", "past_due", "incomplete"].includes(target.sub_status))
          return fail("Ce compte n'a pas d'abonnement Stripe en cours.");
        await stopSubscriptionNow(target);
        await run("UPDATE users SET sub_status = 'canceled', current_period_end = unixepoch(), cancel_at_period_end = 0 WHERE id = ?", [target.id]);
        break;
      case "delete":
        await stopSubscriptionNow(target);
        await deleteAccountData(target.id);
        return ok({ deleted: true });
    }
    return ok();
  });
}
