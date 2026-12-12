import express from "express";
import cors from "cors";
import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;
const app = express();

app.use(cors({
    origin: [
        "http://localhost:5173",
        "https://interntrack-taupe.vercel.app"
    ]
}));
app.use(express.json());

const pool = new Pool(
    process.env.DATABASE_URL
        ? {
            connectionString: process.env.DATABASE_URL,
            ssl: { rejectUnauthorized: false }
        }
        : {
            host: process.env.PGHOST,
            port: Number(process.env.PGPORT),
            database: process.env.PGDATABASE,
            user: process.env.PGUSER,
            password: process.env.PGPASSWORD
        }
);

async function initializeDatabase() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS applications (
            id SERIAL PRIMARY KEY,
            company VARCHAR(150) NOT NULL,
            role VARCHAR(150) NOT NULL,
            status VARCHAR(30) NOT NULL DEFAULT 'Applied',
            applied_date DATE DEFAULT CURRENT_DATE,
            category VARCHAR(100),
            notes TEXT,
            interview_date TIMESTAMP NULL,
            interview_round VARCHAR(100),
            interview_notes TEXT,
            follow_up_date DATE NULL,
            follow_up_notes TEXT,
       priority VARCHAR(20) NOT NULL DEFAULT 'Medium',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `);

    await pool.query(`
        ALTER TABLE applications
        ADD COLUMN IF NOT EXISTS interview_date TIMESTAMP NULL,
        ADD COLUMN IF NOT EXISTS interview_round VARCHAR(100),
        ADD COLUMN IF NOT EXISTS interview_notes TEXT,
        ADD COLUMN IF NOT EXISTS follow_up_date DATE NULL,
        ADD COLUMN IF NOT EXISTS follow_up_notes TEXT,
   ADD COLUMN IF NOT EXISTS priority VARCHAR(20) NOT NULL DEFAULT 'Medium';
    `);

    console.log("Applications and interview tracker tables are ready.");
}

app.get("/", (req, res) => {
    res.json({ message: "InternTrack API is running!" });
});

app.get("/api/applications", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM applications ORDER BY created_at DESC"
        );
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post("/api/applications", async (req, res) => {
    try {
        const {
            company, role, status, applied_date, category, notes,
            interview_date, interview_round, interview_notes,
            follow_up_date, follow_up_notes, priority
        } = req.body;

        if (!company || !role) {
            return res.status(400).json({
                error: "Company and role are required."
            });
        }

        const result = await pool.query(
            `INSERT INTO applications
            (company, role, status, applied_date, category, notes,
             interview_date, interview_round, interview_notes,
             follow_up_date, follow_up_notes, priority)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
            RETURNING *`,
            [
                company, role, status || "Applied", applied_date || null,
                category || null, notes || null, interview_date || null,
                interview_round || null, interview_notes || null,
                follow_up_date || null, follow_up_notes || null,
                priority || "Medium"
            ]
        );

        res.status(201).json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.patch("/api/applications/:id", async (req, res) => {
    try {
        const allowedFields = {
            company: "company",
            role: "role",
            status: "status",
            applied_date: "applied_date",
            category: "category",
            notes: "notes",
            interview_date: "interview_date",
            interview_round: "interview_round",
            interview_notes: "interview_notes",
            follow_up_date: "follow_up_date",
            follow_up_notes: "follow_up_notes",
            priority: "priority"
        };

        const entries = Object.entries(req.body).filter(
            ([key]) => Object.hasOwn(allowedFields, key)
        );

        if (!entries.length) {
            return res.status(400).json({ error: "No valid fields provided." });
        }

        const values = entries.map(([, value]) => value === "" ? null : value);
        const assignments = entries.map(
            ([key], index) => `${allowedFields[key]} = $${index + 1}`
        );

        values.push(req.params.id);

        const result = await pool.query(
            `UPDATE applications SET ${assignments.join(", ")}
             WHERE id = $${values.length} RETURNING *`,
            values
        );

        if (!result.rows.length) {
            return res.status(404).json({ error: "Application not found." });
        }

        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.delete("/api/applications/:id", async (req, res) => {
    try {
        const result = await pool.query(
            "DELETE FROM applications WHERE id = $1 RETURNING *",
            [req.params.id]
        );

        if (!result.rows.length) {
            return res.status(404).json({ error: "Application not found." });
        }

        res.json({ message: "Application deleted successfully." });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

const PORT = process.env.PORT || 5000;

initializeDatabase()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`InternTrack backend running at http://localhost:${PORT}`);
        });
    })
    .catch((error) => {
    console.error("Database initialization failed:", {
        message: error?.message,
        code: error?.code,
        detail: error?.detail,
        stack: error?.stack
    });
    process.exit(1);
});

