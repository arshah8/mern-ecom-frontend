import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, useStripe, useElements } from '@stripe/react-stripe-js';
import { useCartStore } from '../store/cartStore';
import { useAuthStore } from '../store/authStore';
import { useCart } from '../hooks/useCart';
import { useCheckout } from '../hooks/useCheckout';
import ShippingForm from '../components/ShippingForm';
import PaymentMethodSelector from '../components/PaymentMethodSelector';
import PaymentForm from '../components/PaymentForm';
import OrderSummary from '../components/OrderSummary';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

// Initialize Stripe (use test key for now)
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_placeholder');

/**
 * Checkout Page Component
 */
function CheckoutContent() {
  const navigate = useNavigate();
  const stripe = useStripe();
  const elements = useElements();
  const { cart: storeCart, fetchCart } = useCartStore();
  const { cart: swrCart, isLoading: isCartLoading, mutate: mutateCart } = useCart();
  const { user, isAuthenticated } = useAuthStore();
  
  // Use SWR cart if available, otherwise use store cart
  const cart = swrCart || storeCart;
  const { createCheckoutSession, confirmCheckout, isLoading, error } = useCheckout();

  const [step, setStep] = useState(1); // 1: Shipping, 2: Payment
  const [email, setEmail] = useState(user?.email || '');
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [shippingAddress, setShippingAddress] = useState({
    street: '',
    city: '',
    state: '',
    zipCode: '',
    country: '',
  });
  const [billingAddress, setBillingAddress] = useState({
    street: '',
    city: '',
    state: '',
    zipCode: '',
    country: '',
  });
  const [paymentMethod, setPaymentMethod] = useState('stripe');
  const [checkoutSession, setCheckoutSession] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const [useSameAddress, setUseSameAddress] = useState(true);

  useEffect(() => {
    // Prefill form fields for authenticated users
    if (isAuthenticated && user) {
      if (user.email) setEmail(user.email);
      if (user.firstName) setFirstName(user.firstName);
      if (user.lastName) setLastName(user.lastName);
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    // Fetch cart on mount and refresh SWR cache
    fetchCart()
      .then(() => {
        mutateCart();
      })
      .catch(() => {
        // Silently fail
      });
  }, [fetchCart, mutateCart]);

  useEffect(() => {
    // If billing same as shipping, copy address
    if (useSameAddress) {
      setBillingAddress(shippingAddress);
    }
  }, [useSameAddress, shippingAddress]);

  const validateShipping = () => {
    const errors = {};
    if (!email) {
      errors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Please enter a valid email address';
    }
    if (!firstName) {
      errors.firstName = 'First name is required';
    }
    if (!lastName) {
      errors.lastName = 'Last name is required';
    }
    if (!shippingAddress.street) errors.street = 'Street address is required';
    if (!shippingAddress.city) errors.city = 'City is required';
    if (!shippingAddress.state) errors.state = 'State is required';
    if (!shippingAddress.zipCode) errors.zipCode = 'ZIP code is required';
    if (!shippingAddress.country) errors.country = 'Country is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleShippingSubmit = async (e) => {
    e.preventDefault();
    if (!validateShipping()) return;

    // Create checkout session
    try {
      const session = await createCheckoutSession({
        email,
        firstName,
        lastName,
        shippingAddress,
        billingAddress: useSameAddress ? shippingAddress : billingAddress,
        paymentMethod,
      });
      setCheckoutSession(session);
      setStep(2);
    } catch (err) {
      console.error('Failed to create checkout session:', err);
    }
  };

  const handlePaymentSubmit = async () => {
    const finalBillingAddress = useSameAddress ? shippingAddress : billingAddress;
    
    if (paymentMethod === 'cash_on_delivery') {
      // COD - no Stripe payment needed
      try {
        const order = await confirmCheckout({
          checkoutSessionId: checkoutSession.checkoutSessionId,
          email,
          firstName,
          lastName,
          paymentMethod,
          shippingAddress,
          billingAddress: finalBillingAddress,
        });
        navigate(`/order-confirmation/${order.orderNumber}`);
      } catch (err) {
        console.error('Failed to confirm COD checkout:', err);
      }
    } else {
      // Stripe payment
      if (!stripe || !elements) return;

      try {
        const { error: confirmError } = await stripe.confirmPayment({
          elements,
          clientSecret: checkoutSession.clientSecret,
          confirmParams: {
            return_url: `${window.location.origin}/order-confirmation`,
          },
          redirect: 'if_required',
        });

        if (confirmError) {
          throw new Error(confirmError.message);
        }

        // Payment succeeded, confirm checkout
        const order = await confirmCheckout({
          checkoutSessionId: checkoutSession.checkoutSessionId,
          email,
          firstName,
          lastName,
          paymentMethod,
          shippingAddress,
          billingAddress: finalBillingAddress,
        });
        navigate(`/order-confirmation/${order.orderNumber}`);
      } catch (err) {
        console.error('Payment failed:', err);
      }
    }
  };

  // Show loading while fetching cart
  if (isCartLoading && !cart) {
    return (
      <div className="container mx-auto px-4 py-12">
        <div className="flex justify-center">
          <LoadingSpinner size="lg" />
        </div>
      </div>
    );
  }

  if (!cart || !cart.items || cart.items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-12">
        <div className="text-center">
          <p className="text-gray-500 text-lg mb-4">Your cart is empty</p>
          <button
            onClick={() => navigate('/cart')}
            className="bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700"
          >
            Return to Cart
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Checkout</h1>

      {error && <ErrorMessage error={error} className="mb-6" />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Form */}
        <div className="lg:col-span-2">
          <form onSubmit={handleShippingSubmit} className="space-y-6">
            {/* Step 1: Shipping */}
            {step === 1 && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <div className="mb-6 space-y-4">
                  <div>
                    <label htmlFor="checkout-email" className="block text-sm font-medium text-gray-700 mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      id="checkout-email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 ${
                        formErrors.email ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="your.email@example.com"
                      disabled={isAuthenticated && user?.email}
                    />
                    {formErrors.email && (
                      <p className="mt-1 text-sm text-red-600">{formErrors.email}</p>
                    )}
                    {isAuthenticated && user?.email && (
                      <p className="mt-1 text-xs text-gray-500">Using your account email</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="checkout-firstName" className="block text-sm font-medium text-gray-700 mb-1">
                        First Name *
                      </label>
                      <input
                        type="text"
                        id="checkout-firstName"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        required
                        className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 ${
                          formErrors.firstName ? 'border-red-500' : 'border-gray-300'
                        }`}
                        placeholder="John"
                        disabled={isAuthenticated && user?.firstName}
                      />
                      {formErrors.firstName && (
                        <p className="mt-1 text-sm text-red-600">{formErrors.firstName}</p>
                      )}
                      {isAuthenticated && user?.firstName && (
                        <p className="mt-1 text-xs text-gray-500">Using your account name</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="checkout-lastName" className="block text-sm font-medium text-gray-700 mb-1">
                        Last Name *
                      </label>
                      <input
                        type="text"
                        id="checkout-lastName"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        required
                        className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 ${
                          formErrors.lastName ? 'border-red-500' : 'border-gray-300'
                        }`}
                        placeholder="Doe"
                        disabled={isAuthenticated && user?.lastName}
                      />
                      {formErrors.lastName && (
                        <p className="mt-1 text-sm text-red-600">{formErrors.lastName}</p>
                      )}
                      {isAuthenticated && user?.lastName && (
                        <p className="mt-1 text-xs text-gray-500">Using your account name</p>
                      )}
                    </div>
                  </div>
                </div>
                <ShippingForm
                  formData={shippingAddress}
                  onChange={setShippingAddress}
                  errors={formErrors}
                />

                <div className="mt-4">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={useSameAddress}
                      onChange={(e) => setUseSameAddress(e.target.checked)}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">
                      Billing address same as shipping
                    </span>
                  </label>
                </div>

                {!useSameAddress && (
                  <div className="mt-4">
                    <h4 className="text-md font-semibold text-gray-900 mb-3">Billing Address</h4>
                    <ShippingForm
                      formData={billingAddress}
                      onChange={setBillingAddress}
                      errors={formErrors}
                    />
                  </div>
                )}

                <div className="mt-6">
                  <PaymentMethodSelector
                    selectedMethod={paymentMethod}
                    onSelect={setPaymentMethod}
                    errors={formErrors}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full mt-6 bg-blue-600 text-white py-3 px-6 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-semibold"
                >
                  {isLoading ? (
                    <span className="flex items-center justify-center">
                      <LoadingSpinner size="sm" className="mr-2" />
                      Processing...
                    </span>
                  ) : (
                    'Continue to Payment'
                  )}
                </button>
              </div>
            )}

            {/* Step 2: Payment */}
            {step === 2 && (
              <div className="bg-white rounded-lg shadow-md p-6">
                {paymentMethod === 'stripe' ? (
                  <PaymentForm
                    onSubmit={handlePaymentSubmit}
                    isLoading={isLoading}
                    error={error}
                  />
                ) : (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                      Cash on Delivery
                    </h3>
                    <p className="text-gray-600 mb-6">
                      You will pay when you receive your order.
                    </p>
                    <button
                      type="button"
                      onClick={handlePaymentSubmit}
                      disabled={isLoading}
                      className="w-full bg-blue-600 text-white py-3 px-6 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-semibold"
                    >
                      {isLoading ? (
                        <span className="flex items-center justify-center">
                          <LoadingSpinner size="sm" className="mr-2" />
                          Processing...
                        </span>
                      ) : (
                        'Complete Order'
                      )}
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="mt-4 text-blue-600 hover:text-blue-800"
                >
                  ← Back to Shipping
                </button>
              </div>
            )}
          </form>
        </div>

        {/* Order Summary Sidebar */}
        <div className="lg:col-span-1">
          <OrderSummary 
            cart={cart} 
            shippingCost={checkoutSession?.shippingCost || 0} 
          />
        </div>
      </div>
    </div>
  );
}

export default function Checkout() {
  return (
    <Elements
      stripe={stripePromise}
      options={{
        appearance: {
          theme: 'stripe',
        },
      }}
    >
      <CheckoutContent />
    </Elements>
  );
}

