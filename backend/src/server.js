require("dotenv").config();
const express = require("express");
const cors = require("cors");

const analysisRouter = require("./routes/analysis");
const queryRouter = require("./routes/query");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use("/api/analyze", analysisRouter);
app.use("/api/analyses", queryRouter);
app.use("/api/query", queryRouter);

app.get("/health", (req, res) => res.json({ status: "ok" }));

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
