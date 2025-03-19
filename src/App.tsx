import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Navbar from './components/Navbar';
import LandingPage from './pages/LandingPage';
import StudentLogin from './pages/StudentLogin';
import StudentRegister from './pages/StudentRegister';
import ClubLogin from './pages/ClubLogin';
import ClubRegister from './pages/ClubRegister';
import AdminLogin from './pages/AdminLogin';
import StudentDashboard from './pages/StudentDashboard';
import StudentProfile from './pages/StudentProfile';
import ClubDashboard from './pages/ClubDashboard';
import ClubAnalytics from './pages/ClubAnalytics';
import AdminDashboard from './pages/AdminDashboard';
import OtpVerification from './pages/OtpVerification';
import EventDetails from './pages/EventDetails';
import EventRegistration from './pages/EventRegistration';
import ODRequest from './pages/ODRequest';
import HODLogin from './pages/HODLogin';
import HODDashboard from './pages/HODdashboard';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/student/login" element={<StudentLogin />} />
          <Route path="/student/register" element={<StudentRegister />} />
          <Route path="/student/verify-otp" element={<OtpVerification />} />
          <Route path="/student/dashboard" element={<StudentDashboard />} />
          <Route path="/student/profile" element={<StudentProfile />} />
          <Route path="/student/od-request" element={<ODRequest />} />
          <Route path="/club/login" element={<ClubLogin />} />
          <Route path="/club/register" element={<ClubRegister />} />
          <Route path="/club/dashboard" element={<ClubDashboard />} />
          <Route path="/club/analytics" element={<ClubAnalytics />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/hod/login" element={<HODLogin />} />
          <Route path="/hod/dashboard" element={<HODDashboard />} />
          <Route path="/event/:id" element={<EventDetails />} />
          <Route path="/event/:id/register" element={<EventRegistration />} />
        </Routes>
        <Toaster position="top-right" />
      </div>
    </Router>
  );
}

export default App;