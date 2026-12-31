
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const { randomUUID } = require("crypto");

const app = express();

app.use(cors());
app.use(express.json());

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024
  }
});

const projects = [];

app.get("/", (req, res) => {
  res.json({
    studio: "Vishal AI Motion Studio",
    status: "Backend is running",
    version: "1.2.0"
  });
});

// Create a video project
app.post(
  "/api/video/prepare",
  upload.single("image"),
  (req, res) => {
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

    if (mode === "image" && !req.file) {
      return res.status(400).json({
        error: "Please upload an image"
      });
    }

    if (req.file && !req.file.mimetype.startsWith("image/")) {
      return res.status(400).json({
        error: "Only image files are allowed"
      });
    }

    const project = {
      id: randomUUID(),
      mode,
      prompt,
      style,
      format,
      duration,
      imageReceived: !!req.file,
      imageSize: req.file ? req.file.size : 0,
      status: "prepared",
      generationStatus: "AI engine not connected yet",
      createdAt: new Date().toISOString()
    };

    projects.unshift(project);

    if (projects.length > 50) {
      projects.pop();
    }

    res.json({
      message: "Video project prepared",
      ...project
    });
  }
);

// Get project history
app.get("/api/video/projects", (req, res) => {
  res.json({
    total: projects.length,
    projects
  });
});

// Get one project by ID
app.get("/api/video/projects/:id", (req, res) => {
  const project = projects.find(
    item => item.id === req.params.id
  );

  if (!project) {
    return res.status(404).json({
      error: "Project not found"
    });
  }

  res.json(project);
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Studio backend running on port ${PORT}`);
});
