/**
 * API Client Service
 * Centralized API configuration and request handling
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1';
const GUEST_SESSION_STORAGE_KEY = 'guestSessionId';

let cachedGuestSessionId = null;
function getGuestSessionId() {
  if (cachedGuestSessionId) return cachedGuestSessionId;
  try {
    const existing = localStorage.getItem(GUEST_SESSION_STORAGE_KEY);
    if (existing) {
      cachedGuestSessionId = existing;
      return cachedGuestSessionId;
    }
    const generated = crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    localStorage.setItem(GUEST_SESSION_STORAGE_KEY, generated);
    cachedGuestSessionId = generated;
    return cachedGuestSessionId;
  } catch {
    cachedGuestSessionId =
      crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    return cachedGuestSessionId;
  }
}
export function clearGuestSessionId() {
  cachedGuestSessionId = null;
  try {
    localStorage.removeItem(GUEST_SESSION_STORAGE_KEY);
  } catch {
  }
}

/**
 * Create fetch request with default options
 */
async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include', // Include cookies for session management
  };

  // Guest session id
  defaultOptions.headers['X-Session-Id'] = getGuestSessionId();

  // Add Authorization header if token exists
  const token = localStorage.getItem('authToken');
  if (token) {
    defaultOptions.headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    ...defaultOptions,
    ...options,
    headers: {
      ...defaultOptions.headers,
      ...options.headers,
    },
  };

  try {
    const response = await fetch(url, config);
    
    // Handle non-JSON responses
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return response;
    }

    const data = await response.json();

    if (!response.ok) {
      const error = new Error(data.error || 'An error occurred');
      error.status = response.status;
      error.details = data;
      throw error;
    }

    return data;
  } catch (error) {
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('Network error: Unable to connect to server');
    }
    throw error;
  }
}

/**
 * API methods
 */
export const api = {
  // Products
  getProducts: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return apiRequest(`/products${queryString ? `?${queryString}` : ''}`);
  },
  
  getProduct: (productId) => {
    return apiRequest(`/products/${productId}`);
  },

  // Admin product operations
  createProduct: (productData) => {
    return apiRequest('/products', {
      method: 'POST',
      body: JSON.stringify(productData),
    });
  },

  updateProduct: (productId, productData) => {
    return apiRequest(`/products/${productId}`, {
      method: 'PUT',
      body: JSON.stringify(productData),
    });
  },

  deleteProduct: (productId) => {
    return apiRequest(`/products/${productId}`, {
      method: 'DELETE',
    });
  },

  // Cart
  getCart: () => {
    return apiRequest('/cart');
  },

  addToCart: (productId, quantity) => {
    return apiRequest('/cart', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity }),
    });
  },

  updateCartItem: (productId, quantity) => {
    return apiRequest('/cart', {
      method: 'PUT',
      body: JSON.stringify({ productId, quantity }),
    });
  },

  removeFromCart: (productId) => {
    return apiRequest(`/cart?productId=${productId}`, {
      method: 'DELETE',
    });
  },

  // Wishlist
  getWishlists: (wishlistId = null) => {
    const query = wishlistId ? `?wishlistId=${wishlistId}` : '';
    return apiRequest(`/wishlists${query}`);
  },

  getWishlistById: (wishlistId) => {
    return apiRequest(`/wishlists/${wishlistId}`);
  },

  createWishlist: (name) => {
    return apiRequest('/wishlists', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  },

  addToWishlist: (productId, wishlistId = null) => {
    const payload = { productId };
    if (wishlistId) payload.wishlistId = wishlistId;
    return apiRequest('/wishlists', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  removeFromWishlist: (wishlistId, productId) => {
    return apiRequest(`/wishlists/${wishlistId}/products/${productId}`, {
      method: 'DELETE',
    });
  },

  updateWishlist: (wishlistId, data) => {
    return apiRequest(`/wishlists/${wishlistId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deleteWishlist: (wishlistId) => {
    return apiRequest(`/wishlists/${wishlistId}`, {
      method: 'DELETE',
    });
  },

  shareWishlist: (wishlistId) => {
    return apiRequest(`/wishlists/${wishlistId}/share`, {
      method: 'POST',
    });
  },

  revokeWishlistShare: (wishlistId) => {
    return apiRequest(`/wishlists/${wishlistId}/share`, {
      method: 'DELETE',
    });
  },

  viewSharedWishlist: (shareToken) => {
    return apiRequest(`/wishlists/shared/${shareToken}`);
  },

  addWishlistToCart: (wishlistId, productIds = null) => {
    const payload = {};
    if (Array.isArray(productIds)) payload.productIds = productIds;
    return apiRequest(`/wishlists/${wishlistId}/add-to-cart`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Checkout
  createCheckout: (data) => {
    return apiRequest('/checkout', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  confirmCheckout: (data) => {
    return apiRequest('/checkout/confirm', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Auth
  register: (data) => {
    return apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  login: (data) => {
    return apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  forgotPassword: (email) => {
    return apiRequest('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  resetPassword: (token, password) => {
    return apiRequest('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, password }),
    });
  },

  logout: () => {
    return apiRequest('/auth/logout', {
      method: 'POST',
    });
  },

  // User
  getProfile: () => {
    return apiRequest('/users/me');
  },

  updateProfile: (data) => {
    return apiRequest('/users/me', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  getOrderHistory: (page = 1, limit = 10) => {
    return apiRequest(`/users/me/orders?page=${page}&limit=${limit}`);
  },

  // Orders (new endpoints)
  getOrders: (page = 1, limit = 20) => {
    return apiRequest(`/orders?page=${page}&limit=${limit}`);
  },

  getOrder: (orderNumber) => {
    return apiRequest(`/orders/${orderNumber}`);
  },

  trackOrder: (orderNumber) => {
    return apiRequest(`/orders/${orderNumber}/track`);
  },

  updateOrderStatus: (orderNumber, status) => {
    return apiRequest(`/orders/${orderNumber}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  },
};

export default api;

