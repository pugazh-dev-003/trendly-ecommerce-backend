require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const productRoutes = require("./routes/api/productRoutes");
const prisma = require("./prismaClient");

const app = express();
const PORT = process.env.PORT || 5000;

// ── Ensure uploads directory exists ────────────────────────
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// ── Middleware ──────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Serve uploaded images as static files ──────────────────
app.use("/uploads", express.static(uploadsDir));

// ── API Routes ─────────────────────────────────────────────
app.use("/api/products", productRoutes);

// ── Health Check ───────────────────────────────────────────
app.get("/api/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      success: true,
      message: "Trendly E-commerce API is running",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "API is running but database is disconnected",
      database: "disconnected",
      error: error.message,
    });
  }
});

// ── Root ───────────────────────────────────────────────────
app.get("/", (req, res) => {
  res.json({
    message: "Welcome to Trendly E-commerce API",
    version: "1.0.0",
    endpoints: {
      health: "GET /api/health",
      products: {
        getAll: "GET /api/products",
        getById: "GET /api/products/:id",
        create: "POST /api/products (multipart/form-data with image file)",
        update: "PUT /api/products/:id (multipart/form-data with image file)",
        delete: "DELETE /api/products/:id",
      },
    },
  });
});

// ── 404 Handler ────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
});

// ── Error Handler (includes Multer errors) ─────────────────
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);

  // Handle Multer-specific errors
  if (err.name === "MulterError") {
    const messages = {
      LIMIT_FILE_SIZE: "Image file size exceeds the 5MB limit",
      LIMIT_UNEXPECTED_FILE: "Unexpected field name. Use 'image' for file upload",
    };
    return res.status(400).json({
      success: false,
      message: messages[err.code] || err.message,
    });
  }

  // Handle multer file-filter rejection
  if (err.message && err.message.includes("Invalid file type")) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  res.status(500).json({
    success: false,
    message: "Internal server error",
    error: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
});

// ── Start Server ───────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 Trendly Backend running on http://localhost:${PORT}`);
  console.log(`📋 API Docs: http://localhost:${PORT}/`);
  console.log(`📁 Uploads served at: http://localhost:${PORT}/uploads/`);
});
