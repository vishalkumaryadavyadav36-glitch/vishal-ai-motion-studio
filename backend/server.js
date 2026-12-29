
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    studio: "Vishal AI Motion Studio",
    status: "Backend is running",
    version: "1.0.0"
  });
});

app.post("/api/video/prepare", (req, res) => {
  const { mode, prompt, style, format, duration } = req.body;

  if (!["text", "image"].includes(mode)) {
    return res.status(400).json({
      error: "Invalid video mode"
    });
  }

  if (!prompt || !style || !format || !duration) {
    return res.status(400).json({
      error: "Please provide all video settings"
    });
  }

  res.json({
    message: "Video project prepared",
    mode,
    style,
    format,
    duration,
    generationStatus: "AI engine not connected yet"
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Studio backend running on port ${PORT}`);
});
