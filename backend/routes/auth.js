const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");

const router = express.Router();
const adminEmails = (process.env.ADMIN_EMAILS || '')
  .split(',')
  .map(s => s.trim().toLowerCase())
  .filter(Boolean);

// REGISTER (POST /api/auth/register)
router.post("/register", async (req, res) => {
  try {
    // Check if database is connected
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ 
        message: "Database not available. Please check if MongoDB is running.",
        error: "MongoDB connection failed. Please start MongoDB service or check connection string."
      });
    }

    const { name, email, password } = req.body;

    // Check user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Save user
    const newUser = new User({
      name,
      email,
      password: hashedPassword
    });

    await newUser.save();

    res.json({ message: "User Registered Successfully ✅" });

  } catch (error) {
    console.error(error);
    if (error.name === 'MongoNetworkError' || error.name === 'MongooseServerSelectionError') {
      res.status(503).json({ message: "Database not available. Please try again later." });
    } else {
      res.status(500).json({ message: "Server Error" });
    }
  }
});

// LOGIN (POST /api/auth/login)
router.post("/login", async (req, res) => {
  try {
    // Check if database is connected
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ 
        message: "Database not available. Please check if MongoDB is running.",
        error: "MongoDB connection failed. Please start MongoDB service or check connection string."
      });
    }

    const { email, password } = req.body;

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const loginEmail = (user.email || '').toLowerCase();
    const role = adminEmails.includes(loginEmail) ? 'admin' : (user.role || 'student');

    // Create JWT token with derived role
    const token = jwt.sign(
      { 
        id: user._id, 
        email: user.email,
        role
      },
      process.env.JWT_SECRET,
      { expiresIn: "15d" }
    );
    

    res.json({
      message: "Login Successful ✅",
      token
    });

  } catch (error) {
    console.error(error);
    if (error.name === 'MongoNetworkError' || error.name === 'MongooseServerSelectionError') {
      res.status(503).json({ message: "Database not available. Please try again later." });
    } else {
      res.status(500).json({ message: "Server Error" });
    }
  }
});
  

module.exports = router;
