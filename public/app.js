"use strict";

const byId = (id) => document.getElementById(id);
const routes = { linkedin: "LinkedIn Easy Apply", external: "External application", check: "Route not checked" };
const queues = { all: "All routes", linkedin: "Apply on LinkedIn", external: "External applications", check: "Route not checked" };
const prepGroups = { all: "All LinkedIn roles", linkedin: "Confirmed Easy Apply", check: "Route not checked", reviewed: "Reviewed on this device" };
const contactGroups = { active: "Active contacts", "Hiring manager": "Hiring managers", Recruiter: "Recruiters", "CFO / mentor": "CFOs / mentors", inactive: "Not pursuing" };
const fitLabels = { strong: "Strong", ok: "Good", stretch: "Stretch" };
const stateLabels = { no_reply: "No reply", not_pursuing: "Not pursuing", submitted: "Submitted", applied: "Submitted", listed_for_fahad: "In your queue", needs_route_review: "Needs route review" };
const dubaiTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dubai", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false,
});

const viewState = {
  linkedin: { query: "", category: "all" },
  external: { query: "", category: "all", status: "all", fit: "all" },
  roles: { query: "", category: "all", status: "all", fit: "all" },
  people: { query: "", category: "active" },
};
const pageInfo = {
  linkedin: ["LinkedIn apply", "Review likely questions, copy a draft, then open LinkedIn to apply yourself."],
  external: ["External applications", "See the employer listing when confirmed, plus the result of any attempt."],
  roles: ["All roles", "Browse listings by application route, status and fit."],
  people: ["People & outreach", "Find hiring managers, recruiters and mentors, and see the latest outreach status."],
};
let view = "linkedin";
let payload = null;
let refreshing = false;
let openPrep = null;
const reviewed = new Set();
const expandedDrafts = new Set();
try {
  for (const id of JSON.parse(localStorage.getItem("job-hunter-prep-reviewed") || "[]")) reviewed.add(id);
} catch {}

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
  route.append(el("span", role.route === "external"
    ? (role.employer_url ? "Employer listing" : "Employer link not confirmed")
    : role.source, "detail"));
  const status = recordedStatus(role);
  const progress = cell(el("span", statusName(status), "tag " + (isSubmitted(role) ? "submitted" : "")), "Status");
  if (role.submitted_at) progress.append(el("span", role.submitted_at, "detail"));
  if (role.result_summary) progress.append(el("span", role.result_summary, "detail"));
  const posted = cell(el("span", role.posted || "Not shown", "posted"), "Posted");
  const fit = cell(el("span", fitLabels[role.fit] || "Not rated", "tag " + (fitLabels[role.fit] ? role.fit : "")), "Fit");
  const label = isSubmitted(role) ? "View posting" : role.action_label;
  row.append(who, route, progress, posted, fit, cell(action(label, isSubmitted(role) ? (role.employer_url || role.listing_url) : role.url, role.title)));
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

function recordReview(id, button, label) {
  if (reviewed.has(id)) reviewed.delete(id);
  else reviewed.add(id);
  try {
    localStorage.setItem("job-hunter-prep-reviewed", JSON.stringify([...reviewed]));
  } catch {}
  button.textContent = reviewed.has(id) ? "Undo reviewed" : "Mark prep reviewed";
  label.textContent = reviewed.has(id) ? "Reviewed" : "";
  label.hidden = !reviewed.has(id);
  byId("feedback").textContent = reviewed.has(id) ? "Prep marked reviewed on this device." : "Prep marked not reviewed.";
  if (viewState.linkedin.category === "reviewed") {
    render();
    byId("category").focus();
  } else {
    updatePrepProgress();
  }
}

async function copyField(value, button, text, label, feedback = "Copied to clipboard.") {
  try {
    await navigator.clipboard.writeText(value);
    button.textContent = "Copied";
    byId("feedback").textContent = feedback;
    window.setTimeout(() => { button.textContent = label; }, 1800);
  } catch {
    const range = document.createRange();
    range.selectNodeContents(text);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    button.textContent = "Draft selected";
    byId("feedback").textContent = "Clipboard unavailable. Copy the selected draft manually.";
  }
}

function draftFields(draft) {
  const box = el("article", "", "outreach-draft");
  const header = el("div", "", "draft-head");
  const recipient = el("div");
  const name = draft.name || "Unassigned draft";
  recipient.append(el("span", name, "name"));
  if (draft.title || !draft.name) {
    recipient.append(el("span", draft.title || "No verified recipient yet. Review before sending.", "detail"));
  }
  header.append(recipient);
  if (draft.url) header.append(action("LinkedIn profile", draft.url, name));
  box.append(header);
  for (const [key, field, copyLabel] of [
    ["linkedin_note", "LinkedIn note", "Copy note"],
    ["email_subject", "Email subject", "Copy subject"],
    ["email_body", "Email body", "Copy email body"],
  ]) {
    if (!draft[key]) continue;
    const block = el("div", "", "draft-field");
    const bar = el("div", "", "draft-head");
    const copy = el("button", copyLabel, "button");
    copy.type = "button";
    copy.setAttribute("aria-label", copyLabel + " for " + name);
    const text = el("p", draft[key], "draft-text");
    copy.addEventListener("click", () => copyField(draft[key], copy, text, copyLabel));
    bar.append(el("span", field, "draft-field-title"), copy);
    block.append(bar, text);
    box.append(block);
  }
  return box;
}

function showDrafts(pane, drafts) {
  if (!pane.childElementCount) pane.append(...drafts.map(draftFields));
}

function draftCount(role) {
  const count = role.outreach_drafts?.length || 0;
  return count + (count === 1 ? " outreach draft" : " outreach drafts");
}

function roleRows(role, index) {
  const row = roleRow(role);
  if (!role.outreach_drafts?.length) return [row];
  const draftRow = el("tr", "", "draft-row");
  draftRow.id = "role-drafts-" + index;
  const pane = el("div", "", "draft-list");
  const detailCell = cell(pane);
  detailCell.colSpan = row.cells.length;
  draftRow.append(detailCell);
  draftRow.hidden = !expandedDrafts.has(role.id);
  if (!draftRow.hidden) showDrafts(pane, role.outreach_drafts);
  const button = el("button", draftCount(role), "button draft-toggle");
  button.type = "button";
  button.setAttribute("aria-controls", draftRow.id);
  button.setAttribute("aria-expanded", !draftRow.hidden);
  button.addEventListener("click", () => {
    draftRow.hidden = !draftRow.hidden;
    if (draftRow.hidden) expandedDrafts.delete(role.id);
    else {
      expandedDrafts.add(role.id);
      showDrafts(pane, role.outreach_drafts);
    }
    button.setAttribute("aria-expanded", !draftRow.hidden);
  });
  row.lastElementChild.append(button);
  return [row, draftRow];
}

function prepCard(role) {
  const card = el("details", "", "prep-card");
  card.name = "linkedin-prep";
  card.dataset.roleId = role.id;
  card.open = openPrep === role.id;
  const head = el("summary");
  head.addEventListener("click", () => { openPrep = card.open ? null : role.id; });
  const who = el("div");
  who.append(el("span", role.title, "name"), el("span", [role.company, role.location].filter(Boolean).join(" · "), "detail"));
  const state = el("span", "", "card-state");
  const saved = el("span", "Reviewed", "tag strong");
  saved.hidden = !reviewed.has(role.id);
  const chevron = el("span", "", "prep-chevron");
  chevron.setAttribute("aria-hidden", "true");
  state.append(saved, el("span", isSubmitted(role) ? "Submitted" : routes[role.route], "tag " + (isSubmitted(role) ? "submitted" : role.route)));
  if (role.outreach_drafts?.length) state.append(el("span", role.outreach_drafts.length + (role.outreach_drafts.length === 1 ? " draft" : " drafts"), "tag"));
  state.append(chevron);
  head.append(who, state);

  const content = el("div", "", "prep-body");
  const checklist = el("ol");
  const instructions = [
    "Have your current CV and LinkedIn sign-in ready.",
    role.route === "check"
      ? "Open the posting and check the button. If it sends you to a company site, leave that application to Job Hunter."
      : "Check the details LinkedIn pre-fills before you submit.",
    "Replace placeholders and confirm every answer against the form.",
  ];
  checklist.append(...instructions.map((instruction) => el("li", instruction)));
  content.append(el("h3", "Before you open LinkedIn"), checklist, el("h3", "Screening question prep"));
  if (!role.questions.length) {
    content.append(el("p", "No role-specific screening questions have been logged yet. Check the application form for the exact questions.", "detail"));
  } else {
    for (const entry of role.questions) {
      const item = el("div", "", "question");
      const title = el("div", "", "question-head");
      title.append(el("p", entry.question, "question-title"),
        el("span", entry.confirmed ? "Confirmed question" : "Likely question", "tag " + (entry.confirmed ? "strong" : "check")));
      item.append(title);
      if (entry.answer) {
        const text = el("p", entry.answer, "detail");
        const copy = el("button", "Copy draft", "button");
        copy.type = "button";
        copy.setAttribute("aria-label", "Copy draft for: " + entry.question);
        copy.addEventListener("click", () => copyField(
          entry.answer, copy, text, "Copy draft", "Draft copied. Check it and replace any placeholders before submitting."
        ));
        item.append(text, copy);
      } else {
        item.append(el("p", "No suggested answer logged.", "detail"));
      }
      content.append(item);
    }
  }
  const actions = el("div", "", "prep-actions");
  if (!isSubmitted(role)) {
    const review = el("button", reviewed.has(role.id) ? "Undo reviewed" : "Mark prep reviewed", "button");
    review.type = "button";
    review.addEventListener("click", () => recordReview(role.id, review, saved));
    actions.append(review);
  }
  const linkLabel = isSubmitted(role) ? "View posting" : role.route === "linkedin" ? "Apply on LinkedIn" : "Check on LinkedIn";
  actions.append(action(linkLabel, role.linkedin_url, role.title));
  content.append(actions);
  if (role.outreach_drafts?.length) {
    const details = el("details", "", "nested-drafts");
    const pane = el("div", "", "draft-list");
    details.append(el("summary", draftCount(role)), pane);
    details.open = expandedDrafts.has(role.id);
    if (details.open) showDrafts(pane, role.outreach_drafts);
    details.addEventListener("toggle", () => {
      if (details.open) {
        expandedDrafts.add(role.id);
        showDrafts(pane, role.outreach_drafts);
      } else expandedDrafts.delete(role.id);
    });
    content.append(details);
  }
  card.append(head, content);
  return card;
}

function prepRows() {
  return payload.roles.filter((r) => r.linkedin_url).sort((a, b) => Number(b.route === "linkedin") - Number(a.route === "linkedin"));
}

function updatePrepProgress() {
  const eligible = prepRows().filter((row) => !isSubmitted(row));
  const total = eligible.filter((row) => reviewed.has(row.id)).length;
  byId("prep-progress").textContent = total + " of " + eligible.length + " prep reviews on this device";
  byId("next-prep").disabled = ![...document.querySelectorAll("[data-role-id]")].some((c) =>
    eligible.some((r) => r.id === c.dataset.roleId && !reviewed.has(r.id))
  );
}

function renderPrep(selection) {
  const rows = prepRows();
  const visible = rows.filter((r) =>
    (selection.category === "all" || selection.category === r.route || (selection.category === "reviewed" && reviewed.has(r.id))) &&
    matches([r.title, r.company, r.location], selection.query)
  );
  byId("result-count").textContent = visible.length + (visible.length === 1 ? " role" : " roles");
  const toolbar = el("div", "", "prep-toolbar");
  const label = el("p");
  label.id = "prep-progress";
  const next = el("button", "Next unreviewed role", "button");
  next.id = "next-prep";
  next.type = "button";
  next.addEventListener("click", () => {
    const cards = [...document.querySelectorAll("[data-role-id]")];
    const current = cards.findIndex((c) => c.open);
    const nextCard = [...cards.slice(current + 1), ...cards.slice(0, current + 1)].find((c) =>
      visible.some((r) => r.id === c.dataset.roleId && !isSubmitted(r) && !reviewed.has(r.id))
    );
    if (!nextCard) return;
    openPrep = nextCard.dataset.roleId;
    nextCard.open = true;
    nextCard.querySelector("summary").focus();
    nextCard.scrollIntoView({ block: "nearest" });
  });
  toolbar.append(label, next);
  const list = el("div", "", "prep-list");
  list.append(...visible.map(prepCard));
  const none = selection.category === "linkedin" && !rows.some((r) => r.route === "linkedin")
    ? "No Easy Apply buttons have been confirmed. Choose Route not checked to review LinkedIn listings."
    : "No roles match this filter.";
  byId("records").replaceChildren(toolbar, visible.length ? list : el("p", none, "empty"));
  updatePrepProgress();
}

function render() {
  const people = view === "people";
  const linkedin = view === "linkedin";
  const external = view === "external";
  const selection = viewState[view];
  document.querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.view === view));
  byId("view-title").textContent = pageInfo[view][0];
  byId("view-description").textContent = pageInfo[view][1];
  byId("query").placeholder = people ? "Search name, company, or role" : "Search role, company, or location";
  if (byId("query").value !== selection.query) byId("query").value = selection.query;
  byId("category-label").textContent = people || linkedin ? "Show" : "Route";
  byId("category").closest("label").hidden = external;
  optionList(byId("category"), Object.entries(people ? contactGroups : linkedin ? prepGroups : queues), selection.category);
  byId("status-filter").hidden = people || linkedin;
  byId("fit-filter").hidden = people || linkedin;
  if (!payload) return;

  const notice = byId("notice");
  notice.hidden = !people || !payload.missing_profiles;
  notice.textContent = payload.missing_profiles
    ? payload.missing_profiles + " named " + (payload.missing_profiles === 1 ? "contact is" : "contacts are") + " hidden until a direct LinkedIn profile is available."
    : "";
  if (linkedin) {
    renderPrep(selection);
    return;
  }
  let rows;
  if (people) {
    rows = payload.contacts.filter((contact) => {
      const group = selection.category;
      if (group === "inactive" ? !contact.inactive : contact.inactive) return false;
      if (!["active", "inactive"].includes(group) && group !== contact.type) return false;
      return matches([contact.name, contact.company, contact.title, contact.type, ...contact.roles.map((role) => role.title)], selection.query);
    });
  } else {
    const candidates = external ? payload.roles.filter((r) => r.route === "external") : payload.roles;
    const statuses = new Set(candidates.map(recordedStatus).filter(Boolean));
    const options = [["all", "Any status"], ["", "Not logged"], ...[...statuses].sort().map((s) => [s, statusName(s)])];
    if (!options.some(([value]) => value === selection.status)) selection.status = "all";
    optionList(byId("status"), options, selection.status);
    byId("fit").value = selection.fit;
    rows = candidates.filter((r) =>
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
  body.append(...(people ? rows.map(contactRow) : rows.flatMap(roleRows)));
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
  view = key === "check" ? "linkedin" : key;
  const category = key === "people" ? "active" : key === "external" ? "all" : key;
  Object.assign(viewState[view], { query: "", category, status: "all", fit: "all" });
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
