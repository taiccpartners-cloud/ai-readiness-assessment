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

// Authentication Routes

// Send OTP (Email only)
app.post('/api/auth/send-otp', async (req, res) => {
  try {
    const { contact } = req.body;
    
    if (!contact) {
      return res.status(400).json({ error: 'Contact information is required' });
    }

    const otp = generateOTP();
    otpStore.set(contact, { otp, timestamp: Date.now() });

    // Send OTP via Email only
    if (transporter) {
      try {
        await transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: contact.includes('@') ? contact : `${contact}@example.com`,
          subject: 'AI Assessment - OTP Verification',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="text-align: center; margin-bottom: 30px;">
                <img src="https://i.postimg.cc/441ZWPjs/Whats-App-Image-2025-02-20-at-11-29-36.jpg" alt="TAICC Logo" style="width: 80px; height: 80px; border-radius: 50%;"/>
                <h1 style="color: #3B82F6; margin: 10px 0;">AI Readiness Assessment</h1>
              </div>
              
              <div style="background: #f8f9fa; padding: 20px; border-radius: 10px; margin: 20px 0;">
                <h2 style="color: #333; margin-top: 0;">Your Verification Code</h2>
                <p style="color: #666; font-size: 16px;">Use this code to verify your identity:</p>
                <div style="background: white; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0;">
                  <h1 style="color: #3B82F6; font-size: 36px; margin: 0; letter-spacing: 5px;">${otp}</h1>
                </div>
                <p style="color: #666; font-size: 14px;">This code is valid for 5 minutes.</p>
              </div>
              
              <div style="background: #e3f2fd; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p style="color: #1976d2; margin: 0; font-size: 14px;">
                  <strong>Security Note:</strong> If you didn't request this code, please ignore this email.
                </p>
              </div>
              
              <div style="text-align: center; margin-top: 30px; color: #666; font-size: 12px;">
                <p>This email was sent by TAICC Partners for AI Readiness Assessment</p>
              </div>
            </div>
          `
        });
        console.log(`📧 OTP sent to ${contact}: ${otp}`);
      } catch (emailError) {
        console.error('Email Error:', emailError);
        return res.status(500).json({ error: 'Failed to send OTP email' });
      }
    } else {
      return res.status(500).json({ error: 'Email service not configured' });
    }

    res.json({ 
      success: true, 
      message: 'OTP sent successfully to your email',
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

// Send Assessment Report via Email
app.post('/api/email/send-report', async (req, res) => {
  try {
    const { userEmail, userName, reportHtml, pdfBuffer } = req.body;
    
    if (!transporter) {
      return res.status(500).json({ error: 'Email service not configured' });
    }

    const attachments = [];
    if (pdfBuffer) {
      attachments.push({
        filename: `AI-Assessment-Report-${userName}.pdf`,
        content: Buffer.from(pdfBuffer, 'base64'),
        contentType: 'application/pdf'
      });
    }

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: userEmail,
      subject: `AI Readiness Assessment Report - ${userName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <img src="https://i.postimg.cc/441ZWPjs/Whats-App-Image-2025-02-20-at-11-29-36.jpg" alt="TAICC Logo" style="width: 80px; height: 80px; border-radius: 50%;"/>
            <h1 style="color: #3B82F6; margin: 10px 0;">AI Readiness Assessment Report</h1>
          </div>
          
          <div style="background: #f8f9fa; padding: 20px; border-radius: 10px; margin: 20px 0;">
            <h2 style="color: #333; margin-top: 0;">Dear ${userName},</h2>
            <p style="color: #666; font-size: 16px; line-height: 1.6;">
              Thank you for completing the AI Readiness Assessment. Your comprehensive report is ready!
            </p>
            <p style="color: #666; font-size: 16px; line-height: 1.6;">
              Please find your detailed assessment report attached as a PDF document. This report includes:
            </p>
            <ul style="color: #666; font-size: 16px; line-height: 1.6;">
              <li>Your AI maturity level assessment</li>
              <li>Detailed analysis of your organization's AI readiness</li>
              <li>Key strengths and areas for improvement</li>
              <li>Actionable recommendations tailored to your industry</li>
              <li>Next steps for your AI journey</li>
            </ul>
          </div>
          
          ${reportHtml ? `
          <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border: 1px solid #e0e0e0;">
            <h3 style="color: #333; margin-top: 0;">Executive Summary</h3>
            ${reportHtml}
          </div>
          ` : ''}
          
          <div style="background: #e8f5e8; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="color: #2e7d32; margin: 0; font-size: 14px;">
              <strong>Need Help?</strong> If you have any questions about your report or would like to discuss next steps, please don't hesitate to contact our team.
            </p>
          </div>
          
          <div style="text-align: center; margin-top: 30px; color: #666; font-size: 12px;">
            <p>This report was generated by TAICC Partners - The AI Chamber of Commerce</p>
            <p>© 2024 TAICC Partners. All rights reserved.</p>
          </div>
        </div>
      `,
      attachments: attachments
    });

    res.json({
      success: true,
      message: 'Assessment report sent successfully to your email'
    });

  } catch (error) {
    console.error('Send Report Error:', error);
    res.status(500).json({ error: 'Failed to send report email' });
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
      sms: 'Email-only (no SMS needed)'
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
  console.log(`   - SMS: ❌ Not needed (Email-only OTP)`);
});

module.exports = app;
