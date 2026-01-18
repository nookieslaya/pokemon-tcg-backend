import { ZodError } from "zod";
import { AppError } from "../utils/errors.js";

const notFound = (req, res, next) => {
  next(new AppError("Not found", 404));
};

const errorHandler = (err, req, res, next) => {
  if (err instanceof ZodError) {
    const details = err.errors.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
    return res.status(400).json({ error: "Invalid request", details });
  }

  if (err?.code === "P2002") {
    return res.status(409).json({ error: "Resource already exists" });
  }

  if (err?.code === "23505") {
    return res.status(409).json({ error: "Resource already exists" });
  }

  const status = err?.status || 500;
  const response = {
    error: status === 500 ? "Internal server error" : err.message,
  };

  if (status === 500 && process.env.NODE_ENV !== "production") {
    response.details = err.message;
  }

  return res.status(status).json(response);
};

export { errorHandler, notFound };
