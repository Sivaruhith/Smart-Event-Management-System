import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  Users, Calendar, BarChart2, TrendingUp, X, 
  CheckCircle, XCircle, FileText, Download, ClipboardList
} from 'lucide-react';
import ClubApprovals from './ClubApprovals';

interface ODRequest {
  _id: string;
  studentId: {
    name: string;
    rollNo: string;
    department: string;
  };
  eventId: {
    name: string;
    startTime: string;
    endTime: string;
  };
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: string;
}

interface ClubAnalytics {
  clubName: string;
  totalEvents: number;
  completedEvents: number;
  totalRegistrations: number;
  totalRevenue: number;
  checkInRate: number;
  checkOutRate: number;
  departmentWiseParticipation: Record<string, number>;
  monthlyEventCounts: Array<{
    month: string;
    count: number;
  }>;
  popularTimeSlots: Array<{
    timeSlot: string;
    count: number;
  }>;
  studentEngagement: {
    totalUniqueStudents: number;
    repeatAttendees: Record<string, number>;
    averageAttendanceRate: number;
  };
}

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState<'analytics' | 'od' | 'clubs'>('analytics');
  const [odRequests, setODRequests] = useState<ODRequest[]>([]);
  const [clubAnalytics, setClubAnalytics] = useState<Record<string, ClubAnalytics>>({});
  const [selectedClub, setSelectedClub] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState('30');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (activeTab === 'analytics') {
      fetchClubAnalytics();
    } else if (activeTab === 'od') {
      fetchODRequests();
    }
  }, [activeTab, dateRange]);

  const fetchClubAnalytics = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `http://localhost:5000/api/admin/analytics?days=${dateRange}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setClubAnalytics(response.data);
    } catch (error) {
      toast.error('Failed to fetch analytics data');
    } finally {
      setLoading(false);
    }
  };

  const fetchODRequests = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/admin/od-requests', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setODRequests(response.data);
    } catch (error) {
      toast.error('Failed to fetch OD requests');
    } finally {
      setLoading(false);
    }
  };

  const handleODStatus = async (requestId: string, status: 'approved' | 'rejected') => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `http://localhost:5000/api/admin/od-requests/${requestId}/status`,
        { status },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`OD request ${status}`);
      fetchODRequests();
    } catch (error) {
      toast.error('Failed to update OD status');
    }
  };

  const downloadAnalytics = async (clubId: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `http://localhost:5000/api/admin/analytics/${clubId}/export`,
        {
          headers: { Authorization: `Bearer ${token}` },
          responseType: 'blob'
        }
      );

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `club-analytics.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      toast.error('Failed to download analytics');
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
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <div className="flex space-x-4">
            <button
              onClick={() => setActiveTab('analytics')}
              className={`px-4 py-2 rounded-md ${
                activeTab === 'analytics'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-gray-700'
              }`}
            >
              <BarChart2 className="h-5 w-5 inline-block mr-2" />
              Analytics
            </button>
            <button
              onClick={() => setActiveTab('od')}
              className={`px-4 py-2 rounded-md ${
                activeTab === 'od'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-gray-700'
              }`}
            >
              <FileText className="h-5 w-5 inline-block mr-2" />
              OD Requests
            </button>
            <button
              onClick={() => setActiveTab('clubs')}
              className={`px-4 py-2 rounded-md ${
                activeTab === 'clubs'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-gray-700'
              }`}
            >
              <ClipboardList className="h-5 w-5 inline-block mr-2" />
              Club Approvals
            </button>
          </div>
        </div>

        {activeTab === 'analytics' && (
          <div>
            <div className="mb-6 flex justify-end">
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
              >
                <option value="7">Last 7 days</option>
                <option value="30">Last 30 days</option>
                <option value="90">Last 90 days</option>
                <option value="365">Last year</option>
              </select>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {Object.entries(clubAnalytics).map(([clubId, analytics]) => (
                <div
                  key={clubId}
                  className="bg-white rounded-lg shadow p-6 cursor-pointer hover:shadow-lg transition-shadow"
                  onClick={() => setSelectedClub(clubId)}
                >
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-lg font-semibold">{analytics.clubName}</h3>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        downloadAnalytics(clubId);
                      }}
                      className="text-gray-400 hover:text-gray-500"
                    >
                      <Download className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <p className="text-sm text-gray-500">Total Events</p>
                      <p className="text-2xl font-bold">{analytics.totalEvents}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Total Revenue</p>
                      <p className="text-2xl font-bold">₹{analytics.totalRevenue}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Check-in Rate</p>
                      <p className="text-2xl font-bold">
                        {(analytics.checkInRate * 100).toFixed(1)}%
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Unique Students</p>
                      <p className="text-2xl font-bold">
                        {analytics.studentEngagement.totalUniqueStudents}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <p className="text-sm text-gray-500 mb-2">Department Distribution</p>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(analytics.departmentWiseParticipation).map(([dept, count]) => (
                        <span
                          key={dept}
                          className="px-2 py-1 bg-indigo-100 text-indigo-800 rounded-full text-xs"
                        >
                          {dept}: {count}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'od' && (
          <div className="bg-white shadow overflow-hidden sm:rounded-lg">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Student
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Event
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {odRequests.map((request) => (
                  <tr key={request._id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {request.studentId?.name || 'N/A'}
                        </div>
                        <div className="text-sm text-gray-500">
                          {request.studentId?.rollNo || 'N/A'} - {request.studentId?.department || 'N/A'}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{request.eventId?.name || 'N/A'}</div>
                      <div className="text-sm text-gray-500">
                        {request.eventId?.startTime ? new Date(request.eventId.startTime).toLocaleDateString() : 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {new Date(request.requestedAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        request.status === 'approved'
                          ? 'bg-green-100 text-green-800'
                          : request.status === 'rejected'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      {request.status === 'pending' && (
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleODStatus(request._id, 'approved')}
                            className="text-green-600 hover:text-green-900"
                          >
                            <CheckCircle className="h-5 w-5" />
                          </button>
                          <button
                            onClick={() => handleODStatus(request._id, 'rejected')}
                            className="text-red-600 hover:text-red-900"
                          >
                            <XCircle className="h-5 w-5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {odRequests.length === 0 && (
              <div className="text-center py-8">
                <FileText className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No OD requests</h3>
                <p className="mt-1 text-sm text-gray-500">
                  There are no pending OD requests to review.
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'clubs' && <ClubApprovals />}
      </div>
    </div>
  );
};

export default AdminDashboard;