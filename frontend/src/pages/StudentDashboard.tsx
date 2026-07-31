import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuthStore } from '../store/authStore';

interface Course {
  _id: string;
  title: string;
  description: string;
  price: number;
}

const StudentDashboard = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const { accessToken } = useAuthStore();

  useEffect(() => {
    fetchCourses();
  }, []);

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

  return (
    <div className="p-10 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Browse Courses</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {courses.length === 0 ? (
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
                <button className="text-sm bg-primary text-white px-3 py-1 rounded font-bold hover:bg-opacity-90">
                  Enroll
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default StudentDashboard;
