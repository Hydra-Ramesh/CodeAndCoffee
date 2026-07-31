import { Queue } from 'bullmq';
import redis from '../config/redis';

export const notificationQueue = new Queue('notifications', {
  connection: redis,
});

export const addNotificationJob = async (type: string, data: any) => {
  await notificationQueue.add(type, data, {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000,
    },
  });
};
