import React, { useState, useEffect } from 'react';
import LoginScreen from './components/LoginScreen';
import PaymentScreen from './components/PaymentScreen';
import QuestionScreen from './components/QuestionScreen';
import ResultsScreen from './components/ResultsScreen';
import ThemeToggle from './components/ThemeToggle';
import { Page, UserData, Answers } from './types';
import { DOMAINS, TIERS, DOMAIN_EXPLANATIONS, TIER_EXPLANATIONS } from './constants';

// --- UserDetailsScreen Component (previously LoginScreen) ---
// Defined here to avoid creating new files, as per the constraints.
interface UserDetailsScreenProps {
  onSubmit: (data: UserData, domain: string, tier: string) => void;
}

const UserDetailsScreen: React.FC<UserDetailsScreenProps> = ({ onSubmit }) => {
  const [userData, setUserData] = useState<UserData>({
    name: '',
    company: '',
    email: '',
    phone: '',
  });
  const [domain, setDomain] = useState('');
  const [tier, setTier] = useState('');
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name in userData) {
      setUserData(prev => ({ ...prev, [name]: value }));
    } else if (name === 'domain') {
      setDomain(value);
    } else if (name === 'tier') {
      setTier(value);
    }
  };

  const validate = () => {
    const newErrors: { [key: string]: string } = {};
    if (!userData.name.trim()) newErrors.name = "Name is required";
    if (!userData.company.trim()) newErrors.company = "Company is required";
    if (!userData.email.trim()) {
        newErrors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(userData.email)) {
        newErrors.email = "Email is invalid";
    }
    if (!userData.phone.trim()) {
        newErrors.phone = "Phone number is required";
    } else if (!/^\d{10,}$/.test(userData.phone.replace(/\s/g, ''))) {
        newErrors.phone = "Phone number must be at least 10 digits";
    }
    if (!domain) newErrors.domain = "Domain is required";
    if (!tier) newErrors.tier = "Tier is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onSubmit(userData, domain, tier);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-lg w-full max-w-2xl mx-auto animate-fade-in transition-colors duration-300">
      <div className="text-center mb-8">
        <img src="https://i.postimg.cc/441ZWPjs/Whats-App-Image-2025-02-20-at-11-29-36.jpg" alt="TAICC Logo" className="w-20 h-20 mx-auto mb-4 rounded-full"/>
        <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">AI Readiness Assessment</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-2">Discover your organization's AI maturity.</p>
      </div>
      <form onSubmit={handleSubmit} noValidate>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Full Name</label>
            <input type="text" name="name" id="name" value={userData.name} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100" />
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
          </div>
          <div>
            <label htmlFor="company" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Company Name</label>
            <input type="text" name="company" id="company" value={userData.company} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100" />
            {errors.company && <p className="text-red-500 text-xs mt-1">{errors.company}</p>}
          </div>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email Address</label>
            <input type="email" name="email" id="email" value={userData.email} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100" />
            {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
          </div>
          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone Number</label>
            <input type="tel" name="phone" id="phone" value={userData.phone} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100" />
            {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone}</p>}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
           <div>
              <label htmlFor="domain" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Select Your Industry Domain</label>
              <select name="domain" id="domain" value={domain} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100">
                <option value="" disabled>Choose a domain...</option>
                {DOMAINS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
              {errors.domain && <p className="text-red-500 text-xs mt-1">{errors.domain}</p>}
              {domain && <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">{DOMAIN_EXPLANATIONS[domain]}</p>}
           </div>
           <div>
              <label htmlFor="tier" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Select Your Organizational Tier</label>
              <select name="tier" id="tier" value={tier} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100">
                <option value="" disabled>Choose a tier...</option>
                {TIERS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
              {errors.tier && <p className="text-red-500 text-xs mt-1">{errors.tier}</p>}
              {tier && <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">{TIER_EXPLANATIONS[tier]}</p>}
           </div>
        </div>

        <button type="submit" className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition transform hover:scale-105">
          Proceed to Payment
        </button>
      </form>
    </div>
  );
};
// --- End UserDetailsScreen Component ---

const App: React.FC = () => {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [page, setPage] = useState<Page>(Page.Login);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [domain, setDomain] = useState<string>('');
  const [tier, setTier] = useState<string>('');
  const [answers, setAnswers] = useState<Answers>({});
  const [startTime, setStartTime] = useState<Date | null>(null);

  useEffect(() => {
    // Set initial theme based on user's OS preference or saved choice in localStorage
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
    if (savedTheme) {
      setTheme(savedTheme);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark');
    } else {
      setTheme('light');
    }
  }, []);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));
  };

  const handleLogin = () => {
    setIsAuthenticated(true);
    setPage(Page.UserDetails);
  };
  
  const handleLogout = () => {
    setIsAuthenticated(false);
    setUserData(null);
    setDomain('');
    setTier('');
    setAnswers({});
    setStartTime(null);
    setPage(Page.Login);
  };

  const handleUserDetailsSubmit = (data: UserData, selectedDomain: string, selectedTier: string) => {
    setUserData(data);
    setDomain(selectedDomain);
    setTier(selectedTier);
    setPage(Page.Payment);
  };

  const handlePaymentSuccess = () => {
    setStartTime(new Date());
    setPage(Page.Questions);
  };

  const handleQuestionsSubmit = (submittedAnswers: Answers) => {
    setAnswers(submittedAnswers);
    setPage(Page.Results);
  };

  const handleBack = (targetPage: Page) => {
    setPage(targetPage);
  };

  const handleRetake = () => {
    setAnswers({});
    setPage(Page.UserDetails);
    setStartTime(null);
  };

  const renderPage = () => {
    if (!isAuthenticated) {
      return <LoginScreen onSubmit={handleLogin} />;
    }

    switch (page) {
      case Page.UserDetails:
        return <UserDetailsScreen onSubmit={handleUserDetailsSubmit} />;
      case Page.Payment:
        if (!userData) return <div>Error: User data is missing.</div>
        return <PaymentScreen user={userData} onSuccess={handlePaymentSuccess} onBack={() => handleBack(Page.UserDetails)} />;
      case Page.Questions:
        if (!domain || !tier) return <div>Error: Domain and Tier not selected.</div>;
        return <QuestionScreen domain={domain} tier={tier} onSubmit={handleQuestionsSubmit} onBack={() => handleBack(Page.Payment)} />;
      case Page.Results:
        const endTime = new Date();
        const timeTaken = startTime ? Math.round((endTime.getTime() - startTime.getTime()) / 1000) : 0;
        if (!userData || !domain || !tier) return <div>Error: Missing data for results.</div>;
        return <ResultsScreen userData={userData} answers={answers} domain={domain} tier={tier} onRetake={handleRetake} theme={theme} timeTakenSecs={timeTaken}/>;
      default:
        return <LoginScreen onSubmit={handleLogin} />;
    }
  };

  return (
    <div className="bg-gray-50 dark:bg-gray-950 min-h-screen font-sans text-gray-900 dark:text-gray-100 p-4 transition-colors duration-300">
      <ThemeToggle theme={theme} toggleTheme={toggleTheme} isAuthenticated={isAuthenticated} onLogout={handleLogout} />
      <div className="container mx-auto max-w-4xl py-8">
        {renderPage()}
      </div>
    </div>
  );
};

export default App;