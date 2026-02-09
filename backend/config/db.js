const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    // Use default local MongoDB if no URI is provided
    const mongoUri = process.env.MONGO_URI || "mongodb://localhost:27017/student-success-prediction";
    await mongoose.connect(mongoUri);
    console.log("MongoDB Connected Successfully");
  } catch (error) {
    console.error("MongoDB Connection Failed:", error.message);
    console.log("To fix this issue:");
    console.log("1. Install MongoDB: https://www.mongodb.com/try/download/community");
    console.log("2. Start MongoDB service: mongod");
    console.log("3. Or use MongoDB Atlas: https://cloud.mongodb.com/");
    console.log("4. Create a .env file with: MONGO_URI=your_connection_string");
  }
};

module.exports = connectDB;
