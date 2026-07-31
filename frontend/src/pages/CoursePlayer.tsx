import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuthStore } from '../store/authStore';

// We mock the full structure for now since the backend getCourseById isn't fully populating modules deeply yet,
// but we'll build the UI to handle it.
const CoursePlayer = () => {
  const { id } = useParams();
  const { accessToken } = useAuthStore();
  const navigate = useNavigate();

  const [course, setCourse] = useState<any>(null);
  const [activeLesson, setActiveLesson] = useState<any>(null);
  const [progress, setProgress] = useState<any[]>([]);

  // AI Chat State
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatQuery, setChatQuery] = useState('');
  const [chatHistory, setChatHistory] = useState<{role: string, text: string}[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);

  // Assignment Submission State
  const [submissionAnswers, setSubmissionAnswers] = useState<{[key: string]: string}>({});
  const [submissionResults, setSubmissionResults] = useState<{[key: string]: any}>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (id) {
      fetchCourseDetails();
      fetchProgress();
    }
  }, [id]);

  useEffect(() => {
    if (activeLesson?.assignments) {
      activeLesson.assignments.forEach((assignment: any) => {
        fetchSubmission(assignment._id);
      });
    }
  }, [activeLesson]);

  const fetchSubmission = async (assignmentId: string) => {
    try {
      const response = await axios.get(`http://localhost:3000/api/v1/submissions/${assignmentId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      setSubmissionResults(prev => ({
        ...prev,
        [assignmentId]: response.data
      }));
    } catch (error) {
      // 404 just means no submission yet, which is fine
    }
  };

  const fetchCourseDetails = async () => {
    try {
      const response = await axios.get(`http://localhost:3000/api/v1/courses/${id}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      setCourse(response.data);
      // Auto select first lesson if exists
      if (response.data.modules?.length > 0 && response.data.modules[0].lessons?.length > 0) {
        setActiveLesson(response.data.modules[0].lessons[0]);
      }
    } catch (error) {
      console.error('Failed to fetch course details:', error);
    }
  };

  const fetchProgress = async () => {
    try {
      const response = await axios.get(`http://localhost:3000/api/v1/enrollments/progress/${id}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      setProgress(response.data);
    } catch (error) {
      console.error('Failed to fetch progress:', error);
    }
  };

  const markLessonComplete = async (lessonId: string) => {
    try {
      await axios.post(
        'http://localhost:3000/api/v1/enrollments/progress',
        { courseId: id, lessonId, completed: true },
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      fetchProgress();
    } catch (error) {
      console.error('Failed to mark complete:', error);
    }
  };

  const isLessonComplete = (lessonId: string) => {
    return progress.some((p) => p.lessonId === lessonId && p.completed);
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatQuery.trim()) return;

    const userMessage = { role: 'user', text: chatQuery };
    setChatHistory((prev) => [...prev, userMessage]);
    setChatQuery('');
    setIsChatLoading(true);

    try {
      const response = await axios.post(
        'http://localhost:3000/api/v1/chat',
        { courseId: id, query: userMessage.text },
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      setChatHistory((prev) => [...prev, { role: 'ai', text: response.data.answer }]);
    } catch (error) {
      console.error('Chat error:', error);
      setChatHistory((prev) => [...prev, { role: 'ai', text: 'Sorry, I am having trouble connecting to the knowledge base right now.' }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleAssignmentSubmit = async (assignmentId: string, description: string) => {
    const answer = submissionAnswers[assignmentId];
    if (!answer || !answer.trim()) return;

    setIsSubmitting(true);
    try {
      const response = await axios.post(
        'http://localhost:3000/api/v1/submissions',
        { 
          courseId: id,
          assignmentId,
          assignmentDescription: description,
          answer
        },
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      
      setSubmissionResults(prev => ({
        ...prev,
        [assignmentId]: response.data.submission
      }));
    } catch (error) {
      console.error('Submission error:', error);
      alert('Failed to submit assignment. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!course) return <div className="p-10 text-center">Loading Course...</div>;

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar - Course Curriculum */}
      <div className="w-80 bg-white border-r overflow-y-auto">
        <div className="p-4 border-b">
          <button onClick={() => navigate('/')} className="text-sm text-blue-600 mb-2 hover:underline">
            &larr; Back to Dashboard
          </button>
          <h2 className="font-bold text-lg">{course.title}</h2>
        </div>
        
        <div className="p-4">
          {course.modules?.length === 0 ? (
            <p className="text-gray-500 text-sm">No modules available yet.</p>
          ) : (
            course.modules?.map((module: any, mIdx: number) => (
              <div key={mIdx} className="mb-4">
                <h3 className="font-bold text-gray-700 text-sm mb-2">{module.title}</h3>
                <ul className="space-y-1">
                  {module.lessons?.map((lesson: any, lIdx: number) => {
                    const completed = isLessonComplete(lesson._id);
                    const isActive = activeLesson?._id === lesson._id;
                    
                    return (
                      <li 
                        key={lIdx} 
                        className={`p-2 rounded cursor-pointer text-sm flex items-center justify-between ${isActive ? 'bg-blue-50 text-blue-700 font-medium' : 'hover:bg-gray-100 text-gray-600'}`}
                        onClick={() => setActiveLesson(lesson)}
                      >
                        <span>{lIdx + 1}. {lesson.title}</span>
                        {completed && <span className="text-green-500 text-xs">✔</span>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-y-auto">
        <div className="bg-gray-900 text-white flex-1 p-10 flex flex-col items-center justify-center min-h-[400px]">
          {activeLesson?.videoUrl ? (
            <div className="w-full max-w-4xl aspect-video bg-black rounded flex items-center justify-center">
              <span className="text-gray-500">[ Video Player Placeholder for {activeLesson.videoUrl} ]</span>
            </div>
          ) : (
            <div className="w-full max-w-4xl aspect-video bg-gray-800 rounded flex items-center justify-center">
              <span className="text-gray-400">No video available for this lesson.</span>
            </div>
          )}
        </div>

        <div className="p-10 max-w-4xl w-full mx-auto bg-white flex-1">
          {activeLesson ? (
            <div>
              <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold">{activeLesson.title}</h1>
                {!isLessonComplete(activeLesson._id) && (
                  <button 
                    onClick={() => markLessonComplete(activeLesson._id)}
                    className="bg-green-600 text-white px-4 py-2 rounded font-bold hover:bg-green-700"
                  >
                    Mark as Complete
                  </button>
                )}
              </div>
              <div className="prose max-w-none text-gray-700">
                <p>{activeLesson.description}</p>
                {activeLesson.content && <p className="mt-4 whitespace-pre-wrap">{activeLesson.content}</p>}
              </div>

              {activeLesson.assignments?.length > 0 && (
                <div className="mt-10 border-t pt-6">
                  <h3 className="font-bold text-xl mb-4">Assignments</h3>
                  <ul className="space-y-4">
                    {activeLesson.assignments.map((assignment: any, aIdx: number) => (
                      <li key={aIdx} className="p-4 border rounded bg-gray-50 flex flex-col">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <h4 className="font-bold">{assignment.title}</h4>
                            <p className="text-sm text-gray-600">{assignment.description}</p>
                          </div>
                          {assignment.pdfUrl && (
                            <a href={assignment.pdfUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 font-bold text-sm hover:underline">
                              View PDF
                            </a>
                          )}
                        </div>
                        
                        {/* Submission Area */}
                        <div className="mt-2 pt-2 border-t">
                          {submissionResults[assignment._id] ? (
                            <div className="bg-blue-50 p-3 rounded border border-blue-100">
                              <h5 className="font-bold text-blue-800 text-sm mb-1">AI Evaluation Result</h5>
                              <p className="text-sm font-semibold mb-2">Score: {submissionResults[assignment._id].aiScore}/100</p>
                              <div className="text-sm text-gray-700 whitespace-pre-wrap">{submissionResults[assignment._id].aiFeedback}</div>
                            </div>
                          ) : (
                            <div className="flex flex-col gap-2">
                              <textarea 
                                className="w-full border p-2 rounded text-sm" 
                                rows={3} 
                                placeholder="Type your answer here..."
                                value={submissionAnswers[assignment._id] || ''}
                                onChange={(e) => setSubmissionAnswers(prev => ({...prev, [assignment._id]: e.target.value}))}
                                disabled={isSubmitting}
                              ></textarea>
                              <button 
                                onClick={() => handleAssignmentSubmit(assignment._id, assignment.description)}
                                disabled={isSubmitting}
                                className="bg-blue-600 text-white px-4 py-1.5 rounded text-sm font-bold self-end hover:bg-blue-700 disabled:opacity-50"
                              >
                                {isSubmitting ? 'Evaluating...' : 'Submit Answer'}
                              </button>
                            </div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <p className="text-gray-500 text-center mt-20">Select a lesson from the curriculum to begin.</p>
          )}
        </div>
        {/* AI Tutor Chat Widget */}
      <div className="fixed bottom-4 right-4 z-50">
        {!isChatOpen ? (
          <button 
            onClick={() => setIsChatOpen(true)}
            className="bg-blue-600 text-white rounded-full p-4 shadow-lg hover:bg-blue-700 transition"
          >
            💬 Ask AI Tutor
          </button>
        ) : (
          <div className="bg-white border rounded-lg shadow-xl w-80 h-96 flex flex-col">
            <div className="bg-blue-600 text-white p-3 rounded-t-lg flex justify-between items-center">
              <span className="font-bold">AI Tutor</span>
              <button onClick={() => setIsChatOpen(false)} className="text-white hover:text-gray-200">
                ✖
              </button>
            </div>
            <div className="flex-1 p-3 overflow-y-auto bg-gray-50 flex flex-col gap-2">
              {chatHistory.map((msg, idx) => (
                <div key={idx} className={`p-2 rounded max-w-[85%] ${msg.role === 'user' ? 'bg-blue-100 self-end text-blue-900' : 'bg-gray-200 self-start text-gray-800'}`}>
                  {msg.text}
                </div>
              ))}
              {isChatLoading && <div className="p-2 rounded bg-gray-200 self-start text-gray-800 animate-pulse">Thinking...</div>}
            </div>
            <form onSubmit={handleChatSubmit} className="p-2 border-t flex gap-2">
              <input 
                type="text" 
                value={chatQuery}
                onChange={(e) => setChatQuery(e.target.value)}
                placeholder="Ask about this course..."
                className="flex-1 border p-2 rounded outline-none text-sm"
                disabled={isChatLoading}
              />
              <button type="submit" disabled={isChatLoading} className="bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700">
                Send
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
    </div>
  );
};

export default CoursePlayer;
