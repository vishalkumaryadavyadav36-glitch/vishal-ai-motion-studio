
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const { randomUUID } = require("crypto");
const { Pool } = require("pg");

const app = express();

app.use(cors());
app.use(express.json());

// PostgreSQL connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

// Image upload settings
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024
  }
});

// Database table setup
async function initializeDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS video_projects (
      id UUID PRIMARY KEY,
      mode TEXT NOT NULL,
      prompt TEXT NOT NULL,
      style TEXT NOT NULL,
      format TEXT NOT NULL,
      duration TEXT NOT NULL,
      image_received BOOLEAN DEFAULT FALSE,
      image_size BIGINT DEFAULT 0,
      status TEXT NOT NULL,
      generation_status TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  console.log("PostgreSQL database connected");
}

// Common project fields
const projectFields = `
  id,
  mode,
  prompt,
  style,
  format,
  duration,
  image_received AS "imageReceived",
  image_size AS "imageSize",
  status,
  generation_status AS "generationStatus",
  created_at AS "createdAt"
`;

// Health check
app.get("/", (req, res) => {
  res.json({
    studio: "Vishal AI Motion Studio",
    status: "Backend is running",
    version: "1.3.0",
    database: "PostgreSQL"
  });
});

// Create video project
app.post(
  "/api/video/prepare",
  upload.single("image"),
  async (req, res) => {
    try {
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

      const id = randomUUID();
      const imageReceived = !!req.file;
      const imageSize = req.file ? req.file.size : 0;

      const result = await pool.query(
        `INSERT INTO video_projects (
          id, mode, prompt, style, format, duration,
          image_received, image_size, status, generation_status
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING ${projectFields}`,
        [
          id,
          mode,
          prompt,
          style,
          format,
          duration,
          imageReceived,
          imageSize,
          "prepared",
          "AI engine not connected yet"
        ]
      );

      res.json({
        message: "Video project prepared and saved",
        ...result.rows[0]
      });

    } catch (error) {
      console.error("Project creation error:", error);
      res.status(500).json({
        error: "Could not save project"
      });
    }
  }
);

// Get project history
app.get("/api/video/projects", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT ${projectFields}
      FROM video_projects
      ORDER BY created_at DESC
      LIMIT 50
    `);

    const count = await pool.query(
      "SELECT COUNT(*) FROM video_projects"
    );

    res.json({
      total: Number(count.rows[0].count),
      projects: result.rows
    });

  } catch (error) {
    console.error("History error:", error);
    res.status(500).json({
      error: "Could not load project history"
    });
  }
});

// Get one project by ID
app.get("/api/video/projects/:id", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ${projectFields}
       FROM video_projects
       WHERE id = $1`,
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Project not found"
      });
    }

    res.json(result.rows[0]);

  } catch (error) {
    console.error("Project lookup error:", error);
    res.status(500).json({
      error: "Could not load project"
    });
  }
});

// Start server after database setup
const PORT = process.env.PORT || 3000;

initializeDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Studio backend running on port ${PORT}`);
    });
  })
  .catch(error => {
    console.error("Database startup error:", error);
    process.exit(1);
  });
