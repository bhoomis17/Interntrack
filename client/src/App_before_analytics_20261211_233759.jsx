import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  LayoutDashboard, BriefcaseBusiness, CalendarDays, ChartNoAxesCombined,
  Settings, Search, Plus, Bell, ChevronDown, MoreHorizontal,
  Clock3, CheckCircle2, XCircle, Send, TrendingUp, Menu, X, Pencil, Trash2
} from "lucide-react";
import "./App.css";

const statuses = ["Applied", "Shortlisted", "Interview", "Offer", "Rejected"];

function App() {
  const [applications, setApplications] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [form, setForm] = useState({ company: "", role: "", date: "", status: "Applied", type: "Technology" });

  useEffect(() => {
    axios.get("http://localhost:5000/api/applications")
      .then(response => {
        setApplications(response.data.map(app => ({
          ...app,
          date: app.applied_date
            ? new Date(`${app.applied_date}T00:00:00`).toLocaleDateString("en-US", {
                month: "short",
                day: "2-digit",
                year: "numeric"
              })
            : "Not set",
          type: app.category || "Other"
        })));
      })
      .catch(error => {
        console.error("Could not load applications:", error);
        alert("Could not connect to the backend. Check that your server is running.");
      });
  }, []);

  const filtered = useMemo(() => applications.filter(app => {
    const matchesSearch = `${app.company} ${app.role}`.toLowerCase().includes(search.toLowerCase());
    return matchesSearch && (filter === "All" || app.status === filter);
  }), [applications, search, filter]);

  const counts = {
    total: applications.length,
    applied: applications.filter(a => a.status === "Applied").length,
    interviews: applications.filter(a => a.status === "Interview").length,
    offers: applications.filter(a => a.status === "Offer").length
  };

  async function addApplication(e) {
    e.preventDefault();

    try {
      const response = await axios.post("http://localhost:5000/api/applications", {
        company: form.company,
        role: form.role,
        status: form.status,
        applied_date: form.date || null,
        category: form.type
      });

      const app = response.data;

      setApplications(prev => [{
        ...app,
        date: app.applied_date
          ? new Date(`${app.applied_date}T00:00:00`).toLocaleDateString("en-US", {
              month: "short",
              day: "2-digit",
              year: "numeric"
            })
          : "Not set",
        type: app.category || "Other"
      }, ...prev]);

      setForm({ company: "", role: "", date: "", status: "Applied", type: "Technology" });
      setShowModal(false);
    } catch (error) {
      console.error("Could not save application:", error);
      alert("Could not save application. Please check your backend.");
    }
  }

  async function updateStatus(id, status) {
    try {
      const response = await axios.patch(
        `http://localhost:5000/api/applications/${id}`,
        { status }
      );

      setApplications(prev => prev.map(app =>
        app.id === id ? { ...app, status: response.data.status } : app
      ));
    } catch (error) {
      console.error("Could not update status:", error);
      alert("Could not update application status.");
    }
  }

  function openEdit(app) {
    setEditId(app.id);
    setForm({
      company: app.company || "",
      role: app.role || "",
      date: app.applied_date ? String(app.applied_date).slice(0, 10) : "",
      status: app.status || "Applied",
      type: app.category || app.type || "Other"
    });
    setShowModal(true);
  }

  async function updateApplication(e) {
    e.preventDefault();

    try {
      const response = await axios.patch(
        `http://localhost:5000/api/applications/${editId}`,
        {
          company: form.company,
          role: form.role,
          status: form.status,
          applied_date: form.date || null,
          category: form.type
        }
      );

      const updated = response.data;

      setApplications(prev => prev.map(app =>
        app.id === editId
          ? {
              ...updated,
              date: updated.applied_date
                ? new Date(`${updated.applied_date}T00:00:00`).toLocaleDateString("en-US", {
                    month: "short",
                    day: "2-digit",
                    year: "numeric"
                  })
                : "Not set",
              type: updated.category || "Other"
            }
          : app
      ));

      setShowModal(false);
      setEditId(null);
      setForm({ company: "", role: "", date: "", status: "Applied", type: "Technology" });
    } catch (error) {
      console.error("Could not edit application:", error);
      alert("Could not save changes. Please check your backend.");
    }
  }

  async function deleteApplication(id) {
    if (!window.confirm("Are you sure you want to delete this application?")) {
      return;
    }

    try {
      await axios.delete(`http://localhost:5000/api/applications/${id}`);
      setApplications(prev => prev.filter(app => app.id !== id));
    } catch (error) {
      console.error("Could not delete application:", error);
      alert("Could not delete application.");
    }
  }
  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "mobile-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">I</div>
          <span>intern<span className="brand-light">track</span></span>
          <button className="mobile-close" onClick={() => setMobileMenu(false)}><X size={19}/></button>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav>
          <a className="nav-link active"><LayoutDashboard size={18}/> Overview</a>
          <a className="nav-link"><BriefcaseBusiness size={18}/> My Applications <span className="nav-count">{applications.length}</span></a>
          <a className="nav-link"><CalendarDays size={18}/> Calendar</a>
          <a className="nav-link"><ChartNoAxesCombined size={18}/> Analytics</a>
        </nav>
        <div className="sidebar-bottom">
          <div className="workspace-label">PREFERENCES</div>
          <a className="nav-link"><Settings size={18}/> Settings</a>
          <div className="upgrade-card">
            <div className="upgrade-mark">✦</div>
            <strong>Stay on top of your goals</strong>
            <p>Keep every opportunity organized in one place.</p>
          </div>
          <div className="profile">
            <div className="avatar">B</div>
            <div className="profile-info"><strong>My Workspace</strong><span>Personal account</span></div>
            <MoreHorizontal size={19}/>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="menu-button" onClick={() => setMobileMenu(true)}><Menu size={21}/></button>
          <div className="breadcrumb">Workspace <span>/</span> <strong>Overview</strong></div>
          <div className="topbar-actions">
            <button className="icon-button"><Bell size={19}/><i/></button>
            <div className="top-avatar">B</div>
          </div>
        </header>

        <section className="content">
          <div className="welcome-row">
            <div>
              <p className="eyebrow">YOUR CAREER DASHBOARD</p>
              <h1>Good evening! <span>✦</span></h1>
              <p className="subheading">Here's what's happening with your applications.</p>
            </div>
            <button className="primary-button" onClick={() => setShowModal(true)}><Plus size={18}/> Add application</button>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-top"><span>Total applications</span><div className="stat-icon purple"><BriefcaseBusiness size={19}/></div></div>
              <div className="stat-number">{counts.total}</div>
              <div className="stat-foot"><TrendingUp size={14}/> Your opportunities</div>
            </div>
            <div className="stat-card">
              <div className="stat-top"><span>Applications sent</span><div className="stat-icon blue"><Send size={19}/></div></div>
              <div className="stat-number">{counts.applied}</div>
              <div className="stat-foot">Waiting for a response</div>
            </div>
            <div className="stat-card">
              <div className="stat-top"><span>Interviews</span><div className="stat-icon orange"><CalendarDays size={19}/></div></div>
              <div className="stat-number">{counts.interviews}</div>
              <div className="stat-foot">Keep preparing!</div>
            </div>
            <div className="stat-card">
              <div className="stat-top"><span>Offers received</span><div className="stat-icon green"><CheckCircle2 size={19}/></div></div>
              <div className="stat-number">{counts.offers}</div>
              <div className="stat-foot">Your next big step</div>
            </div>
          </div>

          <div className="section-grid">
            <section className="panel applications-panel">
              <div className="panel-heading">
                <div><h2>Recent applications</h2><p>Keep track of every opportunity.</p></div>
                <button className="text-button" onClick={() => setFilter("All")}>View all <span>→</span></button>
              </div>
              <div className="table-tools">
                <div className="search-box"><Search size={17}/><input placeholder="Search company or role..." value={search} onChange={e => setSearch(e.target.value)}/></div>
                <select value={filter} onChange={e => setFilter(e.target.value)}>
                  <option value="All">All statuses</option>
                  {statuses.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>COMPANY & ROLE</th><th>DATE APPLIED</th><th>STATUS</th><th></th></tr></thead>
                  <tbody>
                    {filtered.map(app => (
                      <tr key={app.id}>
                        <td><div className="company-cell"><div className="company-logo">{app.company.charAt(0)}</div><div><strong>{app.company}</strong><span>{app.role}</span></div></div></td>
                        <td className="date-cell">{app.date}</td>
                        <td>
                          <select className={`status-select status-${app.status.toLowerCase()}`} value={app.status} onChange={e => updateStatus(app.id, e.target.value)}>
                            {statuses.map(s => <option key={s}>{s}</option>)}
                          </select>
                        </td>
                        <td>
  <div className="row-actions">
    <button type="button" className="edit-button" title="Edit application" onClick={() => openEdit(app)}><Pencil size={16}/></button>
    <button type="button" className="delete-button" title="Delete application" onClick={() => deleteApplication(app.id)}><Trash2 size={16}/></button>
  </div>
</td>
                      </tr>
                    ))}
                    {filtered.length === 0 && <tr><td colSpan="4" className="empty-state">No applications found. Try another search or add an application.</td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="table-footer">Showing {filtered.length} of {applications.length} applications</div>
            </section>

            <section className="panel pipeline-panel">
              <div className="panel-heading"><div><h2>Application pipeline</h2><p>Your progress at a glance.</p></div><MoreHorizontal size={20}/></div>
              <div className="pipeline-list">
                {statuses.map((status, index) => {
                  const count = applications.filter(a => a.status === status).length;
                  const width = applications.length ? count / applications.length * 100 : 0;
                  return <div className="pipeline-item" key={status}>
                    <div className="pipeline-label"><span><i className={`pipeline-dot dot-${index}`}/>{status}</span><strong>{count}</strong></div>
                    <div className="progress-track"><div className={`progress-fill fill-${index}`} style={{ width: `${width}%` }}/></div>
                  </div>;
                })}
              </div>
              <div className="pipeline-note"><Clock3 size={17}/><span>Small steps every day lead to big opportunities.</span></div>
            </section>
          </div>

          <div className="tip-banner"><div className="tip-icon">✦</div><div><strong>Make your next move count</strong><p>Follow up on applications and keep your interview preparation on track.</p></div><button onClick={() => setShowModal(true)}>Add an opportunity →</button></div>
          <footer>Made for your next opportunity. <span>InternTrack © 2026</span></footer>
        </section>
      </main>

      {showModal && <div className="modal-backdrop" onClick={() => setShowModal(false)}>
        <form className="application-modal" onSubmit={editId !== null ? updateApplication : addApplication} onClick={e => e.stopPropagation()}>
          <div className="modal-heading"><div><p className="eyebrow">{editId !== null ? "UPDATE OPPORTUNITY" : "NEW OPPORTUNITY"}</p><h2>{editId !== null ? "Edit application" : "Add application"}</h2></div><button type="button" className="modal-close" onClick={() => { setShowModal(false); setEditId(null); }}><X size={20}/></button></div>
          <label>Company name<input required placeholder="e.g. Google" value={form.company} onChange={e => setForm({ ...form, company: e.target.value })}/></label>
          <label>Job role<input required placeholder="e.g. Software Engineering Intern" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}/></label>
          <div className="form-row">
            <label>Date applied<input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })}/></label>
            <label>Category<select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}><option>Technology</option><option>Consulting</option><option>Finance</option><option>Research</option><option>Other</option></select></label>
          </div>
          <label>Application status<select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{statuses.map(s => <option key={s}>{s}</option>)}</select></label>
          <div className="modal-actions"><button type="button" className="cancel-button" onClick={() => { setShowModal(false); setEditId(null); }}>Cancel</button><button type="submit" className="primary-button">{editId !== null ? "Save changes" : <><Plus size={17}/> Save application</>}</button></div>
        </form>
      </div>}
    </div>
  );
}

export default App;



