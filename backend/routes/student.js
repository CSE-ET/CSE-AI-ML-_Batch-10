const express = require("express");
const Student = require("../models/Student");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// ADD STUDENT (Protected)
router.post("/", authMiddleware, async (req, res) => {
  try {
    const student = new Student(req.body);
    await student.save();
    res.json({ message: "Student Added", student });
  } catch (error) {
    res.status(400).json({ message: error?.message || "Error adding student" });
  }
});

// GET ALL STUDENTS (Protected)
router.get("/", authMiddleware, async (req, res) => {
  try {
    const students = await Student.find();
    res.json(students);
  } catch (error) {
    res.status(500).json({ message: "Error fetching students" });
  }
});

// GET SINGLE STUDENT (Protected)
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    res.json(student);
  } catch (error) {
    res.status(500).json({ message: "Error fetching student" });
  }
});

// UPDATE STUDENT (Protected)
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    const updated = await Student.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!updated) return res.status(404).json({ message: "Student not found" });
    res.json({ message: "Student Updated", student: updated });
  } catch (error) {
    res.status(400).json({ message: error?.message || "Error updating student" });
  }
});

// DELETE student by ID (Protected)
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }
    res.json({ message: "Student deleted successfully" });
  } catch (error) {
    console.error("Delete error:", error);
    res.status(500).json({ message: "Error deleting student" });
  }
});

module.exports = router;
