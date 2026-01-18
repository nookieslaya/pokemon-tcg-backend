import { Router } from "express";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { query } from "../config/db.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/async.js";
import { AppError } from "../utils/errors.js";

const router = Router();

const cardPayloadSchema = z.object({
  card: z
    .object({
      id: z.string(),
    })
    .passthrough(),
});

router.get(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = req.auth?.sub;
    if (!userId) {
      throw new AppError("Unauthorized", 401);
    }
    const result = await query(
      "SELECT card_data FROM user_wishlist WHERE user_id = $1 ORDER BY created_at DESC",
      [String(userId)]
    );
    const cards = result.rows.map((row) => {
      if (typeof row.card_data === "string") {
        try {
          return JSON.parse(row.card_data);
        } catch {
          return {};
        }
      }
      return row.card_data;
    });
    res.json({ cards });
  })
);

router.post(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = req.auth?.sub;
    if (!userId) {
      throw new AppError("Unauthorized", 401);
    }
    const { card } = cardPayloadSchema.parse(req.body);
    const id = randomUUID();
    await query(
      `INSERT INTO user_wishlist (id, user_id, card_id, card_data)
       VALUES ($1, $2, $3, $4::jsonb)
       ON CONFLICT (user_id, card_id)
       DO UPDATE SET card_data = EXCLUDED.card_data`,
      [id, String(userId), card.id, JSON.stringify(card)]
    );
    res.status(201).json({ ok: true });
  })
);

router.delete(
  "/:cardId",
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = req.auth?.sub;
    if (!userId) {
      throw new AppError("Unauthorized", 401);
    }
    await query(
      "DELETE FROM user_wishlist WHERE user_id = $1 AND card_id = $2",
      [String(userId), req.params.cardId]
    );
    res.status(204).send();
  })
);

export default router;
