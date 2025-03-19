import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { School, User, BarChart, FileText } from 'lucide-react';
import { ShimmerButton } from './ShimmerButton';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const token = localStorage.getItem('token');
  const isClubRoute = location.pathname.startsWith('/club');
  const isStudentRoute = location.pathname.startsWith('/student');
  const ishodRoute=location.pathname.startsWith("/hod");

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/');
  };

  return (
    <nav className="bg-black text-white sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-2">
              <School className="h-8 w-8 text-gray-300" />
              <span className="text-xl font-bold text-gray-300">Campus Events</span>
            </Link>
          </div>
          <div className="flex space-x-4">
            {token ? (
              <>
                {isClubRoute && (
                  <Link 
                    to="/club/analytics" 
                    className="flex items-center px-3 py-2 rounded-md text-sm font-medium text-gray-400 hover:text-white hover:bg-gray-700 transition-colors"
                  >
                    <BarChart className="h-5 w-5 mr-2" />
                    Analytics
                  </Link>
                )}
                {isStudentRoute && (
                  <Link 
                    to="/student/od-request" 
                    className="flex items-center px-3 py-2 rounded-md text-sm font-medium text-gray-400 hover:text-white hover:bg-gray-700 transition-colors"
                  >
                    <FileText className="h-5 w-5 mr-2" />
                    OD Requests
                  </Link>
                )}
                <Link 
                  to={isClubRoute ? "/club/dashboard" : "/student/profile"}
                  className="flex items-center px-3 py-2 rounded-md text-sm font-medium text-gray-400 hover:text-white hover:bg-gray-700 transition-colors"
                >
                  <User className="h-5 w-5 mr-2" />
                  {isClubRoute ? 'Dashboard' : 'Profile'}
                </Link>
                <ShimmerButton
                  onClick={handleLogout}
                  className="text-sm bg-gray-800 text-gray-400 hover:text-white"
                  shimmerColor="#ffffff"
                >
                  Logout
                </ShimmerButton>
              </>
            ) : (
              <>

                <Link 
                  to="/student/login" 
                  className="px-3 py-2 rounded-md text-sm font-medium text-gray-400 hover:text-white hover:bg-gray-700 transition-colors"
                >
                  Student
                </Link>
                <Link 
                  to="/club/login" 
                  className="px-3 py-2 rounded-md text-sm font-medium text-gray-400 hover:text-white hover:bg-gray-700 transition-colors"
                >
                  Club
                </Link>
                <Link 
                  to="/hod/login" 
                  className="px-3 py-2 rounded-md text-sm font-medium text-gray-400 hover:text-white hover:bg-gray-700 transition-colors"
                >
                  HOD
                </Link>
                <ShimmerButton
                  onClick={() => navigate('/admin/login')}
                  className="text-sm bg-gray-800 text-gray-400 hover:text-white"
                  shimmerColor="#ffffff"
                >
                  Admin
                </ShimmerButton>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;