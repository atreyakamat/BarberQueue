/**
 * Health Check and System Routes
 * Provides health check endpoints for monitoring
 */

const express = require('express');
const router = express.Router();
const db = require('../db');
const { isPaymentEnabled } = require('../utils/payment');
const { isSMSEnabled } = require('../utils/sms');
const { isEmailEnabled } = require('../utils/email');

// Basic health check
router.get('/health', async (req, res) => {
  try {
    // Check database connection
    await db.raw('SELECT 1');

    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      database: 'connected',
    });
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: 'Database connection failed',
    });
  }
});

// Detailed health check with service status
router.get('/health/detailed', async (req, res) => {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    services: {},
  };

  try {
    // Check database
    await db.raw('SELECT 1');
    health.services.database = { status: 'up', message: 'Connected' };
  } catch (error) {
    health.status = 'degraded';
    health.services.database = { status: 'down', message: error.message };
  }

  // Check payment service
  health.services.payment = {
    status: isPaymentEnabled() ? 'configured' : 'not_configured',
    provider: 'Razorpay',
  };

  // Check SMS service
  health.services.sms = {
    status: isSMSEnabled() ? 'configured' : 'not_configured',
    provider: 'Twilio',
  };

  // Check email service
  health.services.email = {
    status: isEmailEnabled() ? 'configured' : 'not_configured',
    provider: 'SMTP',
  };

  // Memory usage
  const memUsage = process.memoryUsage();
  health.memory = {
    rss: `${Math.round(memUsage.rss / 1024 / 1024)}MB`,
    heapUsed: `${Math.round(memUsage.heapUsed / 1024 / 1024)}MB`,
    heapTotal: `${Math.round(memUsage.heapTotal / 1024 / 1024)}MB`,
  };

  // Node environment
  health.environment = {
    nodeVersion: process.version,
    platform: process.platform,
    env: process.env.NODE_ENV || 'development',
  };

  const statusCode = health.status === 'healthy' ? 200 : 503;
  res.status(statusCode).json(health);
});

// Readiness check (for Kubernetes/cloud platforms)
router.get('/ready', async (req, res) => {
  try {
    await db.raw('SELECT 1');
    res.status(200).json({ status: 'ready' });
  } catch (error) {
    res.status(503).json({ status: 'not_ready', error: error.message });
  }
});

// Liveness check (for Kubernetes/cloud platforms)
router.get('/live', (req, res) => {
  res.status(200).json({ status: 'alive' });
});

// System stats
router.get('/stats', async (req, res) => {
  try {
    const stats = {};

    // Get user counts
    const userStats = await db('users')
      .select('role')
      .count('* as count')
      .groupBy('role');

    stats.users = userStats.reduce((acc, curr) => {
      acc[curr.role] = parseInt(curr.count);
      return acc;
    }, {});

    // Get booking counts
    const bookingStats = await db('bookings')
      .select('status')
      .count('* as count')
      .groupBy('status');

    stats.bookings = bookingStats.reduce((acc, curr) => {
      acc[curr.status] = parseInt(curr.count);
      return acc;
    }, {});

    // Get total services
    const serviceCount = await db('services')
      .where({ is_active: true })
      .count('* as count')
      .first();

    stats.services = {
      active: parseInt(serviceCount.count),
    };

    // Get queue counts
    const queueCount = await db('queues')
      .where({ is_active: true })
      .count('* as count')
      .first();

    stats.queues = {
      active: parseInt(queueCount.count),
    };

    res.json(stats);
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

module.exports = router;
