import { AppError } from "../utils/errors.js";
import { verifyToken } from "../utils/auth.js";

const requireAuth = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return next(new AppError("Unauthorized", 401));
  }

  const token = header.slice(7).trim();
  try {
    const payload = verifyToken(token);
    req.auth = payload;
    return next();
  } catch (error) {
    return next(new AppError("Unauthorized", 401));
  }
};

export { requireAuth };
