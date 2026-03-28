/**
 * Payment Gateway Integration (Razorpay)
 * Handles payment processing for bookings
 */

const Razorpay = require('razorpay');

// Initialize Razorpay instance
let razorpayInstance = null;

function getRazorpayInstance() {
  if (!razorpayInstance && process.env.RAZORPAY_KEY && process.env.RAZORPAY_SECRET) {
    razorpayInstance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY,
      key_secret: process.env.RAZORPAY_SECRET,
    });
  }
  return razorpayInstance;
}

/**
 * Create a payment order
 * @param {number} amount - Amount in rupees
 * @param {string} currency - Currency code (default: INR)
 * @param {string} receipt - Receipt ID
 * @returns {Promise<Object>} Order details
 */
async function createOrder(amount, currency = 'INR', receipt) {
  const instance = getRazorpayInstance();

  if (!instance) {
    throw new Error('Razorpay not configured. Please set RAZORPAY_KEY and RAZORPAY_SECRET.');
  }

  try {
    const order = await instance.orders.create({
      amount: amount * 100, // Convert to paise
      currency,
      receipt,
      payment_capture: 1, // Auto capture
    });

    return {
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      receipt: order.receipt,
    };
  } catch (error) {
    console.error('Razorpay order creation error:', error);
    throw new Error('Failed to create payment order');
  }
}

/**
 * Verify payment signature
 * @param {string} orderId - Order ID
 * @param {string} paymentId - Payment ID
 * @param {string} signature - Razorpay signature
 * @returns {boolean} Verification result
 */
function verifyPaymentSignature(orderId, paymentId, signature) {
  const instance = getRazorpayInstance();

  if (!instance) {
    throw new Error('Razorpay not configured');
  }

  try {
    const crypto = require('crypto');
    const text = orderId + '|' + paymentId;
    const generated_signature = crypto
      .createHmac('sha256', process.env.RAZORPAY_SECRET)
      .update(text)
      .digest('hex');

    return generated_signature === signature;
  } catch (error) {
    console.error('Payment verification error:', error);
    return false;
  }
}

/**
 * Get payment details
 * @param {string} paymentId - Payment ID
 * @returns {Promise<Object>} Payment details
 */
async function getPaymentDetails(paymentId) {
  const instance = getRazorpayInstance();

  if (!instance) {
    throw new Error('Razorpay not configured');
  }

  try {
    const payment = await instance.payments.fetch(paymentId);
    return {
      success: true,
      payment,
    };
  } catch (error) {
    console.error('Failed to fetch payment details:', error);
    throw new Error('Failed to fetch payment details');
  }
}

/**
 * Process refund
 * @param {string} paymentId - Payment ID
 * @param {number} amount - Refund amount (optional, full refund if not provided)
 * @returns {Promise<Object>} Refund details
 */
async function processRefund(paymentId, amount = null) {
  const instance = getRazorpayInstance();

  if (!instance) {
    throw new Error('Razorpay not configured');
  }

  try {
    const refundData = { payment_id: paymentId };
    if (amount) {
      refundData.amount = amount * 100; // Convert to paise
    }

    const refund = await instance.payments.refund(paymentId, refundData);
    return {
      success: true,
      refundId: refund.id,
      amount: refund.amount,
      status: refund.status,
    };
  } catch (error) {
    console.error('Refund processing error:', error);
    throw new Error('Failed to process refund');
  }
}

/**
 * Check if payment integration is enabled
 * @returns {boolean}
 */
function isPaymentEnabled() {
  return !!(process.env.RAZORPAY_KEY && process.env.RAZORPAY_SECRET);
}

module.exports = {
  createOrder,
  verifyPaymentSignature,
  getPaymentDetails,
  processRefund,
  isPaymentEnabled,
};
