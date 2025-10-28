# AI Assessment Backend Setup Guide

## 🚀 Quick Start

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Environment Setup
Create a `.env` file in the backend directory with the following variables:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/ai-assessment

# JWT Secret (generate a strong secret for production)
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Razorpay Configuration
RAZORPAY_KEY_ID=rzp_live_RMHZLGJemmVdVW
RAZORPAY_KEY_SECRET=your_razorpay_key_secret_here

# Email Configuration (Gmail)
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# Twilio Configuration (for SMS)
TWILIO_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=+1234567890
```

### 3. Database Setup
Install MongoDB locally or use MongoDB Atlas:
```bash
# Local MongoDB
brew install mongodb-community
brew services start mongodb-community

# Or use MongoDB Atlas (cloud)
# Update MONGODB_URI in .env with your Atlas connection string
```

### 4. Start the Server
```bash
# Development mode with auto-restart
npm run dev

# Production mode
npm start
```

## 📋 API Endpoints

### Authentication
- `POST /api/auth/send-otp` - Send OTP to user
- `POST /api/auth/verify-otp` - Verify OTP and get JWT token

### Payments
- `POST /api/payment/create-order` - Create Razorpay order
- `POST /api/payment/verify` - Verify payment completion

### User Data
- `POST /api/user/save` - Save user information
- `GET /api/user/:userId/assessments` - Get user's assessments

### Assessment
- `POST /api/assessment/save` - Save assessment results

### Health Check
- `GET /api/health` - Server health status

## 🔧 Configuration Guide

### Razorpay Setup
1. Create account at [Razorpay Dashboard](https://dashboard.razorpay.com/)
2. Get your Key ID and Key Secret from API Keys section
3. Update `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `.env`

### Email Setup (Gmail)
1. Enable 2-factor authentication on your Gmail account
2. Generate an App Password: Google Account → Security → App passwords
3. Update `EMAIL_USER` and `EMAIL_PASS` in `.env`

### SMS Setup (Twilio)
1. Create account at [Twilio Console](https://console.twilio.com/)
2. Get Account SID and Auth Token
3. Purchase a phone number
4. Update Twilio credentials in `.env`

## 🔒 Security Notes

- Change `JWT_SECRET` to a strong, random string in production
- Use environment variables for all sensitive data
- Enable HTTPS in production
- Implement rate limiting for OTP endpoints
- Use Redis for OTP storage in production (instead of in-memory Map)

## 🐳 Docker Deployment (Optional)

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 5000
CMD ["npm", "start"]
```

## 📊 Monitoring

The backend includes:
- Error logging to console
- Health check endpoint
- Payment verification
- OTP expiration handling

## 🔄 Frontend Integration

Update your frontend `config.ts`:
```typescript
export const BACKEND_URL = 'http://localhost:5000/api';
export const IS_PRODUCTION_READY = true;
```
