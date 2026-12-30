import { z } from "zod";
import { deleteAccountData } from "@/lib/account";
import { destroySession, getUserByEmail, verifyPassword } from "@/lib/auth";
import { fail, ok, withUser } from "@/lib/api";
import { stopSubscriptionNow } from "@/lib/stripe";

const schema = z.object({ password: z.string().optional().default(""), confirm: z.literal("SUPPRIMER", { errorMap: () => ({ message: "Tape SUPPRIMER pour confirmer" }) }) });

// Suppression définitive du compte, de ses e-books et de l'abonnement en cours
export async function DELETE(req: Request) {
  return withUser(async (user) => {
    const parsed = schema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message || "Données invalides");
    const me = await getUserByEmail(user.email);
    if (!me) return fail("Mot de passe incorrect", 401);
    // Compte créé avec Google sans mot de passe choisi : taper SUPPRIMER suffit (la personne est déjà connectée)
    if (!me.sans_mdp) {
      if (!parsed.data.password) return fail("Mot de passe requis");
      if (!(await verifyPassword(parsed.data.password, me.password_hash))) return fail("Mot de passe incorrect", 401);
    }
    await stopSubscriptionNow(user);
    await deleteAccountData(user.id);
    await destroySession();
    return ok();
  });
}
