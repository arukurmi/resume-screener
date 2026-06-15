const express = require("express");
const { queryResumes } = require("../services/vectorStore");

const router = express.Router();

// POST /api/query
// Semantic search over stored resumes
router.post("/", async (req, res) => {
  try {
    const { query, topK = 5 } = req.body;
    if (!query) {
      return res.status(400).json({ error: "query is required" });
    }

    const results = await queryResumes(query, topK);
    res.json({ results });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/query/all
// List all stored resumes
router.get("/all", async (req, res) => {
  try {
    const results = await queryResumes("", 100);
    res.json({ results });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
