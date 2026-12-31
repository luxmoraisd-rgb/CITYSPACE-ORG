import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, CreditCard, Lock, MapPin, ShoppingBag } from 'lucide-react';
import {
  cancelStoreBooking,
  fetchUserCart,
  getStoredUser,
  getStoredUserId,
  makeStorePayment,
} from '../../api/storeApi';
import { loadRazorpayCheckout, verifyPayment } from '../../api/paymentApi';
import Footer from '../home/Footer';
import './Checkout.css';

const PAYMENT_METHODS = [
  { id: 'UPI', label: 'UPI / QR' },
  { id: 'CARD', label: 'Credit / Debit Card' },
  { id: 'NET_BANKING', label: 'Net Banking' },
  { id: 'COD', label: 'Cash on Delivery' },
];

const Checkout = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const storedUser = getStoredUser();
  const userId = getStoredUserId(storedUser);

  const routeState = location.state || {};
  const isDirectMode = routeState.mode === 'DIRECT' && Boolean(routeState.product?.productId);

  const [cartItems, setCartItems] = useState(
    Array.isArray(routeState.cartItems) ? routeState.cartItems : []
  );
  const [loadingCart, setLoadingCart] = useState(!isDirectMode && Boolean(userId));

  const [delivery, setDelivery] = useState({
    recipientName: storedUser?.name || '',
    phoneNumber: storedUser?.phone || storedUser?.phoneno || '',
    address: '',
    city: 'Chennai',
    state: 'Tamil Nadu',
    pincode: '',
  });

  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    if (isDirectMode || !userId) {
      return undefined;
    }

    let active = true;
    fetchUserCart(userId)
      .then((items) => {
        if (active) setCartItems(Array.isArray(items) ? items : []);
      })
      .catch(() => {
        if (active) setError('Unable to load your cart items from the server.');
      })
      .finally(() => {
        if (active) setLoadingCart(false);
      });

    return () => {
      active = false;
    };
  }, [isDirectMode, userId]);

  const checkoutItems = useMemo(() => {
    if (isDirectMode) {
      const p = routeState.product;
      return [
        {
          id: p.productId,
          name: p.productName,
          price: Number(p.productPrice || 0),
          quantity: Number(routeState.quantity || 1),
          image: p.productImage || '',
        },
      ];
    }

    return cartItems.map((item, idx) => ({
      id: item.productId || item.cartId || idx,
      name: item.name,
      price: Number(item.price || 0),
      quantity: Number(item.quantity || 1),
      image: item.productImage || '',
    }));
  }, [isDirectMode, routeState.product, routeState.quantity, cartItems]);

  // Exact match to backend PaymentServiceImpl (18% GST + ₹50 convenience fee)
  const subtotal = useMemo(
    () =>
      Number(
        checkoutItems
          .reduce((sum, item) => sum + item.price * item.quantity, 0)
          .toFixed(2)
      ),
    [checkoutItems]
  );
  const gstAmount = useMemo(() => Number(((subtotal * 18) / 100).toFixed(2)), [subtotal]);
  const convenienceFee = checkoutItems.length > 0 ? 50 : 0;
  const grandTotal = useMemo(
    () => Number((subtotal + gstAmount + convenienceFee).toFixed(2)),
    [subtotal, gstAmount, convenienceFee]
  );

  const handleFieldChange = (field, value) => {
    setDelivery((prev) => ({ ...prev, [field]: value }));
  };

  const validateDelivery = () => {
    if (!delivery.recipientName.trim()) return 'Recipient name is required.';
    if (!/^\d{10}$/.test(String(delivery.phoneNumber).trim())) {
      return 'Please enter a valid 10-digit phone number.';
    }
    if (!delivery.address.trim()) return 'Delivery address is required.';
    if (!delivery.city.trim()) return 'City is required.';
    if (!delivery.state.trim()) return 'State is required.';
    if (!/^\d{6}$/.test(String(delivery.pincode).trim())) {
      return 'Please enter a valid 6-digit pincode.';
    }
    return '';
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');

    if (!userId) {
      setError('Please sign in to complete your store payment.');
      return;
    }

    const validationError = validateDelivery();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        userId,
        checkoutType: isDirectMode ? 'DIRECT' : 'CART',
        ...(isDirectMode
          ? {
              productId: routeState.product.productId,
              quantity: Number(routeState.quantity || 1),
            }
          : {}),
        paymentMethod,
        recipientName: delivery.recipientName.trim(),
        phoneNumber: String(delivery.phoneNumber).trim(),
        address: delivery.address.trim(),
        city: delivery.city.trim(),
        state: delivery.state.trim(),
        pincode: String(delivery.pincode).trim(),
      };

      const paymentRes = await makeStorePayment(payload);
      if (paymentMethod === 'COD') {
        setReceipt(paymentRes);
        return;
      }

      if (!paymentRes?.razorpayOrderId || !paymentRes?.razorpayKeyId) {
        throw new Error('Unable to initialize Razorpay payment.');
      }

      const Razorpay = await loadRazorpayCheckout();
      await new Promise((resolve, reject) => {
        let settled = false;
        let paymentCallbackStarted = false;
        const settle = (cb, val) => {
          if (settled) return;
          settled = true;
          cb(val);
        };
        const checkout = new Razorpay({
          key: paymentRes.razorpayKeyId,
          amount: paymentRes.amount,
          currency: paymentRes.currency || 'INR',
          name: 'CitySpace',
          description: 'Store order payment',
          order_id: paymentRes.razorpayOrderId,
          prefill: {
            name: delivery.recipientName.trim(),
            email: storedUser?.email || '',
            contact: String(delivery.phoneNumber).trim(),
          },
          handler: async (razorpayResult) => {
            paymentCallbackStarted = true;
            try {
              const verification = await verifyPayment(razorpayResult);
              if (verification?.paymentStatus !== 'SUCCESS') {
                throw new Error('Razorpay payment could not be verified.');
              }
              setReceipt({
                ...paymentRes,
                paymentStatus: 'SUCCESS',
                transactionId: razorpayResult.razorpay_payment_id,
                paymentDate: new Date().toISOString(),
                message: 'Payment successful and your store order is confirmed.',
              });
              settle(resolve);
            } catch (verificationError) {
              settle(reject, verificationError);
            }
          },
          modal: {
            ondismiss: async () => {
              if (!paymentCallbackStarted && paymentRes?.bookingId) {
                try {
                  await cancelStoreBooking(paymentRes.bookingId);
                } catch {
                  // Ignore cleanup failure
                }
              }
              settle(reject, new Error('Payment was cancelled. Your order has not been confirmed.'));
            },
          },
          theme: { color: '#ffc857' },
        });

        checkout.on('payment.failed', async (failure) => {
          if (!paymentCallbackStarted && paymentRes?.bookingId) {
            try {
              await cancelStoreBooking(paymentRes.bookingId);
            } catch {
              // Ignore cleanup failure
            }
          }
          settle(
            reject,
            new Error(
              failure?.error?.description ||
                'Razorpay payment failed. Your order has not been confirmed.'
            )
          );
        });
        checkout.open();
      });
    } catch (err) {
      const apiMsg =
        typeof err?.response?.data === 'string'
          ? err.response.data
          : err?.response?.data?.message || err?.response?.data?.error;
      setError(
        apiMsg ||
          err?.message ||
          'Payment could not be processed. Please review your details and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!userId) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'linear-gradient(180deg, #ffffff 0%, #ffffff 26%, #ffffff 60%, #ffffff 100%)', color: '#18181b' }}>
        <div className="checkout-empty" style={{ flex: '1 0 auto' }}>
          <Lock size={40} color="#b45309" />
          <h2>Sign in required for checkout</h2>
          <p style={{ color: '#71717a' }}>Please sign in to complete your store order and delivery details.</p>
          <button type="button" className="back-to-store-btn" onClick={() => navigate('/signin')}>
            Sign In
          </button>
        </div>
        <Footer />
      </div>
    );
  }

  if (receipt) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'linear-gradient(180deg, #ffffff 0%, #ffffff 26%, #ffffff 60%, #ffffff 100%)' }}>
        <div className="checkout-page" style={{ flex: '1 0 auto', width: '100%', boxSizing: 'border-box' }}>
          <div className="checkout-content" style={{ textAlign: 'center' }}>
            <CheckCircle2 size={56} color="#e5a935" style={{ marginBottom: 12 }} />
            <h1 style={{ margin: '0 0 8px', fontSize: 24, color: '#18181b' }}>Order Confirmed</h1>
            <p style={{ margin: '0 0 24px', color: '#71717a' }}>
              {receipt.message || 'Payment successful and booking confirmed'}
            </p>

            <div className="checkout-summary" style={{ textAlign: 'left' }}>
              <div className="summary-row">
                <span>Booking ID</span>
                <strong>{receipt.bookingId}</strong>
              </div>
              <div className="summary-row">
                <span>Payment ID</span>
                <strong>{receipt.paymentId}</strong>
              </div>
              <div className="summary-row">
                <span>Transaction ID</span>
                <strong>{receipt.transactionId}</strong>
              </div>
              <div className="summary-row">
                <span>Payment Method</span>
                <span>{receipt.paymentMethod}</span>
              </div>
              <div className="summary-row">
                <span>Status</span>
                <span style={{ color: '#b45309', fontWeight: 700 }}>{receipt.paymentStatus}</span>
              </div>
              <hr className="summary-divider" />
              <div className="summary-row">
                <span>Booking Amount</span>
                <span>₹{Number(receipt.bookingAmount || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="summary-row">
                <span>GST ({receipt.gstPercentage || 18}%)</span>
                <span>₹{Number(receipt.gstAmount || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="summary-row">
                <span>Convenience Fee</span>
                <span>₹{Number(receipt.convenienceFee || 0).toLocaleString('en-IN')}</span>
              </div>
              <hr className="summary-divider" />
              <div className="summary-row grand-total">
                <span>{receipt.paymentStatus === 'SUCCESS' ? 'Total Paid' : 'Amount Due'}</span>
                <span>₹{Number(receipt.totalAmount || 0).toLocaleString('en-IN')}</span>
              </div>
            </div>

            <button
              type="button"
              className="place-order-btn"
              onClick={() => navigate('/stores')}
            >
              Continue Shopping
            </button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (loadingCart) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'linear-gradient(180deg, #ffffff 0%, #ffffff 26%, #ffffff 60%, #ffffff 100%)', color: '#18181b' }}>
        <div className="checkout-empty" style={{ flex: '1 0 auto' }}>
          <p style={{ color: '#71717a' }}>Loading checkout summary...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (checkoutItems.length === 0) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'linear-gradient(180deg, #ffffff 0%, #ffffff 26%, #ffffff 60%, #ffffff 100%)', color: '#18181b' }}>
        <div className="checkout-empty" style={{ flex: '1 0 auto' }}>
          <ShoppingBag size={42} color="#71717a" />
          <h2>Your checkout cart is empty</h2>
          <button
            type="button"
            className="back-to-store-btn"
            onClick={() => navigate('/stores')}
          >
            Explore Stores
          </button>
        </div>
        <Footer />
      </div>
    );
  }

  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: 8,
    border: '1px solid rgba(24, 24, 27, 0.18)',
    background: '#ffffff',
    color: '#18181b',
    fontSize: 14,
    boxSizing: 'border-box',
  };

  const labelStyle = {
    display: 'block',
    fontSize: 13,
    fontWeight: 600,
    color: '#3f3f46',
    marginBottom: 6,
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'linear-gradient(180deg, #ffffff 0%, #ffffff 26%, #ffffff 60%, #ffffff 100%)' }}>
      <div className="checkout-page" style={{ flex: '1 0 auto', width: '100%', boxSizing: 'border-box' }}>
        <header className="checkout-header">
          <button type="button" className="checkout-back-btn" onClick={() => navigate(-1)}>
            <ArrowLeft size={20} />
          </button>
          <h1 className="checkout-title">Store Checkout</h1>
        </header>

        <form className="checkout-content" onSubmit={handlePlaceOrder}>
          {routeState.store?.storeName && (
            <div className="checkout-store-name">{routeState.store.storeName}</div>
          )}

          {/* Items */}
          <div className="checkout-items">
            {checkoutItems.map((item) => (
              <div key={item.id} className="checkout-item">
                {item.image && (
                  <img src={item.image} alt={item.name} className="checkout-item-img" />
                )}
                <div className="checkout-item-details">
                  <div className="checkout-item-name">{item.name}</div>
                  <div className="checkout-item-qty">Qty: {item.quantity}</div>
                </div>
                <div className="checkout-item-price">
                  ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                </div>
              </div>
            ))}
          </div>

          {/* Delivery Details */}
          <div style={{ marginBottom: 24 }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16, marginBottom: 14, color: '#18181b' }}>
              <MapPin size={16} color="#b45309" />
              Delivery Address
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
              <div>
                <label style={labelStyle} htmlFor="checkout-recipient">Recipient Name</label>
                <input
                  id="checkout-recipient"
                  style={inputStyle}
                  value={delivery.recipientName}
                  onChange={(e) => handleFieldChange('recipientName', e.target.value)}
                  placeholder="Full name"
                />
              </div>
              <div>
                <label style={labelStyle} htmlFor="checkout-phone">Phone Number</label>
                <input
                  id="checkout-phone"
                  style={inputStyle}
                  value={delivery.phoneNumber}
                  onChange={(e) => handleFieldChange('phoneNumber', e.target.value)}
                  placeholder="10-digit mobile number"
                  maxLength={10}
                />
              </div>
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={labelStyle} htmlFor="checkout-address">Street Address</label>
              <input
                id="checkout-address"
                style={inputStyle}
                value={delivery.address}
                onChange={(e) => handleFieldChange('address', e.target.value)}
                placeholder="House no, street, landmark"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              <div>
                <label style={labelStyle} htmlFor="checkout-city">City</label>
                <input
                  id="checkout-city"
                  style={inputStyle}
                  value={delivery.city}
                  onChange={(e) => handleFieldChange('city', e.target.value)}
                />
              </div>
              <div>
                <label style={labelStyle} htmlFor="checkout-state">State</label>
                <input
                  id="checkout-state"
                  style={inputStyle}
                  value={delivery.state}
                  onChange={(e) => handleFieldChange('state', e.target.value)}
                />
              </div>
              <div>
                <label style={labelStyle} htmlFor="checkout-pincode">Pincode</label>
                <input
                  id="checkout-pincode"
                  style={inputStyle}
                  value={delivery.pincode}
                  onChange={(e) => handleFieldChange('pincode', e.target.value)}
                  placeholder="600001"
                  maxLength={6}
                />
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div style={{ marginBottom: 24 }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16, marginBottom: 12, color: '#18181b' }}>
              <CreditCard size={16} color="#b45309" />
              Payment Method
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {PAYMENT_METHODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    border:
                      paymentMethod === m.id
                        ? '1.5px solid #ffc857'
                        : '1px solid rgba(24, 24, 27, 0.16)',
                    background:
                      paymentMethod === m.id ? 'rgba(255, 200, 87, 0.14)' : '#ffffff',
                    color: paymentMethod === m.id ? '#b45309' : '#3f3f46',
                    fontWeight: 600,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Price Breakdown */}
          <div className="checkout-summary">
            <div className="summary-row">
              <span>Booking Amount</span>
              <span>₹{subtotal.toLocaleString('en-IN')}</span>
            </div>
            <div className="summary-row">
              <span>GST (18%)</span>
              <span>₹{gstAmount.toLocaleString('en-IN')}</span>
            </div>
            <div className="summary-row">
              <span>Convenience Fee</span>
              <span>₹{convenienceFee.toLocaleString('en-IN')}</span>
            </div>
            <hr className="summary-divider" />
            <div className="summary-row grand-total">
              <span>Total Amount</span>
              <span>₹{grandTotal.toLocaleString('en-IN')}</span>
            </div>
          </div>

          {error && (
            <p style={{ color: '#be123c', fontSize: 14, marginBottom: 14 }}>{error}</p>
          )}

          <button type="submit" className="place-order-btn" disabled={submitting}>
            {submitting
              ? 'Processing Payment...'
              : `Pay ₹${grandTotal.toLocaleString('en-IN')}`}
          </button>
        </form>
      </div>
      <Footer />
    </div>
  );
};

export default Checkout;
