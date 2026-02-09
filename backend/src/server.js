const express = require("express");
const cors = require("cors");
const axios = require("axios");
const connectDB = require("../config/db");
require("dotenv").config();

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = "your_super_secret_jwt_key_here_12345";
  console.log("⚠️  Using default JWT_SECRET. Set in .env for production!");
}

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ limit: '20mb', extended: true }));

// Connect to MongoDB
connectDB();

// Route imports
const authRoutes = require("../routes/auth");
const studentRoutes = require("../routes/student");
const predictRoutes = require("../routes/predict");
const analyticsRoutes = require("../routes/analytics");
const reportRoutes = require("../routes/reportRoutes"); 
const postsRoutes = require("../routes/posts"); // job posts routes

// Basic server health route
app.get("/", (req, res) => {
  res.send("Backend is Working ✅");
});

// ML service health route
app.get("/ml-test", async (req, res) => {
  try {
    const response = await axios.get("http://127.0.0.1:8000/health");
    res.json({
      backend: "Backend is Working",
      ml_service: response.data,
    });
  } catch (error) {
    console.error("Error connecting to ML service:", error.message);
    if (error.code === "ECONNREFUSED") {
      res.status(502).json({ error: "ML service not reachable on port 8000" });
    } else {
      res.status(500).json({ error: "Unexpected server error", details: error.message });
    }
  }
});

// Feature routes
app.use("/api/auth", authRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/predict", predictRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/report", reportRoutes);
app.use("/api/posts", postsRoutes);
// app.use("/api/email", require("../routes/emailRoutes"));

// Protected endpoint example
const authMiddleware = require("../middleware/authMiddleware");
app.get("/api/protected", authMiddleware, (req, res) => {
  res.json({ message: "Protected Route Accessed", user: req.user });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// Export app (for testing)
module.exports = app;
