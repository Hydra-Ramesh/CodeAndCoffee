import { Request, Response } from 'express';
import axios from 'axios';

export const chatWithTutor = async (req: Request, res: Response): Promise<void> => {
  try {
    const { courseId, query } = req.body;

    if (!courseId || !query) {
      res.status(400).json({ error: 'courseId and query are required' });
      return;
    }

    const response = await axios.post('http://localhost:8000/chat', {
      courseId,
      query,
    });

    res.status(200).json(response.data);
  } catch (error: any) {
    console.error('Error in chat proxy:', error.message);
    res.status(500).json({ error: 'AI Service is currently unavailable or failed.' });
  }
};
