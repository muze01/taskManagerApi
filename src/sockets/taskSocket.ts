import { Server as SocketServer } from 'socket.io';
import { Server as HttpServer } from 'http';
import jwt from 'jsonwebtoken';

interface SocketData {
    username: string;
    role: number;
}

export const initializeSocket = (httpServer: HttpServer) => {
    const io = new SocketServer(httpServer, {
        cors: {
            origin: process.env.CLIENT_URL || 'http://localhost:3500', // or it shouldn't run on same server?
            credentials: true
        }
    });

    // Authentication middleware for socket
    io.use((socket, next) => {
        const token = socket.handshake.auth.token;

        if (!token) {
            return next(new Error('Authentication error'));
        }

        jwt.verify(
            token,
            process.env.ACCESS_TOKEN_SECRET!,
            (err: Error | null, decoded: any) => {
                if (err) {
                    return next(new Error('Authentication error'));
                }

                const payload = decoded as SocketData;
                socket.data.username = payload.username;
                socket.data.role = payload.role;
                next();
            }
        );
    });

    io.on('connection', (socket) => {
        console.log(`User connected: ${socket.data.username}`);

        // Join user-specific room
        socket.join(`user:${socket.data.username}`);

        // Join all users room
        socket.join('all_users');

        socket.on('disconnect', () => {
            console.log(`User disconnected: ${socket.data.username}`);
        });
    });

    return io;
};

// Emit task created event
export const emitTaskCreated = (io: SocketServer, task: any) => {
    io.to('all_users').emit('task:created', task);
};

// Emit task updated event
export const emitTaskUpdated = (io: SocketServer, task: any) => {
    io.to('all_users').emit('task:updated', task);
    
    // Also notify the assigned user specifically
    if (task.assignedTo?.username) {
        io.to(`user:${task.assignedTo.username}`).emit('task:assigned', task);
    }
};

// Emit task deleted event
export const emitTaskDeleted = (io: SocketServer, taskId: string) => {
    io.to('all_users').emit('task:deleted', { id: taskId });
};