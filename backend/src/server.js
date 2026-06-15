require("dotenv").config();
const express = require("express");
const cors = require("cors");

const analysisRoutes = require("./routes/analysis");
const queryRoutes = require("./routes/query");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use("/api/analysis", analysisRoutes);
app.use("/api/query", queryRoutes);

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
