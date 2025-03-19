import React, { useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { CheckCircle, XCircle, Calendar, Users } from 'lucide-react';

interface Club {
  _id: string;
  name: string;
  coordinator: string;
  email: string;
  proofDocument: string;
  status: string;
}

interface Event {
  _id: string;
  name: string;
  description: string;
  venue: string;
  startTime: string;
  endTime: string;
  isPaid: boolean;
  price: number;
  clubId: {
    name: string;
    email: string;
  };
  status: string;
}

const AdminDashboard = () => {
  const [pendingClubs, setPendingClubs] = useState<Club[]>([]);
  const [pendingEvents, setPendingEvents] = useState<Event[]>([]);
  const [activeTab, setActiveTab] = useState<'clubs' | 'events'>('clubs');

  useEffect(() => {
    fetchPendingClubs();
    fetchPendingEvents();
  }, []);

  const fetchPendingClubs = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/admin/clubs/pending', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPendingClubs(response.data);
    } catch (error) {
      toast.error('Failed to fetch pending clubs');
    }
  };

  const fetchPendingEvents = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/admin/events/pending', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPendingEvents(response.data);
    } catch (error) {
      toast.error('Failed to fetch pending events');
    }
  };

  const handleClubStatusUpdate = async (clubId: string, status: 'approved' | 'rejected') => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `http://localhost:5000/api/admin/clubs/${clubId}/status`,
        { status },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`Club ${status}`);
      fetchPendingClubs();
    } catch (error) {
      toast.error('Failed to update club status');
    }
  };

  const handleEventStatusUpdate = async (eventId: string, status: 'approved' | 'rejected') => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `http://localhost:5000/api/admin/events/${eventId}/status`,
        { status },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`Event ${status}`);
      fetchPendingEvents();
    } catch (error) {
      toast.error('Failed to update event status');
    }
  };

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Admin Dashboard</h1>
        
        <div className="mb-6">
          <div className="sm:hidden">
            <select
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
              value={activeTab}
              onChange={(e) => setActiveTab(e.target.value as 'clubs' | 'events')}
            >
              <option value="clubs">Pending Clubs</option>
              <option value="events">Pending Events</option>
            </select>
          </div>
          <div className="hidden sm:block">
            <nav className="flex space-x-4">
              <button
                onClick={() => setActiveTab('clubs')}
                className={`px-3 py-2 rounded-md text-sm font-medium ${
                  activeTab === 'clubs'
                    ? 'bg-indigo-100 text-indigo-700'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <Users className="inline-block h-5 w-5 mr-2" />
                Pending Clubs
              </button>
              <button
                onClick={() => setActiveTab('events')}
                className={`px-3 py-2 rounded-md text-sm font-medium ${
                  activeTab === 'events'
                    ? 'bg-indigo-100 text-indigo-700'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <Calendar className="inline-block h-5 w-5 mr-2" />
                Pending Events
              </button>
            </nav>
          </div>
        </div>

        {activeTab === 'clubs' && (
          <div className="bg-white shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200">
              {pendingClubs.map((club) => (
                <li key={club._id} className="px-6 py-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-medium text-gray-900">{club.name}</h3>
                      <p className="text-sm text-gray-500">Coordinator: {club.coordinator}</p>
                      <p className="text-sm text-gray-500">Email: {club.email}</p>
                    </div>
                    <div className="flex space-x-4">
                      <button
                        onClick={() => handleClubStatusUpdate(club._id, 'approved')}
                        className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Approve
                      </button>
                      <button
                        onClick={() => handleClubStatusUpdate(club._id, 'rejected')}
                        className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-red-600 hover:bg-red-700"
                      >
                        <XCircle className="h-4 w-4 mr-2" />
                        Reject
                      </button>
                    </div>
                  </div>
                </li>
              ))}
              {pendingClubs.length === 0 && (
                <li className="px-6 py-4 text-center text-gray-500">
                  No pending club requests
                </li>
              )}
            </ul>
          </div>
        )}

        {activeTab === 'events' && (
          <div className="bg-white shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200">
              {pendingEvents.map((event) => (
                <li key={event._id} className="px-6 py-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-medium text-gray-900">{event.name}</h3>
                      <p className="text-sm text-gray-500">Club: {event.clubId.name}</p>
                      <p className="text-sm text-gray-500">Venue: {event.venue}</p>
                      <p className="text-sm text-gray-500">
                        Time: {new Date(event.startTime).toLocaleString()} - {new Date(event.endTime).toLocaleString()}
                      </p>
                      <p className="text-sm text-gray-500">
                        {event.isPaid ? `Paid Event (₹${event.price})` : 'Free Event'}
                      </p>
                    </div>
                    <div className="flex space-x-4">
                      <button
                        onClick={() => handleEventStatusUpdate(event._id, 'approved')}
                        className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Approve
                      </button>
                      <button
                        onClick={() => handleEventStatusUpdate(event._id, 'rejected')}
                        className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-red-600 hover:bg-red-700"
                      >
                        <XCircle className="h-4 w-4 mr-2" />
                        Reject
                      </button>
                    </div>
                  </div>
                </li>
              ))}
              {pendingEvents.length === 0 && (
                <li className="px-6 py-4 text-center text-gray-500">
                  No pending event requests
                </li>
              )}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;