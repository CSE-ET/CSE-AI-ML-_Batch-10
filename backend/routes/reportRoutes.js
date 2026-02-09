// backend/routes/reportRoutes.js
const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const reportController = require("../controllers/reportController");

// POST /api/report/send
router.post("/send", authMiddleware, reportController.sendReport);

module.exports = router;
