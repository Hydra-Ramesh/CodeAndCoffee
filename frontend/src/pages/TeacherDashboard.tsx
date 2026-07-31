import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuthStore } from '../store/authStore';

interface Course {
  _id: string;
  title: string;
  description: string;
  price: number;
  published: boolean;
}

const TeacherDashboard = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const { accessToken } = useAuthStore();
  const [newCourse, setNewCourse] = useState({ title: '', description: '', price: 0, published: false });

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

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:3000/api/v1/courses', newCourse, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      setNewCourse({ title: '', description: '', price: 0, published: false });
      fetchCourses();
    } catch (error) {
      console.error('Failed to create course:', error);
    }
  };

  return (
    <div className="p-10 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Teacher Dashboard</h1>
      
      <div className="bg-white p-6 shadow rounded-lg mb-10">
        <h2 className="text-xl font-semibold mb-4">Create New Course</h2>
        <form onSubmit={handleCreateCourse} className="space-y-4">
          <input
            type="text"
            placeholder="Course Title"
            className="w-full border p-2 rounded"
            value={newCourse.title}
            onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })}
            required
          />
          <textarea
            placeholder="Course Description"
            className="w-full border p-2 rounded"
            value={newCourse.description}
            onChange={(e) => setNewCourse({ ...newCourse, description: e.target.value })}
            required
          />
          <div className="flex gap-4 items-center">
            <input
              type="number"
              placeholder="Price ($)"
              className="border p-2 rounded w-32"
              value={newCourse.price}
              onChange={(e) => setNewCourse({ ...newCourse, price: Number(e.target.value) })}
            />
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={newCourse.published}
                onChange={(e) => setNewCourse({ ...newCourse, published: e.target.checked })}
              />
              Publish immediately
            </label>
            <button type="submit" className="bg-primary text-white px-4 py-2 rounded font-bold hover:bg-opacity-90">
              Create Course
            </button>
          </div>
        </form>
      </div>

      <h2 className="text-xl font-semibold mb-4">Your Courses</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses.map((course) => (
          <div key={course._id} className="bg-white border rounded-lg shadow-sm p-4 flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-lg text-gray-800">{course.title}</h3>
              <p className="text-sm text-gray-600 mt-2 line-clamp-3">{course.description}</p>
            </div>
            <div className="mt-4 flex justify-between items-center">
              <span className="font-bold text-green-600">${course.price}</span>
              <span className={`text-xs px-2 py-1 rounded ${course.published ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                {course.published ? 'Published' : 'Draft'}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TeacherDashboard;
