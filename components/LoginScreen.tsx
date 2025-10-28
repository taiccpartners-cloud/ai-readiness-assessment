import React, { useState } from 'react';
import { LogIn, ArrowRight, Mail, Loader2 } from 'lucide-react';
import { BACKEND_URL, IS_PRODUCTION_READY } from '../config';

// Google Icon SVG component
const GoogleIcon = () => (
    <svg className="w-5 h-5" viewBox="0 0 48 48">
        <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"></path>
        <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"></path>
        <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"></path>
        <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571l6.19,5.238C39.999,35.938,44,30.417,44,24C44,22.659,43.862,21.35,43.611,20.083z"></path>
    </svg>
);

interface LoginScreenProps {
  onSubmit: () => void;
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onSubmit }) => {
  const [loginStep, setLoginStep] = useState<'enter_contact' | 'enter_otp'>('enter_contact');
  const [contactInfo, setContactInfo] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const SIMULATED_OTP = '123456';

  const validateContactInfo = (info: string) => {
    const isEmail = /\S+@\S+\.\S+/.test(info);
    const isPhone = /^\d{10,}$/.test(info.replace(/\s/g, ''));
    return isEmail || isPhone;
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!validateContactInfo(contactInfo)) {
      setError('Please enter a valid 10-digit phone number or email address.');
      return;
    }
    
    setIsLoading(true);

    if (IS_PRODUCTION_READY) {
        try {
            const response = await fetch(`${BACKEND_URL}/auth/send-otp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ contact: contactInfo }),
            });
            if (!response.ok) throw new Error('Failed to send OTP. Please try again.');
            setLoginStep('enter_otp');
        } catch (err: any) {
            setError(err.message || 'An unexpected error occurred.');
        } finally {
            setIsLoading(false);
        }
    } else {
        // --- Fallback Simulation for Demo ---
        console.log(`DEMO: Simulating OTP send to ${contactInfo}.`);
        setTimeout(() => {
            setLoginStep('enter_otp');
            setIsLoading(false);
        }, 1000);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    if (IS_PRODUCTION_READY) {
        try {
             const response = await fetch(`${BACKEND_URL}/auth/verify-otp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ contact: contactInfo, otp }),
            });
            if (!response.ok) throw new Error('Invalid OTP. Please try again.');
            onSubmit();
        } catch (err: any) {
             setError(err.message || 'An unexpected error occurred.');
        } finally {
            setIsLoading(false);
        }
    } else {
        // --- Fallback Simulation for Demo ---
        setTimeout(() => {
            if (otp === SIMULATED_OTP) {
                onSubmit();
            } else {
                setError('Invalid OTP. Please try again.');
                setIsLoading(false);
            }
        }, 1000);
    }
  };
  
  const handleGoBack = () => {
      setError('');
      setOtp('');
      setLoginStep('enter_contact');
  }

  const handleGoogleLogin = () => {
    if (IS_PRODUCTION_READY) {
      // In a real app, this would redirect to the Google OAuth flow.
      // window.location.href = `${BACKEND_URL}/auth/google`;
      setError("Google Login needs to be configured with a backend service.");
    } else {
      console.log("DEMO: Simulating Google Login...");
      onSubmit();
    }
  }

  return (
    <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-lg w-full max-w-md mx-auto animate-fade-in transition-colors duration-300">
      <div className="text-center mb-8">
        <img src="https://i.postimg.cc/441ZWPjs/Whats-App-Image-2025-02-20-at-11-29-36.jpg" alt="TAICC Logo" className="w-20 h-20 mx-auto mb-4 rounded-full"/>
        <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">AI Readiness Assessment</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-2">
          {loginStep === 'enter_contact' ? 'Sign in to continue.' : `Enter OTP sent to ${contactInfo}`}
        </p>
      </div>

      {loginStep === 'enter_contact' ? (
        <form onSubmit={handleSendOtp} noValidate>
          <div className="space-y-6 mb-6">
            <div>
              <label htmlFor="contactInfo" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email or Phone Number</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                  <Mail className="h-5 w-5 text-gray-400" />
                </span>
                <input 
                  type="text" 
                  name="contactInfo" 
                  id="contactInfo" 
                  placeholder="e.g., user@example.com or 9876543210"
                  value={contactInfo} 
                  onChange={(e) => setContactInfo(e.target.value)} 
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100" 
                  required
                />
              </div>
            </div>
          </div>
          
          {error && <p className="text-red-500 text-xs text-center mb-4">{error}</p>}
          
          <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition transform hover:scale-105 flex items-center justify-center gap-2 disabled:bg-blue-400 disabled:cursor-not-allowed">
            {isLoading ? <><Loader2 size={18} className="animate-spin" /> Sending...</> : <>Send OTP <ArrowRight size={18} /></>}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} noValidate>
          <div className="space-y-6 mb-6">
            <div>
              <label htmlFor="otp" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Enter 6-Digit OTP</label>
              <input 
                type="text" 
                name="otp" 
                id="otp" 
                maxLength={6}
                value={otp} 
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} 
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-center tracking-[0.5em]" 
                required
              />
            </div>
          </div>
          
          {error && <p className="text-red-500 text-xs text-center mb-4">{error}</p>}
          
          {!IS_PRODUCTION_READY && (
            <p className="text-xs text-center text-gray-400 dark:text-gray-500 mb-4">
                For this demo, use OTP: <code className="bg-gray-200 dark:bg-gray-600 px-1 rounded">{SIMULATED_OTP}</code>
            </p>
          )}

          <button type="submit" disabled={isLoading} className="w-full bg-green-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition transform hover:scale-105 flex items-center justify-center gap-2 disabled:bg-green-400 disabled:cursor-not-allowed">
            {isLoading ? <><Loader2 size={18} className="animate-spin" /> Verifying...</> : <><LogIn size={18} /> Verify & Login</>}
          </button>
          <button type="button" onClick={handleGoBack} className="w-full text-center text-sm text-blue-600 dark:text-blue-400 hover:underline mt-4">
              Change Email/Phone
          </button>
        </form>
      )}


      <div className="flex items-center my-6">
        <div className="flex-grow border-t border-gray-300 dark:border-gray-600"></div>
        <span className="flex-shrink mx-4 text-gray-400 dark:text-gray-500 text-sm">OR</span>
        <div className="flex-grow border-t border-gray-300 dark:border-gray-600"></div>
      </div>

      <button 
        type="button" 
        onClick={handleGoogleLogin} 
        disabled={isLoading}
        className="w-full bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 font-semibold py-3 px-4 rounded-lg border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-offset-gray-800 transition transform hover:scale-105 flex items-center justify-center gap-3 disabled:opacity-50"
      >
        <GoogleIcon />
        Sign in with Google
      </button>
    </div>
  );
};

export default LoginScreen;
