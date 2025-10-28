#!/bin/bash

# AI Assessment Application Setup Script

echo "🚀 Setting up AI Assessment Application..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    echo "   Visit: https://nodejs.org/"
    exit 1
fi

# Check if MongoDB is running
if ! pgrep -x "mongod" > /dev/null; then
    echo "⚠️  MongoDB is not running. Please start MongoDB first."
    echo "   On macOS: brew services start mongodb-community"
    echo "   On Ubuntu: sudo systemctl start mongod"
    echo "   Or use MongoDB Atlas (cloud)"
fi

echo "📦 Installing backend dependencies..."
cd backend
npm install

echo "📦 Installing frontend dependencies..."
cd ..
npm install

echo "🔧 Setting up environment files..."

# Create backend .env if it doesn't exist
if [ ! -f "backend/.env" ]; then
    cp backend/env.example backend/.env
    echo "✅ Created backend/.env file"
    echo "⚠️  Please update backend/.env with your actual credentials"
fi

# Create frontend .env if it doesn't exist
if [ ! -f ".env" ]; then
    echo "VITE_API_KEY=your_gemini_api_key_here" > .env
    echo "✅ Created frontend/.env file"
    echo "⚠️  Please update .env with your Gemini API key"
fi

echo ""
echo "🎉 Setup complete!"
echo ""
echo "📋 Next steps:"
echo "1. Update backend/.env with your credentials:"
echo "   - Razorpay Key ID and Secret"
echo "   - Email credentials (Gmail App Password)"
echo "   - Twilio credentials (for SMS)"
echo "   - MongoDB connection string"
echo ""
echo "2. Update frontend/.env with your Gemini API key"
echo ""
echo "3. Start the backend:"
echo "   cd backend && npm run dev"
echo ""
echo "4. Start the frontend (in a new terminal):"
echo "   npm run dev"
echo ""
echo "🌐 Your application will be available at:"
echo "   Frontend: http://localhost:5173"
echo "   Backend:  http://localhost:5000"
