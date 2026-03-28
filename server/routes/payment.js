/**
 * Payment Routes
 * Handles payment-related operations
 */

const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { createOrder, verifyPaymentSignature, processRefund, isPaymentEnabled } = require('../utils/payment');
const db = require('../db');

// Check if payment is enabled
router.get('/status', (req, res) => {
  res.json({
    enabled: isPaymentEnabled(),
    provider: 'Razorpay',
  });
});

// Create payment order
router.post('/create-order', authenticateToken, async (req, res) => {
  try {
    if (!isPaymentEnabled()) {
      return res.status(503).json({ error: 'Payment service not configured' });
    }

    const { bookingId, amount } = req.body;

    if (!bookingId || !amount) {
      return res.status(400).json({ error: 'Booking ID and amount are required' });
    }

    // Verify booking exists and belongs to user
    const booking = await db('bookings')
      .where({ id: bookingId, user_id: req.user.userId })
      .first();

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    // Check if already paid
    if (booking.payment_status === 'paid') {
      return res.status(400).json({ error: 'Booking already paid' });
    }

    const receipt = `booking_${bookingId}_${Date.now()}`;
    const order = await createOrder(amount, 'INR', receipt);

    // Update booking with order details
    await db('bookings')
      .where({ id: bookingId })
      .update({
        payment_order_id: order.orderId,
        payment_status: 'pending',
        updated_at: db.fn.now(),
      });

    res.json({
      success: true,
      ...order,
      razorpayKey: process.env.RAZORPAY_KEY,
    });
  } catch (error) {
    console.error('Payment order creation error:', error);
    res.status(500).json({ error: 'Failed to create payment order' });
  }
});

// Verify payment
router.post('/verify', authenticateToken, async (req, res) => {
  try {
    if (!isPaymentEnabled()) {
      return res.status(503).json({ error: 'Payment service not configured' });
    }

    const { orderId, paymentId, signature, bookingId } = req.body;

    if (!orderId || !paymentId || !signature || !bookingId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Verify booking exists and belongs to user
    const booking = await db('bookings')
      .where({ id: bookingId, user_id: req.user.userId })
      .first();

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    // Verify signature
    const isValid = verifyPaymentSignature(orderId, paymentId, signature);

    if (isValid) {
      // Update booking payment status
      await db('bookings')
        .where({ id: bookingId })
        .update({
          payment_id: paymentId,
          payment_status: 'paid',
          status: 'confirmed',
          updated_at: db.fn.now(),
        });

      res.json({
        success: true,
        message: 'Payment verified successfully',
        bookingId,
      });
    } else {
      res.status(400).json({
        success: false,
        error: 'Invalid payment signature',
      });
    }
  } catch (error) {
    console.error('Payment verification error:', error);
    res.status(500).json({ error: 'Failed to verify payment' });
  }
});

// Request refund
router.post('/refund', authenticateToken, async (req, res) => {
  try {
    if (!isPaymentEnabled()) {
      return res.status(503).json({ error: 'Payment service not configured' });
    }

    const { bookingId, amount } = req.body;

    if (!bookingId) {
      return res.status(400).json({ error: 'Booking ID is required' });
    }

    // Verify booking exists
    const booking = await db('bookings')
      .where({ id: bookingId })
      .first();

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    // Check if user is authorized (customer or barber)
    if (booking.user_id !== req.user.userId && booking.barber_id !== req.user.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Check if booking is paid
    if (booking.payment_status !== 'paid') {
      return res.status(400).json({ error: 'Booking not paid' });
    }

    // Check if already refunded
    if (booking.payment_status === 'refunded') {
      return res.status(400).json({ error: 'Already refunded' });
    }

    const refund = await processRefund(booking.payment_id, amount);

    // Update booking status
    await db('bookings')
      .where({ id: bookingId })
      .update({
        payment_status: 'refunded',
        refund_id: refund.refundId,
        status: 'cancelled',
        updated_at: db.fn.now(),
      });

    res.json({
      success: true,
      message: 'Refund processed successfully',
      ...refund,
    });
  } catch (error) {
    console.error('Refund processing error:', error);
    res.status(500).json({ error: 'Failed to process refund' });
  }
});

module.exports = router;
