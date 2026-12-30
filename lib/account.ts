import { batch } from "./db";

// Suppression définitive d'un compte et de tout son contenu (par la personne elle-même ou par un admin).
// Suppressions explicites : les clés étrangères ne sont pas forcément actives sur toutes les connexions.
export async function deleteAccountData(userId: number) {
  const id = [userId];
  await batch([
    { sql: "DELETE FROM chapters WHERE ebook_id IN (SELECT id FROM ebooks WHERE user_id = ?)", args: id },
    { sql: "DELETE FROM ebooks WHERE user_id = ?", args: id },
    { sql: "DELETE FROM favorites WHERE user_id = ?", args: id },
    { sql: "DELETE FROM generations WHERE user_id = ?", args: id },
    { sql: "DELETE FROM password_resets WHERE user_id = ?", args: id },
    { sql: "UPDATE cancellations SET user_id = NULL WHERE user_id = ?", args: id },
    { sql: "DELETE FROM users WHERE id = ?", args: id },
  ]);
}
