/**
 * Order Summary Component
 */
export default function OrderSummary({ cart, shippingCost = 0 }) {
  // Calculate subtotal from cart total or sum of items
  const subtotal = cart?.total || cart?.subtotal || (cart?.items?.reduce((sum, item) => {
    return sum + (item.subtotal || (item.unitPrice || item.price || 0) * item.quantity);
  }, 0) || 0);
  // Only add shipping if it's provided (from checkout session)
  const total = shippingCost > 0 ? subtotal + shippingCost : subtotal;

  return (
    <div className="bg-white rounded-lg shadow-md p-6 sticky top-4">
      <h3 className="text-xl font-bold text-gray-900 mb-4">Order Summary</h3>

      {/* Cart Items */}
      <div className="space-y-3 mb-4 max-h-64 overflow-y-auto">
        {cart?.items?.map((item) => {
          // Handle both populated and unpopulated productId
          const productId = typeof item.productId === 'object' ? item.productId._id : item.productId;
          const product = typeof item.productId === 'object' ? item.productId : item.product;
          const unitPrice = item.unitPrice || item.price || 0;
          const itemTotal = item.subtotal || (unitPrice * item.quantity);
          
          return (
            <div key={productId} className="flex items-center justify-between text-sm">
              <div className="flex-1">
                <p className="font-medium text-gray-900">{product?.name || 'Product'}</p>
                <p className="text-gray-500">Qty: {item.quantity}</p>
              </div>
              <p className="font-medium text-gray-900">
                ${itemTotal.toFixed(2)}
              </p>
            </div>
          );
        })}
      </div>

      <div className="border-t pt-4 space-y-2">
        <div className="flex justify-between text-gray-600">
          <span>Subtotal</span>
          <span>${subtotal.toFixed(2)}</span>
        </div>
        {shippingCost > 0 && (
          <div className="flex justify-between text-gray-600">
            <span>Shipping</span>
            <span>${shippingCost.toFixed(2)}</span>
          </div>
        )}
        <div className="border-t pt-2 flex justify-between text-lg font-bold text-gray-900">
          <span>Total</span>
          <span>${total.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}


