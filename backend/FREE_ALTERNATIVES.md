# 🆓 Free Alternatives for AI Assessment Backend

## 📱 **SMS Services (Free Options)**

### 1. **TextBelt** (Recommended)
- **Free Tier**: 1 SMS per day
- **Setup**: 
  1. Go to [textbelt.com](https://textbelt.com/)
  2. Get your free API key
  3. Add to `.env`: `TEXTBELT_API_KEY=your_key_here`
- **Pros**: Simple, reliable
- **Cons**: Limited to 1 SMS/day

### 2. **Twilio** (Free Trial)
- **Free Tier**: $15 credit (≈ 150 SMS)
- **Setup**:
  1. Sign up at [twilio.com](https://www.twilio.com/)
  2. Get Account SID, Auth Token, Phone Number
  3. Add to `.env`:
     ```
     TWILIO_SID=your_account_sid
     TWILIO_AUTH_TOKEN=your_auth_token
     TWILIO_PHONE_NUMBER=+1234567890
     ```
- **Pros**: Professional, scalable
- **Cons**: Requires credit card

### 3. **EmailJS** (Email-based SMS)
- **Free Tier**: 200 emails/month
- **Setup**:
  1. Go to [emailjs.com](https://www.emailjs.com/)
  2. Create service and template
  3. Add to `.env`:
     ```
     EMAILJS_SERVICE_ID=your_service_id
     EMAILJS_TEMPLATE_ID=your_template_id
     EMAILJS_PUBLIC_KEY=your_public_key
     ```
- **Pros**: No SMS costs
- **Cons**: Requires email-to-SMS gateway

## 🗄️ **Database Options (Free)**

### 1. **MongoDB Atlas** (Recommended)
- **Free Tier**: 512MB storage, shared clusters
- **Setup**:
  1. Sign up at [mongodb.com/atlas](https://www.mongodb.com/atlas)
  2. Create free cluster
  3. Get connection string
  4. Add to `.env`: `MONGODB_URI=mongodb+srv://...`

### 2. **SQLite** (Local)
- **Free**: Unlimited local storage
- **Setup**: No setup needed, file-based
- **Pros**: Zero cost, simple
- **Cons**: Not scalable, local only

### 3. **Supabase** (PostgreSQL)
- **Free Tier**: 500MB database, 2GB bandwidth
- **Setup**:
  1. Sign up at [supabase.com](https://supabase.com/)
  2. Create project
  3. Get connection string
- **Pros**: Real-time features, good free tier

## 🔧 **Current Setup Status**

✅ **Configured & Working:**
- Razorpay payments (your credentials)
- Gmail email service (your credentials)
- JWT authentication
- Express server

🔄 **Optional Additions:**
- MongoDB Atlas (for data persistence)
- TextBelt SMS (for phone verification)
- Twilio SMS (for production SMS)

## 🚀 **Quick Start Commands**

```bash
# Install backend dependencies
cd backend && npm install

# Start backend server
npm run dev

# Test the API
curl http://localhost:3001/api/health
```

## 📋 **Environment Variables Summary**

```env
# Required (already configured)
RAZORPAY_KEY_ID=rzp_live_RMHZLGJemmVdVW
RAZORPAY_KEY_SECRET=pICu87X4NLHZtUt11cW73RBn
EMAIL_USER=taiccpartners@gmail.com
EMAIL_PASS=jpfnhxfodpxlznol

# Optional (add as needed)
TEXTBELT_API_KEY=your_textbelt_key
MONGODB_URI=your_mongodb_connection_string
```

Your backend is now ready to run with your provided credentials! 🎉
