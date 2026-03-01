import mongoose from "mongoose";

export const connectDB = async () => {
  try {
    console.log("connected to db 1");
    await mongoose.connect(
      process.env.NODE_ENV === "production"
        ? process.env.DATABASE_URI!
        : process.env.DATABASE_URI_LOCAL!,
    );
    console.log("connected to db 2");
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};
