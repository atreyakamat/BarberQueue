/**
 * SMS Notification Service (Twilio)
 * Sends SMS notifications to customers and barbers
 */

const twilio = require('twilio');

// Initialize Twilio client
let twilioClient = null;

function getTwilioClient() {
  if (!twilioClient && process.env.TWILIO_SID && process.env.TWILIO_TOKEN) {
    twilioClient = twilio(process.env.TWILIO_SID, process.env.TWILIO_TOKEN);
  }
  return twilioClient;
}

/**
 * Send SMS message
 * @param {string} to - Recipient phone number (with country code)
 * @param {string} message - Message content
 * @returns {Promise<Object>} Message details
 */
async function sendSMS(to, message) {
  const client = getTwilioClient();

  if (!client) {
    console.warn('Twilio not configured. SMS not sent.');
    return { success: false, message: 'SMS service not configured' };
  }

  try {
    // Ensure phone number has country code
    const formattedPhone = to.startsWith('+') ? to : `+91${to}`;

    const result = await client.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE,
      to: formattedPhone,
    });

    return {
      success: true,
      messageId: result.sid,
      status: result.status,
    };
  } catch (error) {
    console.error('SMS sending error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Send booking confirmation SMS
 * @param {string} phone - Customer phone number
 * @param {Object} booking - Booking details
 * @returns {Promise<Object>}
 */
async function sendBookingConfirmation(phone, booking) {
  const message = `Hi! Your booking at ${booking.barberName} has been confirmed for ${booking.scheduledTime}. Booking ID: ${booking.id}. See you soon!`;
  return sendSMS(phone, message);
}

/**
 * Send booking reminder SMS
 * @param {string} phone - Customer phone number
 * @param {Object} booking - Booking details
 * @returns {Promise<Object>}
 */
async function sendBookingReminder(phone, booking) {
  const message = `Reminder: You have a booking at ${booking.barberName} tomorrow at ${booking.scheduledTime}. Booking ID: ${booking.id}. Looking forward to seeing you!`;
  return sendSMS(phone, message);
}

/**
 * Send queue update SMS
 * @param {string} phone - Customer phone number
 * @param {Object} queueInfo - Queue information
 * @returns {Promise<Object>}
 */
async function sendQueueUpdate(phone, queueInfo) {
  const message = `Your turn is coming up! You are position ${queueInfo.position} in queue at ${queueInfo.barberName}. Estimated wait: ${queueInfo.estimatedWait} minutes.`;
  return sendSMS(phone, message);
}

/**
 * Send booking cancelled SMS
 * @param {string} phone - Customer phone number
 * @param {Object} booking - Booking details
 * @returns {Promise<Object>}
 */
async function sendBookingCancellation(phone, booking) {
  const message = `Your booking at ${booking.barberName} for ${booking.scheduledTime} has been cancelled. Booking ID: ${booking.id}. Please contact us if you have questions.`;
  return sendSMS(phone, message);
}

/**
 * Send OTP for verification
 * @param {string} phone - Phone number
 * @param {string} otp - OTP code
 * @returns {Promise<Object>}
 */
async function sendOTP(phone, otp) {
  const message = `Your BarberQueue verification code is: ${otp}. Valid for 10 minutes. Do not share this code with anyone.`;
  return sendSMS(phone, message);
}

/**
 * Check if SMS service is enabled
 * @returns {boolean}
 */
function isSMSEnabled() {
  return !!(process.env.TWILIO_SID && process.env.TWILIO_TOKEN && process.env.TWILIO_PHONE);
}

module.exports = {
  sendSMS,
  sendBookingConfirmation,
  sendBookingReminder,
  sendQueueUpdate,
  sendBookingCancellation,
  sendOTP,
  isSMSEnabled,
};
