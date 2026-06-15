const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs/promises");
const { parseFile } = require("../services/fileParser");
const { analyzeResume, extractScore } = require("../services/gemini");
const { storeAnalysis } = require("../services/vectorStore");

const router = express.Router();

const ALLOWED_MIMETYPES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
  "text/plain",
]);

const storage = multer.diskStorage({
  destination: path.join(__dirname, "../uploads"),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIMETYPES.has(file.mimetype)) cb(null, true);
    else cb(new Error("Only PDF, DOCX, and TXT files are supported"));
  },
  limits: { fileSize: 10 * 1024 * 1024 },
});

// POST /api/analyze
router.post("/", upload.single("resume"), async (req, res) => {
  const file = req.file;

  if (!file) {
    return res.status(400).json({ error: "A resume file is required (field name: resume)" });
  }

  const { jobDescription } = req.body;
  if (!jobDescription) {
    await fs.unlink(file.path).catch(() => {});
    return res.status(400).json({ error: "jobDescription is required" });
  }

  try {
    const resumeText = await parseFile(file.path, file.mimetype);

    let analysisText;
    try {
      analysisText = await analyzeResume(resumeText, jobDescription);
    } catch (err) {
      const status = err?.response?.status ?? err?.status;
      if (status === 429) {
        const delayMatch = err.message?.match(/(\d+(?:\.\d+)?)s/);
        const retryAfter = delayMatch ? Math.ceil(parseFloat(delayMatch[1])) : 30;
        return res.status(429).json({
          error: "Rate limited",
          retryAfter,
          message: `Gemini quota exceeded. Please retry in ${retryAfter} seconds.`,
        });
      }
      throw err;
    }

    const score = extractScore(analysisText);
    const candidateName = path.basename(file.originalname, path.extname(file.originalname));

    await storeAnalysis(candidateName, resumeText, analysisText, score);

    res.json({ analysis: analysisText, score, candidateName });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  } finally {
    await fs.unlink(file.path).catch(() => {});
  }
});

module.exports = router;
