import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import taskRoute from "./routes/taskRouters.js";
import { connectDB } from "./config/db.js";
import dotenv from "dotenv";
import cors from "cors";
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendDistPath = path.resolve(__dirname, "../../frontend/dist");

const PORT = process.env.PORT || 3000;

const app = express();

app.use(express.json());
app.use(cors());

app.use("/api/tasks", taskRoute);

app.use((err, req, res, next) => {
    if (err.name === "MongooseError" || err.name === "MongoNetworkError" || err.message?.includes("buffering timed out")) {
        console.warn("[AI Studio] Database offline — returning fallback response");
        if (req.method === "GET") {
            return res.json({ tasks: [], activeCount: 0, completeCount: 0 });
        }
        return res.status(503).json({ error: "Service temporarily unavailable (database offline)" });
    }
    next(err);
});

app.use(express.static(frontendDistPath));
app.get("*", (req, res) => {
    res.sendFile(path.join(frontendDistPath, "index.html"));
});

connectDB().then(() => {
    app.listen(PORT, "0.0.0.0", () => {
        console.log(`Server start to run on http://0.0.0.0:${PORT}`);
    });
});
