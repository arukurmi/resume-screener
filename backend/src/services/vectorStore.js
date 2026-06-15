const { ChromaClient } = require("chromadb");
const { GoogleGenerativeAIEmbeddings } = require("@langchain/google-genai");

const COLLECTION_NAME = "resumes";

let client;
let collection;

async function getCollection() {
  if (collection) return collection;

  client = new ChromaClient({ path: process.env.CHROMA_URL || "http://localhost:8000" });
  collection = await client.getOrCreateCollection({ name: COLLECTION_NAME });
  return collection;
}

const embeddings = new GoogleGenerativeAIEmbeddings({
  model: "embedding-001",
  apiKey: process.env.GOOGLE_API_KEY,
});

async function addResumeToStore({ id, text, metadata }) {
  const col = await getCollection();
  const [embedding] = await embeddings.embedDocuments([text]);

  await col.upsert({
    ids: [id],
    embeddings: [embedding],
    documents: [text],
    metadatas: [flattenMetadata(metadata)],
  });
}

async function queryResumes(queryText, topK = 5) {
  const col = await getCollection();

  if (!queryText) {
    const all = await col.get();
    return formatResults(all.ids, all.documents, all.metadatas);
  }

  const [queryEmbedding] = await embeddings.embedDocuments([queryText]);
  const results = await col.query({
    queryEmbeddings: [queryEmbedding],
    nResults: topK,
  });

  return formatResults(
    results.ids[0],
    results.documents[0],
    results.metadatas[0],
    results.distances?.[0]
  );
}

function formatResults(ids, documents, metadatas, distances) {
  return ids.map((id, i) => ({
    id,
    document: documents[i],
    metadata: metadatas[i],
    distance: distances ? distances[i] : null,
  }));
}

// ChromaDB metadata values must be primitives
function flattenMetadata(obj, prefix = "") {
  return Object.entries(obj).reduce((acc, [key, val]) => {
    const fullKey = prefix ? `${prefix}_${key}` : key;
    if (Array.isArray(val)) {
      acc[fullKey] = val.join(", ");
    } else if (val !== null && typeof val === "object") {
      Object.assign(acc, flattenMetadata(val, fullKey));
    } else {
      acc[fullKey] = val;
    }
    return acc;
  }, {});
}

module.exports = { addResumeToStore, queryResumes };
