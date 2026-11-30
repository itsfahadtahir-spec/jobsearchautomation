"use strict";

const byId = (id) => document.getElementById(id);
const routes = { linkedin: "LinkedIn Easy Apply", external: "External application", check: "Route not checked" };
const queues = { all: "All routes", linkedin: "Apply on LinkedIn", external: "External applications", check: "Route not checked" };
const contactGroups = { active: "Active contacts", "Hiring manager": "Hiring managers", Recruiter: "Recruiters", "CFO / mentor": "CFOs / mentors", inactive: "Not pursuing" };
const fitLabels = { strong: "Strong", ok: "Good", stretch: "Stretch" };
const stateLabels = { no_reply: "No reply", not_pursuing: "Not pursuing", submitted: "Submitted", applied: "Submitted" };
const dubaiTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dubai", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false,
});

const viewState = { roles: { query: "", category: "all", status: "all", fit: "all" }, people: { query: "", category: "active" } };
let view = "roles";
let payload = null;
let refreshing = false;

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function statusName(status) {
  if (!status) return "Not logged";
  if (Object.hasOwn(stateLabels, status)) return stateLabels[status];
  const plain = status.replaceAll("_", " ");
  return plain.charAt(0).toUpperCase() + plain.slice(1);
}

function recordedStatus(role) {
  return role.status || (role.submitted_at ? "submitted" : "");
}

function isSubmitted(role) {
  return Boolean(role.submitted_at) || ["submitted", "applied"].includes(role.status);
}

function action(text, url, name) {
  const link = el("a", text, "action");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.setAttribute("aria-label", text + " — " + name + " (opens in a new tab)");
  const arrow = el("span", "↗");
  arrow.setAttribute("aria-hidden", "true");
  link.append(arrow);
  return link;
}

function cell(content, label) {
  const node = el("td");
  if (label) node.dataset.label = label;
  node.append(content);
  return node;
}

function roleRow(role) {
  const row = el("tr");
  const who = cell(el("span", role.title, "name"));
  who.append(el("span", [role.company, role.location].filter(Boolean).join(" · "), "detail"));
  const route = cell(el("span", routes[role.route], "tag " + role.route), "Application route");
  route.append(el("span", role.source, "detail"));
  const status = recordedStatus(role);
  const progress = cell(el("span", statusName(status), "tag " + (isSubmitted(role) ? "submitted" : "")), "Status");
  if (role.submitted_at) progress.append(el("span", role.submitted_at, "detail"));
  const posted = cell(el("span", role.posted || "Not shown", "posted"), "Posted");
  const fit = cell(el("span", fitLabels[role.fit] || "Not rated", "tag " + (fitLabels[role.fit] ? role.fit : "")), "Fit");
  const label = isSubmitted(role) ? "View posting" : role.action_label;
  row.append(who, route, progress, posted, fit, cell(action(label, isSubmitted(role) ? role.listing_url : role.url, role.title)));
  return row;
}

function contactRow(person) {
  const row = el("tr");
  const who = cell(el("span", person.name, "name"));
  who.append(el("span", [person.title, person.company].filter(Boolean).join(" · "), "detail"));
  const type = cell(el("span", person.type, "tag"), "Contact type");
  if (person.inactive) type.append(el("span", "Not pursuing", "detail"));
  const roles = el("ul", "", "role-list");
  for (const role of person.roles) {
    const item = el("li", role.title);
    item.append(el("span", statusName(role.status), "detail"));
    roles.append(item);
  }
  if (!person.roles.length) roles.append(el("li", statusName(person.status), "detail"));
  row.append(who, type, cell(roles, "Related roles & outreach"), cell(action("LinkedIn profile", person.url, person.name)));
  return row;
}

function matches(items, query) {
  const haystack = items.join(" ").toLowerCase();
  return query.toLowerCase().split(/\s+/).every((part) => haystack.includes(part));
}

function optionList(select, options, selected) {
  if (JSON.stringify([...select.options].map((o) => [o.value, o.text])) !== JSON.stringify(options)) {
    select.replaceChildren(...options.map(([value, text]) => new Option(text, value)));
  }
  select.value = selected;
}

function render() {
  const people = view === "people";
  const selection = viewState[view];
  byId("roles-view").setAttribute("aria-pressed", !people);
  byId("people-view").setAttribute("aria-pressed", people);
  byId("view-title").textContent = people ? "People & outreach" : "Roles";
  byId("view-description").textContent = people
    ? "Find hiring managers, recruiters and mentors, and see the latest outreach status."
    : "Browse listings by application route. Only confirmed Easy Apply roles appear in your queue.";
  byId("query").placeholder = people ? "Search name, company, or role" : "Search role, company, or location";
  if (byId("query").value !== selection.query) byId("query").value = selection.query;
  byId("category-label").textContent = people ? "Show" : "Route";
  optionList(byId("category"), Object.entries(people ? contactGroups : queues), selection.category);
  byId("status-filter").hidden = people;
  byId("fit-filter").hidden = people;
  if (!payload) return;

  const notice = byId("notice");
  notice.hidden = !people || !payload.missing_profiles;
  notice.textContent = payload.missing_profiles
    ? payload.missing_profiles + " named " + (payload.missing_profiles === 1 ? "contact is" : "contacts are") + " hidden until a direct LinkedIn profile is available."
    : "";
  let rows;
  if (people) {
    rows = payload.contacts.filter((contact) => {
      const group = selection.category;
      if (group === "inactive" ? !contact.inactive : contact.inactive) return false;
      if (!["active", "inactive"].includes(group) && group !== contact.type) return false;
      return matches([contact.name, contact.company, contact.title, contact.type, ...contact.roles.map((role) => role.title)], selection.query);
    });
  } else {
    const statuses = new Set(payload.roles.map(recordedStatus).filter(Boolean));
    const options = [["all", "Any status"], ["", "Not logged"], ...[...statuses].sort().map((s) => [s, statusName(s)])];
    if (!options.some(([value]) => value === selection.status)) selection.status = "all";
    optionList(byId("status"), options, selection.status);
    byId("fit").value = selection.fit;
    rows = payload.roles.filter((r) =>
      (selection.category === "all" || r.route === selection.category) &&
      (selection.status === "all" || recordedStatus(r) === selection.status) &&
      (selection.fit === "all" || r.fit === selection.fit) &&
      matches([r.title, r.company, r.location, r.source], selection.query)
    );
  }
  const noun = people ? "contact" : "role";
  byId("result-count").textContent = rows.length + " " + noun + (rows.length === 1 ? "" : "s");
  if (!rows.length) {
    const message = !people && selection.category === "linkedin" && !payload.roles.some((r) => r.route === "linkedin")
      ? "No confirmed LinkedIn Easy Apply roles have been logged yet."
      : "Nothing matches. Try another search or filter.";
    byId("records").replaceChildren(el("p", message, "empty"));
    return;
  }
  const table = el("table", "", "table");
  table.setAttribute("role", "table");
  table.setAttribute("aria-labelledby", "view-title");
  const headings = people
    ? ["Name & company", "Contact type", "Related roles & outreach", "Profile"]
    : ["Role & company", "Application route", "Status", "Posted", "Fit", "Listing"];
  const header = table.createTHead().insertRow();
  for (const title of headings) {
    const th = el("th", title);
    th.scope = "col";
    header.append(th);
  }
  const body = table.createTBody();
  body.append(...rows.map(people ? contactRow : roleRow));
  byId("records").replaceChildren(table);
}

async function refresh(manual = false) {
  if (refreshing) return;
  refreshing = true;
  byId("refresh").disabled = true;
  try {
    const response = await fetch("/api/tracker", { cache: "no-store" });
    if (!response.ok) throw new Error("Tracker fetch failed");
    const next = await response.json();
    const changed = !payload || payload.source_synced_at !== next.source_synced_at || Boolean(payload.stale) !== Boolean(next.stale);
    payload = next;
    const time = dubaiTime.format(new Date(payload.source_synced_at));
    const freshness = payload.stale ? "Source update unavailable · showing the last good snapshot"
      : (manual && !changed ? "Up to date on this server · " : "Source snapshot · ") + time + " UAE";
    if (byId("freshness").textContent !== freshness) byId("freshness").textContent = freshness;
    if (changed) {
      for (const route of Object.keys(routes)) {
        byId("count-" + route).textContent = payload.roles.filter((role) => role.route === route).length;
      }
      byId("count-people").textContent = payload.contacts.filter((contact) => !contact.inactive).length;
      render();
    }
  } catch {
    byId("freshness").textContent = payload
      ? "Couldn’t refresh · showing the last good snapshot"
      : "Couldn’t load tracker data. Try Refresh data.";
  } finally {
    byId("refresh").disabled = false;
    refreshing = false;
  }
}

document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => {
  view = button.dataset.view;
  render();
}));
document.querySelectorAll("[data-jump]").forEach((button) => button.addEventListener("click", () => {
  const key = button.dataset.jump;
  view = key === "people" ? "people" : "roles";
  Object.assign(viewState[view], { query: "", category: key === "people" ? "active" : key, status: "all", fit: "all" });
  render();
  byId("workspace").scrollIntoView({ block: "start" });
  byId("query").focus({ preventScroll: true });
}));
for (const id of ["query", "category", "status", "fit"]) {
  const input = byId(id);
  input.addEventListener(id === "query" ? "input" : "change", () => {
    viewState[view][id] = input.value;
    render();
  });
}
byId("refresh").addEventListener("click", () => refresh(true));
window.setInterval(() => {
  if (!document.hidden) refresh();
}, 60000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) refresh();
});
render();
refresh();
