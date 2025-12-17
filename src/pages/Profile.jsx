import { useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { api } from '../services/api';
import ProfileForm from '../components/ProfileForm';
import OrderCard from '../components/OrderCard';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import useSWR from 'swr';

const fetcher = (url) => {
  return api.getOrderHistory(1, 10);
};

/**
 * Profile Page with Order History
 */
export default function Profile() {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState('profile');

  const { data: orders, error, isLoading } = useSWR(
    activeTab === 'orders' ? '/users/me/orders' : null,
    fetcher
  );

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">My Account</h1>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="flex space-x-8">
          <button
            onClick={() => setActiveTab('profile')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'profile'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Profile
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'orders'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Order History
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-lg shadow-md p-8">
        {activeTab === 'profile' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Profile Information</h2>
            <ProfileForm />
          </div>
        )}

        {activeTab === 'orders' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Order History</h2>
            {isLoading ? (
              <div className="flex justify-center py-12">
                <LoadingSpinner size="lg" />
              </div>
            ) : error ? (
              <ErrorMessage error={error} />
            ) : orders?.orders?.length === 0 ? (
              <p className="text-gray-500 text-center py-12">No orders found</p>
            ) : (
              <div className="space-y-4">
                {orders?.orders?.map((order) => (
                  <OrderCard key={order._id || order.orderNumber} order={order} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

