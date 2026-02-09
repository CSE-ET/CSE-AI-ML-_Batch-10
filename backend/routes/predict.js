const express = require("express");
const axios = require("axios");
const Student = require("../models/Student");
const Prediction = require("../models/Prediction");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

//Predict API => POST /api/predict/:id
router.post("/:id", authMiddleware, async (req, res) => {
  try {
    // 1. Fetch student from DB
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    // 2. Send to ML Service
    const studentData = {
      cgpa: student.cgpa,
      attendance: student.attendance,
      backlogs: student.backlogs,
      branch: student.branch,
      gender: student.gender,
      sem_gpas: Array.isArray(student.semGpas) ? student.semGpas : undefined,
      primary_language: student.primaryLanguage || undefined
    };
    
    console.log("Sending to ML Service:", studentData); // Debug log
    
    const mlResponse = await axios.post("http://localhost:8000/predict", studentData);

    console.log("ML Service Response:", mlResponse.data); // Debug log

    // 3. Save prediction to database
    const prediction = await Prediction.create({
      studentId: student._id,
      academic_success: mlResponse.data.academic_success,
      placement_success: mlResponse.data.placement_success
    });

    // 4. Save to Prediction History
    const predictionHistory = await PredictionHistory.create({
      studentId: student._id,
      studentName: student.name,
      cgpa: student.cgpa,
      attendance: student.attendance,
      backlogs: student.backlogs,
      academic_success: mlResponse.data.academic_success,
      placement_success: mlResponse.data.placement_success,
    });

    // 5. Return clean response to frontend
    return res.json({
      message: "Prediction Success ✅",
      academic_success: mlResponse.data.academic_success,
      academic_probability: mlResponse.data.academic_probability,
      academic_model: mlResponse.data.academic_model,
      academic_confidence_source: mlResponse.data.academic_confidence_source,
      academic_probability_model: mlResponse.data.academic_probability_model,
      academic_probability_heuristic: mlResponse.data.academic_probability_heuristic,
      academic_weight_model: mlResponse.data.academic_weight_model,
      academic_weight_heuristic: mlResponse.data.academic_weight_heuristic,
      placement_success: mlResponse.data.placement_success,
      placement_probability: mlResponse.data.placement_probability,
      placement_model: mlResponse.data.placement_model,
      placement_confidence_source: mlResponse.data.placement_confidence_source,
      placement_probability_model: mlResponse.data.placement_probability_model,
      placement_probability_heuristic: mlResponse.data.placement_probability_heuristic,
      placement_weight_model: mlResponse.data.placement_weight_model,
      placement_weight_heuristic: mlResponse.data.placement_weight_heuristic
    });

  } catch (err) {
    console.error("Prediction Error:", err);

    // ML API wrong format
    if (err.response && err.response.status === 422) {
      return res.status(422).json({
        message: "Invalid data format sent to ML service",
        error: err.response.data
      });
    }

    // ML service not running
    if (err.code === "ECONNREFUSED") {
      return res.status(503).json({
        message: "ML service not running",
        error: "Start FastAPI on port 8000"
      });
    }

    // Default error
    return res.status(500).json({
      message: "Prediction Error",
      error: err.message
    });
  }
});

//Get Prediction History => GET /api/predict/:id/history
router.get("/:id/history", authMiddleware, async (req, res) => {
  try {
    const history = await PredictionHistory.find({ studentId: req.params.id })
      .sort({ createdAt: -1 })
      .lean();
    res.json(history);
  } catch (err) {
    console.error("History Error:", err);
    res.status(500).json({ message: "Error fetching history" });
  }
});

const PredictionHistory = require("../models/PredictionHistory");

module.exports = router;
