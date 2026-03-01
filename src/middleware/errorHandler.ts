import { Request, Response, NextFunction } from 'express';

interface CustomError extends Error {
    statusCode?: number;
    code?: number;
    keyValue?: any;
}

export const errorHandler = (
    err: CustomError,
    req: Request,
    res: Response,
    next: NextFunction
): void => {
    console.error(err.stack);

    // Mongoose duplicate key error
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue)[0];
        res.status(409).json({
            message: `${field} already exists`
        });
        return;
    }

    // Mongoose validation error
    if (err.name === 'ValidationError') {
        res.status(400).json({
            message: 'Validation error',
            errors: err.message
        });
        return;
    }

    // Mongoose cast error (invalid ObjectId)
    if (err.name === 'CastError') {
        res.status(400).json({
            message: 'Invalid ID format'
        });
        return;
    }

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        res.status(401).json({
            message: 'Invalid token'
        });
        return;
    }

    if (err.name === 'TokenExpiredError') {
        res.status(401).json({
            message: 'Token expired'
        });
        return;
    }

    // Default error
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
        message: err.message || 'Internal server error'
    });
};

// TODO: IMPLEMENT THESE AND OTHER NECESSARY ONES. AND HOW TO PROPERLY INTEGRATE
// // Handle unhandled promise rejections (e.g., database connection errors)
// process.on("unhandledRejection", (err) => {
//   console.error("Unhandled Rejection:", err);
//   server.close(async () => {
//     await disconnectDB();
//     process.exit(1);
//   });
// });

// // Handle uncaught exceptions
// process.on("uncaughtException", async (err) => {
//   console.error("Uncaught Exception:", err);
//   await disconnectDB();
//   process.exit(1);
// });

// // Graceful shutdown
// process.on("SIGTERM", async () => {
//   console.log("SIGTERM received, shutting down gracefully");
//   server.close(async () => {
//     await disconnectDB();
//     process.exit(0);
//   });
// });