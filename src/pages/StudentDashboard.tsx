import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { MapPin, Clock, Users, IndianRupee } from 'lucide-react';

interface Event {
  _id: string;
  name: string;
  description: string;
  venue: string;
  startTime: string;
  endTime: string;
  poster: string;
  isPaid: boolean;
  price: number;
  maxParticipants: number;
  registeredStudents: Array<{
    student: string;
  }>;
}

const StudentDashboard = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/events');
      setEvents(response.data);
    } catch (error) {
      toast.error('Failed to fetch events');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Upcoming Events</h1>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <div
              key={event._id}
              className="bg-white overflow-hidden shadow-lg rounded-lg cursor-pointer transform transition-transform duration-200 hover:scale-105"
              onClick={() => navigate(`/event/${event._id}`)}
            >
              <img
                src={`http://localhost:5000/${event.poster}`}
                alt={event.name}
                className="w-full h-48 object-cover"
              />
              <div className="p-6">
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{event.name}</h3>
                <p className="text-gray-600 text-sm mb-4 line-clamp-2">{event.description}</p>
                
                <div className="space-y-2">
                  <div className="flex items-center text-sm text-gray-500">
                    <MapPin className="h-4 w-4 mr-2" />
                    {event.venue}
                  </div>
                  <div className="flex items-center text-sm text-gray-500">
                    <Clock className="h-4 w-4 mr-2" />
                    {new Date(event.startTime).toLocaleString()}
                  </div>
                  <div className="flex items-center text-sm text-gray-500">
                    <Users className="h-4 w-4 mr-2" />
                    {event.registeredStudents.length} / {event.maxParticipants} registered
                  </div>
                  {event.isPaid && (
                    <div className="flex items-center text-sm text-gray-500">
                      <IndianRupee className="h-4 w-4 mr-2" />
                      ₹{event.price}
                    </div>
                  )}
                </div>

                <button
                  className="mt-4 w-full bg-indigo-600 text-white py-2 px-4 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/event/${event._id}/register`);
                  }}
                  disabled={event.registeredStudents.length >= event.maxParticipants}
                >
                  {event.registeredStudents.length >= event.maxParticipants
                    ? 'Event Full'
                    : 'Register Now'}
                </button>
              </div>
            </div>
          ))}
        </div>

        {events.length === 0 && (
          <div className="text-center py-12">
            <h3 className="text-xl font-medium text-gray-900">No events available</h3>
            <p className="mt-2 text-gray-600">Check back later for upcoming events.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentDashboard;