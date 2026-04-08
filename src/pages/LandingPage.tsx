import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Users, Shield, Award, Ticket, Bell } from 'lucide-react';
import { ShimmerButton } from '../components/ShimmerButton';

const LandingPage = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: <Calendar className="h-6 w-6 text-primary" />,
      title: 'Event Management',
      description: 'Create and manage campus events with ease. Set dates, venues, and track attendance.'
    },
    {
      icon: <Users className="h-6 w-6 text-primary" />,
      title: 'Club Registration',
      description: 'Register your club and start organizing events for the campus community.'
    },
    {
      icon: <Ticket className="h-6 w-6 text-primary" />,
      title: 'Easy Registration',
      description: 'Simple registration process with QR code-based attendance tracking.'
    },
    {
      icon: <Bell className="h-6 w-6 text-primary" />,
      title: 'Notifications',
      description: 'Stay updated with email notifications for event registrations and updates.'
    },
    {
      icon: <Shield className="h-6 w-6 text-primary" />,
      title: 'Secure Platform',
      description: 'Robust security measures to protect user data and event information.'
    },
    {
      icon: <Award className="h-6 w-6 text-primary" />,
      title: 'Certificate Generation',
      description: 'Automatic certificate generation for event participation.'
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-transparent" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="pt-20 pb-16 sm:pt-24 sm:pb-20 lg:pt-32 lg:pb-28 xl:pt-36 xl:pb-32">
            <div className="lg:grid lg:grid-cols-12 lg:gap-8">
              <div className="sm:text-center lg:text-left lg:col-span-6">
                <h1 className="text-4xl tracking-tight font-extrabold sm:text-5xl md:text-6xl">
                  <span className="block text-foreground">Manage Campus Events</span>
                  <span className="block text-primary mt-2">with Ease</span>
                </h1>
                <p className="mt-6 text-lg text-foreground/80 sm:mt-8 sm:text-xl lg:text-lg xl:text-xl max-w-3xl">
                  A comprehensive platform for managing college events, club activities, and student participation. 
                  Streamline event organization and attendance tracking.
                </p>
                <div className="mt-8 sm:mt-12 sm:flex sm:justify-center lg:justify-start gap-4">
                  <ShimmerButton
                    onClick={() => navigate('/student/login')}
                    className="w-full sm:w-auto text-base md:text-lg px-8 py-4"
                  >
                    Get Started
                  </ShimmerButton>
                  <ShimmerButton
                    onClick={() => navigate('/club/register')}
                    className="w-full sm:w-auto text-base md:text-lg px-8 py-4 mt-4 sm:mt-0"
                    variant="accent"
                  >
                    Register Club
                  </ShimmerButton>
                </div>
              </div>
              <div className="mt-16 sm:mt-24 lg:mt-0 lg:col-span-6">
                <div className="relative mx-auto w-full rounded-lg shadow-xl overflow-hidden lg:max-w-none">
                  <img
                    className="w-full object-cover h-full max-h-[400px] rounded-lg"
                    src="https://images.unsplash.com/photo-1523580494863-6f3031224c94?ixlib=rb-1.2.1&auto=format&fit=crop&w=1470&q=80"
                    alt="Students in campus"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-24 relative">
        <div className="absolute inset-0 bg-primary/5" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="text-center">
            <h2 className="text-base text-primary font-semibold tracking-wide uppercase">Features</h2>
            <p className="mt-2 text-3xl font-extrabold text-foreground sm:text-4xl">
              Everything you need to manage events
            </p>
            <p className="mt-4 max-w-2xl text-xl text-foreground/80 mx-auto">
              A complete solution for campus event management, from creation to attendance tracking.
            </p>
          </div>

          <div className="mt-20">
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature, index) => (
                <div 
                  key={index} 
                  className="glass-effect p-8 rounded-xl hover:bg-white/10 transition-colors duration-300 border border-primary/20"
                >
                  <div className="relative">
                    <div className="absolute flex items-center justify-center h-12 w-12 rounded-xl bg-primary/10 border border-primary/20">
                      {feature.icon}
                    </div>
                    <p className="ml-16 text-xl font-semibold text-foreground">{feature.title}</p>
                    <p className="mt-2 ml-16 text-base text-foreground/70">{feature.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="relative">
        <div className="absolute inset-0 bg-primary/5" />
        <div className="max-w-4xl mx-auto text-center py-16 px-4 sm:py-20 sm:px-6 lg:px-8 relative">
          <h2 className="text-3xl font-extrabold sm:text-4xl">
            <span className="block text-foreground">Ready to get started?</span>
            <span className="block text-primary mt-2">Join our platform today.</span>
          </h2>
          <p className="mt-4 text-lg leading-6 text-foreground/80">
            Create an account and start managing your campus events efficiently.
          </p>
          <ShimmerButton
            onClick={() => navigate('/student/register')}
            className="mt-8 text-lg px-8 py-4"
            variant="accent"
          >
            Sign up now
          </ShimmerButton>
        </div>
      </div>
    </div>
  );
};

export default LandingPage;