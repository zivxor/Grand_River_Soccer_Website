"use server";

import type { RowDataPacket } from "mysql2";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { execute, transaction } from "@/lib/db";

/**
 * Copy the submitted score onto the game and mark it final. Any other pending
 * submissions for the same game are closed too: approved if they report the same
 * score, rejected if they don't.
 */
export async function approveSubmission(submissionId: number) {
  const admin = await requireAdmin();

  const ok = await transaction(async (conn) => {
    const [rows] = await conn.query<RowDataPacket[]>(
      "SELECT game_id, home_score, away_score FROM score_submissions WHERE id = ? AND status = 'pending' FOR UPDATE",
      [submissionId],
    );
    const sub = rows[0];
    if (!sub) return false;

    await conn.query("UPDATE games SET home_score = ?, away_score = ?, status = 'final' WHERE id = ?", [
      sub.home_score,
      sub.away_score,
      sub.game_id,
    ]);
    await conn.query(
      `UPDATE score_submissions
       SET status = IF(home_score = ? AND away_score = ?, 'approved', 'rejected'),
           reviewed_at = NOW(), reviewed_by = ?
       WHERE game_id = ? AND status = 'pending'`,
      [sub.home_score, sub.away_score, admin.id, sub.game_id],
    );
    return true;
  });

  redirect(ok ? "/admin/scores?done=approved" : "/admin/scores?error=gone");
}

export async function rejectSubmission(submissionId: number) {
  const admin = await requireAdmin();
  const res = await execute(
    "UPDATE score_submissions SET status = 'rejected', reviewed_at = NOW(), reviewed_by = ? WHERE id = ? AND status = 'pending'",
    [admin.id, submissionId],
  );
  redirect(res.affectedRows ? "/admin/scores?done=rejected" : "/admin/scores?error=gone");
}
