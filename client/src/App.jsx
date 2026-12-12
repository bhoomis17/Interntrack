import { useEffect, useMemo, useState } from "react";
import axios from "axios";
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
import {
  LayoutDashboard, BriefcaseBusiness, CalendarDays, ChartNoAxesCombined,
  Settings, Search, Plus, Bell, ChevronDown, MoreHorizontal,
  Clock3, CheckCircle2, XCircle, Send, TrendingUp, Menu, X, Pencil, Trash2
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from "recharts";
import "./App.css";

const statuses = ["Applied", "Shortlisted", "Interview", "Offer", "Rejected"];

function App() {
  const [applications, setApplications] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [sortOrder, setSortOrder] = useState("newest");
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [readNotificationIds, setReadNotificationIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("interntrackReadNotifications") || "[]");
    } catch {
      return [];
    }
  });
  const [activePage, setActivePage] = useState("Overview");
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const defaultSettings = {
    name: "My Workspace",
    email: "",
    course: "Computer Science Student",
    weeklyGoal: 5,
    reminders: true
  };
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem("interntrackSettings");
      return saved ? { ...defaultSettings, ...JSON.parse(saved) } : { ...defaultSettings };
    } catch {
      return { ...defaultSettings };
    }
  });
  const [settingsSaved, setSettingsSaved] = useState(false);
  const emptyForm = {
    company: "", role: "", date: "", status: "Applied", type: "Technology", priority: "Medium",
    interviewDate: "", interviewRound: "", interviewNotes: "",
    followUpDate: "", followUpNotes: ""
  };
  const [form, setForm] = useState({ ...emptyForm });

  useEffect(() => {
    axios.get(`${API_URL}/api/applications`)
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

  const filtered = useMemo(() => {
    return applications
      .filter(app => {
        const matchesSearch = `${app.company} ${app.role}`.toLowerCase().includes(search.toLowerCase());
        return matchesSearch && (filter === "All" || app.status === filter);
      })
      .sort((a, b) => {
        if (sortOrder === "company-az") return (a.company || "").localeCompare(b.company || "");
        if (sortOrder === "company-za") return (b.company || "").localeCompare(a.company || "");
        const dateA = new Date(a.applied_date || 0).getTime();
        const dateB = new Date(b.applied_date || 0).getTime();
        return sortOrder === "oldest" ? dateA - dateB : dateB - dateA;
      });
  }, [applications, search, filter, sortOrder]);

  const counts = {
    total: applications.length,
    applied: applications.filter(a => a.status === "Applied").length,
    interviews: applications.filter(a => a.status === "Interview").length,
    offers: applications.filter(a => a.status === "Offer").length
  };

  const analytics = useMemo(() => {
    const statusData = statuses.map((status) => ({
      name: status,
      value: applications.filter(app => app.status === status).length
    }));

    const total = applications.length;
    const responded = applications.filter(app =>
      ["Shortlisted", "Interview", "Offer", "Rejected"].includes(app.status)
    ).length;
    const interviewsAndOffers = applications.filter(app =>
      ["Interview", "Offer"].includes(app.status)
    ).length;
    const offers = applications.filter(app => app.status === "Offer").length;

    const now = new Date();
    const monthlyData = [];

    for (let i = 5; i >= 0; i--) {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const year = monthDate.getFullYear();
      const month = monthDate.getMonth();

      const count = applications.filter(app => {
        if (!app.applied_date) return false;

        const date = new Date(`${String(app.applied_date).slice(0, 10)}T00:00:00`);

        return !Number.isNaN(date.getTime()) &&
          date.getFullYear() === year &&
          date.getMonth() === month;
      }).length;

      monthlyData.push({
        month: monthDate.toLocaleDateString("en-US", { month: "short" }),
        applications: count
      });
    }

    return {
      statusData,
      monthlyData,
      responseRate: total ? Math.round((responded / total) * 100) : 0,
      interviewRate: total ? Math.round((interviewsAndOffers / total) * 100) : 0,
      offerRate: total ? Math.round((offers / total) * 100) : 0
    };
  }, [applications]);
  async function addApplication(e) {
    e.preventDefault();

    try {
      const response = await axios.post(`${API_URL}/api/applications`, {
        company: form.company,
        role: form.role,
        status: form.status,
        applied_date: form.date || null,
        category: form.type,
        priority: form.priority,
        interview_date: form.interviewDate || null,
        interview_round: form.interviewRound || null,
        interview_notes: form.interviewNotes || null,
        follow_up_date: form.followUpDate || null,
        follow_up_notes: form.followUpNotes || null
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

      setForm({ ...emptyForm });
      setShowModal(false);
    } catch (error) {
      console.error("Could not save application:", error);
      alert("Could not save application. Please check your backend.");
    }
  }

  async function updateStatus(id, status) {
    try {
      const response = await axios.patch(
        `${API_URL}/api/applications/${id}`,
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
      type: app.category || app.type || "Other",
      priority: app.priority || "Medium",
      interviewDate: app.interview_date ? String(app.interview_date).slice(0, 16) : "",
      interviewRound: app.interview_round || "",
      interviewNotes: app.interview_notes || "",
      followUpDate: app.follow_up_date ? String(app.follow_up_date).slice(0, 10) : "",
      followUpNotes: app.follow_up_notes || ""
    });
    setShowModal(true);
  }

  async function updateApplication(e) {
    e.preventDefault();

    try {
      const response = await axios.patch(
        `${API_URL}/api/applications/${editId}`,
        {
          company: form.company,
          role: form.role,
          status: form.status,
          applied_date: form.date || null,
          category: form.type,
        priority: form.priority,
          interview_date: form.interviewDate || null,
          interview_round: form.interviewRound || null,
          interview_notes: form.interviewNotes || null,
          follow_up_date: form.followUpDate || null,
          follow_up_notes: form.followUpNotes || null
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
      setForm({ ...emptyForm });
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
      await axios.delete(`${API_URL}/api/applications/${id}`);
      setApplications(prev => prev.filter(app => app.id !== id));
    } catch (error) {
      console.error("Could not delete application:", error);
      alert("Could not delete application.");
    }
  }
  const upcomingInterviews = applications
    .filter(a => a.interview_date && !Number.isNaN(new Date(a.interview_date).getTime()) && new Date(a.interview_date) >= new Date())
    .sort((a, b) => new Date(a.interview_date) - new Date(b.interview_date));

  const upcomingFollowUps = applications
    .filter(a => a.follow_up_date && new Date(String(a.follow_up_date).slice(0, 10) + "T23:59:59") >= new Date())
    .sort((a, b) => new Date(a.follow_up_date) - new Date(b.follow_up_date));

  const notifications = applications.flatMap(app => {
    const items = [];
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (app.interview_date) {
      const interviewDate = new Date(app.interview_date);
      const daysUntil = (interviewDate - now) / 86400000;

      if (!Number.isNaN(interviewDate.getTime()) && daysUntil >= 0 && daysUntil <= 7) {
        items.push({
          id: `interview-${app.id}-${String(app.interview_date)}`,
          app,
          title: "Upcoming interview",
          message: `${app.company} - ${app.role}`,
          dateLabel: interviewDate.toLocaleString([], { dateStyle: "medium", timeStyle: "short" }),
          sortDate: interviewDate
        });
      }
    }

    if (app.follow_up_date) {
      const dateString = String(app.follow_up_date).slice(0, 10);
      const followDate = new Date(dateString + "T00:00:00");
      const daysUntil = Math.round((followDate - today) / 86400000);

      if (!Number.isNaN(followDate.getTime()) && daysUntil < 0) {
        items.push({
          id: `overdue-${app.id}-${dateString}`,
          app,
          title: "Overdue follow-up",
          message: `${app.company} - ${app.role}`,
          dateLabel: followDate.toLocaleDateString([], { dateStyle: "medium" }),
          sortDate: followDate
        });
      } else if (!Number.isNaN(followDate.getTime()) && daysUntil <= 3) {
        items.push({
          id: `followup-${app.id}-${dateString}`,
          app,
          title: "Follow-up reminder",
          message: `${app.company} - ${app.role}`,
          dateLabel: followDate.toLocaleDateString([], { dateStyle: "medium" }),
          sortDate: followDate
        });
      }
    }

    return items;
  }).sort((a, b) => a.sortDate - b.sortDate);

  const unreadNotificationCount = notifications.filter(
    item => !readNotificationIds.includes(item.id)
  ).length;

  const calendarDays = Array.from({ length: 42 }, (_, index) => {
    const firstDay = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
    return new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1 - firstDay.getDay() + index);
  });

  const calendarEvents = applications.flatMap(app => {
    const events = [];
    if (app.interview_date) {
      const date = String(app.interview_date).slice(0, 10);
      if (!Number.isNaN(new Date(date + "T00:00:00").getTime())) {
        events.push({ app, date, type: "interview", label: app.interview_round || "Interview" });
      }
    }
    if (app.follow_up_date) {
      const date = String(app.follow_up_date).slice(0, 10);
      if (!Number.isNaN(new Date(date + "T00:00:00").getTime())) {
        events.push({ app, date, type: "follow", label: "Follow-up" });
      }
    }
    return events;
  });

  const analyticsContent = (
          <section className="analytics-section">
            <div className="analytics-heading">
              <div>
                <p className="eyebrow">PERFORMANCE OVERVIEW</p>
                <h2>Your application analytics</h2>
                <p>Understand how your internship search is progressing.</p>
              </div>
            </div>

            <div className="analytics-metrics">
              <div className="metric-card">
                <span>Response rate</span>
                <strong>{analytics.responseRate}%</strong>
                <p>Applications with a response</p>
              </div>
              <div className="metric-card">
                <span>Interview rate</span>
                <strong>{analytics.interviewRate}%</strong>
                <p>Applications reaching interview or offer</p>
              </div>
              <div className="metric-card">
                <span>Offer rate</span>
                <strong>{analytics.offerRate}%</strong>
                <p>Applications resulting in offers</p>
              </div>
            </div>

            <div className="analytics-grid">
              <section className="panel chart-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Applications by status</h2>
                    <p>Distribution of your opportunities.</p>
                  </div>
                </div>

                <div className="status-overview">
                  <div className="status-pie-wrap">
                    <ResponsiveContainer width="100%" height={250}>
                      <PieChart>
                        <Pie
                          data={analytics.statusData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={58}
                          outerRadius={91}
                          paddingAngle={3}
                          stroke="none"
                        >
                          {analytics.statusData.map((item, index) => (
                            <Cell
                              key={item.name}
                              fill={["#829477", "#b99b70", "#d8c3a5", "#a56f55", "#c28f83"][index]}
                            />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="status-list">
                    {analytics.statusData.map(item => (
                      <div className={`status-row status-row-${item.name.toLowerCase()}`} key={item.name}>
                        <span className="status-marker"/>
                        <span>{item.name}</span>
                        <strong>{item.value}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section className="panel chart-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Monthly applications</h2>
                    <p>Applications submitted in the last six months.</p>
                  </div>
                </div>

                <ResponsiveContainer width="100%" height={290}>
                  <BarChart data={analytics.monthlyData} margin={{ top: 20, right: 8, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eeedf3" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="applications" name="Applications" fill="#b98265" radius={[6, 6, 0, 0]} maxBarSize={42} />
                  </BarChart>
                </ResponsiveContainer>
              </section>
            </div>
          </section>
  );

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
        <button type="button" className={`nav-link ${activePage === "Kanban" ? "active" : ""}`} onClick={() => { setActivePage("Kanban"); setMobileMenu(false); }}><BriefcaseBusiness size={18}/> Kanban Board</button>
          <button type="button" className={`nav-link ${activePage === "Overview" ? "active" : ""}`} onClick={() => { setActivePage("Overview"); setMobileMenu(false); }}><LayoutDashboard size={18}/> Overview</button>
          <button type="button" className={`nav-link ${activePage === "My Applications" ? "active" : ""}`} onClick={() => { setActivePage("My Applications"); setMobileMenu(false); }}><BriefcaseBusiness size={18}/> My Applications <span className="nav-count">{applications.length}</span></button>
          <button type="button" className={`nav-link ${activePage === "Calendar" ? "active" : ""}`} onClick={() => { setActivePage("Calendar"); setMobileMenu(false); }}><CalendarDays size={18}/> Calendar</button>
          <button type="button" className={`nav-link ${activePage === "Analytics" ? "active" : ""}`} onClick={() => { setActivePage("Analytics"); setMobileMenu(false); }}><ChartNoAxesCombined size={18}/> Analytics</button>
        </nav>
        <div className="sidebar-bottom">
          <div className="workspace-label">PREFERENCES</div>
          <button type="button" className={`nav-link ${activePage === "Settings" ? "active" : ""}`} onClick={() => { setActivePage("Settings"); setMobileMenu(false); }}><Settings size={18}/> Settings</button>
          <div className="upgrade-card">
            <div className="upgrade-mark">?</div>
            <strong>Stay on top of your goals</strong>
            <p>Keep every opportunity organized in one place.</p>
          </div>
          <div className="profile">
            <div className="avatar">B</div>
            <div className="profile-info"><strong>{settings.name || "My Workspace"}</strong><span>{settings.course || "Personal account"}</span></div>
            <MoreHorizontal size={19}/>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="menu-button" onClick={() => setMobileMenu(true)}><Menu size={21}/></button>
          <div className="breadcrumb">Workspace <span>/</span> <strong>{activePage}</strong></div>
          <div className="topbar-actions">
            <div className="notification-wrap">
              <button
                type="button"
                className="icon-button notification-bell"
                aria-label="Notifications"
                aria-expanded={showNotifications}
                onClick={() => setShowNotifications(prev => !prev)}
              >
                <Bell size={19}/>
                {unreadNotificationCount > 0 && (
                  <span className="notification-count">
                    {unreadNotificationCount > 9 ? "9+" : unreadNotificationCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="notification-dropdown">
                  <div className="notification-heading">
                    <div>
                      <strong>Notifications</strong>
                      <span>{unreadNotificationCount} unread</span>
                    </div>
                    {unreadNotificationCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...new Set([
                            ...readNotificationIds,
                            ...notifications.map(item => item.id)
                          ])];
                          localStorage.setItem("interntrackReadNotifications", JSON.stringify(next));
                          setReadNotificationIds(next);
                        }}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="notification-list">
                    {notifications.length === 0 ? (
                      <div className="notification-empty">
                        <Bell size={23}/>
                        <strong>You're all caught up!</strong>
                        <span>No upcoming reminders right now.</span>
                      </div>
                    ) : (
                      notifications.map(item => (
                        <button
                          type="button"
                          key={item.id}
                          className={`notification-item ${readNotificationIds.includes(item.id) ? "read" : "unread"}`}
                          onClick={() => {
                            setShowNotifications(false);
                            openEdit(item.app);
                          }}
                        >
                          <span className={`notification-dot ${item.title === "Overdue follow-up" ? "overdue" : ""}`}/>
                          <span className="notification-copy">
                            <strong>{item.title}</strong>
                            <span>{item.message}</span>
                            <small>{item.dateLabel}</small>
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            <div className="top-avatar">B</div>
          </div>
        </header>

        <section className="content">
          {activePage === "Calendar" ? (

          <div className="calendar-page">
            <div className="calendar-heading">
              <div>
                <p className="eyebrow">YOUR SCHEDULE</p>
                <h1>Calendar</h1>
                <p className="subheading">Keep interviews and follow-ups in view.</p>
              </div>
              <button className="primary-button" onClick={() => { setEditId(null); setForm({ ...emptyForm }); setShowModal(true); }}>
                <Plus size={18}/> Add application
              </button>
            </div>

            <div className="calendar-panel">
              <div className="calendar-toolbar">
                <div>
                  <h2>{calendarMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h2>
                  <p>{calendarEvents.length} scheduled {calendarEvents.length === 1 ? "event" : "events"}</p>
                </div>
                <div className="calendar-navigation">
                  <button type="button" onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1))} aria-label="Previous month">ï¿½</button>
                  <button type="button" onClick={() => setCalendarMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>Today</button>
                  <button type="button" onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1))} aria-label="Next month">ï¿½</button>
                </div>
              </div>

              <div className="calendar-legend">
                <span><i className="interview-dot"/> Interview</span>
                <span><i className="follow-dot"/> Follow-up</span>
              </div>

              <div className="calendar-grid">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
                  <div className="calendar-weekday" key={day}>{day}</div>
                ))}
                {calendarDays.map((day, index) => {
                  const dateKey = [
                    day.getFullYear(),
                    String(day.getMonth() + 1).padStart(2, "0"),
                    String(day.getDate()).padStart(2, "0")
                  ].join("-");
                  const dayEvents = calendarEvents.filter(event => event.date === dateKey);
                  const isToday = dateKey === new Date().toLocaleDateString("en-CA");
                  return (
                    <div className={`calendar-day ${day.getMonth() !== calendarMonth.getMonth() ? "other-month" : ""} ${isToday ? "today" : ""}`} key={dateKey}>
                      <span className="calendar-date">{day.getDate()}</span>
                      <div className="calendar-day-events">
                        {dayEvents.slice(0, 3).map(event => (
                          <button
                            type="button"
                            key={event.app.id + "-" + event.type}
                            className={`calendar-event ${event.type === "interview" ? "interview-event" : "follow-event"}`}
                            title={event.app.company + " ï¿½ " + event.label}
                            onClick={() => openEdit(event.app)}
                          >
                            <span>{event.type === "interview" ? "?" : "?"}</span>
                            {event.app.company}
                          </button>
                        ))}
                        {dayEvents.length > 3 && <small className="calendar-more">+{dayEvents.length - 3} more</small>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="calendar-upcoming">
              <h2>Upcoming events</h2>
              {calendarEvents
                .filter(event => new Date(event.date + "T23:59:59") >= new Date(new Date().toDateString()))
                .sort((a, b) => a.date.localeCompare(b.date))
                .slice(0, 6)
                .map(event => (
                  <button type="button" className="calendar-upcoming-item" key={event.app.id + "-" + event.type} onClick={() => openEdit(event.app)}>
                    <span className={event.type === "interview" ? "upcoming-icon interview-dot" : "upcoming-icon follow-dot"} />
                    <span className="upcoming-details"><strong>{event.app.company}</strong><small>{event.app.role} ï¿½ {event.label}</small></span>
                    <span className="upcoming-date">{new Date(event.date + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                  </button>
                ))}
              {calendarEvents.filter(event => new Date(event.date + "T23:59:59") >= new Date(new Date().toDateString())).length === 0 && (
                <p className="calendar-empty">No upcoming events yet. Add an interview or follow-up date to an application.</p>
              )}
            </div>
          </div>
          ) : activePage === "Kanban" ? (
          <div className="kanban-page">
            <div className="welcome-row">
              <div>
                <p className="eyebrow">APPLICATION WORKFLOW</p>
                <h1>Kanban Board</h1>
                <p className="subheading">Move your applications through every stage of your internship journey.</p>
              </div>
              <button className="primary-button" onClick={() => { setEditId(null); setForm({ ...emptyForm }); setShowModal(true); }}>
                <Plus size={18}/> Add application
              </button>
            </div>

            <div className="kanban-board">
              {["Applied", "Shortlisted", "Interview", "Offer", "Rejected"].map((status, index) => (
                <div
                  className="kanban-column"
                  key={status}
                  onDragOver={event => event.preventDefault()}
                  onDrop={async event => {
                    event.preventDefault();
                    const appId = event.dataTransfer.getData("applicationId");
                    const draggedApp = applications.find(app => String(app.id) === appId);

                    if (!draggedApp || draggedApp.status === status) return;

                    try {
                      await axios.patch(
                        `${API_URL}/api/applications/${appId}`,
                        { status }
                      );

                      setApplications(current =>
                        current.map(app =>
                          String(app.id) === appId ? { ...app, status } : app
                        )
                      );
                    } catch (error) {
                      console.error("Could not update application status:", error);
                      alert("Could not move this application. Please try again.");
                    }
                  }}
                >
                  <div className="kanban-column-heading">
                    <div>
                      <span className={`kanban-dot kanban-dot-${index}`}></span>
                      <strong>{status}</strong>
                    </div>
                    <span className="kanban-count">
                      {applications.filter(app => app.status === status).length}
                    </span>
                  </div>

                  <div className="kanban-cards">
                    {applications.filter(app => app.status === status).map(app => (
                      <div
                        className="kanban-card"
                        key={app.id}
                        draggable
                        onDragStart={event => {
                          event.dataTransfer.setData("applicationId", String(app.id));
                          event.dataTransfer.effectAllowed = "move";
                        }}
                        onClick={() => openEdit(app)}
                        title="Drag to change status or click to edit"
                      >
                        <div className="kanban-card-top">
                          <div className="kanban-company">
                            <div className="company-avatar">
                              {(app.company || "?").trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase()}
                            </div>
                            <strong>{app.company}</strong>
                          </div>
                          <span className={`kanban-card-status kanban-status-${index}`}>{status}</span>
                        </div>

                        <p>{app.role}</p>

                        <div className="kanban-card-badges">
                          <span className={`priority-badge priority-${(app.priority || "Medium").toLowerCase()}`}>
                            <span></span>
                            {app.priority || "Medium"} priority
                          </span>
                        </div>

                        {app.interview_date && (
                          <div className="kanban-interview">
                            <span>📅</span>
                            <div>
                              <strong>Interview</strong>
                              <small>
                                {new Date(app.interview_date).toLocaleDateString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric"
                                })}
                                {app.interview_round ? ` · ${app.interview_round}` : ""}
                              </small>
                            </div>
                          </div>
                        )}

                        <div className="kanban-card-footer">
                          <span>{app.type || "Application"}</span>
                          <span>{app.applied_date ? new Date(`${String(app.applied_date).slice(0, 10)}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : ""}</span>
                        </div>
                      </div>
                    ))}

                    {applications.filter(app => app.status === status).length === 0 && (
                      <div className="kanban-empty">Drop an application here</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <p className="kanban-hint">Drag an application card into another column to update its status. Click a card to edit its details.</p>
          </div>
        ) : activePage === "My Applications" ? (
            <div className="applications-page">
              <div className="welcome-row">
                <div>
                  <p className="eyebrow">YOUR OPPORTUNITIES</p>
                  <h1>My Applications</h1>
                  <p className="subheading">Manage and track all your internship applications.</p>
                </div>
                <button className="primary-button" onClick={() => setShowModal(true)}><Plus size={18}/> Add application</button>
              </div>
              <section className="panel applications-panel">
                <div className="panel-heading">
                  <div><h2>All applications</h2><p>{applications.length} opportunities tracked</p></div>
                </div>
                <div className="table-tools">
                  <div className="search-box"><Search size={17}/><input placeholder="Search company or role..." value={search} onChange={e => setSearch(e.target.value)}/></div>
                  <select value={filter} onChange={e => setFilter(e.target.value)}>
                    <option value="All">All statuses</option>
                    {statuses.map(s => <option key={s}>{s}</option>)}
                  </select>
                  <select value={sortOrder} onChange={e => setSortOrder(e.target.value)} aria-label="Sort applications">
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="company-az">Company A-Z</option>
                    <option value="company-za">Company Z-A</option>
                  </select>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>COMPANY & ROLE</th><th>DATE APPLIED</th><th>STATUS</th><th>ACTIONS</th></tr></thead>
                    <tbody>
                      {filtered.map(app => (
                        <tr key={app.id}>
                          <td><div className="company-cell"><div className="company-logo">{app.company.charAt(0)}</div><div><strong>{app.company}</strong><span>{app.role}</span></div></div></td>
                          <td className="date-cell">{app.date}</td>
                          <td><select className={`status-select status-${app.status.toLowerCase()}`} value={app.status} onChange={e => updateStatus(app.id, e.target.value)}>{statuses.map(s => <option key={s}>{s}</option>)}</select></td>
                          <td><div className="row-actions"><button type="button" className="edit-button" title="Edit application" onClick={() => openEdit(app)}><Pencil size={16}/></button><button type="button" className="delete-button" title="Delete application" onClick={() => deleteApplication(app.id)}><Trash2 size={16}/></button></div></td>
                        </tr>
                      ))}
                      {filtered.length === 0 && <tr><td colSpan="4" className="empty-state">No applications found. Try another search or add an application.</td></tr>}
                    </tbody>
                  </table>
                </div>
                <div className="table-footer">Showing {filtered.length} of {applications.length} applications</div>
              </section>
              <footer>Made for your next opportunity. <span>InternTrack ï¿½ 2026</span></footer>
            </div>
          ) : activePage === "Settings" ? (
          <div className="settings-page">
            <div className="welcome-row">
              <div>
                <p className="eyebrow">PREFERENCES</p>
                <h1>Settings</h1>
                <p className="subheading">Manage your workspace and application tracking preferences.</p>
              </div>
            </div>

            <section className="panel settings-panel">
              <div className="settings-section-heading">
                <div>
                  <h2>Profile details</h2>
                  <p>Customize the information displayed in your workspace.</p>
                </div>
              </div>

              <div className="settings-form-grid">
                <label>
                  Workspace name
                  <input
                    type="text"
                    value={settings.name}
                    onChange={e => { setSettings({ ...settings, name: e.target.value }); setSettingsSaved(false); }}
                    placeholder="Your name or workspace"
                  />
                </label>
                <label>
                  Email address
                  <input
                    type="email"
                    value={settings.email}
                    onChange={e => { setSettings({ ...settings, email: e.target.value }); setSettingsSaved(false); }}
                    placeholder="you@example.com"
                  />
                </label>
                <label className="settings-full-width">
                  Course / Role
                  <input
                    type="text"
                    value={settings.course}
                    onChange={e => { setSettings({ ...settings, course: e.target.value }); setSettingsSaved(false); }}
                    placeholder="e.g. Computer Science Student"
                  />
                </label>
              </div>
            </section>

            <section className="panel settings-panel">
              <div className="settings-section-heading">
                <div>
                  <h2>Application preferences</h2>
                  <p>Set goals and reminders for your internship search.</p>
                </div>
              </div>

              <label className="settings-goal">
                <span>
                  <strong>Weekly application goal</strong>
                  <small>How many applications would you like to submit each week?</small>
                </span>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={settings.weeklyGoal}
                  onChange={e => { setSettings({ ...settings, weeklyGoal: Math.max(1, Math.min(100, Number(e.target.value) || 1)) }); setSettingsSaved(false); }}
                />
              </label>

              <div className="settings-toggle-row">
                <span>
                  <strong>Follow-up reminders</strong>
                  <small>Keep follow-up reminders enabled in your tracker.</small>
                </span>
                <input
                  type="checkbox"
                  checked={settings.reminders}
                  onChange={e => { setSettings({ ...settings, reminders: e.target.checked }); setSettingsSaved(false); }}
                />
              </div>
            </section>

            <div className="settings-actions">
              <button type="button" className="cancel-button" onClick={() => {
                setSettings({ ...defaultSettings });
                setSettingsSaved(false);
                localStorage.removeItem("interntrackSettings");
              }}>Reset to default</button>
              <button type="button" className="primary-button" onClick={() => {
                try {
                  localStorage.setItem("interntrackSettings", JSON.stringify(settings));
                  setSettingsSaved(true);
                } catch {
                  alert("Could not save settings in this browser.");
                }
              }}>Save settings</button>
            </div>
            {settingsSaved && <p className="settings-saved">Settings saved successfully!</p>}
          </div>
        ) : activePage === "Analytics" ? (
          <div className="analytics-page">
            {analyticsContent}
          </div>

          ) : (
          <>
          <div className="welcome-row">
            <div>
              <p className="eyebrow">YOUR CAREER DASHBOARD</p>
              <h1>Your internship journey</h1>
              <p className="subheading">A little progress today brings you closer to your next opportunity.</p>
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
                <button className="text-button" onClick={() => { setActivePage("My Applications"); setSearch(""); setFilter("All"); }}>View all <span>?</span></button>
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

          {activePage === "Overview" && analyticsContent}
          <section className="tracker-section">
            <div className="tracker-heading">
              <div>
                <h2>Interview & Follow-up Tracker</h2>
                <p>Stay prepared and never miss an important follow-up.</p>
              </div>
            </div>
            <div className="tracker-grid">
              <section className="panel tracker-panel">
                <div className="tracker-panel-heading">
                  <span className="tracker-icon interview-icon">?</span>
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
                  <span className="tracker-icon follow-icon">?</span>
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

          <div className="tip-banner"><div className="tip-icon">?</div><div><strong>Make your next move count</strong><p>Follow up on applications and keep your interview preparation on track.</p></div><button onClick={() => setShowModal(true)}>Add an opportunity ?</button></div>
          <footer>Made for your next opportunity. <span>InternTrack ï¿½ 2026</span></footer>
          </>
          )}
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
        <label>Application priority
          <select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </label>
          <div className="tracker-form-divider">INTERVIEW & FOLLOW-UP DETAILS</div>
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
          <div className="modal-actions"><button type="button" className="cancel-button" onClick={() => { setShowModal(false); setEditId(null); }}>Cancel</button><button type="submit" className="primary-button">{editId !== null ? "Save changes" : <><Plus size={17}/> Save application</>}</button></div>
        </form>
      </div>}
    </div>
  );
}

export default App;









