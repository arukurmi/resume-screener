const fs = require("fs");
const path = require("path");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");

async function parseFile(filePath, originalName) {
  const ext = path.extname(originalName).toLowerCase();

  if (ext === ".pdf") {
    return parsePDF(filePath);
  } else if (ext === ".docx" || ext === ".doc") {
    return parseDOCX(filePath);
  }

  throw new Error(`Unsupported file type: ${ext}`);
}

async function parsePDF(filePath) {
  const buffer = fs.readFileSync(filePath);
  const data = await pdfParse(buffer);
  return data.text.trim();
}

async function parseDOCX(filePath) {
  const result = await mammoth.extractRawText({ path: filePath });
  return result.value.trim();
}

module.exports = { parseFile };
