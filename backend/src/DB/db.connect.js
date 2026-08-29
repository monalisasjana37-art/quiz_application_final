import dns from "dns";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

import mongoose from "mongoose";

const connectDB = async () => {
  try {
    console.log("Connecting to MongoDB...");

    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });

    console.log("Database Connected Successfully");
  } catch (error) {
    console.log("Database Connection Failed");
    console.log("Error:", error.message);
    process.exit(1);
  }
};

export default connectDB;