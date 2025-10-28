import React, { useState, useMemo } from 'react';
import { Answers } from '../types';
import { SCORE_MAP, QUESTIONS } from '../constants';

interface QuestionScreenProps {
  domain: string;
  tier: string;
  onSubmit: (answers: Answers) => void;
  onBack: () => void;
}

const QuestionScreen: React.FC<QuestionScreenProps> = ({ domain, tier, onSubmit, onBack }) => {
  const questions = useMemo(() => QUESTIONS[domain]?.[tier] || [], [domain, tier]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const options = useMemo(() => Object.keys(SCORE_MAP), []);

  const handleAnswer = (question: string, score: number) => {
    setAnswers(prev => ({ ...prev, [question]: score }));
  };

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const handleSubmit = () => {
    if (Object.keys(answers).length === questions.length) {
      onSubmit(answers);
    } else {
      alert('Please answer all questions before submitting.');
    }
  };
  
  if (!questions || questions.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-lg w-full max-w-3xl mx-auto animate-fade-in transition-colors duration-300">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">No Questions Found</h2>
          <p className="text-gray-500 dark:text-gray-400 mt-2">
            We couldn't find any questions for the selected domain '{domain}' and tier '{tier}'.
          </p>
          <button onClick={onBack} className="mt-6 bg-blue-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-blue-700 transition">
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;
  const currentQuestion = questions[currentQuestionIndex];

  return (
    <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-lg w-full max-w-3xl mx-auto animate-fade-in transition-colors duration-300">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Question {currentQuestionIndex + 1} of {questions.length}</h2>
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5 mt-2">
          <div className="bg-blue-600 h-2.5 rounded-full transition-all duration-500" style={{ width: `${progress}%` }}></div>
        </div>
      </div>

      <div className="mb-8 min-h-[100px] flex items-center">
        <p className="text-lg text-gray-700 dark:text-gray-300">{currentQuestion}</p>
      </div>

      <div className="space-y-3 mb-8">
        {options.map((option) => (
          <label key={option} className="flex items-center p-4 border border-gray-200 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition">
            <input
              type="radio"
              name={`question-${currentQuestionIndex}`}
              value={SCORE_MAP[option]}
              checked={answers[currentQuestion] === SCORE_MAP[option]}
              onChange={() => handleAnswer(currentQuestion, SCORE_MAP[option])}
              className="h-5 w-5 text-blue-600 focus:ring-blue-500 border-gray-300 dark:border-gray-500 bg-white dark:bg-gray-900 dark:checked:bg-blue-500 dark:checked:border-blue-500"
            />
            <span className="ml-3 text-md font-medium text-gray-900 dark:text-gray-300">{option}</span>
          </label>
        ))}
      </div>

      <div className="flex justify-between items-center">
        <button onClick={handlePrev} disabled={currentQuestionIndex === 0} className="bg-gray-200 text-gray-800 font-bold py-2 px-6 rounded-lg hover:bg-gray-300 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed transition">
          Previous
        </button>

        {currentQuestionIndex < questions.length - 1 ? (
          <button onClick={handleNext} className="bg-blue-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-blue-700 transition transform hover:scale-105">
            Next
          </button>
        ) : (
          <button onClick={handleSubmit} className="bg-green-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-green-700 transition transform hover:scale-105">
            Submit Assessment
          </button>
        )}
      </div>
       <button onClick={onBack} className="text-sm text-gray-500 dark:text-gray-400 hover:underline mt-8 block mx-auto">
          Back to Payment
        </button>
    </div>
  );
};

export default QuestionScreen;