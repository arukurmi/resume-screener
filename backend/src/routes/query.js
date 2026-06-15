const express = require("express");
const { queryAnalyses, getAllAnalyses } = require("../services/vectorStore");

const router = express.Router();

// GET /api/analyses
router.get("/", async (req, res) => {
  try {
    const results = await getAllAnalyses();
    res.json({ results });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/query
router.post("/", async (req, res) => {
  try {
    const { question } = req.body;
    if (!question) {
      return res.status(400).json({ error: "question is required" });
    }

    const results = await queryAnalyses(question);
    res.json({ results });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
