const fs = require("fs");
const path = require("path");

const appPath = path.join("client", "src", "App.jsx");
const cssPath = path.join("client", "src", "App.css");

let app = fs.readFileSync(appPath, "utf8");
let css = fs.readFileSync(cssPath, "utf8");

function replaceOnce(source, search, replacement, label) {
  const count = source.split(search).length - 1;
  if (count !== 1) {
    throw new Error(`${label}: expected exactly 1 match, found ${count}. No files have been changed.`);
  }
  return source.replace(search, replacement);
}

// Add the expanded form state.
app = replaceOnce(
  app,
  '  const [form, setForm] = useState({ company: "", role: "", date: "", status: "Applied", type: "Technology" });',
  `  const emptyForm = {
    company: "", role: "", date: "", status: "Applied", type: "Technology",
    interviewDate: "", interviewRound: "", interviewNotes: "",
    followUpDate: "", followUpNotes: ""
  };
  const [form, setForm] = useState({ ...emptyForm });`,
  "Form state"
);

// Include tracker fields when adding an application.
app = replaceOnce(
  app,
  `        applied_date: form.date || null,
        category: form.type
      });`,
  `        applied_date: form.date || null,
        category: form.type,
        interview_date: form.interviewDate || null,
        interview_round: form.interviewRound || null,
        interview_notes: form.interviewNotes || null,
        follow_up_date: form.followUpDate || null,
        follow_up_notes: form.followUpNotes || null
      });`,
  "Add application payload"
);

// Include tracker fields when editing an application.
app = replaceOnce(
  app,
  `          applied_date: form.date || null,
          category: form.type
        }`,
  `          applied_date: form.date || null,
          category: form.type,
          interview_date: form.interviewDate || null,
          interview_round: form.interviewRound || null,
          interview_notes: form.interviewNotes || null,
          follow_up_date: form.followUpDate || null,
          follow_up_notes: form.followUpNotes || null
        }`,
  "Edit application payload"
);

// Load saved tracker details into the edit form.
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
  "Edit form loading"
);

// Reset all fields after adding or editing.
const oldReset = 'setForm({ company: "", role: "", date: "", status: "Applied", type: "Technology" });';
const resetCount = app.split(oldReset).length - 1;
if (resetCount !== 2) {
  throw new Error(`Form resets: expected 2 matches, found ${resetCount}. No files have been changed.`);
}
app = app.split(oldReset).join("setForm({ ...emptyForm });");

// Add the new inputs inside the existing modal.
app = replaceOnce(
  app,
  '          <div className="modal-actions">',
  `          <div className="tracker-form-divider">INTERVIEW & FOLLOW-UP DETAILS</div>
          <div className="form-row">
            <label>Interview date and time
              <input type="datetime-local" value={form.interviewDate} onChange={e => setForm({ ...form, interviewDate: e.target.value })}/>
            </label>
            <label>Interview round
              <input placeholder="e.g. Technical Round 1" value={form.interviewRound} onChange={e => setForm({ ...form, interviewRound: e.target.value })}/>
            </label>
          </div>
          <label>Interview notes
            <textarea rows="2" placeholder="Topics to prepare, interviewer details..." value={form.interviewNotes} onChange={e => setForm({ ...form, interviewNotes: e.target.value })}/>
          </label>
          <label>Follow-up date
            <input type="date" value={form.followUpDate} onChange={e => setForm({ ...form, followUpDate: e.target.value })}/>
          </label>
          <label>Follow-up notes
            <textarea rows="2" placeholder="Who to contact, what to ask..." value={form.followUpNotes} onChange={e => setForm({ ...form, followUpNotes: e.target.value })}/>
          </label>
          <div className="modal-actions">`,
  "Modal tracker fields"
);

// Add upcoming interview and follow-up dashboard panels.
app = replaceOnce(
  app,
  '          <div className="tip-banner">',
  `          <section className="tracker-section">
            <div className="tracker-heading">
              <div>
                <h2>Interview & Follow-up Tracker</h2>
                <p>Stay prepared and never miss an important follow-up.</p>
              </div>
            </div>
            <div className="tracker-grid">
              <section className="panel tracker-panel">
                <div className="tracker-panel-heading">
                  <span className="tracker-icon interview-icon">▣</span>
                  <div><h3>Upcoming interviews</h3><p>Your scheduled interviews</p></div>
                </div>
                {upcomingInterviews.length ? upcomingInterviews.map(a => (
                  <div className="tracker-item" key={a.id}>
                    <div className="tracker-item-main">
                      <strong>{a.company}</strong>
                      <span>{a.role}</span>
                      <span>{a.interview_round || "Interview"}</span>
                      {a.interview_notes && <p>{a.interview_notes}</p>}
                      <small>{new Date(a.interview_date).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</small>
                    </div>
                    <button type="button" className="edit-button" title="Edit interview" onClick={() => openEdit(a)}><Pencil size={15}/></button>
                  </div>
                )) : <div className="tracker-empty">No upcoming interviews. Add one through an application.</div>}
              </section>

              <section className="panel tracker-panel">
                <div className="tracker-panel-heading">
                  <span className="tracker-icon follow-icon">↗</span>
                  <div><h3>Follow-up reminders</h3><p>Keep conversations moving</p></div>
                </div>
                {upcomingFollowUps.length ? upcomingFollowUps.map(a => (
                  <div className="tracker-item" key={a.id}>
                    <div className="tracker-item-main">
                      <strong>{a.company}</strong>
                      <span>{a.role}</span>
                      {a.follow_up_notes && <p>{a.follow_up_notes}</p>}
                      <small>Follow up: {new Date(String(a.follow_up_date).slice(0, 10) + "T00:00:00").toLocaleDateString("en-US", { dateStyle: "medium" })}</small>
                    </div>
                    <button type="button" className="edit-button" title="Edit follow-up" onClick={() => openEdit(a)}><Pencil size={15}/></button>
                  </div>
                )) : <div className="tracker-empty">No upcoming follow-ups. Add a reminder through an application.</div>}
              </section>
            </div>
          </section>

          <div className="tip-banner">`,
  "Dashboard tracker panels"
);

// Define the upcoming lists before the dashboard JSX.
app = replaceOnce(
  app,
  '  return (\n    <div className="app-shell">',
  `  const upcomingInterviews = applications
    .filter(a => a.interview_date && !Number.isNaN(new Date(a.interview_date).getTime()) && new Date(a.interview_date) >= new Date())
    .sort((a, b) => new Date(a.interview_date) - new Date(b.interview_date));

  const upcomingFollowUps = applications
    .filter(a => a.follow_up_date && new Date(String(a.follow_up_date).slice(0, 10) + "T23:59:59") >= new Date())
    .sort((a, b) => new Date(a.follow_up_date) - new Date(b.follow_up_date));

  return (
    <div className="app-shell">`,
  "Upcoming tracker data"
);

// Add styling for the new panels and modal fields.
css += `

/* Interview and follow-up tracker */
.tracker-section { margin-top: 28px; }
.tracker-heading { margin-bottom: 16px; }
.tracker-heading h2 { font: 700 17px 'Plus Jakarta Sans'; margin: 0; }
.tracker-heading p { color: var(--muted); font-size: 11px; margin: 6px 0 0; }
.tracker-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.tracker-panel { min-width: 0; }
.tracker-panel-heading { display: flex; align-items: center; gap: 11px; margin-bottom: 12px; }
.tracker-panel-heading h3 { font-size: 13px; margin: 0; }
.tracker-panel-heading p { font-size: 10px; color: var(--muted); margin: 4px 0 0; }
.tracker-icon { width: 34px; height: 34px; display: grid; place-items: center; border-radius: 9px; font-size: 18px; }
.interview-icon { background: #fff3e6; color: #d99143; }
.follow-icon { background: #eaf6ef; color: #4b9d6b; }
.tracker-item { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; padding: 13px 0; border-top: 1px solid var(--border); }
.tracker-item-main { display: grid; gap: 5px; min-width: 0; }
.tracker-item-main strong { font-size: 12px; color: #39374b; }
.tracker-item-main span { font-size: 10px; color: #777588; }
.tracker-item-main small { font-size: 10px; color: var(--purple); font-weight: 600; }
.tracker-item-main p { font-size: 10px; color: #858397; margin: 2px 0; white-space: normal; }
.tracker-empty { color: #9997a8; font-size: 11px; padding: 22px 5px; text-align: center; }
.tracker-form-divider { border-top: 1px solid var(--border); padding-top: 14px; color: var(--purple); font-size: 10px; font-weight: 700; letter-spacing: .8px; }
.application-modal { max-height: 90vh; overflow-y: auto; }
.application-modal textarea { width: 100%; border: 1px solid var(--border); border-radius: 7px; padding: 10px 11px; outline-color: #b5a5f3; font: inherit; font-size: 11px; color: #39374b; resize: vertical; }
@media (max-width: 900px) {
  .tracker-grid { grid-template-columns: 1fr; }
}
`;

const stamp = new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 14);
fs.copyFileSync(appPath, `${appPath}.${stamp}.bak`);
fs.copyFileSync(cssPath, `${cssPath}.${stamp}.bak`);

fs.writeFileSync(appPath, app, "utf8");
fs.writeFileSync(cssPath, css, "utf8");

console.log("Interview and follow-up tracker added successfully.");
console.log("Backups created for App.jsx and App.css.");
