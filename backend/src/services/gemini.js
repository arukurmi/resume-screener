const { ChatGoogleGenerativeAI } = require("@langchain/google-genai");
const { PromptTemplate } = require("@langchain/core/prompts");
const { StringOutputParser } = require("@langchain/core/output_parsers");

const PROMPT_TEMPLATE = `You are an expert technical recruiter. Analyze the resume below against the job description and provide a structured evaluation.

RESUME:
{resumeText}

JOB DESCRIPTION:
{jobDescription}

Your response must follow this exact structure:

## Candidate Profile Summary
A concise summary of the candidate's background, experience level, and key strengths.

## Matching Skills
List skills and qualifications the candidate has that are relevant to this role.

## Skill Gaps
List skills or qualifications required by the job description that the candidate is missing or lacks evidence of.

## Suitability Score: XX/100
Replace XX with a numeric score from 0 to 100 reflecting overall fit for this role.

## Hiring Recommendation
A 2-line recommendation on whether to proceed with this candidate and why.
`;

// Lazy-initialize so the server starts without a GOOGLE_API_KEY and only
// fails at request time if the key is genuinely missing.
let chain;
function getChain() {
  if (!chain) {
    const llm = new ChatGoogleGenerativeAI({
      model: "gemini-1.5-flash",
      apiKey: process.env.GOOGLE_API_KEY,
      temperature: 0.2,
    });
    chain = PromptTemplate.fromTemplate(PROMPT_TEMPLATE)
      .pipe(llm)
      .pipe(new StringOutputParser());
  }
  return chain;
}

function get429DelayMs(err) {
  // Gemini surfaces the retry delay in errorDetails or retryDelay fields
  const details = err?.response?.data?.error?.details ?? err?.errorDetails ?? [];
  for (const detail of details) {
    const raw = detail?.retryDelay ?? detail?.metadata?.retryDelay;
    if (raw) {
      // Format is e.g. "30s"
      const seconds = parseFloat(raw);
      if (!isNaN(seconds)) return seconds * 1000;
    }
  }
  return null;
}

async function analyzeResume(resumeText, jobDescription) {
  try {
    return await getChain().invoke({ resumeText, jobDescription });
  } catch (err) {
    const status = err?.response?.status ?? err?.status;
    if (status === 429) {
      const delayMs = get429DelayMs(err) ?? 30_000;
      console.warn(`Gemini rate limited. Retrying after ${delayMs / 1000}s…`);
      await new Promise((res) => setTimeout(res, delayMs));
      return getChain().invoke({ resumeText, jobDescription });
    }
    throw err;
  }
}

function extractScore(text) {
  const match = text.match(/Suitability Score:\s*(\d{1,3})\/100/i);
  return match ? Number(match[1]) : null;
}

module.exports = { analyzeResume, extractScore };
