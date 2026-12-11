const fs = require("fs");
const file = "client/src/App.jsx";
let app = fs.readFileSync(file, "utf8");

function replaceOnce(source, target, replacement, label) {
  const count = source.split(target).length - 1;
  if (count !== 1) {
    throw new Error(label + ": expected 1 match, found " + count);
  }
  return source.replace(target, replacement);
}

try {
  const pageMarkup = [
'          ) : activePage === "My Applications" ? (',
'            <div className="applications-page">',
'              <div className="welcome-row">',
'                <div>',
'                  <p className="eyebrow">YOUR OPPORTUNITIES</p>',
'                  <h1>My Applications</h1>',
'                  <p className="subheading">Manage and track all your internship applications.</p>',
'                </div>',
'                <button className="primary-button" onClick={() => setShowModal(true)}><Plus size={18}/> Add application</button>',
'              </div>',
'              <section className="panel applications-panel">',
'                <div className="panel-heading">',
'                  <div><h2>All applications</h2><p>{applications.length} opportunities tracked</p></div>',
'                </div>',
'                <div className="table-tools">',
'                  <div className="search-box"><Search size={17}/><input placeholder="Search company or role..." value={search} onChange={e => setSearch(e.target.value)}/></div>',
'                  <select value={filter} onChange={e => setFilter(e.target.value)}>',
'                    <option value="All">All statuses</option>',
'                    {statuses.map(s => <option key={s}>{s}</option>)}',
'                  </select>',
'                </div>',
'                <div className="table-wrap">',
'                  <table>',
'                    <thead><tr><th>COMPANY & ROLE</th><th>DATE APPLIED</th><th>STATUS</th><th>ACTIONS</th></tr></thead>',
'                    <tbody>',
'                      {filtered.map(app => (',
'                        <tr key={app.id}>',
'                          <td><div className="company-cell"><div className="company-logo">{app.company.charAt(0)}</div><div><strong>{app.company}</strong><span>{app.role}</span></div></div></td>',
'                          <td className="date-cell">{app.date}</td>',
'                          <td><select className={`status-select status-${app.status.toLowerCase()}`} value={app.status} onChange={e => updateStatus(app.id, e.target.value)}>{statuses.map(s => <option key={s}>{s}</option>)}</select></td>',
'                          <td><div className="row-actions"><button type="button" className="edit-button" title="Edit application" onClick={() => openEdit(app)}><Pencil size={16}/></button><button type="button" className="delete-button" title="Delete application" onClick={() => deleteApplication(app.id)}><Trash2 size={16}/></button></div></td>',
'                        </tr>',
'                      ))}',
'                      {filtered.length === 0 && <tr><td colSpan="4" className="empty-state">No applications found. Try another search or add an application.</td></tr>}',
'                    </tbody>',
'                  </table>',
'                </div>',
'                <div className="table-footer">Showing {filtered.length} of {applications.length} applications</div>',
'              </section>',
'              <footer>Made for your next opportunity. <span>InternTrack © 2026</span></footer>',
'            </div>',
'          ) : ('
  ].join("\n");

  app = replaceOnce(
    app,
    '          <a className="nav-link"><BriefcaseBusiness size={18}/> My Applications <span className="nav-count">{applications.length}</span></a>',
    '          <button type="button" className={`nav-link ${activePage === "My Applications" ? "active" : ""}`} onClick={() => { setActivePage("My Applications"); setMobileMenu(false); }}><BriefcaseBusiness size={18}/> My Applications <span className="nav-count">{applications.length}</span></button>',
    "My Applications navigation"
  );

  app = replaceOnce(
    app,
    '          ) : (\n          <>\n          <div className="welcome-row">',
    pageMarkup + '\n          <>\n          <div className="welcome-row">',
    "My Applications page"
  );

  app = replaceOnce(
    app,
    '<button className="text-button" onClick={() => setFilter("All")}>View all <span>→</span></button>',
    '<button className="text-button" onClick={() => { setActivePage("My Applications"); setSearch(""); setFilter("All"); }}>View all <span>→</span></button>',
    "Overview View all button"
  );

  fs.copyFileSync(file, file + ".applications-page.bak");
  fs.writeFileSync(file, app, "utf8");
  console.log("My Applications page added successfully. Backup created.");
} catch (error) {
  console.error("Patch stopped:", error.message);
  process.exit(1);
}
