import React, { useEffect, useState, useRef } from 'react';
import { UserData, Answers, SectionScores } from '../types';
import { generateSummaryReport, generateDetailedReport } from '../services/geminiService';
import { generatePdf } from '../services/pdfService';
import { READINESS_LEVELS, QUESTIONS, TIER_EXPLANATIONS, DOMAIN_EXPLANATIONS } from '../constants';
import { BarChart, PieChart, LineChart } from './Charts';
import { Download, Mail, RefreshCw, Loader2 } from 'lucide-react';
import { BACKEND_URL, IS_PRODUCTION_READY } from '../config';


interface ResultsScreenProps {
  userData: UserData;
  answers: Answers;
  domain: string;
  tier: string;
  onRetake: () => void;
  theme: 'light' | 'dark';
  timeTakenSecs: number;
}

const ResultsScreen: React.FC<ResultsScreenProps> = ({ userData, answers, domain, tier, onRetake, theme, timeTakenSecs }) => {
  const [loading, setLoading] = useState(true);
  const [summaryHtml, setSummaryHtml] = useState('');
  const [scores, setScores] = useState<SectionScores>({});
  const [maturity, setMaturity] = useState('');
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [emailError, setEmailError] = useState('');


  const barChartRef = useRef<SVGSVGElement>(null);
  const pieChartRef = useRef<SVGSVGElement>(null);
  const lineChartRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const calculateAndGenerate = async () => {
      setLoading(true);

      const questionsForDomainTier = QUESTIONS[domain]?.[tier] || [];
      const totalQuestions = questionsForDomainTier.length;
      // FIX: Cast Object.values(answers) to number[] to resolve type inference issues where reduce parameters were treated as 'unknown'.
      const totalScore = (Object.values(answers) as number[]).reduce((sum, score) => sum + score, 0);
      const averageScore = totalQuestions > 0 ? totalScore / totalQuestions : 0;
      
      const calculatedScores: SectionScores = { 'Overall Score': averageScore };
      const sectionSize = 5;
      for (let i = 0; i < questionsForDomainTier.length; i += sectionSize) {
          const sectionNum = i / sectionSize + 1;
          const sectionQuestions = questionsForDomainTier.slice(i, i + sectionSize);
          if (sectionQuestions.length > 0) {
              const sectionScoreSum = sectionQuestions.reduce((sum, q) => sum + (answers[q] || 0), 0);
              calculatedScores[`Sec ${sectionNum}`] = sectionScoreSum / sectionQuestions.length;
          }
      }
      
      const readinessLevel = READINESS_LEVELS.find(level => 
        averageScore >= level.range[0] && averageScore <= level.range[1]
      ) || READINESS_LEVELS[0];
      
      setScores(calculatedScores);
      setMaturity(readinessLevel.label);

      try {
        const summary = await generateSummaryReport(userData, calculatedScores, readinessLevel.label);
        setSummaryHtml(summary);
      } catch (error) {
        console.error("Failed to generate summary:", error);
        setSummaryHtml("<p class='text-red-500'>Error generating summary report.</p>");
      } finally {
        setLoading(false);
      }
    };
    calculateAndGenerate();
  }, [userData, answers, domain, tier]);

  const handleDownloadPdf = async () => {
      if (!barChartRef.current || !pieChartRef.current || !lineChartRef.current) {
          alert("Charts are not ready yet.");
          return;
      }
      try {
          // Fetch the full detailed report only when PDF download is requested
          const detailedReportHtml = await generateDetailedReport(userData, domain, tier, answers, scores, maturity);
          await generatePdf(detailedReportHtml, userData, maturity, scores, barChartRef.current, pieChartRef.current, lineChartRef.current);
      } catch (error) {
          console.error("Failed to generate PDF:", error);
          alert("Failed to generate PDF. See console for details.");
      }
  };
  
  const handleEmailReport = async () => {
      setIsSendingEmail(true);
      setEmailError('');
      
      if (IS_PRODUCTION_READY) {
        try {
            // In a real app, the PDF would be generated on the backend
            // and sent via a transactional email service.
            const response = await fetch(`${BACKEND_URL}/report/email`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    userData, domain, tier, answers, scores, maturity 
                }),
            });
            if (!response.ok) throw new Error('Email service is currently unavailable.');
            setEmailSent(true);
        } catch (err: any) {
            setEmailError(err.message || 'Failed to send email.');
        } finally {
            setIsSendingEmail(false);
            setTimeout(() => { setEmailSent(false); setEmailError(''); }, 4000);
        }
      } else {
        // --- Fallback Simulation for Demo ---
        console.log(`DEMO: Simulating email report to ${userData.email}`);
        setTimeout(() => {
            setIsSendingEmail(false);
            setEmailSent(true);
            setTimeout(() => setEmailSent(false), 3000);
        }, 1500);
      }
  };
  
  const timeFormatted = `${Math.floor(timeTakenSecs / 60)} min ${timeTakenSecs % 60} sec`;

  if (loading) {
    return (
      <div className="text-center bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-lg">
        <div className="w-16 h-16 border-4 border-blue-500 border-dashed rounded-full animate-spin mx-auto"></div>
        <h2 className="mt-4 text-xl font-semibold">Generating Your Personalized Report...</h2>
        <p className="text-gray-500 dark:text-gray-400">This may take a moment as our AI analyzes your results.</p>
      </div>
    );
  }

  const peerTierDistribution = {
    'Tier 1': 15, 'Tier 2': 25, 'Tier 3': 30, 'Tier 4': 20, 'Tier 5': 10
  };
  const readinessScoreTrend = {
    'Q1': 2.8, 'Q2': 3.1, 'Q3': 3.7, 'Q4': 4.0
  };


  return (
    <div
        className="min-h-screen max-h-screen overflow-y-auto bg-white dark:bg-gray-800 p-4 md:p-8 rounded-2xl shadow-lg w-full max-w-4xl mx-auto animate-fade-in transition-colors duration-300"
        style={{ maxHeight: "100vh", overflowY: "auto" }}
      >      
      <div className="text-center mb-8">
        <img src="https://i.postimg.cc/441ZWPjs/Whats-App-Image-2025-02-20-at-11-29-36.jpg" alt="TAICC Logo" className="w-24 h-24 mx-auto mb-4 rounded-full"/>
        <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">Your AI Readiness Report</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-2">Prepared for {userData.company}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 text-center">
        <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg">
          <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase">Overall Score</h3>
          <p className="text-4xl font-bold text-blue-600 dark:text-blue-400">{scores['Overall Score']?.toFixed(1) || 'N/A'}<span className="text-2xl text-gray-500 dark:text-gray-400">/5.0</span></p>
        </div>
        <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg">
          <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase">AI Maturity Level</h3>
          <p className="text-4xl font-bold text-blue-600 dark:text-blue-400">{maturity}</p>
        </div>
        <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg">
          <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase">Time Taken</h3>
          <p className="text-4xl font-bold text-blue-600 dark:text-blue-400">{timeFormatted}</p>
        </div>
      </div>
      
      <div className="bg-gray-50 dark:bg-gray-700/50 p-6 rounded-lg mb-8">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4">Executive Summary</h2>
        <div className="prose dark:prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: summaryHtml }} />
      </div>

      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4 text-center">Score Breakdown</h2>
        <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg overflow-x-auto">
          <BarChart scores={scores} svgRef={barChartRef} theme={theme} />
        </div>
      </div>
      
       <div className="my-8">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4 text-center">Sample Industry Benchmarks</h2>
         <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
             <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg">
               <h3 className="text-center font-semibold mb-2">Peer Tier Distribution</h3>
               <PieChart data={peerTierDistribution} svgRef={pieChartRef} theme={theme} />
             </div>
             <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg overflow-x-auto">
                <h3 className="text-center font-semibold mb-2">Readiness Score Trend (Sample)</h3>
                <LineChart data={readinessScoreTrend} svgRef={lineChartRef} theme={theme} />
             </div>
         </div>
      </div>

      <div className="bg-gray-50 dark:bg-gray-700/50 p-6 rounded-lg my-8">
        <h3 className="text-xl font-bold mb-4">AI Maturity Levels Explained</h3>
        <div className="overflow-x-auto">
            <table className="w-full text-left">
                <thead className="bg-gray-100 dark:bg-gray-800">
                    <tr>
                        <th className="p-2 font-semibold">Level</th>
                        <th className="p-2 font-semibold">Score Range</th>
                        <th className="p-2 font-semibold">Description</th>
                    </tr>
                </thead>
                <tbody>
                    {READINESS_LEVELS.map(level => (
                        <tr key={level.label} className="border-b border-gray-200 dark:border-gray-600">
                            <td className="p-2 font-semibold">{level.label}</td>
                            <td className="p-2">{level.range[0].toFixed(1)} - {level.range[1].toFixed(1)}</td>
                            <td className="p-2">{level.description}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
      </div>


      <div className="mt-10 border-t dark:border-gray-700 pt-6 flex flex-col md:flex-row gap-4 justify-center items-center">
        <button onClick={handleDownloadPdf} className="w-full md:w-auto bg-blue-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-blue-700 transition flex items-center justify-center gap-2">
          <Download size={20}/> Download Full Report (PDF)
        </button>
         <button 
            onClick={handleEmailReport}
            disabled={isSendingEmail || emailSent}
            className="w-full md:w-auto bg-green-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-green-700 transition flex items-center justify-center gap-2 disabled:bg-green-400 disabled:cursor-not-allowed">
            {isSendingEmail ? <Loader2 size={20} className="animate-spin" /> : <Mail size={20} />}
            {isSendingEmail ? 'Sending...' : emailSent ? 'Email Sent!' : 'Email Report'}
        </button>
        <button onClick={onRetake} className="w-full md:w-auto bg-gray-500 text-white font-bold py-3 px-6 rounded-lg hover:bg-gray-600 transition flex items-center justify-center gap-2">
          <RefreshCw size={20}/> Retake Assessment
        </button>
      </div>
       {emailError && <p className="text-xs text-center text-red-500 mt-4">{emailError}</p>}
       {!IS_PRODUCTION_READY && (
          <p className="text-xs text-center text-gray-500 dark:text-gray-400 mt-4">
            * Email functionality is simulated. Configure a backend to send real emails.
          </p>
       )}
    </div>
  );
};

export default ResultsScreen;
