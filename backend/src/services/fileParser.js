const fs = require("fs/promises");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");

const SUPPORTED_TYPES = {
  "application/pdf": parsePDF,
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": parseDOCX,
  "application/msword": parseDOCX,
  "text/plain": parseTXT,
};

async function parseFile(filePath, mimetype) {
  const parser = SUPPORTED_TYPES[mimetype];
  if (!parser) {
    throw new Error(
      `Unsupported file type: "${mimetype}". Accepted types: PDF, DOCX, TXT.`
    );
  }
  return parser(filePath);
}

async function parsePDF(filePath) {
  const buffer = await fs.readFile(filePath);
  const data = await pdfParse(buffer);
  return data.text.trim();
}

async function parseDOCX(filePath) {
  const result = await mammoth.extractRawText({ path: filePath });
  return result.value.trim();
}

async function parseTXT(filePath) {
  const text = await fs.readFile(filePath, "utf8");
  return text.trim();
}

module.exports = { parseFile };
