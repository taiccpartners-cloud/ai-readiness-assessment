import React, { useEffect, useState } from 'react';
import { UserData } from '../types';
import { BACKEND_URL, IS_PRODUCTION_READY } from '../config';

// This is the PUBLIC publishable key. It is safe to use in frontend code.
const RAZORPAY_KEY_ID = "rzp_live_RMHZLGJemmVdVW";

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface PaymentScreenProps {
  user: UserData;
  onSuccess: () => void;
  onBack: () => void;
}

const PaymentScreen: React.FC<PaymentScreenProps> = ({ user, onSuccess, onBack }) => {
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'success' | 'failed'>('idle');
  const [error, setError] = useState('');

  useEffect(() => {
    handlePayment();
  }, []);

  const handlePayment = async () => {
    setPaymentStatus('processing');
    setError('');

    if (IS_PRODUCTION_READY) {
        // --- PRODUCTION PAYMENT FLOW ---
        try {
          // 1. Create an order on your backend
          const orderResponse = await fetch(`${BACKEND_URL}/payment/create-order`, { 
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ amount: 49900 }) // Amount in paise
          });
          if (!orderResponse.ok) throw new Error('Failed to create payment order.');
          const order = await orderResponse.json();

          // 2. Open Razorpay checkout
          const options = {
            key: RAZORPAY_KEY_ID,
            amount: order.amount,
            currency: order.currency,
            name: "TAICC Partners",
            description: "AI Readiness Assessment",
            image: "https://i.postimg.cc/441ZWPjs/Whats-App-Image-2025-02-20-at-11-29-36.jpg",
            order_id: order.id,
            handler: function (response: any) {
              // 3. Verify payment on your backend
              // This step is crucial for security.
              // fetch(`${BACKEND_URL}/payment/verify`, { method: 'POST', ... })
              setPaymentStatus('success');
              setTimeout(() => onSuccess(), 1500);
            },
            prefill: { name: user.name, email: user.email, contact: user.phone },
            notes: { company: user.company },
            theme: { color: "#3B82F6" },
            modal: { ondismiss: () => setPaymentStatus('idle') }
          };
          
          const rzp = new window.Razorpay(options);
          rzp.open();
          setPaymentStatus('idle'); // Ready for user interaction with the modal

        } catch(err: any) {
            console.error("Payment Error:", err);
            setError(err.message || "An unexpected error occurred during payment.");
            setPaymentStatus('failed');
        }
    } else {
        // --- SIMULATED PAYMENT (for demonstration) ---
        console.log("DEMO: Simulating payment processing...");
        setTimeout(() => {
            console.log("DEMO: Payment successful (simulated).");
            setPaymentStatus('success');
            setTimeout(() => {
                onSuccess();
            }, 1500);
        }, 2500);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-lg w-full max-w-md mx-auto animate-fade-in transition-colors duration-300">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">Payment</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-2">Final step before your assessment.</p>
        
        <div className="bg-gray-100 dark:bg-gray-700 p-6 rounded-lg text-center my-6">
            <p className="text-lg font-semibold text-gray-800 dark:text-gray-200">Assessment Fee</p>
            <p className="text-4xl font-bold text-blue-600 dark:text-blue-400 mt-2">₹499</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">(Inclusive of all taxes)</p>
        </div>

        {paymentStatus === 'processing' && (
             <div className="flex flex-col items-center">
                <div className="w-12 h-12 border-4 border-blue-500 border-dashed rounded-full animate-spin"></div>
                <p className="text-blue-500 dark:text-blue-400 mt-4">Initializing secure payment...</p>
             </div>
        )}
         {paymentStatus === 'success' && (
             <p className="text-green-500 dark:text-green-400 text-lg">Payment successful! Redirecting...</p>
        )}
         {paymentStatus === 'failed' && (
             <div>
                <p className="text-red-500 dark:text-red-400">Payment failed. Please try again.</p>
                {error && <p className="text-red-400 text-xs mt-2">{error}</p>}
             </div>
        )}

        <div className="mt-8">
          <button onClick={onBack} disabled={paymentStatus === 'processing' || paymentStatus === 'success'} className="w-full bg-gray-200 text-gray-800 dark:bg-gray-600 dark:text-gray-200 font-bold py-3 px-4 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400 transition transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed">
            Go Back
          </button>
        </div>
        {!IS_PRODUCTION_READY && (
         <p className="text-xs text-center text-gray-400 dark:text-gray-500 mt-4">
            Note: Payment is simulated for this demo.
        </p>
        )}
      </div>
    </div>
  );
};

export default PaymentScreen;
