import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Plus, Calendar, Users, QrCode, Clock, MapPin, IndianRupee, Trash, Edit, X, Lock, Unlock } from 'lucide-react';
import QrReader from 'react-qr-scanner';

interface Event {
  _id: string;
  name: string;
  description: string;
  venue: string;
  startTime: string;
  endTime: string;
  checkInTime: string;
  checkOutTime: string;
  poster: string;
  isPaid: boolean;
  price: number;
  maxParticipants: number;
  status: string;
  registrationStatus: string;
  contactEmail: string;
  contactPhone: string;
  customFields: Array<{
    label: string;
    type: string;
    required: boolean;
    options?: string[];
  }>;
  registeredStudents: Array<{
    student: {
      _id: string;
      name: string;
      email: string;
      rollNo: string;
      department: string;
    };
    ticketId: string;
    registeredAt: string;
    customFieldValues: Record<string, any>;
  }>;
  attendance: Array<{
    student: string;
    checkIn?: string;
    checkOut?: string;
  }>;
}

const ClubDashboard = () => {
  const [events, setEvents] = useState<Event[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [customFields, setCustomFields] = useState<Event['customFields']>([]);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    venue: '',
    startTime: '',
    endTime: '',
    checkInTime: '',
    checkOutTime: '',
    contactEmail: '',
    contactPhone: '',
    maxParticipants: 0,
    isPaid: false,
    price: 0
  });
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/events/club/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setEvents(response.data);
    } catch (error) {
      toast.error('Failed to fetch events');
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const data = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        data.append(key, value.toString());
      });
      if (posterFile) {
        data.append('poster', posterFile);
      }
      data.append('customFields', JSON.stringify(customFields));
      data.append('status', 'approved');

      if (isEditing && selectedEvent) {
        await axios.put(
          `http://localhost:5000/api/events/${selectedEvent._id}`,
          data,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success('Event updated successfully');
      } else {
        await axios.post(
          'http://localhost:5000/api/events',
          data,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success('Event created successfully');
      }

      setShowCreateModal(false);
      resetForm();
      fetchEvents();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create event');
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (!confirm('Are you sure you want to delete this event?')) return;
    
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/events/${eventId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Event deleted successfully');
      fetchEvents();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete event');
    }
  };

  const handleEditEvent = (event: Event) => {
    setSelectedEvent(event);
    setFormData({
      name: event.name,
      description: event.description,
      venue: event.venue,
      startTime: new Date(event.startTime).toISOString().slice(0, 16),
      endTime: new Date(event.endTime).toISOString().slice(0, 16),
      checkInTime: new Date(event.checkInTime).toISOString().slice(0, 16),
      checkOutTime: new Date(event.checkOutTime).toISOString().slice(0, 16),
      contactEmail: event.contactEmail,
      contactPhone: event.contactPhone,
      maxParticipants: event.maxParticipants,
      isPaid: event.isPaid,
      price: event.price
    });
    setCustomFields(event.customFields);
    setIsEditing(true);
    setShowCreateModal(true);
  };

  const handleScan = async (data: { text: string } | null) => {
    if (!data || !selectedEvent) return;

    try {
      const token = localStorage.getItem('token');
      const ticketId = data.text;
      
      const now = new Date();
      const checkInTime = new Date(selectedEvent.checkInTime);
      const checkOutTime = new Date(selectedEvent.checkOutTime);
      
      let type = 'checkIn';
      if (Math.abs(now.getTime() - checkOutTime.getTime()) < Math.abs(now.getTime() - checkInTime.getTime())) {
        type = 'checkOut';
      }

      await axios.post(
        `http://localhost:5000/api/events/${selectedEvent._id}/attendance`,
        { ticketId, type },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast.success(`${type === 'checkIn' ? 'Check-in' : 'Check-out'} recorded successfully`);
      setShowScannerModal(false);
      fetchEvents();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to record attendance');
    }
  };

  const toggleRegistration = async (eventId: string, currentStatus: string) => {
    try {
      const token = localStorage.getItem('token');
      const newStatus = currentStatus === 'open' ? 'closed' : 'open';
      
      await axios.put(
        `http://localhost:5000/api/events/${eventId}/registration-status`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast.success(`Registration ${newStatus}`);
      fetchEvents();
    } catch (error) {
      toast.error('Failed to update registration status');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      venue: '',
      startTime: '',
      endTime: '',
      checkInTime: '',
      checkOutTime: '',
      contactEmail: '',
      contactPhone: '',
      maxParticipants: 0,
      isPaid: false,
      price: 0
    });
    setCustomFields([]);
    setPosterFile(null);
    setSelectedEvent(null);
    setIsEditing(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const addCustomField = () => {
    setCustomFields([
      ...customFields,
      { label: '', type: 'text', required: false }
    ]);
  };

  const updateCustomField = (index: number, field: Partial<Event['customFields'][0]>) => {
    const updatedFields = [...customFields];
    updatedFields[index] = { ...updatedFields[index], ...field };
    setCustomFields(updatedFields);
  };

  const removeCustomField = (index: number) => {
    setCustomFields(customFields.filter((_, i) => i !== index));
  };

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Club Dashboard</h1>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
          >
            <Plus className="h-5 w-5 mr-2" />
            Create Event
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <div key={event._id} className="bg-white overflow-hidden shadow-lg rounded-lg">
              <img
                src={`http://localhost:5000/${event.poster}`}
                alt={event.name}
                className="w-full h-48 object-cover"
              />
              <div className="p-6">
                <div className="flex justify-between items-start">
                  <h3 className="text-lg font-medium text-gray-900">{event.name}</h3>
                  <span className={`px-2 py-1 text-xs rounded-full ${
                    event.status === 'approved' ? 'bg-green-100 text-green-800' :
                    event.status === 'rejected' ? 'bg-red-100 text-red-800' :
                    'bg-yellow-100 text-yellow-800'
                  }`}>
                    {event.status.charAt(0).toUpperCase() + event.status.slice(1)}
                  </span>
                </div>
                <p className="mt-1 text-sm text-gray-500">{event.description}</p>
                
                <div className="mt-4 space-y-2">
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

                <div className="mt-6 flex justify-between">
                  <button
                    onClick={() => toggleRegistration(event._id, event.registrationStatus)}
                    className={`inline-flex items-center px-3 py-2 border rounded-md text-sm font-medium ${
                      event.registrationStatus === 'open'
                        ? 'border-red-300 text-red-700 hover:bg-red-50'
                        : 'border-green-300 text-green-700 hover:bg-green-50'
                    }`}
                  >
                    {event.registrationStatus === 'open' ? (
                      <>
                        <Lock className="h-4 w-4 mr-2" />
                        Close Registration
                      </>
                    ) : (
                      <>
                        <Unlock className="h-4 w-4 mr-2" />
                        Open Registration
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      setSelectedEvent(event);
                      setShowParticipants(true);
                    }}
                    className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                  >
                    <Users className="h-4 w-4 mr-2" />
                    Participants
                  </button>

                  <button
                    onClick={() => {
                      setSelectedEvent(event);
                      setShowScannerModal(true);
                    }}
                    className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                  >
                    <QrCode className="h-4 w-4 mr-2" />
                    Scan QR
                  </button>
                </div>

                <div className="mt-4 flex justify-end space-x-2">
                  <button
                    onClick={() => handleEditEvent(event)}
                    className="inline-flex items-center p-2 border border-gray-300 rounded-md text-gray-500 hover:bg-gray-50"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteEvent(event._id)}
                    className="inline-flex items-center p-2 border border-red-300 rounded-md text-red-500 hover:bg-red-50"
                  >
                    <Trash className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {showCreateModal && (
          <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-medium">
                  {isEditing ? 'Edit Event' : 'Create New Event'}
                </h3>
                <button
                  onClick={() => {
                    setShowCreateModal(false);
                    resetForm();
                  }}
                  className="text-gray-400 hover:text-gray-500"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <form onSubmit={handleCreateEvent} className="space-y-6">
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Event Name
                    </label>
                    <input
                      type="text"
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Venue
                    </label>
                    <input
                      type="text"
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                      value={formData.venue}
                      onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Start Time
                    </label>
                    <input
                      type="datetime-local"
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                      value={formData.startTime}
                      onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      End Time
                    </label>
                    <input
                      type="datetime-local"
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                      value={formData.endTime}
                      onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Check-in Time
                    </label>
                    <input
                      type="datetime-local"
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                      value={formData.checkInTime}
                      onChange={(e) => setFormData({ ...formData, checkInTime: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Check-out Time
                    </label>
                    <input
                      type="datetime-local"
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                      value={formData.checkOutTime}
                      onChange={(e) => setFormData({ ...formData, checkOutTime: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Contact Email
                    </label>
                    <input
                      type="email"
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                      value={formData.contactEmail}
                      onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Contact Phone
                    </label>
                    <input
                      type="tel"
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                      value={formData.contactPhone}
                      onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Maximum Participants
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                      value={formData.maxParticipants}
                      onChange={(e) => setFormData({ ...formData, maxParticipants: parseInt(e.target.value) })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Event Poster
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      ref={fileInputRef}
                      className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                      onChange={(e) => setPosterFile(e.target.files?.[0] || null)}
                      required={!isEditing}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Description
                  </label>
                  <textarea
                    required
                    rows={3}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="isPaid"
                    className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    checked={formData.isPaid}
                    onChange={(e) => setFormData({ ...formData, isPaid: e.target.checked })}
                  />
                  <label htmlFor="isPaid" className="ml-2 block text-sm text-gray-700">
                    This is a paid event
                  </label>
                </div>

                {formData.isPaid && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Price (₹)
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: parseInt(e.target.value) })}
                    />
                  </div>
                )}

                <div>
                  <div className="flex justify-between items-center mb-4">
                    <h4 className="text-sm font-medium text-gray-700">Custom Fields</h4>
                    <button
                      type="button"
                      onClick={addCustomField}
                      className="inline-flex items-center px-3 py-1 border border-transparent text-sm font-medium rounded-md text-indigo-700 bg-indigo-100 hover:bg-indigo-200"
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add Field
                    </button>
                  </div>

                  {customFields.map((field, index) => (
                    <div key={index} className="flex items-center space-x-4 mb-4">
                      <input
                        type="text"
                        placeholder="Field Label"
                        className="flex-1 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                        value={field.label}
                        onChange={(e) => updateCustomField(index, { label: e.target.value })}
                      />
                      <select
                        className="rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                        value={field.type}
                        onChange={(e) => updateCustomField(index, { type: e.target.value })}
                      >
                        <option value="text">Text</option>
                        <option value="number">Number</option>
                        <option value="select">Select</option>
                        <option value="checkbox">Checkbox</option>
                      </select>
                      <input
                        type="checkbox"
                        checked={field.required}
                        onChange={(e) => updateCustomField(index, { required: e.target.checked })}
                        className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                      />
                      <button
                        type="button"
                        onClick={() => removeCustomField(index)}
                        className="p-1 text-red-500 hover:bg-red-50 rounded"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateModal(false);
                      resetForm();
                    }}
                    className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
                  >
                    {isEditing ? 'Update Event' : 'Create Event'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {showScannerModal && selectedEvent && (
          <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg p-8 max-w-md w-full">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-medium">Scan Attendance QR Code</h3>
                <button
                  onClick={() => setShowScannerModal(false)}
                  className="text-gray-400 hover:text-gray-500"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <QrReader
                delay={300}
                onError={(err) => toast.error('QR scan error: ' + err?.message)}
                onScan={handleScan}
                style={{ width: '100%' }}
              />

              <p className="mt-4 text-sm text-gray-500 text-center">
                Position the QR code within the frame to scan
              </p>
            </div>
          </div>
        )}

        {showParticipants && selectedEvent && (
          <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-medium">
                  Participants - {selectedEvent.name}
                </h3>
                <button
                  onClick={() => setShowParticipants(false)}
                  className="text-gray-400 hover:text-gray-500"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Roll No
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Department
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Registration Time
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {selectedEvent.registeredStudents.map((registration) => {
                      const attendance = selectedEvent.attendance.find(
                        (a) => a.student === registration.student._id
                      );
                      
                      return (
                        <tr key={registration.ticketId}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {registration.student.name}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {registration.student.rollNo}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {registration.student.department}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {new Date(registration.registeredAt).toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 py-1 text-xs rounded-full ${
                              attendance?.checkOut
                                ? 'bg-green-100 text-green-800'
                                : attendance?.checkIn
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}>
                              {attendance?.checkOut
                                ? 'Checked Out'
                                : attendance?.checkIn
                                ? 'Checked In'
                                : 'Not Arrived'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};


export default ClubDashboard
