import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { GraduationCap } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import FormInput from '../components/FormInput';
import { GradientButton } from '../components/GradientButton';

const departments = ['CSE', 'IT', 'ECE', 'EEE', 'MECH', 'CIVIL'];

const StudentRegister = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    rollNo: '',
    department: '',
    email: '',
    password: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/students/register', formData);
      toast.success('Registration successful! Please verify your email.');
      navigate('/student/verify-otp');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <AuthLayout
      icon={<GraduationCap className="h-full w-full" />}
      title="Create Student Account"
      subtitle={
        <>
          Already have an account?{' '}
          <Link to="/student/login" className="font-medium text-primary hover:text-primary-light">
            Sign in
          </Link>
        </>
      }
    >
      <form className="space-y-6" onSubmit={handleSubmit}>
        <FormInput
          label="Full Name"
          type="text"
          required
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="John Doe"
        />

        <FormInput
          label="Roll Number"
          type="text"
          required
          value={formData.rollNo}
          onChange={(e) => setFormData({ ...formData, rollNo: e.target.value })}
          placeholder="RA2011003010001"
        />

        <div>
          <label className="block text-sm font-medium text-foreground/80">
            Department
          </label>
          <select
            required
            className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm rounded-md"
            value={formData.department}
            onChange={(e) => setFormData({ ...formData, department: e.target.value })}
          >
            <option value="">Select Department</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
        </div>

        <FormInput
          label="Email"
          type="email"
          required
          pattern=".*@rajalakshmi\.edu\.in$"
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
            Create Account
          </GradientButton>
        </div>
      </form>
    </AuthLayout>
  );
};

export default StudentRegister;