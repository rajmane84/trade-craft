import mongoose from "mongoose";

export const connectDB = async (mongoURL: string) => {
  try {
    await mongoose.connect(mongoURL, {
      autoIndex: true,
    });
    console.log("✅ MongoDB connected successfully");
  } catch (err) {
    console.error("❌ MongoDB connection failed:", err);
    process.exit(1);
  }

  // Optional: Log disconnections or errors after initial connection
  mongoose.connection.on("error", (err) => {
    console.error("MongoDB connection error:", err);
  });

  mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected!");
  });
};
