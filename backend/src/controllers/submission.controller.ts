import { Request, Response } from 'express';
import prisma from '../config/prisma';
import axios from 'axios';

export const submitAssignment = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.id;
    const { courseId, assignmentId, assignmentDescription, answer } = req.body;

    if (!courseId || !assignmentId || !assignmentDescription || !answer) {
      res.status(400).json({ error: 'courseId, assignmentId, assignmentDescription, and answer are required' });
      return;
    }

    // Call AI Service for grading
    let aiScore = 0;
    let aiFeedback = "Feedback could not be generated.";

    try {
      const response = await axios.post('http://localhost:8000/grade', {
        assignment_description: assignmentDescription,
        student_answer: answer,
      });
      aiScore = response.data.score;
      aiFeedback = response.data.feedback;
    } catch (aiError: any) {
      console.error('Error calling AI grader:', aiError.message);
      // We proceed even if AI fails, just save with null/default
    }

    const submission = await prisma.submission.upsert({
      where: {
        userId_assignmentId: {
          userId,
          assignmentId,
        },
      },
      update: {
        answer,
        aiScore,
        aiFeedback,
        submittedAt: new Date(),
      },
      create: {
        userId,
        courseId,
        assignmentId,
        answer,
        aiScore,
        aiFeedback,
      },
    });

    res.status(201).json({ message: 'Assignment submitted and graded', submission });
  } catch (error) {
    console.error('Error submitting assignment:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getSubmission = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.id;
    const { assignmentId } = req.params;

    const submission = await prisma.submission.findUnique({
      where: {
        userId_assignmentId: {
          userId,
          assignmentId,
        },
      },
    });

    if (!submission) {
      res.status(404).json({ error: 'Submission not found' });
      return;
    }

    res.status(200).json(submission);
  } catch (error) {
    console.error('Error fetching submission:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
