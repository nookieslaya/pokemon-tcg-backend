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

const quantitySchema = z.object({
  quantity: z.coerce.number().int().min(1).max(9999),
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
      "SELECT card_data, quantity FROM user_cards WHERE user_id = $1 ORDER BY created_at DESC",
      [String(userId)]
    );
    const cards = result.rows.map((row) => {
      const quantity = Number(row.quantity) || 1;
      if (typeof row.card_data === "string") {
        try {
          return { ...JSON.parse(row.card_data), quantity };
        } catch {
          return { quantity };
        }
      }
      return { ...row.card_data, quantity };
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
      `INSERT INTO user_cards (id, user_id, card_id, card_data, quantity)
       VALUES ($1, $2, $3, $4::jsonb, 1)
       ON CONFLICT (user_id, card_id)
       DO UPDATE SET
         card_data = EXCLUDED.card_data,
         quantity = user_cards.quantity + 1`,
      [id, String(userId), card.id, JSON.stringify(card)]
    );
    res.status(201).json({ ok: true });
  })
);

router.patch(
  "/:cardId",
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = req.auth?.sub;
    if (!userId) {
      throw new AppError("Unauthorized", 401);
    }
    const { quantity } = quantitySchema.parse(req.body);
    const updated = await query(
      "UPDATE user_cards SET quantity = $1 WHERE user_id = $2 AND card_id = $3",
      [quantity, String(userId), req.params.cardId]
    );
    if (updated.rowCount === 0) {
      throw new AppError("Card not found", 404);
    }
    res.json({ ok: true, quantity });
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
      "DELETE FROM user_cards WHERE user_id = $1 AND card_id = $2",
      [String(userId), req.params.cardId]
    );
    res.status(204).send();
  })
);

export default router;
