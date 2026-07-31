import { Worker } from 'bullmq';
import redis from '../config/redis';

export const notificationWorker = new Worker('notifications', async (job) => {
  console.log(`Processing job ${job.id} of type ${job.name}`);
  
  if (job.name === 'enrollment') {
    const { userId, courseId } = job.data;
    // Mock sending email
    console.log(`[Email Service Mock] Sent welcome email to user ${userId} for course ${courseId}`);
  }
  
  if (job.name === 'live_class_scheduled') {
    const { teacherId, courseId, title, startTime } = job.data;
    // Mock sending notifications to all enrolled students
    console.log(`[Notification Service Mock] Notified students of course ${courseId} about new live class: ${title} at ${startTime}`);
  }

  // Simulate some async work
  await new Promise((resolve) => setTimeout(resolve, 500));
  
  console.log(`Job ${job.id} completed successfully`);
}, {
  connection: redis,
});

notificationWorker.on('completed', (job) => {
  console.log(`${job.id} has completed!`);
});

notificationWorker.on('failed', (job, err) => {
  console.log(`${job?.id} has failed with ${err.message}`);
});
