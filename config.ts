// --- Production Configuration ---
// In a real deployment, this URL should be managed through environment variables
// for security and flexibility (e.g., process.env.REACT_APP_BACKEND_URL).

// Backend service URL - update this to your deployed backend URL
export const BACKEND_URL = 'http://localhost:3001/api';

// This flag determines if the app should use simulated behavior.
// It checks if the URL is still the placeholder.
export const IS_PRODUCTION_READY = BACKEND_URL !== 'https://your-backend-service-url.com/api';

// A warning for developers to configure the backend.
if (!IS_PRODUCTION_READY) {
  console.warn(
    'APPLICATION IS IN DEMO MODE. No real API calls are being made. ' +
    'Please configure the BACKEND_URL in `config.ts` for production functionality.'
  );
}
