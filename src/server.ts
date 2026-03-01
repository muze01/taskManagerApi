import 'dotenv/config';
import express, { Application } from "express";
import cors from 'cors';
import helmet from 'helmet';
import mongoSanitize from 'express-mongo-sanitize';
import { xss } from "express-xss-sanitizer";
import cookieParser from 'cookie-parser';
import { corsOptions } from './config/corsOptions';
import { connectDB } from './config/connectDB';
const PORT = process.env.PORT || 3500;
import authRoutes from './routes/auth';
import taskRoutes from "./routes/api/tasks";
import usersRoutes from "./routes/api/users";
import { errorHandler } from "./middleware/errorHandler";
import path from 'path';
import http from "http";
import { initializeSocket } from "./sockets/taskSocket";

const app: Application = express();
const httpServer = http.createServer(app);
export const io = initializeSocket(httpServer);

// app.use(apiLimiter);
app.use(helmet());
// app.use(mongoSanitize());
app.use(xss());

app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use("/uploads", express.static(path.join(__dirname, "..", "uploads"))); // what are static files? not examples

app.use('/auth', authRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/users", usersRoutes);

// app.set("trust proxy", 1); look into this

app.use(errorHandler);

const startServer = async () => {
    await connectDB();
    console.log("Connected To DB Main");
    httpServer.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
};

startServer();
