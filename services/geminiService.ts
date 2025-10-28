import { GoogleGenAI } from "@google/genai";
import { Answers, SectionScores, UserData } from "../types";
import { QUESTIONS, SCORE_MAP } from "../constants";

// Create the client lazily and avoid referencing Node's `process` in the browser.
const apiKey = (import.meta as any)?.env?.VITE_GEMINI_API_KEY as string | undefined;
const model = "gemini-2.5-flash"; // Light, fast, cost-effective.

// Instantiate only if we actually have an API key; otherwise we'll fall back.
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

// Graceful local fallback when no API is configured
function fallbackSummary(userData: UserData, overall: number, maturityLevel: string): string {
  return `
    <p class="text-gray-600 dark:text-gray-300 mb-4">
      <strong class="font-semibold text-gray-900 dark:text-white">${userData.company}</strong> currently sits at the
      <strong class="font-semibold text-gray-900 dark:text-white">${maturityLevel}</strong> stage with an overall score
      of <strong class="font-semibold text-gray-900 dark:text-white">${overall.toFixed(1)}/5.0</strong>. Your foundation is
      forming — focus on a few high‑impact use cases and data readiness to accelerate value.
    </p>
    <p class="text-gray-600 dark:text-gray-300 mb-4">
      A full detailed report with prioritized recommendations is available for download.
    </p>
  `;
}

function fallbackDetailed(userData: UserData, domain: string, tier: string, scores: SectionScores, maturityLevel: string): string {
  return `
    <h2 class="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4 mt-6">Executive Summary</h2>
    <p class="text-gray-600 dark:text-gray-300 mb-4">
      ${userData.company} is assessed at <strong class="font-semibold text-gray-900 dark:text-white">${maturityLevel}</strong>.
      This lightweight offline report is shown because no AI API key is configured.
    </p>
    <h2 class="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4 mt-6">Overall AI Maturity Analysis</h2>
    <p class="text-gray-600 dark:text-gray-300 mb-4">Domain: ${domain} · Tier: ${tier} · Overall Score: ${scores['Overall Score']?.toFixed(1) ?? 'N/A'}/5.0</p>
    <h2 class="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4 mt-6">Key Strengths</h2>
    <ul class="list-disc list-inside space-y-2 mb-4 pl-4">
      <li class="text-gray-600 dark:text-gray-300">Clear interest in AI adoption.</li>
      <li class="text-gray-600 dark:text-gray-300">Baseline data and process visibility emerging.</li>
    </ul>
    <h2 class="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4 mt-6">Areas for Improvement</h2>
    <ul class="list-disc list-inside space-y-2 mb-4 pl-4">
      <li class="text-gray-600 dark:text-gray-300">Prioritize 1–2 business-aligned AI use cases.</li>
      <li class="text-gray-600 dark:text-gray-300">Harden data quality and access pathways.</li>
    </ul>
    <h2 class="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4 mt-6">Actionable Recommendations</h2>
    <ol class="list-decimal list-inside space-y-2 mb-4 pl-4">
      <li class="text-gray-600 dark:text-gray-300"><strong class="font-semibold text-gray-900 dark:text-white">Kickoff pilot:</strong> Select one high-ROI use case; define KPIs and owners.</li>
      <li class="text-gray-600 dark:text-gray-300"><strong class="font-semibold text-gray-900 dark:text-white">Data readiness:</strong> Map sources, fix quality gaps, and standardize access.</li>
      <li class="text-gray-600 dark:text-gray-300"><strong class="font-semibold text-gray-900 dark:text-white">Enablement:</strong> Provide targeted AI/tooling training for the pilot team.</li>
    </ol>
    <h2 class="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4 mt-6">Concluding Remarks</h2>
    <p class="text-gray-600 dark:text-gray-300 mb-4">With a focused pilot and stronger data foundations, ${userData.company} can advance maturity quickly.</p>
  `;
}

// Function to generate a concise summary for the in-app results screen
export const generateSummaryReport = async (
  userData: UserData,
  scores: SectionScores,
  maturityLevel: string,
): Promise<string> => {
  const overall = scores['Overall Score'] ?? 0;
  if (!ai) {
    console.warn("Gemini API key not configured (VITE_GEMINI_API_KEY). Using local fallback summary.");
    return fallbackSummary(userData, overall, maturityLevel);
  }

  const prompt = `
    You are an expert AI strategy consultant. Your task is to generate a very brief, insightful executive summary (1-2 paragraphs MAXIMUM, under 100 words) of an AI Readiness Assessment. The tone should be concise and direct.
    The output MUST be in well-formed HTML format, using only TailwindCSS classes. Do not include <html>, <head>, or <body> tags.

    **Client Information:**
    - Company: ${userData.company}
    - AI Maturity Level: ${maturityLevel}
    - Overall Score: ${overall.toFixed(1)}/5.0

    **Instructions:**
    - Write a concise summary (under 100 words) analyzing the company's current AI readiness.
    - Directly state their maturity level ('${maturityLevel}') and what it signifies based on their score.
    - Conclude by stating that a full detailed report with actionable steps is available for download.

    **HTML Formatting Rules (use TailwindCSS classes ONLY):**
    - Use <p class="text-gray-600 dark:text-gray-300 mb-4"> for paragraphs.
    - Use <strong class="font-semibold text-gray-900 dark:text:white"> for emphasis.
    - Do NOT use any other HTML tags.
  `;

  try {
    const response = await ai.models.generateContent({ model, contents: prompt });
    return response.text;
  } catch (error) {
    console.error("Error generating summary report:", error);
    return fallbackSummary(userData, overall, maturityLevel);
  }
};

// Function to generate the full, detailed report for the PDF
export const generateDetailedReport = async (
  userData: UserData,
  domain: string,
  tier: string,
  answers: Answers,
  scores: SectionScores,
  maturityLevel: string,
): Promise<string> => {
    const reverseScoreMap = Object.fromEntries(Object.entries(SCORE_MAP).map(([key, value]) => [value, key]));
    const answeredQuestions = (QUESTIONS[domain]?.[tier] || []).map(q => ({
        question: q,
        answer: reverseScoreMap[(answers as any)[q]] || 'N/A',
        score: (answers as any)[q] || 0
    }));

    if (!ai) {
      console.warn("Gemini API key not configured (VITE_GEMINI_API_KEY). Using local fallback detailed report.");
      return fallbackDetailed(userData, domain, tier, scores, maturityLevel);
    }

    const prompt = `
    You are an expert AI strategy consultant for TAICC (The AI Chamber of Commerce).
    Your task is to generate a comprehensive, in-depth AI Readiness Assessment Report.
    The report must be professional, insightful, and provide actionable recommendations.
    The output MUST be in well-formed HTML format, using only TailwindCSS classes for styling. Do not include <html>, <head>, or <body> tags. The entire response should be the content that goes inside a <div>.

    **Client Information:**
    - Name: ${userData.name}
    - Company: ${userData.company}
    - Domain: ${domain}
    - Tier: ${tier}

    **Assessment Results:**
    - Overall Score: ${scores['Overall Score'].toFixed(1)}/5.0
    - AI Maturity Level: ${maturityLevel}
    - Section Scores: ${JSON.stringify(scores)}
    - Full Q&A: ${JSON.stringify(answeredQuestions, null, 2)}

    **Report Generation Instructions (Follow this structure precisely):**

    1.  **Executive Summary:**
        - Start with a concise summary of ${userData.company}'s current AI readiness.
        - Briefly touch on their position within the ${domain} sector and how AI can be a differentiator.

    2.  **Overall AI Maturity Analysis:**
        - Provide a detailed interpretation of their maturity level ('${maturityLevel}').
        - Explain what this level typically means for a company in their industry.
        - Use the score (${scores['Overall Score'].toFixed(1)}) to add specific context.

    3.  **Key Strengths:**
        - Analyze the answers and scores to identify 2-3 key areas where the company is performing well.
        - Refer to specific high-scoring sections or answers.
        - Explain why these are strengths in the context of the ${domain} industry.
        - Present this as an unordered list.

    4.  **Areas for Improvement:**
        - Analyze the answers and scores to identify 2-3 significant areas that need improvement.
        - Refer to specific low-scoring sections or answers.
        - Explain the potential risks or missed opportunities associated with these weaknesses.
        - Present this as an unordered list.

    5.  **Actionable Recommendations:**
        - Provide a set of 3-5 concrete, actionable recommendations tailored to their domain, tier, and weaknesses.
        - Recommendations should be practical and ordered by priority.
        - For each recommendation, explain the expected benefit and a potential first step.
        - Present this as an ordered list.

    6.  **Concluding Remarks:**
        - End with an encouraging, forward-looking statement about their AI journey.

    **HTML Formatting Rules (use TailwindCSS classes ONLY):**
    - Use <h2 class="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4 mt-6"> for section headings.
    - Use <p class="text-gray-600 dark:text-gray-300 mb-4"> for paragraphs.
    - Use <ul class="list-disc list-inside space-y-2 mb-4 pl-4"> and <ol class="list-decimal list-inside space-y-2 mb-4 pl-4">.
    - Use <li class="text-gray-600 dark:text-gray-300"> for list items.
    - Use <strong class="font-semibold text-gray-900 dark:text-white"> for emphasis.
    - Do NOT use any custom CSS, <style> tags, or markdown. Output pure HTML content.
  `;

  try {
    const response = await ai.models.generateContent({ model, contents: prompt });
    return response.text;
  } catch (error) {
    console.error("Error generating detailed report:", error);
    return fallbackDetailed(userData, domain, tier, scores, maturityLevel);
  }
};
