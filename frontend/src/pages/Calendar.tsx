import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuthStore } from '../store/authStore';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

interface LiveClass {
  id: string;
  title: string;
  description: string;
  startTime: string;
  endTime: string;
  status: string;
  teacher?: { name: string };
  courseId: string;
}

const Calendar = () => {
  const [events, setEvents] = useState<LiveClass[]>([]);
  const { accessToken, user } = useAuthStore();
  const navigate = useNavigate();

  // For Teachers scheduling a new class
  const [showScheduleForm, setShowScheduleForm] = useState(false);
  const [newClass, setNewClass] = useState({
    title: '',
    description: '',
    courseId: '',
    startTime: '',
    endTime: '',
  });

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const response = await axios.get('http://localhost:3000/api/v1/liveclasses/calendar', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      setEvents(response.data);
    } catch (error) {
      console.error('Failed to fetch calendar events:', error);
    }
  };

  const handleScheduleClass = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:3000/api/v1/liveclasses', newClass, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      setShowScheduleForm(false);
      setNewClass({ title: '', description: '', courseId: '', startTime: '', endTime: '' });
      fetchEvents();
    } catch (error) {
      console.error('Failed to schedule class:', error);
    }
  };

  return (
    <div className="p-10 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Live Class Calendar</h1>
        {user?.role === 'TEACHER' && (
          <button 
            onClick={() => setShowScheduleForm(!showScheduleForm)}
            className="bg-primary text-white px-4 py-2 rounded font-bold hover:bg-opacity-90"
          >
            {showScheduleForm ? 'Cancel' : 'Schedule Class'}
          </button>
        )}
      </div>

      {showScheduleForm && (
        <div className="bg-white p-6 shadow rounded-lg mb-10 border border-blue-100">
          <h2 className="text-xl font-semibold mb-4">Schedule a Live Class</h2>
          <form onSubmit={handleScheduleClass} className="space-y-4">
            <input
              type="text"
              placeholder="Class Title"
              className="w-full border p-2 rounded"
              value={newClass.title}
              onChange={(e) => setNewClass({ ...newClass, title: e.target.value })}
              required
            />
            <input
              type="text"
              placeholder="Course ID (MongoDB ID)"
              className="w-full border p-2 rounded"
              value={newClass.courseId}
              onChange={(e) => setNewClass({ ...newClass, courseId: e.target.value })}
              required
            />
            <textarea
              placeholder="Description (Optional)"
              className="w-full border p-2 rounded"
              value={newClass.description}
              onChange={(e) => setNewClass({ ...newClass, description: e.target.value })}
            />
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="block text-sm text-gray-600 mb-1">Start Time</label>
                <input
                  type="datetime-local"
                  className="w-full border p-2 rounded"
                  value={newClass.startTime}
                  onChange={(e) => setNewClass({ ...newClass, startTime: e.target.value })}
                  required
                />
              </div>
              <div className="flex-1">
                <label className="block text-sm text-gray-600 mb-1">End Time</label>
                <input
                  type="datetime-local"
                  className="w-full border p-2 rounded"
                  value={newClass.endTime}
                  onChange={(e) => setNewClass({ ...newClass, endTime: e.target.value })}
                  required
                />
              </div>
            </div>
            <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded font-bold hover:bg-green-700">
              Confirm Schedule
            </button>
          </form>
        </div>
      )}

      <div className="space-y-4">
        {events.length === 0 ? (
          <p className="text-gray-500">No live classes scheduled.</p>
        ) : (
          events.map((event) => (
            <div key={event.id} className="bg-white border rounded-lg shadow-sm p-4 flex justify-between items-center hover:shadow-md transition">
              <div>
                <h3 className="font-bold text-lg text-gray-800">{event.title}</h3>
                <p className="text-sm text-gray-500 mt-1">
                  {format(new Date(event.startTime), 'MMM do, yyyy h:mm a')} - {format(new Date(event.endTime), 'h:mm a')}
                </p>
                {event.teacher && <p className="text-xs text-gray-400 mt-1">Teacher: {event.teacher.name}</p>}
                <div className="mt-2">
                  <span className={`text-xs px-2 py-1 rounded font-bold ${
                    event.status === 'LIVE' ? 'bg-red-100 text-red-600 animate-pulse' :
                    event.status === 'COMPLETED' ? 'bg-gray-100 text-gray-600' :
                    'bg-blue-100 text-blue-600'
                  }`}>
                    {event.status}
                  </span>
                </div>
              </div>
              <div>
                {event.status !== 'COMPLETED' && (
                  <button 
                    onClick={() => navigate(`/live/${event.id}`)}
                    className="bg-primary text-white px-4 py-2 rounded font-bold text-sm hover:bg-opacity-90"
                  >
                    {user?.role === 'TEACHER' ? 'Start/Join Class' : 'Join Class'}
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Calendar;
