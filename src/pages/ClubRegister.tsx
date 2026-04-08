import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Users, Upload } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import FormInput from '../components/FormInput';
import { GradientButton } from '../components/GradientButton';

const ClubRegister = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    coordinator: '',
    email: '',
    password: ''
  });
  const [proofFile, setProofFile] = useState<File | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        data.append(key, value);
      });
      if (proofFile) {
        data.append('proofDocument', proofFile);
      }

      await axios.post('http://localhost:5000/api/clubs/register', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      toast.success('Club registration submitted for approval');
      navigate('/club/login');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <AuthLayout
      icon={<Users className="h-full w-full" />}
      title="Register Club"
      subtitle={
        <>
          Already registered?{' '}
          <Link to="/club/login" className="font-medium text-primary hover:text-primary-light">
            Sign in
          </Link>
        </>
      }
    >
      <form className="space-y-6" onSubmit={handleSubmit}>
        <FormInput
          label="Club Name"
          type="text"
          required
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="Tech Club"
        />

        <FormInput
          label="Coordinator Name"
          type="text"
          required
          value={formData.coordinator}
          onChange={(e) => setFormData({ ...formData, coordinator: e.target.value })}
          placeholder="John Doe"
        />

        <FormInput
          label="Email"
          type="email"
          required
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          placeholder="club@example.com"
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
          <label className="block text-sm font-medium text-foreground/80">
            Proof Document
          </label>
          <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-primary/50 transition-colors bg-gray-50">
            <div className="space-y-1 text-center">
              <Upload className="mx-auto h-12 w-12 text-gray-400" />
              <div className="flex text-sm text-gray-600">
                <label className="relative cursor-pointer rounded-md font-medium text-primary hover:text-primary-light focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-primary">
                  <span>Upload a file</span>
                  <input
                    type="file"
                    className="sr-only"
                    accept=".pdf,.doc,.docx"
                    onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                    required
                  />
                </label>
                <p className="pl-1">or drag and drop</p>
              </div>
              <p className="text-xs text-gray-500">
                PDF or DOC up to 5MB
              </p>
            </div>
          </div>
        </div>

        <div>
          <GradientButton type="submit" className="w-full" variant="secondary">
            Register Club
          </GradientButton>
        </div>
      </form>
    </AuthLayout>
  );
};

export default ClubRegister;