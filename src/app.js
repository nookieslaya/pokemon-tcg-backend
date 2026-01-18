import express from "express";
import cors from "cors";
import authRouter from "./routes/auth.js";
import { errorHandler, notFound } from "./middleware/error.js";
import collectionRouter from "./routes/collection.js";
import wishlistRouter from "./routes/wishlist.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/collection", collectionRouter);
app.use("/api/wishlist", wishlistRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
