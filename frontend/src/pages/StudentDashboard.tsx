import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuthStore } from '../store/authStore';
import { useNavigate } from 'react-router-dom';

interface Course {
  _id: string;
  title: string;
  description: string;
  price: number;
}

const StudentDashboard = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrolledCourses, setEnrolledCourses] = useState<Course[]>([]);
  const [activeTab, setActiveTab] = useState<'available' | 'enrolled'>('available');
  const { accessToken } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    if (activeTab === 'available') {
      fetchCourses();
    } else {
      fetchMyEnrollments();
    }
  }, [activeTab]);

  const fetchCourses = async () => {
    try {
      const response = await axios.get('http://localhost:3000/api/v1/courses', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      setCourses(response.data);
    } catch (error) {
      console.error('Failed to fetch courses:', error);
    }
  };

  const fetchMyEnrollments = async () => {
    try {
      const response = await axios.get('http://localhost:3000/api/v1/enrollments/me', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      setEnrolledCourses(response.data);
    } catch (error) {
      console.error('Failed to fetch enrollments:', error);
    }
  };

  const handleEnroll = async (courseId: string) => {
    try {
      await axios.post(
        'http://localhost:3000/api/v1/enrollments',
        { courseId },
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      alert('Successfully enrolled!');
      setActiveTab('enrolled');
    } catch (error: any) {
      console.error('Enrollment failed:', error);
      alert(error.response?.data?.error || 'Enrollment failed');
    }
  };

  return (
    <div className="p-10 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Student Dashboard</h1>
        <div className="space-x-4">
          <button 
            className={`font-bold pb-2 ${activeTab === 'available' ? 'border-b-2 border-primary text-primary' : 'text-gray-500'}`}
            onClick={() => setActiveTab('available')}
          >
            Available Courses
          </button>
          <button 
            className={`font-bold pb-2 ${activeTab === 'enrolled' ? 'border-b-2 border-primary text-primary' : 'text-gray-500'}`}
            onClick={() => setActiveTab('enrolled')}
          >
            My Enrollments
          </button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {activeTab === 'available' ? (
          courses.length === 0 ? (
            <p className="text-gray-500">No courses available right now.</p>
          ) : (
            courses.map((course) => (
              <div key={course._id} className="bg-white border rounded-lg shadow hover:shadow-md transition p-4 flex flex-col justify-between">
                <div>
                  <div className="h-32 bg-gray-200 rounded mb-4 flex items-center justify-center text-gray-400">
                    No Thumbnail
                  </div>
                  <h3 className="font-bold text-lg text-gray-800 line-clamp-1">{course.title}</h3>
                  <p className="text-sm text-gray-600 mt-2 line-clamp-2">{course.description}</p>
                </div>
                <div className="mt-4 flex justify-between items-center border-t pt-4">
                  <span className="font-bold text-lg text-gray-900">${course.price}</span>
                  <button 
                    onClick={() => handleEnroll(course._id)}
                    className="text-sm bg-primary text-white px-3 py-1 rounded font-bold hover:bg-opacity-90"
                  >
                    Enroll
                  </button>
                </div>
              </div>
            ))
          )
        ) : (
          enrolledCourses.length === 0 ? (
            <p className="text-gray-500">You are not enrolled in any courses yet.</p>
          ) : (
            enrolledCourses.map((course) => (
              <div key={course._id} className="bg-white border rounded-lg shadow hover:shadow-md transition p-4 flex flex-col justify-between">
                <div>
                  <div className="h-32 bg-gray-200 rounded mb-4 flex items-center justify-center text-gray-400">
                    No Thumbnail
                  </div>
                  <h3 className="font-bold text-lg text-gray-800 line-clamp-1">{course.title}</h3>
                </div>
                <div className="mt-4 flex justify-end items-center border-t pt-4">
                  <button 
                    onClick={() => navigate(`/player/${course._id}`)}
                    className="w-full text-center text-sm bg-blue-600 text-white px-3 py-2 rounded font-bold hover:bg-blue-700"
                  >
                    Go to Course
                  </button>
                </div>
              </div>
            ))
          )
        )}
      </div>
    </div>
  );
};

export default StudentDashboard;
