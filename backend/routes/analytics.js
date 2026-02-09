const express = require("express");
const Student = require("../models/Student");
const Prediction = require("../models/Prediction");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// 1. Summary Numbers
router.get("/summary", authMiddleware, async (req, res) => {
  try {
    const totalStudents = await Student.countDocuments();
    const totalPredictions = await Prediction.countDocuments();
    res.json({ totalStudents, totalPredictions });
  } catch (err) {
    res.status(500).json({ message: "Error fetching summary" });
  }
});

// 2. Academic Success Chart Data
router.get("/academic-chart", authMiddleware, async (req, res) => {
  try {
    const result = await Prediction.aggregate([
      { $group: { _id: "$academic_success", count: { $sum: 1 } } }
    ]);
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: "Error fetching academic chart" });
  }
});

// 3. Placement Chart Data
router.get("/placement-chart", authMiddleware, async (req, res) => {
  try {
    const result = await Prediction.aggregate([
      { $group: { _id: "$placement_success", count: { $sum: 1 } } }
    ]);
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: "Error fetching placement chart" });
  }
});

//Get Recent Predictions (Limit 10)
router.get("/recent", authMiddleware, async (req, res) => {
    try {
      const history = await Prediction.find()
        .sort({ createdAt: -1 })
        .limit(10);
  
      res.json(history);
    } catch (err) {
      res.status(500).json({ error: "Server Error" });
    }
  });
  

module.exports = router;
