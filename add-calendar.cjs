const fs = require("fs");

const appFile = "client/src/App.jsx";
const cssFile = "client/src/App.css";

let app = fs.readFileSync(appFile, "utf8");
let css = fs.readFileSync(cssFile, "utf8");

function replaceOnce(source, search, replacement, label) {
  const first = source.indexOf(search);
  if (first === -1 || source.indexOf(search, first + search.length) !== -1) {
    throw new Error("Could not safely locate a unique section: " + label);
  }
  return source.slice(0, first) + replacement + source.slice(first + search.length);
}

const calendarMarkup = String.raw`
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
                  <button type="button" onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1))} aria-label="Previous month">‹</button>
                  <button type="button" onClick={() => setCalendarMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>Today</button>
                  <button type="button" onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1))} aria-label="Next month">›</button>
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
                    <div className={\`calendar-day \${day.getMonth() !== calendarMonth.getMonth() ? "other-month" : ""} \${isToday ? "today" : ""}\`} key={dateKey}>
                      <span className="calendar-date">{day.getDate()}</span>
                      <div className="calendar-day-events">
                        {dayEvents.slice(0, 3).map(event => (
                          <button
                            type="button"
                            key={event.app.id + "-" + event.type}
                            className={\`calendar-event \${event.type === "interview" ? "interview-event" : "follow-event"}\`}
                            title={event.app.company + " — " + event.label}
                            onClick={() => openEdit(event.app)}
                          >
                            <span>{event.type === "interview" ? "●" : "◆"}</span>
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
                    <span className="upcoming-details"><strong>{event.app.company}</strong><small>{event.app.role} · {event.label}</small></span>
                    <span className="upcoming-date">{new Date(event.date + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                  </button>
                ))}
              {calendarEvents.filter(event => new Date(event.date + "T23:59:59") >= new Date(new Date().toDateString())).length === 0 && (
                <p className="calendar-empty">No upcoming events yet. Add an interview or follow-up date to an application.</p>
              )}
            </div>
          </div>`;

try {
  app = replaceOnce(
    app,
    'import { useEffect, useMemo, useState } from "react";',
    'import { useEffect, useMemo, useState } from "react";',
    "React imports"
  );

  app = replaceOnce(
    app,
    '  const [mobileMenu, setMobileMenu] = useState(false);',
    `  const [mobileMenu, setMobileMenu] = useState(false);
  const [activePage, setActivePage] = useState("Overview");
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));`,
    "page state"
  );

  app = replaceOnce(
    app,
    `  const upcomingFollowUps = applications
    .filter(a => a.follow_up_date && new Date(String(a.follow_up_date).slice(0, 10) + "T23:59:59") >= new Date())
    .sort((a, b) => new Date(a.follow_up_date) - new Date(b.follow_up_date));

  return (`,
    `  const upcomingFollowUps = applications
    .filter(a => a.follow_up_date && new Date(String(a.follow_up_date).slice(0, 10) + "T23:59:59") >= new Date())
    .sort((a, b) => new Date(a.follow_up_date) - new Date(b.follow_up_date));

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

  return (`,
    "calendar data"
  );

  app = replaceOnce(
    app,
    '          <a className="nav-link active"><LayoutDashboard size={18}/> Overview</a>',
    '          <button type="button" className={\`nav-link \${activePage === "Overview" ? "active" : ""}\`} onClick={() => { setActivePage("Overview"); setMobileMenu(false); }}><LayoutDashboard size={18}/> Overview</button>',
    "overview navigation"
  );

  app = replaceOnce(
    app,
    '          <a className="nav-link"><CalendarDays size={18}/> Calendar</a>',
    '          <button type="button" className={\`nav-link \${activePage === "Calendar" ? "active" : ""}\`} onClick={() => { setActivePage("Calendar"); setMobileMenu(false); }}><CalendarDays size={18}/> Calendar</button>',
    "calendar navigation"
  );

  app = replaceOnce(
    app,
    '<div className="breadcrumb">Workspace <span>/</span> <strong>Overview</strong></div>',
    '<div className="breadcrumb">Workspace <span>/</span> <strong>{activePage}</strong></div>',
    "breadcrumb"
  );

  app = replaceOnce(
    app,
    '        <section className="content">\n          <div className="welcome-row">',
    '        <section className="content">\n          {activePage === "Calendar" ? (\n' + calendarMarkup + '\n          ) : (\n          <>\n          <div className="welcome-row">',
    "calendar page insertion"
  );

  app = replaceOnce(
    app,
    '          <footer>Made for your next opportunity. <span>InternTrack © 2026</span></footer>\n        </section>',
    '          <footer>Made for your next opportunity. <span>InternTrack © 2026</span></footer>\n          </>\n          )}\n        </section>',
    "calendar page closing"
  );

  const cssAddition = String.raw`

/* Calendar page */
.sidebar nav .nav-link {
  width: 100%;
  border: 0;
  text-align: left;
  font: inherit;
  cursor: pointer;
}

.calendar-page { display: flex; flex-direction: column; gap: 22px; }
.calendar-heading { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.calendar-heading h1 { margin: 5px 0; }
.calendar-panel, .calendar-upcoming { background: #fff; border: 1px solid #eeedf3; border-radius: 16px; padding: 22px; }
.calendar-toolbar { display: flex; justify-content: space-between; align-items: center; gap: 16px; }
.calendar-toolbar h2, .calendar-upcoming h2 { margin: 0; font-size: 19px; }
.calendar-toolbar p { margin: 5px 0 0; color: #898797; font-size: 13px; }
.calendar-navigation { display: flex; gap: 8px; }
.calendar-navigation button { background: #fff; border: 1px solid #e8e6ef; border-radius: 8px; padding: 7px 13px; color: #514b66; cursor: pointer; font: inherit; }
.calendar-navigation button:hover { background: #f6f3ff; }
.calendar-legend { display: flex; gap: 18px; margin: 20px 0 12px; color: #777487; font-size: 12px; }
.calendar-legend span { display: flex; align-items: center; gap: 7px; }
.interview-dot, .follow-dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; flex: 0 0 auto; }
.interview-dot { background: #7558d8; }
.follow-dot { background: #e5a04f; }
.calendar-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); border-top: 1px solid #eeedf3; border-left: 1px solid #eeedf3; }
.calendar-weekday { text-align: center; padding: 11px 4px; color: #858294; font-size: 12px; font-weight: 600; border-right: 1px solid #eeedf3; border-bottom: 1px solid #eeedf3; }
.calendar-day { min-height: 112px; padding: 8px 6px; border-right: 1px solid #eeedf3; border-bottom: 1px solid #eeedf3; min-width: 0; }
.calendar-day.other-month { background: #faf9fc; }
.calendar-day.other-month .calendar-date { color: #b8b6c2; }
.calendar-day.today { background: #f8f5ff; }
.calendar-date { display: inline-flex; align-items: center; justify-content: center; width: 25px; height: 25px; font-size: 12px; color: #4d4960; }
.calendar-day.today .calendar-date { background: #7056d8; color: white; border-radius: 50%; }
.calendar-day-events { display: flex; flex-direction: column; gap: 4px; margin-top: 5px; }
.calendar-event { width: 100%; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; border: 0; border-radius: 5px; padding: 4px 5px; text-align: left; font-size: 10px; cursor: pointer; }
.interview-event { background: #eee9ff; color: #6045bd; }
.follow-event { background: #fff1df; color: #a56720; }
.calendar-more { color: #858294; font-size: 10px; padding-left: 4px; }
.calendar-upcoming h2 { margin-bottom: 12px; }
.calendar-upcoming-item { width: 100%; display: flex; align-items: center; gap: 12px; padding: 12px 4px; border: 0; border-top: 1px solid #f0eff4; background: transparent; text-align: left; cursor: pointer; }
.upcoming-details { display: flex; flex-direction: column; gap: 4px; flex: 1; min-width: 0; }
.upcoming-details strong { color: #373347; font-size: 13px; }
.upcoming-details small { color: #858294; font-size: 11px; }
.upcoming-date { color: #5e5871; font-size: 12px; }
.calendar-empty { color: #858294; font-size: 13px; padding: 8px 0; }
@media (max-width: 700px) {
  .calendar-panel, .calendar-upcoming { padding: 12px; }
  .calendar-day { min-height: 82px; padding: 5px 3px; }
  .calendar-event { font-size: 9px; padding: 3px; }
  .calendar-heading { align-items: flex-start; flex-direction: column; }
  .calendar-toolbar { align-items: flex-start; flex-direction: column; }
}
`;

  if (css.includes("/* Calendar page */")) {
    throw new Error("Calendar styles already exist; no files were changed.");
  }

  const fsCopy = require("fs");
  const stamp = new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 14);
  fsCopy.copyFileSync(appFile, appFile + "." + stamp + ".bak");
  fsCopy.copyFileSync(cssFile, cssFile + "." + stamp + ".bak");

  fs.writeFileSync(appFile, app, "utf8");
  fs.writeFileSync(cssFile, css + cssAddition, "utf8");

  console.log("Calendar page added. Backups created.");
} catch (error) {
  console.error("Patch stopped:", error.message);
  process.exit(1);
}
