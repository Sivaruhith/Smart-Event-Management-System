import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';

interface Event {
  _id: string;
  name: string;
  isPaid: boolean;
  price: number;
  customFields: Array<{
    label: string;
    type: string;
    required: boolean;
    options?: string[];
  }>;
}

const EventRegistration = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [event, setEvent] = useState<Event | null>(null);
  const [customFieldValues, setCustomFieldValues] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEventDetails();
  }, [id]);

  const fetchEventDetails = async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/events/${id}`);
      setEvent(response.data);
      
      // Initialize custom field values
      const initialValues: Record<string, any> = {};
      response.data.customFields.forEach((field: { label: string; type: string }) => {
        initialValues[field.label] = field.type === 'checkbox' ? false : '';
      });
      setCustomFieldValues(initialValues);
    } catch (error) {
      toast.error('Failed to fetch event details');
    } finally {
      setLoading(false);
    }
  };
  const handleRegistration = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Please login to register');
        navigate('/student/login');
        return;
      }
  
      if (event?.isPaid) {
        const response = await axios.post(
          'http://localhost:5000/api/events/payment/create',
          { eventId: id },
          { headers: { Authorization: `Bearer ${token}` } }
        );
  
        // Load Razorpay script dynamically if not already loaded
        if (!(window as any).Razorpay) {
          await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.onload = resolve;
            script.onerror = reject;
            document.body.appendChild(script);
          });
        }
  
        const options = {
          key: 'rzp_test_himxiuuyDWAErn',
          amount: response.data.amount,
          currency: 'INR',
          name: event.name,
          description: 'Event Registration',
          order_id: response.data.orderId,
          handler: async (paymentResponse: any) => {
            try {
              await axios.post(
                'http://localhost:5000/api/events/payment/verify',
                {
                  eventId: id,
                  paymentId: paymentResponse.razorpay_payment_id,
                  orderId: paymentResponse.razorpay_order_id,
                  signature: paymentResponse.razorpay_signature,
                  customFields: customFieldValues
                },
                { headers: { Authorization: `Bearer ${token}` } }
              );
  
              toast.success('Registration successful!');
              navigate(`/student/dashboard`);
            } catch (error) {
              toast.error('Payment verification failed');
            }
          }
        };
  
        const rzp = new (window as any).Razorpay(options);
        rzp.open();
      } else {
        await axios.post(
          `http://localhost:5000/api/events/${id}/register`,
          { customFields: customFieldValues },
          { headers: { Authorization: `Bearer ${token}` } }
        );
  
        toast.success('Registration successful!');
        navigate(`/student/profile`);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Registration failed');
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

  return (
    <div className="max-w-3xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
      <div className="bg-white shadow-lg rounded-lg overflow-hidden">
        <div className="p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">
            Register for {event.name}
          </h1>

          <div className="space-y-6">
            {event.customFields.map((field, index) => (
              <div key={index}>
                <label className="block text-sm font-medium text-gray-700">
                  {field.label} {field.required && '*'}
                </label>
                {field.type === 'select' ? (
                  <select
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                    value={customFieldValues[field.label] || ''}
                    onChange={(e) => setCustomFieldValues({
                      ...customFieldValues,
                      [field.label]: e.target.value
                    })}
                    required={field.required}
                  >
                    <option value="">Select an option</option>
                    {field.options?.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                ) : field.type === 'checkbox' ? (
                  <div className="mt-1">
                    <input
                      type="checkbox"
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                      checked={customFieldValues[field.label] || false}
                      onChange={(e) => setCustomFieldValues({
                        ...customFieldValues,
                        [field.label]: e.target.checked
                      })}
                      required={field.required}
                    />
                    <span className="ml-2 text-sm text-gray-600">Yes</span>
                  </div>
                ) : (
                  <input
                    type={field.type}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                    value={customFieldValues[field.label] || ''}
                    onChange={(e) => setCustomFieldValues({
                      ...customFieldValues,
                      [field.label]: e.target.value
                    })}
                    required={field.required}
                  />
                )}
              </div>
            ))}

            <div className="mt-8 space-y-4">
              {event.isPaid && (
                <p className="text-sm text-gray-600">
                  You will be redirected to the payment gateway to complete the registration.
                  Amount to be paid: ₹{event.price}
                </p>
              )}
              
              <div className="flex justify-end space-x-4">
                <button
                  type="button"
                  onClick={() => navigate(`/event/${event._id}`)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleRegistration}
                  className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
                >
                  {event.isPaid ? 'Proceed to Payment' : 'Complete Registration'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EventRegistration;