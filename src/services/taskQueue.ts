import Queue from 'bull';
import Task from '../models/Task';
import User from '../models/User';
import { sendTaskReminderEmail } from './emailService';

// Create queue
export const taskReminderQueue = new Queue('task-reminders', {
    redis: {
        host: process.env.REDIS_HOST || 'localhost',
        port: Number(process.env.REDIS_PORT) || 6337
    }
});

// Process jobs
taskReminderQueue.process(async (job) => {
    const { taskId } = job.data;

    try {
        const task = await Task.findById(taskId).populate('assignedTo');
        
        if (!task || !task.assignedTo) {
            console.log('Task or assigned user not found');
            return;
        }

        const user = task.assignedTo as any;
        
        await sendTaskReminderEmail(
            user.email,
            task.title,
            task.dueDate as Date
        );

        console.log(`Reminder sent for task: ${task.title}`);
    } catch (error) {
        console.error('Job processing error:', error);
        throw error; // Retry
    }
});

// Schedule reminder (call this when creating/updating task with dueDate)
export const scheduleTaskReminder = async (taskId: string, dueDate: Date) => {
    // Send reminder 24 hours before due date
    const reminderTime = new Date(dueDate);
    reminderTime.setHours(reminderTime.getHours() - 24);

    const delay = reminderTime.getTime() - Date.now();

    if (delay > 0) {
        const result = await taskReminderQueue.add(
            { taskId },
            {
                delay,
                attempts: 3,
                backoff: {
                    type: 'exponential',
                    delay: 2000
                }
            }
        );
        console.log(`Reminder scheduled for task .. Id: ${taskId} \n ${result} \n.. delete result const when done with this`);
    }
};