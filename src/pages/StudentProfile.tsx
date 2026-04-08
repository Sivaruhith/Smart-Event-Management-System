import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Download, Share2, Ticket } from 'lucide-react';
import html2canvas from 'html2canvas';
import QRCode from 'qrcode.react';

interface Event {
  _id: string;
  name: string;
  venue: string;
  startTime: string;
  endTime: string;
  registeredStudents: Array<{
    ticketId: string;
    registeredAt: string;
    customFieldValues: Record<string, any>;
  }>;
}

const StudentProfile = () => {
  const [tickets, setTickets] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/students/me/tickets', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTickets(response.data);
    } catch (error) {
      toast.error('Failed to fetch tickets');
    } finally {
      setLoading(false);
    }
  };

  const downloadTicket = async (ticketElement: HTMLElement) => {
    try {
      const canvas = await html2canvas(ticketElement, {
        backgroundColor: null,
        scale: 2
      });
      
      const link = document.createElement('a');
      link.download = 'event-ticket.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (error) {
      toast.error('Failed to download ticket');
    }
  };

  const shareTicket = async (event: Event) => {
    try {
      const shareData = {
        title: 'Event Ticket',
        text: `Join me at ${event.name}!\nVenue: ${event.venue}\nDate: ${new Date(event.startTime).toLocaleDateString()}`,
        url: window.location.href
      };

      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(
          `${shareData.text}\n\nGet your tickets at: ${shareData.url}`
        );
        toast.success('Ticket details copied to clipboard!');
      }
    } catch (error) {
      toast.error('Failed to share ticket');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }
  

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8 bg-white">
      <div className="px-4 py-6 sm:px-0">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">My Tickets</h1>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {tickets.map((event) => (
            <div
              key={event._id}
              className="bg-white overflow-hidden shadow-lg rounded-lg border border-gray-200"
              ref={(el) => el && (el.id = `ticket-${event._id}`)}
            >
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-semibold text-gray-900">{event.name}</h3>
                    <p className="text-sm text-gray-600">{event.venue}</p>
                  </div>
                  <Ticket className="h-6 w-6 text-indigo-600" />
                </div>

                <div className="flex justify-center mb-6">
                  <div className="bg-white p-3 rounded-lg shadow-sm">
                    <QRCode
                      value={event.registeredStudents[0].ticketId}
                      size={200}
                      level="H"
                      includeMargin={true}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Date & Time</p>
                    <p className="text-gray-900">
                      {new Date(event.startTime).toLocaleString()}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm font-medium text-gray-600">Registration Date</p>
                    <p className="text-gray-900">
                      {new Date(event.registeredStudents[0].registeredAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm font-medium text-gray-600">Ticket ID</p>
                    <p className="font-mono text-xs text-gray-900 break-all">
                      {event.registeredStudents[0].ticketId}
                    </p>
                  </div>

                  {Object.entries(event.registeredStudents[0].customFieldValues || {}).map(([key, value]) => (
                    <div key={key}>
                      <p className="text-sm font-medium text-gray-600">{key}</p>
                      <p className="text-gray-900">{value.toString()}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-6 flex justify-between">
                  <button
                    onClick={() => {
                      const ticketElement = document.getElementById(`ticket-${event._id}`);
                      if (ticketElement) downloadTicket(ticketElement);
                    }}
                    className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </button>
                  <button
                    onClick={() => shareTicket(event)}
                    className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                  >
                    <Share2 className="h-4 w-4 mr-2" />
                    Share
                  </button>
                </div>
              </div>
            </div>
          ))}

          {tickets.length === 0 && (
            <div className="col-span-full text-center py-12 bg-white rounded-lg shadow">
              <Ticket className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No tickets</h3>
              <p className="mt-1 text-sm text-gray-600">
                You haven't registered for any events yet.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};


export default StudentProfile ;