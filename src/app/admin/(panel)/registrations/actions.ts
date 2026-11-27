"use server";

import type { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { execute, isDuplicate, transaction } from "@/lib/db";
import { dollarsToCents, optId, optText, text } from "@/lib/form";
import { emailPayLink, recordOfflinePayment, voidOfflinePayment } from "@/lib/payments";

const STATUSES = new Set(["pending", "paid", "confirmed", "waitlist", "cancelled"]);

export async function setRegistrationStatus(registrationId: number, formData: FormData) {
  await requireAdmin();
  const status = text(formData, "status");
  if (!STATUSES.has(status)) redirect(`/admin/registrations/${registrationId}?error=status`);

  // A team coming off the waitlist gets its pay link emailed automatically
  const res = await execute(
    "UPDATE registrations SET status = ? WHERE id = ? AND status = 'waitlist' AND ? IN ('pending', 'confirmed')",
    [status, registrationId, status],
  );
  if (res.affectedRows) {
    after(() => emailPayLink(registrationId));
    redirect(`/admin/registrations/${registrationId}?done=off-waitlist`);
  }
  await execute("UPDATE registrations SET status = ? WHERE id = ?", [status, registrationId]);
  redirect(`/admin/registrations/${registrationId}?done=status`);
}

type Reg = RowDataPacket & {
  id: number;
  league_season_id: number;
  type: "team" | "individual";
  contact_name: string;
  contact_email: string;
  contact_phone: string | null;
};

/** Lock the registration row and make sure it hasn't been placed yet. */
async function loadUnplaced(conn: PoolConnection, registrationId: number) {
  const [rows] = await conn.query<Reg[]>(
    `SELECT r.* FROM registrations r
     LEFT JOIN registration_placements rp ON rp.registration_id = r.id
     WHERE r.id = ? AND rp.registration_id IS NULL FOR UPDATE`,
    [registrationId],
  );
  return rows[0] ?? null;
}

/** Find or create the player for the registration's contact. Existing players are reused as-is. */
async function playerFor(conn: PoolConnection, reg: Reg) {
  const [first, ...rest] = reg.contact_name.trim().split(/\s+/);
  const [res] = await conn.query<ResultSetHeader>(
    `INSERT INTO players (first_name, last_name, email, phone) VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
    [first, rest.join(" "), reg.contact_email.toLowerCase(), reg.contact_phone],
  );
  return res.insertId;
}

async function place(conn: PoolConnection, reg: Reg, teamId: number, role: "captain" | "player") {
  const playerId = await playerFor(conn, reg);
  await conn.query(
    "INSERT INTO team_players (team_id, player_id, role) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE role = ?",
    [teamId, playerId, role, role],
  );
  await conn.query("INSERT INTO registration_placements (registration_id, team_id) VALUES (?, ?)", [reg.id, teamId]);
  await conn.query(
    "UPDATE registrations SET status = 'confirmed' WHERE id = ? AND status IN ('pending', 'paid', 'waitlist')",
    [reg.id],
  );
}

/** Team registration → new team in its league, with the contact as captain. */
export async function createTeamFromRegistration(registrationId: number, formData: FormData) {
  await requireAdmin();
  const back = `/admin/registrations/${registrationId}`;
  const name = text(formData, "team_name");
  if (!name) redirect(`${back}?error=name`);

  let result: "ok" | "gone" | "taken" = "ok";
  try {
    result = await transaction(async (conn) => {
      const reg = await loadUnplaced(conn, registrationId);
      if (!reg || reg.type !== "team") return "gone";
      const [res] = await conn.query<ResultSetHeader>(
        "INSERT INTO teams (league_season_id, name) VALUES (?, ?)",
        [reg.league_season_id, name],
      );
      await place(conn, reg, res.insertId, "captain");
      return "ok";
    });
  } catch (err) {
    if (!isDuplicate(err)) throw err;
    result = "taken";
  }
  redirect(result === "ok" ? `${back}?done=placed` : `${back}?error=${result}`);
}

/** Individual registration → join an existing team in the same league. */
export async function addRegistrationToTeam(registrationId: number, formData: FormData) {
  await requireAdmin();
  const back = `/admin/registrations/${registrationId}`;
  const teamId = optId(formData, "team_id");
  if (!teamId) redirect(`${back}?error=team`);

  const result = await transaction(async (conn) => {
    const reg = await loadUnplaced(conn, registrationId);
    if (!reg) return "gone";
    const [teams] = await conn.query<RowDataPacket[]>(
      "SELECT id FROM teams WHERE id = ? AND league_season_id = ?",
      [teamId, reg.league_season_id],
    );
    if (teams.length === 0) return "team";
    await place(conn, reg, teamId, "player");
    return "ok";
  });
  redirect(result === "ok" ? `${back}?done=placed` : `${back}?error=${result}`);
}

/** Staff clicked "Email pay link". */
export async function sendPayLink(registrationId: number) {
  await requireAdmin();
  const result = await emailPayLink(registrationId);
  redirect(`/admin/registrations/${registrationId}?email=${result}`);
}

/** Record a team fee paid outside Stripe (e-Transfer, cash, cheque). */
export async function addOfflinePayment(registrationId: number, formData: FormData) {
  const admin = await requireAdmin();
  const back = `/admin/registrations/${registrationId}`;
  const amount = dollarsToCents(formData, "amount");
  if (amount === null || Number.isNaN(amount) || amount === 0) redirect(`${back}?error=amount`);
  await recordOfflinePayment(registrationId, amount, optText(formData, "note"), admin.id);
  redirect(`${back}?done=payment`);
}

export async function voidPayment(registrationId: number, paymentId: number) {
  await requireAdmin();
  await voidOfflinePayment(paymentId);
  redirect(`/admin/registrations/${registrationId}?done=voided`);
}
