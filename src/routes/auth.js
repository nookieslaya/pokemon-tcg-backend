import { Router } from "express";
import { randomUUID } from "node:crypto";
import bcrypt from "bcrypt";
import { z } from "zod";
import { query } from "../config/db.js";
import { asyncHandler } from "../utils/async.js";
import { AppError } from "../utils/errors.js";
import { signToken } from "../utils/auth.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const registerSchema = z.object({
  email: z.string().email().trim(),
  password: z.string().min(8).max(72),
  nickname: z.string().min(2).max(32).trim(),
});

const loginSchema = z.object({
  email: z.string().email().trim(),
  password: z.string().min(8).max(72),
});

const getBcryptRounds = () => {
  const rounds = Number(process.env.BCRYPT_ROUNDS);
  return Number.isFinite(rounds) && rounds > 0 ? rounds : 10;
};

router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const { email, password, nickname } = registerSchema.parse(req.body);
    const normalizedEmail = email.toLowerCase();

    const existing = await query('SELECT id FROM "User" WHERE email = $1', [
      normalizedEmail,
    ]);
    if (existing.rowCount > 0) {
      throw new AppError("Email already in use", 409);
    }

    const passwordHash = await bcrypt.hash(password, getBcryptRounds());
    const userId = randomUUID();
    const now = new Date();
    const created = await query(
      'INSERT INTO "User" (id, email, nickname, "passwordHash", "createdAt", "updatedAt") VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, email, nickname, "createdAt"',
      [userId, normalizedEmail, nickname, passwordHash, now, now]
    );
    const user = created.rows[0];

    const token = signToken({ sub: user.id, email: user.email });
    res.status(201).json({ token, user });
  })
);

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { email, password } = loginSchema.parse(req.body);
    const normalizedEmail = email.toLowerCase();

    const result = await query(
      'SELECT id, email, nickname, "passwordHash", "createdAt" FROM "User" WHERE email = $1',
      [normalizedEmail]
    );
    const user = result.rows[0];
    if (!user) {
      throw new AppError("Invalid email or password", 401);
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      throw new AppError("Invalid email or password", 401);
    }

    const token = signToken({ sub: user.id, email: user.email });
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        nickname: user.nickname,
        createdAt: user.createdAt,
      },
    });
  })
);

router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = req.auth?.sub;
    if (!userId) {
      throw new AppError("Unauthorized", 401);
    }

    const result = await query(
      'SELECT id, email, nickname, "createdAt" FROM "User" WHERE id = $1',
      [String(userId)]
    );
    const user = result.rows[0];
    if (!user) {
      throw new AppError("User not found", 404);
    }

    res.json({ user });
  })
);

export default router;
