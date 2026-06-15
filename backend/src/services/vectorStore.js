const { Chroma } = require("@langchain/community/vectorstores/chroma");
const { GoogleGenerativeAIEmbeddings } = require("@langchain/google-genai");
const { RecursiveCharacterTextSplitter } = require("langchain/text_splitter");

const COLLECTION_NAME = "resume_analyses";

const embeddings = new GoogleGenerativeAIEmbeddings({
  model: "models/embedding-001",
  apiKey: process.env.GOOGLE_API_KEY,
});

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 500,
  chunkOverlap: 50,
});

function getStore() {
  return new Chroma(embeddings, {
    collectionName: COLLECTION_NAME,
    url: process.env.CHROMA_URL || "http://localhost:8000",
  });
}

async function storeAnalysis(candidateName, resumeText, analysisText, score) {
  const chunks = await splitter.createDocuments(
    [resumeText],
    // same metadata on every chunk so any hit surfaces the full analysis
    [{ candidateName, score, analysisText, timestamp: new Date().toISOString() }]
  );

  const store = getStore();
  await store.addDocuments(chunks);
}

async function queryAnalyses(question) {
  const store = getStore();
  const results = await store.similaritySearchWithScore(question, 3);

  return results.map(([doc, score]) => ({
    candidateName: doc.metadata.candidateName,
    score: doc.metadata.score,
    analysisText: doc.metadata.analysisText,
    timestamp: doc.metadata.timestamp,
    similarityScore: score,
    excerpt: doc.pageContent,
  }));
}

async function getAllAnalyses() {
  const store = getStore();
  // fetch a large ceiling; Chroma has no native "list all" via LangChain
  const results = await store.similaritySearch("", 500);

  const seen = new Set();
  return results
    .filter((doc) => {
      if (seen.has(doc.metadata.candidateName)) return false;
      seen.add(doc.metadata.candidateName);
      return true;
    })
    .map((doc) => ({
      candidateName: doc.metadata.candidateName,
      score: doc.metadata.score,
      analysisText: doc.metadata.analysisText,
      timestamp: doc.metadata.timestamp,
    }));
}

module.exports = { storeAnalysis, queryAnalyses, getAllAnalyses };
