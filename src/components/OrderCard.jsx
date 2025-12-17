import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

/**
 * Order Card Component
 * Displays a summary of an order in a card format
 */
export default function OrderCard({ order }) {
  const { isAdmin } = useAuthStore();
  const getStatusColor = (orderStatus) => {
    switch (orderStatus) {
      case 'delivered':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'shipped':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'processing':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'pending':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="relative border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow bg-white">
      <Link
        to={`/orders/${order.orderNumber}`}
        className="block"
      >
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">
              Order #{order.orderNumber}
            </h3>
            <p className="text-sm text-gray-500">
              Placed on {formatDate(order.createdAt)}
            </p>
            {order.customerId && typeof order.customerId === 'object' && (
              <p className="text-sm text-gray-600 mt-1">
                Customer: {order.customerId.firstName} {order.customerId.lastName} ({order.customerId.email})
              </p>
            )}
          </div>
          <span
            className={`px-3 py-1 text-xs font-medium rounded-full border ${getStatusColor(
              order.orderStatus
            )}`}
          >
            {order.orderStatus?.charAt(0).toUpperCase() + order.orderStatus?.slice(1)}
          </span>
        </div>

      <div className="flex items-center justify-between text-sm text-gray-600 mb-4">
        <span>
          {order.items?.length || 0} item{order.items?.length !== 1 ? 's' : ''}
        </span>
        <span className="text-lg font-bold text-gray-900">
          ${order.total?.toFixed(2) || '0.00'}
        </span>
      </div>

        {order.shippingAddress && (
          <div className="pt-4 border-t border-gray-200">
            <p className="text-xs text-gray-500">
              Shipping to: {order.shippingAddress.city}, {order.shippingAddress.state}
            </p>
          </div>
        )}
      </Link>
      
      {isAdmin() && (
        <div className="mt-4 pt-4 border-t border-gray-200 flex justify-end">
          <Link
            to={`/orders/${order.orderNumber}`}
            className="bg-blue-600 text-white p-2 rounded-full hover:bg-blue-700 shadow-lg transition-colors"
            title="Edit Order"
            onClick={(e) => e.stopPropagation()}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </Link>
        </div>
      )}
    </div>
  );
}

