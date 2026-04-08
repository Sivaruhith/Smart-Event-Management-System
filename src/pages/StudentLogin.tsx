import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { GraduationCap } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import FormInput from '../components/FormInput';
import { GradientButton } from '../components/GradientButton';

const StudentLogin = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await axios.post('http://localhost:5000/api/students/login', formData);
      localStorage.setItem('token', response.data.token);
      toast.success('Login successful');
      navigate('/student/dashboard');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Login failed');
    }
  };

  return (
    <AuthLayout
      icon={<GraduationCap className="h-full w-full" />}
      title="Student Login"
      subtitle={
        <>
          New student?{' '}
          <Link to="/student/register" className="font-medium text-primary hover:text-primary-light">
            Create an account
          </Link>
        </>
      }
    >
      <form className="space-y-6" onSubmit={handleSubmit}>
        <FormInput
          label="Email"
          type="email"
          required
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          placeholder="your.email@rajalakshmi.edu.in"
        />

        <FormInput
          label="Password"
          type="password"
          required
          value={formData.password}
          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
          placeholder="••••••••"
        />

        <div>
          <GradientButton type="submit" className="w-full">
            Sign in
          </GradientButton>
        </div>
      </form>
    </AuthLayout>
  );
};

export default StudentLogin