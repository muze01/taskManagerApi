import { Request, Response } from 'express';
import Task from '../models/Task';
import User from '../models/User';
import redisClient from '../config/redisClient';
import { io } from "../server";
import {
    emitTaskCreated,
    emitTaskUpdated,
    emitTaskDeleted,
} from "../sockets/taskSocket";
import { scheduleTaskReminder } from "../services/taskQueue";
import { clearTaskCache, clearSpecificTaskCache } from '../services/cacheService';

export const createTask = async (req: Request, res: Response): Promise<void> => {
    try {
        const { title, description, priority, dueDate, assignedTo } = req.body;
        console.log("Create task func, request obj view", req);
        const creator = await User.findOne({ username: req.user }).exec();
        if (!creator) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        const assignedUser = await User.findById(assignedTo);
        if (!assignedUser) {
            res.status(404).json({ message: 'Assigned user not found' });
            return;
        }

        const task = await Task.create({
            title,
            description,
            priority,
            dueDate,
            assignedTo,
            createdBy: creator._id
        });
        
        // await redisClient.del('tasks:all');
        await clearTaskCache();
        
        if (dueDate) {
            await scheduleTaskReminder(task._id.toString(), new Date(dueDate));
        }

        emitTaskCreated(io, task);

        res.status(201).json(task);
    } catch (error) {
        res
        .status(500)
        .json({
            message:
            error instanceof Error ? error.message : "Server error",
        });
        console.error(error);
    }
};

// Get all tasks with pagination & filtering
export const getTasks = async (req: Request, res: Response): Promise<void> => {
    try {
        const { status, priority, page = 1, limit = 10, sort = '-createdAt' } = req.query;

        // Build query
        const query: any = {};
        if (status) query.status = status;
        if (priority) query.priority = priority;

        // Check cache
        const cacheKey = `tasks:${JSON.stringify(query)}:${page}:${limit}:${sort}`;
        const cached = await redisClient.get(cacheKey);
        
        if (cached) {
            res.json(JSON.parse(cached));
            return;
        }

        // Pagination
        const skip = (Number(page) - 1) * Number(limit);

        const tasks = await Task.find(query)
            .populate('assignedTo', 'username email')
            .populate('createdBy', 'username')
            .sort(sort as string)
            .skip(skip)
            .limit(Number(limit)).exec();

        const total = await Task.countDocuments(query).exec();

        const result = {
            tasks,
            pagination: {
                page: Number(page),
                limit: Number(limit),
                total,
                pages: Math.ceil(total / Number(limit))
            }
        };

        // Cache for 5 minutes
        await redisClient.setex(cacheKey, 300, JSON.stringify(result));

        res.json(result);
    } catch (error) {
        res
        .status(500)
        .json({
            message:
            error instanceof Error ? error.message : "Server error",
        });
        console.error(error);
    }
};

// Get single task
export const getTask = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const cacheKey = `task:${id}`;
        const cached = await redisClient.get(cacheKey);

        if (cached) {
        res.json(JSON.parse(cached));
        return;
        }

        const task = await Task.findById(id)
            .populate("assignedTo", "username email")
            .populate("createdBy", "username email")
            .exec();

        if (!task) {
            res.status(404).json({ message: 'Task not found' });
            return;
        }

        // Cache for 5 minutes
        await redisClient.setex(cacheKey, 300, JSON.stringify(task));

        res.json(task);
    } catch (error) {
        res
        .status(500)
        .json({
            message:
            error instanceof Error ? error.message : "Server error",
        });
        console.error(error);
    }
};

// Update task
export const updateTask = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const task = await Task.findByIdAndUpdate(
            id,
            req.body,
            { new: true, runValidators: true }
        ).exec();

        if (!task) {
            res.status(404).json({ message: 'Task not found' });
            return;
        }

        emitTaskUpdated(io, task);
        // Invalidate cache
        // await redisClient.del('tasks:all');
        await clearTaskCache();
        await clearSpecificTaskCache(`${id}`);

        res.json(task);
    } catch (error) {
        res
        .status(500)
        .json({
            message:
            error instanceof Error ? error.message : "Server error",
        });
        console.error(error);
    }
};

// Delete task
export const deleteTask = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const task = await Task.findByIdAndDelete(id)
            .exec();

        if (!task) {
            res.status(404).json({ message: 'Task not found' });
            return;
        }

        emitTaskDeleted(io, req.params.id as string);
        // Invalidate cache
        // await redisClient.del('tasks:all');
        await clearSpecificTaskCache(`${id}`);
        await clearTaskCache();

        res.sendStatus(204);
    } catch (error) {
        res
        .status(500)
        .json({
            message:
            error instanceof Error ? error.message : "Server error",
        });
        console.error(error);
    }
};

export const uploadAttachment = async (req: Request, res: Response): Promise<void> => {
    try {
        if (!req.file) {
            res.status(400).json({ message: 'No file uploaded' });
            return;
        }

        const task = await Task.findById(req.params.id).exec();
        if (!task) {
            res.status(404).json({ message: 'Task not found' });
            return;
        }

        // Add file path to attachments array
        const filePath = `/uploads/${req.file.filename}`;
        task.attachments = task.attachments || [];
        task.attachments.push(filePath);
        await task.save();

        res.json({
            message: 'File uploaded successfully',
            file: filePath,
            task
        });
    } catch (error) {
        res
        .status(500)
        .json({
            message:
            error instanceof Error ? error.message : "Server error",
        });
        console.error(error);
    }
};