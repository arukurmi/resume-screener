const express = require("express");
const multer = require("multer");
const path = require("path");
const { parseFile } = require("../services/fileParser");
const { addResumeToStore } = require("../services/vectorStore");
const { analyzeResume } = require("../services/gemini");

const router = express.Router();

const storage = multer.diskStorage({
  destination: path.join(__dirname, "../uploads"),
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = [".pdf", ".docx", ".doc"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error("Only PDF and DOCX files are supported"));
  },
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

// POST /api/analysis/upload
// Upload and analyze one or more resumes against a job description
router.post("/upload", upload.array("resumes", 20), async (req, res) => {
  try {
    const { jobDescription } = req.body;
    if (!jobDescription) {
      return res.status(400).json({ error: "jobDescription is required" });
    }
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: "At least one resume file is required" });
    }

    const results = await Promise.all(
      req.files.map(async (file) => {
        const text = await parseFile(file.path, file.originalname);
        const analysis = await analyzeResume(text, jobDescription);
        await addResumeToStore({
          id: file.filename,
          text,
          metadata: { filename: file.originalname, ...analysis },
        });
        return { filename: file.originalname, analysis };
      })
    );

    res.json({ results });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
