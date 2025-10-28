const express = require('express');
const cors = require('cors');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Razorpay instance (using your credentials)
let razorpay = null;
if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
  razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
  console.log('✅ Razorpay configured successfully');
} else {
  console.warn('⚠️  Razorpay credentials not found. Payment features will be disabled.');
}

// Email configuration (using your Gmail credentials)
let transporter = null;
if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
  console.log('✅ Email service configured successfully');
} else {
  console.warn('⚠️  Email credentials not found. Email features will be disabled.');
}

// Store OTPs temporarily (in production, use Redis)
const otpStore = new Map();

// Generate OTP
const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

// Free SMS alternatives
const sendSMSFree = async (phoneNumber, message) => {
  // Option 1: TextBelt (Free tier: 1 SMS/day)
  if (process.env.TEXTBELT_API_KEY) {
    try {
      const response = await fetch('https://textbelt.com/text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: phoneNumber,
          message: message,
          key: process.env.TEXTBELT_API_KEY
        })
      });
      const result = await response.json();
      return result.success;
    } catch (error) {
      console.error('TextBelt SMS Error:', error);
    }
  }
  
  // Option 2: Fallback - just log (for development)
  console.log(`📱 SMS to ${phoneNumber}: ${message}`);
  return true;
};

// Authentication Routes

// Send OTP
app.post('/api/auth/send-otp', async (req, res) => {
  try {
    const { contact } = req.body;
    
    if (!contact) {
      return res.status(400).json({ error: 'Contact information is required' });
    }

    const otp = generateOTP();
    otpStore.set(contact, { otp, timestamp: Date.now() });

    // Send OTP via SMS if it's a phone number
    if (/^\d{10,}$/.test(contact.replace(/\s/g, ''))) {
      const smsMessage = `Your AI Assessment OTP is: ${otp}. Valid for 5 minutes.`;
      await sendSMSFree(`+91${contact}`, smsMessage);
    }

    // Send OTP via Email
    if (transporter) {
      try {
        await transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: contact.includes('@') ? contact : `${contact}@example.com`,
          subject: 'AI Assessment - OTP Verification',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2>AI Readiness Assessment - OTP</h2>
              <p>Your verification code is:</p>
              <h1 style="color: #3B82F6; font-size: 32px; text-align: center;">${otp}</h1>
              <p>This code is valid for 5 minutes.</p>
              <p>If you didn't request this code, please ignore this email.</p>
            </div>
          `
        });
      } catch (emailError) {
        console.error('Email Error:', emailError);
      }
    }

    res.json({ 
      success: true, 
      message: 'OTP sent successfully',
      // In development, return OTP for testing
      ...(process.env.NODE_ENV === 'development' && { otp })
    });

  } catch (error) {
    console.error('Send OTP Error:', error);
    res.status(500).json({ error: 'Failed to send OTP' });
  }
});

// Verify OTP
app.post('/api/auth/verify-otp', async (req, res) => {
  try {
    const { contact, otp } = req.body;
    
    if (!contact || !otp) {
      return res.status(400).json({ error: 'Contact and OTP are required' });
    }

    const storedData = otpStore.get(contact);
    
    if (!storedData) {
      return res.status(400).json({ error: 'OTP not found or expired' });
    }

    // Check if OTP is expired (5 minutes)
    if (Date.now() - storedData.timestamp > 5 * 60 * 1000) {
      otpStore.delete(contact);
      return res.status(400).json({ error: 'OTP expired' });
    }

    if (storedData.otp !== otp) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    // OTP is valid, generate JWT token
    const token = jwt.sign({ contact }, process.env.JWT_SECRET || 'fallback-secret', { expiresIn: '24h' });
    
    // Clean up OTP
    otpStore.delete(contact);

    res.json({ 
      success: true, 
      message: 'OTP verified successfully',
      token 
    });

  } catch (error) {
    console.error('Verify OTP Error:', error);
    res.status(500).json({ error: 'Failed to verify OTP' });
  }
});

// Payment Routes

// Create Razorpay Order
app.post('/api/payment/create-order', async (req, res) => {
  try {
    const { amount, userId } = req.body;
    
    if (!amount) {
      return res.status(400).json({ error: 'Amount is required' });
    }

    if (!razorpay) {
      return res.status(500).json({ error: 'Payment service not configured. Please check Razorpay credentials.' });
    }

    const options = {
      amount: amount, // Amount in paise
      currency: 'INR',
      receipt: `receipt_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);

    res.json({
      success: true,
      order: {
        id: order.id,
        amount: order.amount,
        currency: order.currency,
        receipt: order.receipt
      }
    });

  } catch (error) {
    console.error('Create Order Error:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// Verify Payment
app.post('/api/payment/verify', async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, userId } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: 'Payment verification data is required' });
    }

    // Verify signature
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ error: 'Invalid payment signature' });
    }

    res.json({
      success: true,
      message: 'Payment verified successfully',
      paymentId: razorpay_payment_id
    });

  } catch (error) {
    console.error('Verify Payment Error:', error);
    res.status(500).json({ error: 'Failed to verify payment' });
  }
});

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ 
    success: true, 
    message: 'AI Assessment Backend is running',
    timestamp: new Date().toISOString(),
    services: {
      razorpay: !!razorpay,
      email: !!transporter,
      sms: 'TextBelt/Free'
    }
  });
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Unhandled Error:', error);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 AI Assessment Backend running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🔧 Services status:`);
  console.log(`   - Razorpay: ${razorpay ? '✅ Configured' : '❌ Not configured'}`);
  console.log(`   - Email: ${transporter ? '✅ Configured' : '❌ Not configured'}`);
  console.log(`   - SMS: ✅ Free TextBelt/Console`);
});

module.exports = app;