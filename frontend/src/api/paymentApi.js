import axiosInstance from './axios';

let razorpayLoadPromise = null;

export const loadRazorpayCheckout = () => {
  if (typeof window !== 'undefined' && typeof window.Razorpay === 'function') {
    return Promise.resolve(window.Razorpay);
  }
  if (razorpayLoadPromise) {
    return razorpayLoadPromise;
  }

  razorpayLoadPromise = new Promise((resolve, reject) => {
    if (typeof document === 'undefined') {
      reject(new Error('Razorpay checkout is only available in the browser.'));
      return;
    }

    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => {
        if (typeof window.Razorpay === 'function') resolve(window.Razorpay);
        else {
          razorpayLoadPromise = null;
          reject(new Error('Razorpay SDK failed to initialize.'));
        }
      });
      existing.addEventListener('error', () => {
        razorpayLoadPromise = null;
        reject(new Error('Unable to load Razorpay checkout script.'));
      });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => {
      if (typeof window.Razorpay === 'function') {
        resolve(window.Razorpay);
      } else {
        razorpayLoadPromise = null;
        reject(new Error('Razorpay SDK loaded but window.Razorpay is unavailable.'));
      }
    };
    script.onerror = () => {
      razorpayLoadPromise = null;
      reject(new Error('Unable to load Razorpay checkout. Please check your internet connection.'));
    };
    document.body.appendChild(script);
  });

  return razorpayLoadPromise;
};

export const createPaymentOrder = async (bookingId, userId) => {
  const res = await axiosInstance.post('/user/payment/create-order', null, {
    params: { bookingId, userId },
  });
  return res.data;
};

export const verifyPayment = async ({
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature,
}) => {
  const res = await axiosInstance.post('/user/payment/verify', {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  });
  return res.data;
};
