import "dotenv/config";

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import { env } from "./config/env.js";
import { connectDatabase } from "./config/database.js";
import authRoutes from "./modules/auth/auth.routers.js";
import { errorHandler } from "./middleware/errorHandler.js";
import commentRoutes from "./modules/comments/comment.routes.js";
import voteRoutes from "./modules/votes/vote.routes.js";
import communityRoutes from "./modules/communities/community.routes.js";
import postRoutes from "./modules/posts/post.routes.js";
import userRoutes from "./modules/users/user.routes.js";
import chatRoutes from "./modules/chat/chat.routes.js";
import searchRoutes from "./modules/search/search.routes.js";

const app = express();

app.disable("x-powered-by");

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  }),
);

app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

app.use(async (_req, _res, next) => {
  try {
    await connectDatabase(env.MONGODB_URI);
    next();
  } catch (error) {
    next(error);
  }
});

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Clauddit API is running",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/votes", voteRoutes);

app.use("/api/v1/communities", communityRoutes);
app.use("/api/v1", postRoutes);

app.use((req, res) => {
  if (req.originalUrl.startsWith("/api/v1")) {
    res.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: "Route not found",
      },
    });
    return;
  }

  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

app.use(errorHandler);

export default app;