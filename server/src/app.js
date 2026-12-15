const express = require("express");
require("dotenv").config();
const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
const cors = require("cors");
const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);
const isPreviewOrigin = (origin) =>
  /^https:\/\/(?:sdickers|merci)-(?!vercel\.app)[a-z0-9-]+-nebil-khanals-projects\.vercel\.app$/.test(
    origin,
  );
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || isPreviewOrigin(origin)) {
        return callback(null, true);
      }
      const error = new Error("Not allowed by CORS");
      error.status = 403;
      callback(error);
    },
    credentials: true,
  }),
);
const { ensureDatabase, databaseStatus } = require("./database/database");
const authRoute = require("./routes/authRoute");
const productRoute = require("./routes/productRoute");
const orderRoute = require("./routes/orderRoute");
const cartRoute = require("./routes/cartRoute");
const userRoute = require("./routes/userRoute");
const packRoute = require("./routes/packRoute");
const posterRoute = require("./routes/posterRoute");
const clothingRoute = require("./routes/clothingRoute");
const reviewRoute = require("./routes/reviewRoute");
const paymentSettingRoute = require("./routes/paymentSettingRoute");

// Answer health checks without touching the database.
app.get("/api/health", (req, res) => {
  const status = databaseStatus();
  res.status(status.ready ? 200 : 503).json({
    message: status.ready ? "Merci API is running" : "Merci API is up but has no database",
    database: status,
  });
});

// Everything below needs the database. Without this guard a dropped connection
// surfaces as a 30-second hanging request instead of a clear error.
app.use("/api", async (req, res, next) => {
  const ok = await ensureDatabase();
  if (!ok) {
    const status = databaseStatus();
    return res.status(503).json({
      message:
        "Cannot reach the database. Check DATABASE_URL (see installation-guide), " +
        "or unpause the Supabase project if it was idle.",
      database: { target: status.target, error: status.error },
    });
  }
  next();
});

app.use("/api", authRoute);
app.use("/api", productRoute);
app.use("/api", orderRoute);
app.use("/api", cartRoute);
app.use("/api", userRoute);
app.use("/api", packRoute);
app.use("/api", posterRoute);
app.use("/api", clothingRoute);
app.use("/api", reviewRoute);
app.use("/api", paymentSettingRoute);
app.get("/", (req, res) => {
  res.json({
    message: "Merci API is running...",
  });
});
app.use((req, res) => {
  res.status(404).json({
    message: "Route not found",
  });
});

app.use((error, req, res, next) => {
  const status = error.status || 500;
  res.status(status).json({
    message: status === 500 ? "Internal server error" : error.message,
  });
});

module.exports = app;
