const express = require('express');
const cors = require('cors');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const twilio = require('twilio');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Database connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-assessment', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// Database Models
const UserSchema = new mongoose.Schema({
  name: String,
  company: String,
  email: String,
  phone: String,
  domain: String,
  tier: String,
  createdAt: { type: Date, default: Date.now }
});

const AssessmentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  answers: Object,
  scores: Object,
  maturityLevel: String,
  timeTaken: Number,
  createdAt: { type: Date, default: Date.now }
});

const PaymentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  razorpayOrderId: String,
  razorpayPaymentId: String,
  amount: Number,
  status: String,
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', UserSchema);
const Assessment = mongoose.model('Assessment', AssessmentSchema);
const Payment = mongoose.model('Payment', PaymentSchema);

// Razorpay instance
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// Email configuration
const transporter = nodemailer.createTransporter({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Twilio configuration for SMS
const twilioClient = twilio(process.env.TWILIO_SID, process.env.TWILIO_AUTH_TOKEN);

// Store OTPs temporarily (in production, use Redis)
const otpStore = new Map();

// Generate OTP
const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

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
      try {
        await twilioClient.messages.create({
          body: `Your AI Assessment OTP is: ${otp}. Valid for 5 minutes.`,
          from: process.env.TWILIO_PHONE_NUMBER,
          to: `+91${contact}`
        });
      } catch (smsError) {
        console.error('SMS Error:', smsError);
        // Fallback to email if SMS fails
      }
    }

    // Send OTP via Email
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

    const options = {
      amount: amount, // Amount in paise
      currency: 'INR',
      receipt: `receipt_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);

    // Store order in database
    const payment = new Payment({
      userId: userId || null,
      razorpayOrderId: order.id,
      amount: amount,
      status: 'created'
    });
    await payment.save();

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

    // Update payment status
    const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
    if (payment) {
      payment.razorpayPaymentId = razorpay_payment_id;
      payment.status = 'verified';
      await payment.save();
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

// User Data Routes

// Save User Data
app.post('/api/user/save', async (req, res) => {
  try {
    const { name, company, email, phone, domain, tier } = req.body;
    
    if (!name || !company || !email || !phone || !domain || !tier) {
      return res.status(400).json({ error: 'All user fields are required' });
    }

    const user = new User({
      name,
      company,
      email,
      phone,
      domain,
      tier
    });

    await user.save();

    res.json({
      success: true,
      message: 'User data saved successfully',
      userId: user._id
    });

  } catch (error) {
    console.error('Save User Error:', error);
    res.status(500).json({ error: 'Failed to save user data' });
  }
});

// Save Assessment Results
app.post('/api/assessment/save', async (req, res) => {
  try {
    const { userId, answers, scores, maturityLevel, timeTaken } = req.body;
    
    if (!userId || !answers || !scores || !maturityLevel) {
      return res.status(400).json({ error: 'Assessment data is incomplete' });
    }

    const assessment = new Assessment({
      userId,
      answers,
      scores,
      maturityLevel,
      timeTaken
    });

    await assessment.save();

    res.json({
      success: true,
      message: 'Assessment saved successfully',
      assessmentId: assessment._id
    });

  } catch (error) {
    console.error('Save Assessment Error:', error);
    res.status(500).json({ error: 'Failed to save assessment' });
  }
});

// Get User Assessments
app.get('/api/user/:userId/assessments', async (req, res) => {
  try {
    const { userId } = req.params;
    
    const assessments = await Assessment.find({ userId }).sort({ createdAt: -1 });
    
    res.json({
      success: true,
      assessments
    });

  } catch (error) {
    console.error('Get Assessments Error:', error);
    res.status(500).json({ error: 'Failed to fetch assessments' });
  }
});

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ 
    success: true, 
    message: 'AI Assessment Backend is running',
    timestamp: new Date().toISOString()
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
});

module.exports = app;
