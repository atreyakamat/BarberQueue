/**
 * Email Notification Service
 * Sends email notifications to customers and barbers
 */

const nodemailer = require('nodemailer');

// Create reusable transporter
let transporter = null;

function getTransporter() {
  if (!transporter && process.env.EMAIL_HOST) {
    transporter = nodemailer.createTransporter({
      host: process.env.EMAIL_HOST,
      port: parseInt(process.env.EMAIL_PORT || '587'),
      secure: process.env.EMAIL_SECURE === 'true', // true for 465, false for other ports
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
      },
    });
  }
  return transporter;
}

/**
 * Send email
 * @param {string} to - Recipient email
 * @param {string} subject - Email subject
 * @param {string} html - Email HTML content
 * @param {string} text - Email plain text content
 * @returns {Promise<Object>}
 */
async function sendEmail(to, subject, html, text = null) {
  const emailTransporter = getTransporter();

  if (!emailTransporter) {
    console.warn('Email service not configured. Email not sent.');
    return { success: false, message: 'Email service not configured' };
  }

  try {
    const mailOptions = {
      from: process.env.EMAIL_FROM || 'BarberQueue <noreply@barberqueue.com>',
      to,
      subject,
      text: text || html.replace(/<[^>]*>/g, ''), // Strip HTML for text version
      html,
    };

    const info = await emailTransporter.sendMail(mailOptions);

    return {
      success: true,
      messageId: info.messageId,
    };
  } catch (error) {
    console.error('Email sending error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Send booking confirmation email
 * @param {string} email - Customer email
 * @param {Object} booking - Booking details
 * @returns {Promise<Object>}
 */
async function sendBookingConfirmationEmail(email, booking) {
  const subject = 'Booking Confirmed - BarberQueue';
  const html = `
    <h2>Booking Confirmed!</h2>
    <p>Hi ${booking.customerName},</p>
    <p>Your booking has been confirmed. Here are the details:</p>
    <ul>
      <li><strong>Barber:</strong> ${booking.barberName}</li>
      <li><strong>Date & Time:</strong> ${booking.scheduledTime}</li>
      <li><strong>Services:</strong> ${booking.services}</li>
      <li><strong>Total Price:</strong> ₹${booking.totalPrice}</li>
      <li><strong>Booking ID:</strong> ${booking.id}</li>
    </ul>
    <p>Looking forward to seeing you!</p>
    <p>Best regards,<br>BarberQueue Team</p>
  `;

  return sendEmail(email, subject, html);
}

/**
 * Send booking reminder email
 * @param {string} email - Customer email
 * @param {Object} booking - Booking details
 * @returns {Promise<Object>}
 */
async function sendBookingReminderEmail(email, booking) {
  const subject = 'Booking Reminder - BarberQueue';
  const html = `
    <h2>Booking Reminder</h2>
    <p>Hi ${booking.customerName},</p>
    <p>This is a reminder about your upcoming booking:</p>
    <ul>
      <li><strong>Barber:</strong> ${booking.barberName}</li>
      <li><strong>Date & Time:</strong> ${booking.scheduledTime}</li>
      <li><strong>Services:</strong> ${booking.services}</li>
      <li><strong>Booking ID:</strong> ${booking.id}</li>
    </ul>
    <p>See you soon!</p>
    <p>Best regards,<br>BarberQueue Team</p>
  `;

  return sendEmail(email, subject, html);
}

/**
 * Send welcome email
 * @param {string} email - User email
 * @param {string} name - User name
 * @returns {Promise<Object>}
 */
async function sendWelcomeEmail(email, name) {
  const subject = 'Welcome to BarberQueue!';
  const html = `
    <h2>Welcome to BarberQueue!</h2>
    <p>Hi ${name},</p>
    <p>Thank you for joining BarberQueue. We're excited to have you on board!</p>
    <p>With BarberQueue, you can:</p>
    <ul>
      <li>Book appointments with your favorite barbers</li>
      <li>Join live queues and track your position</li>
      <li>Get real-time notifications</li>
      <li>View your booking history</li>
    </ul>
    <p>Get started by browsing available barbers and booking your first appointment!</p>
    <p>Best regards,<br>BarberQueue Team</p>
  `;

  return sendEmail(email, subject, html);
}

/**
 * Send booking cancellation email
 * @param {string} email - Customer email
 * @param {Object} booking - Booking details
 * @returns {Promise<Object>}
 */
async function sendBookingCancellationEmail(email, booking) {
  const subject = 'Booking Cancelled - BarberQueue';
  const html = `
    <h2>Booking Cancelled</h2>
    <p>Hi ${booking.customerName},</p>
    <p>Your booking has been cancelled:</p>
    <ul>
      <li><strong>Barber:</strong> ${booking.barberName}</li>
      <li><strong>Date & Time:</strong> ${booking.scheduledTime}</li>
      <li><strong>Booking ID:</strong> ${booking.id}</li>
    </ul>
    <p>If this was a mistake or you have any questions, please contact us.</p>
    <p>Best regards,<br>BarberQueue Team</p>
  `;

  return sendEmail(email, subject, html);
}

/**
 * Check if email service is enabled
 * @returns {boolean}
 */
function isEmailEnabled() {
  return !!(process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASSWORD);
}

module.exports = {
  sendEmail,
  sendBookingConfirmationEmail,
  sendBookingReminderEmail,
  sendWelcomeEmail,
  sendBookingCancellationEmail,
  isEmailEnabled,
};
