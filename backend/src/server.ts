import app from './app';
import dotenv from 'dotenv';
import connectMongo from './config/mongoose';
import prisma from './config/prisma';
import './config/redis'; // Initializes redis connection
import './jobs/notificationWorker'; // Initializes the BullMQ worker

dotenv.config();

import { initSocket } from './config/socket';

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectMongo();
    await prisma.$connect();
    console.log('Prisma connected successfully to PostgreSQL');
    
    const server = app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });

    // Initialize Socket.io
    initSocket(server);

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (err: Error) => {
      console.log('UNHANDLED REJECTION! 💥 Shutting down...');
      console.log(err.name, err.message);
      server.close(() => {
        process.exit(1);
      });
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

