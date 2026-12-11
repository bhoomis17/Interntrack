const fs = require("fs");
const path = require("path");

const root = process.cwd();
const appPath = path.join(root, "client", "src", "App.jsx");
const cssPath = path.join(root, "client", "src", "App.css");
const serverPath = path.join(root, "server", "server.js");

const stamp = new Date().toISOString().replace(/[-:TZ.]/g, "").slice(0, 14);

for (const file of [appPath, cssPath, serverPath]) {
  fs.copyFileSync(file, `${file}.${stamp}.bak`);
}

function replaceOnce(source, oldText, newText, label) {
  const count = source.split(oldText).length - 1;
  if (count !== 1) {
    throw new Error(`${label}: expected one match, found ${count}. No further changes made.`);
  }
  return source.replace(oldText, newText);
}

// BACKEND
const server = `import express from "express";
import cors from "cors";
import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;
const app = express();

app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

const pool = new Pool({
    host: process.env.PGHOST,
    port: Number(process.env.PGPORT),
    database: process.env.PGDATABASE,
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD
});

async function initializeDatabase() {
    await pool.query(\`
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
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    \`);

    await pool.query(\`
        ALTER TABLE applications
        ADD COLUMN IF NOT EXISTS interview_date TIMESTAMP NULL,
        ADD COLUMN IF NOT EXISTS interview_round VARCHAR(100),
        ADD COLUMN IF NOT EXISTS interview_notes TEXT,
        ADD COLUMN IF NOT EXISTS follow_up_date DATE NULL,
        ADD COLUMN IF NOT EXISTS follow_up_notes TEXT;
    \`);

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
            follow_up_date, follow_up_notes
        } = req.body;

        if (!company || !role) {
            return res.status(400).json({
                error: "Company and role are required."
            });
        }

        const result = await pool.query(
            \`INSERT INTO applications
            (company, role, status, applied_date, category, notes,
             interview_date, interview_round, interview_notes,
             follow_up_date, follow_up_notes)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
            RETURNING *\`,
            [
                company, role, status || "Applied", applied_date || null,
                category || null, notes || null, interview_date || null,
                interview_round || null, interview_notes || null,
                follow_up_date || null, follow_up_notes || null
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
            follow_up_notes: "follow_up_notes"
        };

        const entries = Object.entries(req.body).filter(
            ([key]) => Object.hasOwn(allowedFields, key)
        );

        if (!entries.length) {
            return res.status(400).json({ error: "No valid fields provided." });
        }

        const values = entries.map(([, value]) => value === "" ? null : value);
        const assignments = entries.map(
            ([key], index) => \`\${allowedFields[key]} = $\${index + 1}\`
        );

        values.push(req.params.id);

        const result = await pool.query(
            \`UPDATE applications SET \${assignments.join(", ")}
             WHERE id = $\${values.length} RETURNING *\`,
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
            console.log(\`InternTrack backend running at http://localhost:\${PORT}\`);
        });
    })
    .catch((error) => {
        console.error("Database initialization failed:", error.message);
        process.exit(1);
    });
`;

fs.writeFileSync(serverPath, server, "utf8");

// FRONTEND
let app = fs.readFileSync(appPath, "utf8");

app = replaceOnce(
  app,
  'const statuses = ["Applied", "Shortlisted", "Interview", "Offer", "Rejected"];',
  `const statuses = ["Applied", "Shortlisted", "Interview", "Offer", "Rejected"];

const emptyForm = {
  company: "",
  role: "",
  date: "",
  status: "Applied",
  type: "Technology",
  interviewDate: "",
  interviewRound: "",
  interviewNotes: "",
  followUpDate: "",
  followUpNotes: ""
};`,
  "Form defaults"
);

app = replaceOnce(
  app,
  'const [form, setForm] = useState({ company: "", role: "", date: "", status: "Applied", type: "Technology" });',
  'const [form, setForm] = useState({ ...emptyForm });',
  "Form state"
);

app = replaceOnce(
  app,
  `        category: form.type
      });`,
  `        category: form.type,
        interview_date: form.interviewDate || null,
        interview_round: form.interviewRound,
        interview_notes: form.interviewNotes,
        follow_up_date: form.followUpDate || null,
        follow_up_notes: form.followUpNotes
      });`,
  "Add application payload"
);

app = replaceOnce(
  app,
  'setForm({ company: "", role: "", date: "", status: "Applied", type: "Technology" });',
  'setForm({ ...emptyForm });',
  "Add form reset"
);

app = replaceOnce(
  app,
  `      type: app.category || app.type || "Other"
    });`,
  `      type: app.category || app.type || "Other",
      interviewDate: app.interview_date ? String(app.interview_date).slice(0, 16) : "",
      interviewRound: app.interview_round || "",
      interviewNotes: app.interview_notes || "",
      followUpDate: app.follow_up_date ? String(app.follow_up_date).slice(0, 10) : "",
      followUpNotes: app.follow_up_notes || ""
    });`,
  "Edit form values"
);

app = replaceOnce(
  app,
  `          category: form.type
        }
      );`,
  `          category: form.type,
          interview_date: form.interviewDate || null,
          interview_round: form.interviewRound,
          interview_notes: form.interviewNotes,
          follow_up_date: form.followUpDate || null,
          follow_up_notes: form.followUpNotes
        }
      );`,
  "Edit application payload"
);

const trackerSection = `
          <section className="tracker-section">
            <div className="analytics-heading">
              <div>
                <p className="eyebrow">STAY PREPARED</p>
                <h2>Interviews & follow-ups</h2>
                <p>Keep track of your next steps and important dates.</p>
              </div>
            </div>

            <div className="tracker-grid">
              <section className="panel tracker-panel">
                <div className="panel-heading">
                  <div>
                    <h2><CalendarDays size={16}/> Upcoming interviews</h2>
                    <p>Your scheduled interview sessions.</p>
                  </div>
                  <span className="tracker-count">
                    {applications.filter(a => a.interview_date && new Date(a.interview_date) >= new Date()).length}
                  </span>
                </div>
                <div className="tracker-list">
                  {applications
                    .filter(a => a.interview_date && new Date(a.interview_date) >= new Date())
                    .sort((a, b) => new Date(a.interview_date) - new Date(b.interview_date))
                    .map(a => (
                      <div className="tracker-item" key={a.id}>
                        <div className="tracker-icon interview-icon"><CalendarDays size={17}/></div>
                        <div className="tracker-details">
                          <strong>{a.company} · {a.role}</strong>
                          <span>{new Date(a.interview_date).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</span>
                          <small>{a.interview_round || "Interview"}{a.interview_notes ? " · " + a.interview_notes : ""}</small>
                        </div>
                        <button className="tracker-edit" onClick={() => openEdit(a)}>Edit</button>
                      </div>
                    ))}
                  {!applications.some(a => a.interview_date && new Date(a.interview_date) >= new Date()) && (
                    <div className="tracker-empty">No upcoming interviews. Add one by editing an application.</div>
                  )}
                </div>
              </section>

              <section className="panel tracker-panel">
                <div className="panel-heading">
                  <div>
                    <h2><Clock3 size={16}/> Follow-up reminders</h2>
                    <p>Applications that need your attention.</p>
                  </div>
                  <span className="tracker-count">
                    {applications.filter(a => a.follow_up_date && new Date(a.follow_up_date + "T23:59:59") >= new Date()).length}
                  </span>
                </div>
                <div className="tracker-list">
                  {applications
                    .filter(a => a.follow_up_date && new Date(a.follow_up_date + "T23:59:59") >= new Date())
                    .sort((a, b) => new Date(a.follow_up_date) - new Date(b.follow_up_date))
                    .map(a => (
                      <div className="tracker-item" key={a.id}>
                        <div className="tracker-icon follow-icon"><Clock3 size={17}/></div>
                        <div className="tracker-details">
                          <strong>{a.company} · {a.role}</strong>
                          <span>{new Date(a.follow_up_date + "T00:00:00").toLocaleDateString([], { dateStyle: "medium" })}</span>
                          <small>{a.follow_up_notes || "Follow up on this application"}</small>
                        </div>
                        <button className="tracker-edit" onClick={() => openEdit(a)}>Edit</button>
                      </div>
                    ))}
                  {!applications.some(a => a.follow_up_date && new Date(a.follow_up_date + "T23:59:59") >= new Date()) && (
                    <div className="tracker-empty">No upcoming follow-ups. Add a reminder by editing an application.</div>
                  )}
                </div>
              </section>
            </div>
          </section>
`;

app = replaceOnce(
  app,
  '          <section className="analytics-section">',
  trackerSection + '\n          <section className="analytics-section">',
  "Dashboard tracker section"
);

const modalFields = `
          <div className="tracker-form-heading">
            <p className="eyebrow">INTERVIEW & FOLLOW-UP PLANNER</p>
            <span>Optional — you can fill these in later.</span>
          </div>
          <div className="form-row">
            <label>Interview date & time
              <input type="datetime-local" value={form.interviewDate} onChange={e => setForm({ ...form, interviewDate: e.target.value })}/>
            </label>
            <label>Interview round
              <select value={form.interviewRound} onChange={e => setForm({ ...form, interviewRound: e.target.value })}>
                <option value="">Select round</option>
                <option>HR</option>
                <option>Technical</option>
                <option>Assessment</option>
                <option>Managerial</option>
                <option>Final</option>
                <option>Other</option>
              </select>
            </label>
          </div>
          <label>Interview preparation notes
            <textarea rows="2" placeholder="Topics to revise, interviewer details, meeting link..." value={form.interviewNotes} onChange={e => setForm({ ...form, interviewNotes: e.target.value })}/>
          </label>
          <div className="form-row">
            <label>Follow-up date
              <input type="date" value={form.followUpDate} onChange={e => setForm({ ...form, followUpDate: e.target.value })}/>
            </label>
            <label>Follow-up reminder
              <input placeholder="e.g. Email recruiter" value={form.followUpNotes} onChange={e => setForm({ ...form, followUpNotes: e.target.value })}/>
            </label>
          </div>
`;

app = replaceOnce(
  app,
  '          <div className="modal-actions">',
  modalFields + '          <div className="modal-actions">',
  "Application modal tracker fields"
);

fs.writeFileSync(appPath, app, "utf8");

// CSS
let css = fs.readFileSync(cssPath, "utf8");

css += `

/* Interview and follow-up tracker */
.tracker-section { margin-top: 25px; }
.tracker-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 17px; }
.tracker-panel { min-width: 0; }
.tracker-panel .panel-heading h2 { display: flex; align-items: center; gap: 8px; }
.tracker-count { min-width: 27px; height: 27px; padding: 0 8px; display: grid; place-items: center; border-radius: 20px; background: #f1edff; color: var(--purple); font-size: 11px; font-weight: 700; }
.tracker-list { display: grid; gap: 2px; margin-top: 15px; }
.tracker-item { display: flex; align-items: center; gap: 11px; padding: 12px 0; border-top: 1px solid var(--border); min-width: 0; }
.tracker-icon { width: 34px; height: 34px; flex: 0 0 34px; border-radius: 9px; display: grid; place-items: center; }
.interview-icon { background: #fff3e8; color: #d99143; }
.follow-icon { background: #eaf3ff; color: #5794dc; }
.tracker-details { display: grid; gap: 4px; min-width: 0; flex: 1; }
.tracker-details strong { font-size: 10px; color: #39374b; overflow-wrap: anywhere; }
.tracker-details span { font-size: 10px; color: var(--purple); }
.tracker-details small { font-size: 9px; color: var(--muted); overflow-wrap: anywhere; }
.tracker-edit { border: 0; background: #f5f3fa; color: var(--purple); border-radius: 6px; padding: 7px 9px; font-size: 9px; }
.tracker-empty { padding: 24px 8px; text-align: center; color: var(--muted); font-size: 10px; }
.tracker-form-heading { border-top: 1px solid var(--border); padding-top: 14px; display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.tracker-form-heading .eyebrow { margin: 0; }
.tracker-form-heading span { font-size: 9px; color: var(--muted); }
.application-modal textarea { width: 100%; resize: vertical; min-height: 58px; border: 1px solid var(--border); border-radius: 7px; padding: 10px 11px; outline-color: #b5a5f3; font: inherit; font-size: 11px; color: #39374b; }
@media (max-width: 900px) { .tracker-grid { grid-template-columns: 1fr; } }
@media (max-width: 700px) {
  .tracker-form-heading { align-items: flex-start; flex-direction: column; }
  .tracker-item { gap: 8px; }
  .tracker-edit { padding: 7px; }
}
`;

fs.writeFileSync(cssPath, css, "utf8");

console.log("Interview and follow-up tracker installed.");
console.log("Backups created with timestamp:", stamp);
