import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { MapPin, Clock, Users, IndianRupee, Mail, Phone } from 'lucide-react';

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
  contactEmail: string;
  contactPhone: string;
  registeredStudents: Array<{
    student: string;
  }>;
  customFields: Array<{
    label: string;
    type: string;
    required: boolean;
    options?: string[];
  }>;
}

const EventDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEventDetails();
  }, [id]);

  const fetchEventDetails = async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/events/${id}`);
      setEvent(response.data);
    } catch (error) {
      toast.error('Failed to fetch event details');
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

  if (!event) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900">Event not found</h2>
          <p className="mt-2 text-gray-600">The event you're looking for doesn't exist.</p>
        </div>
      </div>
    );
  }

  const isEventFull = event.registeredStudents.length >= event.maxParticipants;

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
      <div className="bg-white shadow-lg rounded-lg overflow-hidden">
        <div className="relative h-96">
          <img
            src={`http://localhost:5000/${event.poster}`}
            alt={event.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-end">
            <div className="p-8 text-white">
              <h1 className="text-4xl font-bold">{event.name}</h1>
              <p className="mt-2 text-lg">{event.description}</p>
            </div>
          </div>
        </div>

        <div className="p-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Event Details</h2>
                <div className="mt-4 space-y-4">
                  <div className="flex items-center text-gray-600">
                    <MapPin className="h-5 w-5 mr-3" />
                    <span>{event.venue}</span>
                  </div>
                  <div className="flex items-center text-gray-600">
                    <Clock className="h-5 w-5 mr-3" />
                    <span>
                      {new Date(event.startTime).toLocaleString()} - {new Date(event.endTime).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center text-gray-600">
                    <Users className="h-5 w-5 mr-3" />
                    <span>
                      {event.registeredStudents.length} / {event.maxParticipants} participants registered
                    </span>
                  </div>
                  {event.isPaid && (
                    <div className="flex items-center text-gray-600">
                      <IndianRupee className="h-5 w-5 mr-3" />
                      <span>₹{event.price}</span>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <h2 className="text-2xl font-bold text-gray-900">Contact Information</h2>
                <div className="mt-4 space-y-4">
                  <div className="flex items-center text-gray-600">
                    <Mail className="h-5 w-5 mr-3" />
                    <a href={`mailto:${event.contactEmail}`} className="hover:text-indigo-600">
                      {event.contactEmail}
                    </a>
                  </div>
                  <div className="flex items-center text-gray-600">
                    <Phone className="h-5 w-5 mr-3" />
                    <a href={`tel:${event.contactPhone}`} className="hover:text-indigo-600">
                      {event.contactPhone}
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 p-6 rounded-lg">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Registration</h2>
              {isEventFull ? (
                <div className="text-center py-8">
                  <h3 className="text-xl font-medium text-gray-900">Event is Full</h3>
                  <p className="mt-2 text-gray-600">
                    Sorry, all spots for this event have been filled.
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-gray-600 mb-6">
                    {event.isPaid
                      ? `Registration fee: ₹${event.price}`
                      : 'This is a free event'}
                  </p>
                  <button
                    onClick={() => navigate(`/event/${event._id}/register`)}
                    className="w-full bg-indigo-600 text-white py-3 px-4 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                  >
                    Register Now
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EventDetails;