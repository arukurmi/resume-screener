const { ChatGoogleGenerativeAI } = require("@langchain/google-genai");
const { HumanMessage, SystemMessage } = require("@langchain/core/messages");

const model = new ChatGoogleGenerativeAI({
  model: "gemini-1.5-flash",
  apiKey: process.env.GOOGLE_API_KEY,
  temperature: 0.2,
});

const SYSTEM_PROMPT = `You are an expert technical recruiter. Given a resume and a job description, analyze the candidate's fit and return a JSON object with the following fields:
- score: number from 0-100 representing overall fit
- skills_match: array of matching skills found in both resume and JD
- missing_skills: array of skills in JD not found in resume
- experience_years: estimated years of relevant experience (number)
- summary: 2-3 sentence summary of the candidate's fit
- recommendation: one of "Strong Fit", "Potential Fit", "Weak Fit"

Respond with valid JSON only, no markdown fences.`;

async function analyzeResume(resumeText, jobDescription) {
  const response = await model.invoke([
    new SystemMessage(SYSTEM_PROMPT),
    new HumanMessage(
      `RESUME:\n${resumeText}\n\nJOB DESCRIPTION:\n${jobDescription}`
    ),
  ]);

  try {
    return JSON.parse(response.content);
  } catch {
    return { raw: response.content };
  }
}

module.exports = { analyzeResume };
