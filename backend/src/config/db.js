import mongoose from "mongoose";

mongoose.set("bufferCommands", false);

export const connectDB = async () => {
    const uri = process.env.MONGODB_CONNECTIONSTRING || process.env.MONGODB_URI;
    if (!uri) {
        console.warn("[AI Studio] MONGODB_CONNECTIONSTRING not set — running with in-memory fallback");
        return false;
    }

    try {
        await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
        console.log("Connect database successfully!");
        return true;
    } catch (error) {
        console.warn("[AI Studio] MongoDB not connected — running with in-memory fallback:", error.message);
        return false;
    }
};

