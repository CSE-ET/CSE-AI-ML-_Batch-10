# MongoDB Setup Guide

## Option 1: Install MongoDB Locally (Recommended for Development)

### Windows:
1. Download MongoDB Community Server from: https://www.mongodb.com/try/download/community
2. Install MongoDB
3. Start MongoDB service:
   ```bash
   # Open Command Prompt as Administrator
   net start MongoDB
   ```
   Or start manually:
   ```bash
   mongod
   ```

### Alternative: Use MongoDB Atlas (Cloud)
1. Go to https://cloud.mongodb.com/
2. Create a free account
3. Create a new cluster
4. Get your connection string
5. Create a `.env` file in the backend folder with:
   ```
   MONGO_URI=your_atlas_connection_string_here
   JWT_SECRET=your_super_secret_jwt_key_here_12345
   PORT=5000
   ```

## Option 2: Use Docker (If you have Docker installed)
```bash
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

## Test MongoDB Connection
After setting up MongoDB, restart your backend server:
```bash
cd backend
npm start
```

You should see: "✅ MongoDB Connected Successfully"
