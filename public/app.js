"use strict";

const byId = (id) => document.getElementById(id);
const companyIcons = {
  AccorCorpo: "accor", "Accor / Novotel": "accor", Aggreko: "aggreko", edari: "edari", Bizrahmed: "bizrahmed",
  "White & Case LLP": "whitecase", "Axios International": "axios", "Alexander Lyons Solutions": "alexanderlyons",
  "Al-Futtaim": "alfuttaim", "Al Tayer Group": "al-tayer", "Al Tayer": "al-tayer", "Al Tayer Insignia": "al-tayer",
  "Alfa Laval": "alfa-laval", "Ali & Sons Holding LLC": "ali-sons", Amazon: "amazon", "Baker Hughes": "baker-hughes",
  CARMA: "carma", "Canadian University Dubai": "canadian-university-dubai", "Chalhoub Group": "chalhoub",
  Choithrams: "choithrams", Damen: "damen", "Dubai Holding": "dubai-holding", "Edenred UAE": "edenred",
  "Indu Logistics": "indu", "Jotun UAE": "jotun", "Michael Page (manufacturing client)": "michael-page",
  "Millennium Hotels and Resorts MEA": "millennium", "NMDC Group": "nmdc", "Nathan HR (EdTech client)": "nathan",
  "Nathan & Nathan": "nathan", NOV: "nov", "Shamal Holding": "shamal", "TASC Outsourcing": "tasc",
  "The First Group Hospitality – First Central Hotel Suites": "firstgroup", "The First Group": "firstgroup",
  "Trace Hospitality": "trace", "Transguard Workforce Solutions": "transguard",
  "Axon Technologies": "axon", "Mubadala Health - Dubai": "mubadala-health", Sephora: "sephora", Eaton: "eaton",
  "EDGE / LAHAB": "edge-lahab", "Finstorm Placement Services": "finstorm", "Landmark Group": "landmark",
  Caliberly: "caliberly", "Caliberly (recruiter)": "caliberly", "Motivate Media Group": "motivate",
  "Shahul Logistics General Transportation LLC": "shahul", "SVE Real Estate": "sve", "Endpoint.": "endpoint",
  Vanderlande: "vanderlande", "OC Home Furniture": "oc-home", "IHG Hotels & Resorts": "ihg",
  "IHG Dubai Festival City": "ihg", "Secret Gardens LLC": "secret-gardens", "Gates MEA": "gates-mea",
  "EAULA WATER": "eaula", "Grand Mercure Dubai City (Accor)": "grand-mercure",
  "Grand Mercure (Accor)": "grand-mercure", "Zoad Catering": "zoad",
  Accumed: "accumed", AE7: "ae7", Airwallex: "airwallex", "Al Ghurair": "al-ghurair",
  "Al Jaber Group": "al-jaber", "Al Reem Group": "al-reem", "Aldar Properties": "aldar",
  "American University in the Emirates": "aue", "Astra Tech": "astra-tech", "BD SELECT": "bd-select",
  "BEEAH Group": "beeah", "Brady Corporation": "brady", Bybit: "bybit", "Checkout.com": "checkout",
  Coinbase: "coinbase", DSV: "dsv", "Duncan & Ross": "duncan-ross", Easygenerator: "easygenerator",
  "Egis Group": "egis", Emerson: "emerson", "Etihad Airways": "etihad", "FIVE Hotels and Resorts": "five",
  Halian: "halian", "Home Bakery": "home-bakery", IFS: "ifs", Jumeirah: "jumeirah", Kempinski: "kempinski",
  "Marhaba Auctions": "marhaba-auctions", Marriott: "marriott", Masdar: "masdar",
  "Mott MacDonald": "mott-macdonald", NAFFCO: "naffco", PUMA: "puma", Puffy: "puffy", "QIC DIFC": "qic",
  "Radisson Hotel Group": "radisson", "Rohde & Schwarz": "rohde-schwarz",
  "Skybound Wealth Management": "skybound", Spinneys: "spinneys", Stake: "stake",
  "Synergy Project Management": "synergy-pm", Talabat: "talabat", Tamara: "tamara", Wahed: "wahed",
  TrueForge: "trueforge", "Talent Bridge HR Consultancy": "talent-bridge", Dautom: "dautom",
  "AI Muhaseb": "ai-muhaseb", Bagason: "bagason", "BEUMER Group": "beumer", "Ajax Systems": "ajax",
  "Majid Al Futtaim": "majid-al-futtaim", "Alcazar Energy": "alcazar", Sanad: "sanad",
};
const receiptCrops = {
  "carma-fpa-lead-owner-receipt.png": [0, 60, 100, 40],
  "choithrams-accountant-submitted.png": [6, 5, 90, 16],
  "choithrams-fpa-manager-submitted.png": [6, 5, 90, 16],
  "baker-hughes-r171535-outcome.png": [19, 13.4, 61, 5.2],
  "alfa-laval-fpa-submitted.png": [33, 4, 34, 44],
  "dubai-holding-executive-tax-submitted.png": [26, 24, 47, 48],
  "chalhoub-group-associate-finance.png": [17, 60, 66, 40],
  "chalhoub-senior-finance-manager-verification.png": [4, 55, 91, 43],
  "chalhoub-group-analyst-fpa.png": [17, 23, 66, 39],
  "millennium-hotels.png": [16, 23, 68, 51],
  "edenred.png": [19, 15, 62, 32],
  "damen.png": [23, 14, 55, 57],
};
const routes = { linkedin: "LinkedIn Easy Apply", external: "External application", check: "Route not checked" };
const queues = { all: "All routes", linkedin: "Apply on LinkedIn", external: "External applications", check: "Route not checked", no_linkedin: "Route review · no LinkedIn link" };
const prepGroups = { todo: "Easy Apply to do", check: "Job Hunter to verify", submitted: "Applied", all: "All LinkedIn roles", reviewed: "Prep reviewed on this device" };
const contactGroups = { active: "Active contacts", "Hiring manager": "Hiring managers", Recruiter: "Recruiters", "CFO / mentor": "CFOs / mentors", inactive: "Not pursuing" };
const fitLabels = { strong: "Strong", ok: "Good", stretch: "Stretch" };
const stateLabels = { no_reply: "No reply", not_pursuing: "Not pursuing", ineligible: "Not eligible", submitted: "Submitted", applied: "Submitted", easy_apply_done: "Easy Apply done", listed_for_fahad: "In your queue", needs_route_review: "Needs route review", owner_action: "Needs your attention", bot_follow_up: "Job Hunter following up" };
const dubaiTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dubai", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false,
});
const dubaiDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Dubai", year: "numeric", month: "2-digit", day: "2-digit",
});
const dayLabel = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC", weekday: "short", month: "short", day: "numeric",
});
const sprintLength = 30;
const steps = {
  easy_apply: "Easy Apply done", role_closed: "Role closed", request_sent: "Connection request sent", accepted: "Connection accepted",
  declined: "Connection declined", no_response: "No connection response", message_sent: "Message sent",
  reply_received: "Reply received", follow_up_due: "Follow-up due",
  referral_received: "Referral received",
};
const outreachStatuses = { not_started: "Not started", sent: "Sent", message_sent: "Message sent", no_reply: "No reply", replied: "Replied" };
const legacyOutreachStatus = { request_sent: "sent", message_sent: "sent", no_response: "no_reply", reply_received: "replied" };

const viewState = {
  home: { contactQuery: "", day: "", filter: "all", agendaFilter: "all", contactFilter: "all" },
  "design-log": {},
  sprint: {},
  community: {},
  "community-season": {},
  "community-lineup": {},
  "community-logistics": { venues: "evening_nights_1_and_3", budget: "lean" },
  "community-research": { category: "", city: "" },
  voice: {},
  "voice-proposals": {},
  "voice-published": {},
  responses: {},
  audit: { query: "" },
  applied: { query: "", category: "all", status: "all", fit: "all" },
  linkedin: { query: "", category: "todo" },
  external: { query: "", category: "all", status: "all", fit: "all" },
  roles: { query: "", category: "all", status: "all", fit: "all" },
  people: { query: "", category: "active", layout: "roles" },
};
const defaultViewState = structuredClone(viewState);
const pageInfo = {
  home: ["Your day", "See who’s doing what, what’s done, and what needs you."],
  "design-log": ["Design change log", "Research, decisions and evidence behind changes to this workspace."],
  sprint: ["Careers", "Your application records, deadlines, replies and proof."],
  community: ["Community", "Plan upcoming events, compare ideas and see what works in other cities."],
  "community-season": ["Season pass", "See each night’s lineup, readiness and event-page draft."],
  "community-lineup": ["Lineup & ideas", "Compare the ideas, then decide what you want to keep."],
  "community-logistics": ["Venues & partners", "Compare venue estimates, budget scenarios and potential partners."],
  "community-research": ["City & Dubai research", "See how other cities run finance events and how those formats compare with Dubai."],
  voice: ["LinkedIn Voice", "Review proposed content and keep track of what you publish yourself."],
  "voice-proposals": ["Proposed content", "Review captions, images and reels before you post on LinkedIn."],
  "voice-published": ["Published log", "Record what you published and how it performed."],
  applied: ["Applied roles", "Recorded submissions and the Easy Applies you marked done."],
  responses: ["Responses", "See the latest employer update and any deadline for each application."],
  audit: ["Application audit", "Portal steps and exact site responses as recorded, with private details removed."],
  linkedin: ["LinkedIn apply", "Open the job directly, or review its suggested answers first. Mark it applied only after you submit."],
  external: ["External applications", "See the employer listing when confirmed, plus the result of any attempt."],
  roles: ["All roles", "Browse listings by application route, status and fit."],
  people: ["People & outreach", "Find each person’s profile, the role they’re tied to, and what to send right under their link."],
};
const careerViews = ["sprint", "linkedin", "applied", "responses", "external", "roles", "audit"];
const voiceViews = ["voice", "voice-proposals", "voice-published"];
const sectionHomes = { home: "home", design: "home", careers: "sprint", community: "community", voice: "voice", outreach: "people" };
const backLabels = { sprint: "Overview", people: "Outreach" };
const itemBackLabels = { applied: "application details", linkedin: "screening prep", "voice-proposals": "post details", people: "contact details" };

function viewSection(target) {
  if (target === "home") return "home";
  if (target === "design-log") return "design";
  if (isCommunityView(target)) return "community";
  if (voiceViews.includes(target)) return "voice";
  return target === "people" ? "outreach" : "careers";
}

function backDestination() {
  if (view === "design-log" && Object.hasOwn(pageInfo, backTo)) return backTo;
  if (backTo === "home" && view !== "home") return "home";
  if (focusedRole || focusedPerson) return Object.hasOwn(pageInfo, backTo) ? backTo : view;
  const home = sectionHomes[viewSection(view)];
  return view === home ? "" : home;
}

function hashView() {
  const hash = location.hash.slice(1).split("?")[0];
  return Object.hasOwn(viewState, hash) ? hash : "home";
}

function itemParameter(target) {
  return target === "voice-proposals" ? "post" : target === "people" ? "person" : "role";
}

function itemViewHash(target, item) {
  return "#" + target + "?" + itemParameter(target) + "=" + encodeURIComponent(item);
}

function appliedRoleHash(role) {
  return itemViewHash("applied", role);
}

function routeItem(target) {
  return ["applied", "linkedin", "voice-proposals", "people"].includes(target)
    ? new URLSearchParams(location.hash.split("?")[1]).get(itemParameter(target)) || "" : "";
}

let view = hashView();
const savedEntry = history.state?.jobHunter;
if (savedEntry?.view === view) Object.assign(viewState[view], savedEntry.filters);
if (view === "home") {
  const requestedDay = new URLSearchParams(location.hash.split("?")[1]).get("day");
  if (/^\d{4}-\d{2}-\d{2}$/.test(requestedDay || "") && Number.isFinite(Date.parse(requestedDay))) viewState.home.day = requestedDay;
}
let focusedRole = view === "people" ? "" : routeItem(view);
let payload = null;
let responsesSnapshot = null;
let responsesLoading = false;
let emailOutreachSnapshot;
let emailOutreachLoading = null;
let screenshotUploads;
let screenshotUploadsLoading = null;
let screenshotUploadFeedback = "";
const emailSaveFeedback = new Map();
let emailContactLimit = 12;
let outreachPipelineFilter = "needs";
try { outreachPipelineFilter = sessionStorage.getItem("precision-outreach-filter") || "needs"; } catch {}
let historyEvents = null;
let checkoffs = new Map();
let posts = [];
let voiceReviews = new Map();
let voiceForwarded = new Set();
let voicePosted = new Map();
let todoDone = new Map();
const voiceForms = new Map();
let outreachStatusesByProfile = new Map();
let outreachHistoryByProfile = new Map();
let saving = false;
let progressVersion = 0;
let sprintPage = null;
let backTo = savedEntry?.view === view ? savedEntry.backTo || savedEntry.drillFrom || "" : "";
let focusedPerson = view === "people" ? routeItem(view) || savedEntry?.person || "" : "";
let renderSignal = new AbortController();
let saveFeedbackTimer;
let refreshing = false;
let workspaceLoadError = false;
let postDraft = {};
const disclosureState = new Map();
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

function companyMark(company) {
  const initials = company.trim().split(/\s+/).slice(0, 2).map((word) => word.charAt(0)).join("").toUpperCase() || "—";
  const mark = el("span", initials, "company-mark");
  mark.setAttribute("aria-hidden", "true");
  if (Object.hasOwn(companyIcons, company)) {
    mark.dataset.companyIcon = companyIcons[company];
    const image = el("img");
    image.alt = "";
    image.src = "/company-" + companyIcons[company] + ".png";
    image.addEventListener("error", () => { mark.textContent = initials; }, { once: true });
    mark.replaceChildren(image);
  }
  return mark;
}

function statusName(status) {
  if (!status) return "Not logged";
  if (Object.hasOwn(stateLabels, status)) return stateLabels[status];
  const plain = status.replaceAll("_", " ");
  return plain.charAt(0).toUpperCase() + plain.slice(1);
}

function recordedStatus(role) {
  if (role.ineligible_reason && !isSubmitted(role)) return "ineligible";
  if (role.owner_action && !isSubmitted(role)) return "owner_action";
  if (role.bot_follow_up && !isSubmitted(role)) return "bot_follow_up";
  if (role.route === "check" && !role.linkedin_url && !isSubmitted(role)) return "needs_route_review";
  return checkedEvent("easy_apply", role.id) ? "easy_apply_done" : role.status || (role.submitted_at ? "submitted" : "");
}

function isSubmitted(role) {
  return Boolean(checkedEvent("easy_apply", role.id)) || sourceSubmitted(role);
}

function isRoleClosed(role) {
  const response = responseForRole(role);
  return Boolean(checkedEvent("role_closed", role.id)) || response?.stage === "Closed" || response?.status === "not_this_time";
}

function isMarkedNotApplied(role) {
  return checkoffs.get(checkKey("easy_apply", role.id))?.checked === false;
}

function isHiddenFromHomePending(role) {
  return isSubmitted(role) || Boolean(role.ineligible_reason) || isRoleClosed(role) || isMarkedNotApplied(role);
}

function sourceSubmitted(role) {
  return Boolean(role.submitted_at) || ["submitted", "applied"].includes(role.status);
}

function checkKey(step, roleId, profile) {
  return JSON.stringify([step, roleId || "", profile || ""]);
}

function indexProgress(events) {
  historyEvents = events;
  checkoffs = new Map();
  outreachStatusesByProfile = new Map();
  outreachHistoryByProfile = new Map();
  voiceReviews = new Map();
  voiceForwarded = new Set();
  voicePosted = new Map();
  todoDone = new Map();
  const explicitOutreach = new Map();
  const activePosts = new Map();
  for (const event of events) {
    if (event.step === "post_logged") activePosts.set(event.post_id, event);
    else if (event.step === "post_removed") activePosts.delete(event.post_id);
    else if (event.step === "outreach_status") explicitOutreach.set(event.profile, event);
    else if (event.step === "voice_review") voiceReviews.set(event.draft_id, event);
    else if (event.step === "voice_request_forwarded") voiceForwarded.add(event.request_id);
    else if (event.step === "voice_posted") voicePosted.set(event.draft_id, event);
    else if (event.step === "todo_done") todoDone.set(event.todo_key, { at: event.at, label: event.label || "To-do" });
    else {
      const outcomes = ["accepted", "declined", "no_response"];
      if (event.checked && outcomes.includes(event.step)) {
        for (const outcome of outcomes) checkoffs.delete(checkKey(outcome, "", event.profile));
      }
      checkoffs.set(checkKey(event.step, event.role_id, event.profile), event);
    }
    if (event.profile) {
      const entries = outreachHistoryByProfile.get(event.profile) || [];
      entries.push(event);
      outreachHistoryByProfile.set(event.profile, entries);
    }
  }
  for (const event of events) {
    const inferred = legacyOutreachStatus[event.step];
    if (event.profile && inferred && event.checked &&
        checkedEvent(event.step, event.role_id, event.profile) === event &&
        !explicitOutreach.has(event.profile)) {
      outreachStatusesByProfile.set(event.profile, { ...event, status: inferred });
    }
  }
  for (const [profile, status] of explicitOutreach) outreachStatusesByProfile.set(profile, status);
  posts = [...activePosts.values()].sort((a, b) => b.day.localeCompare(a.day));
}

function checkedEvent(step, roleId, profile) {
  const event = checkoffs.get(checkKey(step, roleId, profile));
  return event?.checked ? event : null;
}

function linkedinStatusControls(role) {
  const group = el("div", "", "quick-status");
  const label = el("span", "Did you apply?", "detail");
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Application status for " + role.title);
  group.append(label);
  const current = checkoffs.get(checkKey("easy_apply", role.id));
  const closed = isRoleClosed(role);
  const buttons = [];
  for (const [choice, value] of [["Done · I applied", true], ["Not applied", false]]) {
    const button = el("button", choice, "button quick-choice");
    buttons.push(button);
    button.type = "button";
    button.dataset.applied = String(value);
    button.disabled = historyEvents === null;
    button.setAttribute("aria-pressed", String(!closed && current?.checked === value));
    button.addEventListener("click", async () => {
      if (!closed && current?.checked === value || saving) return;
      buttons.forEach((control) => { control.disabled = true; });
      if (closed) await saveEvent({ step: "role_closed", role_id: role.id, checked: false });
      const saved = await saveEvent({ step: "easy_apply", role_id: role.id, checked: value });
      if (!saved) {
        buttons.forEach((control) => { control.disabled = false; });
        button.focus({ preventScroll: true });
        return;
      }
      render();
      const cards = [...byId("records").querySelectorAll(".linkedin-role")];
      const same = cards.find((card) => card.dataset.linkedinRole === role.id);
      (same?.querySelector('[data-applied="' + value + '"]') ||
        cards[0]?.querySelector(".open-linkedin") || byId("view-title")).focus({ preventScroll: true });
    });
    group.append(button);
  }
  const closeBtn = el("button", closed ? "Reopen role" : "Closed / No longer available", "button quick-choice quick-choice-closed");
  buttons.push(closeBtn);
  closeBtn.type = "button";
  closeBtn.dataset.closed = "true";
  closeBtn.disabled = historyEvents === null;
  closeBtn.setAttribute("aria-pressed", String(closed));
  closeBtn.addEventListener("click", async () => {
    if (saving) return;
    buttons.forEach((control) => { control.disabled = true; });
    const saved = await saveEvent({ step: "role_closed", role_id: role.id, checked: !closed });
    if (!saved) {
      buttons.forEach((control) => { control.disabled = false; });
      closeBtn.focus({ preventScroll: true });
      return;
    }
    render();
    const cards = [...byId("records").querySelectorAll(".linkedin-role")];
    (cards[0]?.querySelector(".open-linkedin") || byId("view-title")).focus({ preventScroll: true });
  });
  group.append(closeBtn);
  return group;
}

function uaeDay(date) {
  const parts = Object.fromEntries(dubaiDay.formatToParts(date).map(({ type, value }) => [type, value]));
  return [parts.year, parts.month, parts.day].join("-");
}

function activityDay(value) {
  if (/^\d{4}-\d\d-\d\d$/.test(value)) return value;
  const date = new Date(value);
  return Number.isNaN(+date) ? "" : uaeDay(date);
}

function activityTime(value) {
  if (!value) return "";
  if (/^\d{4}-\d\d-\d\d$/.test(value)) return shortDate(value);
  const date = new Date(value);
  return Number.isNaN(+date) ? value : dubaiTime.format(date) + " UAE";
}

function shortDate(value) {
  if (!/^\d{4}-\d\d-\d\d$/.test(value || "")) return value || "";
  const date = new Date(value + "T00:00:00Z");
  return Number.isNaN(+date) ? value : new Intl.DateTimeFormat("en-GB", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  }).format(date);
}

function showWriteError(text) {
  byId("write-error").textContent = text;
  byId("write-error").hidden = !text;
}

const progressOutboxKey = "job-hunter-progress-outbox-v1";
let flushingProgressOutbox = false;

function readProgressOutbox() {
  try {
    const events = JSON.parse(localStorage.getItem(progressOutboxKey) || "[]");
    return Array.isArray(events) ? events.filter((event) => event && typeof event.client_id === "string") : [];
  } catch {
    return [];
  }
}

function writeProgressOutbox(events) {
  try {
    if (events.length) localStorage.setItem(progressOutboxKey, JSON.stringify(events.slice(-30)));
    else localStorage.removeItem(progressOutboxKey);
  } catch {}
}

function queueProgressEvent(event) {
  writeProgressOutbox([...readProgressOutbox().filter((queued) => queued.client_id !== event.client_id), event]);
}

function removeProgressOutbox(clientId) {
  writeProgressOutbox(readProgressOutbox().filter((event) => event.client_id !== clientId));
}

function progressClientId() {
  if (crypto.randomUUID) return crypto.randomUUID().replaceAll("-", "");
  return "client" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

async function postProgressEvent(event) {
  const response = await fetch("/api/progress", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(event),
  });
  const next = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(next.error || "Could not save. Try again.");
    error.status = response.status;
    throw error;
  }
  return next;
}

async function flushProgressOutbox() {
  if (flushingProgressOutbox || saving || historyEvents === null) return;
  const queued = readProgressOutbox();
  if (!queued.length) return;
  flushingProgressOutbox = true;
  let changed = false;
  for (const event of queued) {
    try {
      const next = await postProgressEvent(event);
      removeProgressOutbox(event.client_id);
      progressVersion++;
      indexProgress(next);
      changed = true;
    } catch (err) {
      if (err.status === 400) removeProgressOutbox(event.client_id);
      else break;
    }
  }
  flushingProgressOutbox = false;
  if (changed) document.dispatchEvent(new Event("progress-saved"));
}

async function saveEvent(event) {
  if (saving) return false;
  saving = true;
  showWriteError("");
  const feedback = byId("save-feedback");
  window.clearTimeout(saveFeedbackTimer);
  feedback.textContent = "Saving…";
  feedback.hidden = false;
  const queuedEvent = { ...event, client_id: event.client_id || progressClientId() };
  queueProgressEvent(queuedEvent);
  try {
    const next = await postProgressEvent(queuedEvent);
    removeProgressOutbox(queuedEvent.client_id);
    progressVersion++;
    indexProgress(next);
    feedback.textContent = "Saved to your workspace.";
    saveFeedbackTimer = window.setTimeout(() => { feedback.hidden = true; }, 2400);
    return true;
  } catch (err) {
    if (err.status === 400) removeProgressOutbox(queuedEvent.client_id);
    feedback.hidden = true;
    showWriteError(err.message || "Could not save. Try again.");
    return false;
  } finally {
    saving = false;
  }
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
  const heading = el("div", "", "company-heading");
  const identity = el("div");
  identity.append(el("span", role.title, "name"), el("span", [role.company, role.location].filter(Boolean).join(" · "), "detail"));
  if (role.posted) identity.append(el("span", "Posted " + shortDate(role.posted), "detail posted-age"));
  heading.append(companyMark(role.company), identity);
  const who = cell(heading);
  const route = cell(el("span", routes[role.route], "tag " + role.route), "Application route");
  route.append(el("span", role.route === "external"
    ? (role.employer_url ? "Employer listing" : "Employer link not confirmed")
    : role.source, "detail"));
  const status = recordedStatus(role);
  if (status === "owner_action") row.classList.add("owner-action-row");
  const tone = isSubmitted(role) ? "submitted"
    : status === "owner_action" ? "attention"
    : ["blocked", "needs_login", "pending", "bot_follow_up"].includes(status) ? "check" : "";
  const progress = cell(el("span", statusName(status), "tag " + tone), "Status");
  const manual = checkedEvent("easy_apply", role.id);
  if (role.submitted_at || manual) progress.append(el("span", activityTime(role.submitted_at || manual.at), "detail"));
  if (manual) progress.append(el("span", "Self-reported", "detail"));
  const messages = [];
  if (role.ineligible_reason) messages.push(role.ineligible_reason);
  const handoff = status === "owner_action" ? role.owner_action : status === "bot_follow_up" ? role.bot_follow_up : null;
  if (handoff) {
    if (handoff.completed_work) messages.push(handoff.completed_work);
    messages.push(handoff.reason, "Next: " + handoff.next_step);
  } else if (role.result_summary) {
    messages.push(role.result_summary);
  }
  const posted = cell(el("span", shortDate(role.posted) || "not on file", "posted"), "Posted");
  const fit = cell(el("span", fitLabels[role.fit] || "Not rated", "tag " + (fitLabels[role.fit] ? role.fit : "")), "Fit");
  const label = isSubmitted(role) ? "View posting" : role.action_label;
  row.append(who, route, progress, posted, fit, cell(action(label, isSubmitted(role) ? (role.employer_url || role.listing_url) : role.url, role.title)));
  return { row, progress, messages, handoff, tone, status };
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
  if (!focusedRole && viewState.linkedin.category === "reviewed") {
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
    const disclosure = text.closest("details");
    if (disclosure) disclosure.open = true;
    const range = document.createRange();
    range.selectNodeContents(text);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    button.textContent = "Draft selected";
    byId("feedback").textContent = "Clipboard unavailable. Copy the selected draft manually.";
  }
}

function roleState(role) {
  if (isSubmitted(role)) return "Applied · " + (checkedEvent("easy_apply", role.id) ? "Self-reported on LinkedIn" : routes[role.route]);
  if (role.ineligible_reason) return "Not eligible · " + role.ineligible_reason;
  if (role.route === "linkedin") return "To apply · Your Easy Apply queue";
  if (role.route === "check") return role.linkedin_url ? "To check · LinkedIn route unverified" : "Job Hunter · application route needs review";
  return "Job Hunter · " + statusName(recordedStatus(role));
}

function statusChips(name, onChange) {
  const group = el("div", "", "status-chips");
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Outreach status for " + name);
  const label = el("span", "", "status-caption");
  const choices = el("div", "", "status-choices");
  const buttons = [];
  for (const [status, title] of Object.entries(outreachStatuses)) {
    const button = el("button", status === "not_started" ? "Reset" : title, "button status-chip");
    button.type = "button";
    button.dataset.status = status;
    if (status === "not_started") button.setAttribute("aria-label", "Reset to Not started");
    button.addEventListener("click", () => {
      if (button.getAttribute("aria-pressed") !== "true") onChange(status, button);
    });
    buttons.push(button);
    choices.append(button);
  }
  group.append(label, choices);
  return { group, buttons, sync(status, disabled = false) {
    label.textContent = "Outreach status · " + outreachStatuses[status];
    for (const button of buttons) {
      button.disabled = disabled;
      button.hidden = button.dataset.status === "not_started" && status === "not_started";
      button.setAttribute("aria-pressed", String(button.dataset.status === status));
    }
  } };
}

function outreachControls(profile, name) {
  const group = el("div", "", "outreach-status");
  const chips = statusChips(name, async (status, button) => {
    if (saving) return;
    const focused = document.activeElement === button;
    chips.buttons.forEach((control) => { control.disabled = true; });
    const saved = await saveEvent({ step: "outreach_status", profile, status });
    if (saved) document.dispatchEvent(new Event("progress-saved"));
    else sync();
    if (focused && document.activeElement === document.body && button.isConnected)
      (button.hidden ? chips.buttons[1] : button).focus({ preventScroll: true });
  });
  const history = el("details", "", "outreach-history");
  rememberDisclosure(history, "outreach:" + profile);
  const list = el("ol");
  history.append(el("summary", "Outreach history"), list);
  const sync = () => {
    chips.sync(outreachStatusesByProfile.get(profile)?.status || "not_started", historyEvents === null);
    const entries = outreachHistoryByProfile.get(profile) || [];
    history.hidden = !entries.length;
    list.replaceChildren(...[...entries].reverse().map((entry) => {
      const description = entry.step === "outreach_status"
        ? outreachEventLabel(entry) : steps[entry.step] + (entry.checked ? "" : " (cleared)");
      return el("li", [activityTime(entry.at), description, entry.company, entry.title].filter(Boolean).join(" · "));
    }));
  };
  document.addEventListener("progress-saved", sync, { signal: renderSignal.signal });
  sync();
  group.append(chips.group, history);
  return group;
}

function draftFields(draft, role, showPerson = true, scope = "all") {
  const box = el("article", "", "outreach-draft");
  const header = el("div", "", "draft-head");
  const recipient = el("div");
  const name = draft.name || "Unassigned draft";
  recipient.append(el("span", name, "name"));
  const contactType = draft.contact_type === "Contact" ? "" : draft.contact_type;
  if (contactType || draft.title || !draft.name) {
    recipient.append(el("span", [contactType, draft.title].filter(Boolean).join(" · ")
      || "No verified recipient yet. Review before sending.", "detail"));
  }
  header.append(recipient);
  if (draft.url) header.append(action("LinkedIn profile", draft.url, name));
  if (showPerson) box.append(header);
  if (role) box.append(el("p", role.title + " · " + roleState(role), "role-context"));
  if (role && draft.reporting_line_status) {
    const caveat = el("p", "", "detail");
    caveat.append(el("strong", "Reporting line (internal): "), document.createTextNode(draft.reporting_line_status));
    box.append(caveat);
  }
  if (draft.review_fragments?.length) {
    const review = el("details", "", "nested-drafts");
    review.append(el("summary", "Review before sending"),
      ...draft.review_fragments.map((note) => el("p", note, "draft-text")));
    box.append(review);
  }
  for (const [key, field, copyLabel] of [
    ["connection_note", "LinkedIn connection note", "Copy request note"],
    ["linkedin_message", "LinkedIn message · after acceptance", "Copy LinkedIn message"],
  ]) {
    if (scope === "role") continue;
    const value = draft[key];
    if (!value) continue;
    const block = el("div", "", "draft-field");
    const bar = el("div", "", "draft-head");
    const copy = el("button", copyLabel, "button");
    copy.type = "button";
    copy.setAttribute("aria-label", copyLabel + " for " + name);
    const text = el("p", value, "draft-text");
    copy.addEventListener("click", () => copyField(value, copy, text, copyLabel));
    bar.append(el("span", field, "draft-field-title"), copy);
    block.append(bar, text);
    box.append(block);
  }
  if (scope === "all" && !draft.connection_note && !draft.linkedin_message) {
    box.append(el("p", "No LinkedIn draft logged for this role yet.", "detail"));
  }
  if (draft.url && role) {
    const contact = showPerson && activeRoleContact(role, draft);
    if (contact) {
      box.append(openContactLink(contact, "Work email options", "work-email-" + role.id + "-" + draft.url, true));
      box.append(outreachControls(draft.url, name));
    }
    if (draft.status && !["drafted", "not_pursuing"].includes(draft.status)) {
      box.append(el("p", "Imported status (before workspace tracking): " + statusName(draft.status), "detail"));
    }
  }
  return box;
}

function showDrafts(pane, role) {
  if (!pane.childElementCount) pane.append(...role.outreach_drafts.map((draft) => draftFields(draft, role)));
}

function outreachContacts(role) {
  return role.outreach_drafts.filter((draft) => draft.url && draft.status !== "not_pursuing");
}

function activeRoleContact(role, draft) {
  return draft.status !== "not_pursuing" && payload.contacts.find((person) => !person.inactive &&
    person.url === draft.url && person.company.toLowerCase() === role.company.toLowerCase());
}

function openContactLink(person, label, anchor, email = false) {
  const link = el("a", label, "button contact-jump");
  link.href = itemViewHash("people", person.url) + (email ? "&focus=email" : "");
  if (email) link.setAttribute("aria-label", label + " for " + person.name);
  link.dataset.navAnchor = anchor;
  link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    goTo("people", {}, "", link, person.url, false, email);
  });
  return link;
}

function outreachEventLabel(event) {
  return event.method === "connection_request" || event.step === "request_sent"
    ? "Connection request sent" : outreachStatuses[event.status];
}

function contactLinks(role, logRequests = false) {
  const names = el("ul", "", "contact-links");
  for (const draft of outreachContacts(role)) {
    const contact = el("li");
    const profile = action(draft.name, draft.url, draft.title || role.company);
    const status = el("span", "", "detail");
    contact.append(profile, status);
    let logRequest;
    if (logRequests && payload.contacts.some((p) => p.url === draft.url && !p.inactive)) {
      profile.dataset.contactAnchor = JSON.stringify([role.id, draft.url]);
      logRequest = el("button", "Log request sent", "button log-request");
      logRequest.type = "button";
      logRequest.setAttribute("aria-label", "Log request sent to " + draft.name);
      logRequest.addEventListener("click", async () => {
        if (saving) return;
        const focused = document.activeElement === logRequest;
        logRequest.disabled = true;
        if (await saveEvent({ step: "outreach_status", profile: draft.url, status: "sent", method: "connection_request" })) {
          if (view === "sprint" && profile.isConnected) {
            render();
            if (focused) document.querySelector(`[data-contact-anchor="${CSS.escape(profile.dataset.contactAnchor)}"]`)?.focus({ preventScroll: true });
          } else document.dispatchEvent(new Event("progress-saved"));
        } else {
          sync();
          if (focused && logRequest.isConnected) logRequest.focus({ preventScroll: true });
        }
      });
      contact.append(logRequest);
    }
    const sync = () => {
      const current = outreachStatusesByProfile.get(draft.url);
      status.textContent = current ? outreachEventLabel(current) : outreachStatuses.not_started;
      if (logRequest) {
        logRequest.hidden = Boolean(current && current.status !== "not_started");
        logRequest.disabled = historyEvents === null;
      }
    };
    document.addEventListener("progress-saved", sync, { signal: renderSignal.signal });
    sync();
    names.append(contact);
  }
  return names.childElementCount ? names : el("p", "No verified LinkedIn contact yet.", "detail");
}

function submittedOrder(a, b) {
  return (b.submitted_at || checkedEvent("easy_apply", b.id)?.at || "").localeCompare(
    a.submitted_at || checkedEvent("easy_apply", a.id)?.at || "");
}

function draftCount(role) {
  const count = role.outreach_drafts?.length || 0;
  return count + (count === 1 ? " outreach draft" : " outreach drafts");
}

function referralDetails(role) {
  const details = el("details", "", "referral-details nested-drafts");
  rememberDisclosure(details, "referral:" + role.id);
  const title = el("summary");
  const label = el("label", "I got a referral for this role", "handoff-check");
  const input = el("input");
  input.type = "checkbox";
  input.setAttribute("aria-label", "I got a referral for " + role.title + " at " + role.company);
  label.prepend(input);
  const form = el("form", "", "referral-form");
  const [nameLabel, name] = field("Referred by (optional)", "text", 100);
  name.required = false;
  const save = el("button", "Save referral", "button");
  save.type = "submit";
  form.append(label, nameLabel, save);
  const updateName = () => { nameLabel.hidden = !input.checked; };
  const sync = () => {
    const logged = checkedEvent("referral_received", role.id);
    title.textContent = logged ? "Referral received" : "Referral";
    input.checked = Boolean(logged);
    name.value = logged?.referrer || "";
    updateName();
    input.disabled = save.disabled = historyEvents === null;
  };
  input.addEventListener("change", updateName);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    input.disabled = save.disabled = true;
    const saved = await saveEvent({ step: "referral_received", role_id: role.id, checked: input.checked, referrer: name.value });
    if (saved) document.dispatchEvent(new Event("progress-saved"));
    else input.disabled = save.disabled = false;
  });
  document.addEventListener("progress-saved", sync, { signal: renderSignal.signal });
  sync();
  details.append(title, form, el("p", "This is a workspace note. It doesn’t mark the role applied.", "detail"));
  return details;
}

function roleRows(role, index) {
  const { row, progress, messages, handoff, tone, status } = roleRow(role);
  const resultRows = [row];
  if (messages.length) {
    const toggle = el("button", statusName(status), "tag status-toggle " + tone);
    toggle.type = "button";
    toggle.setAttribute("aria-label", statusName(status) + " — status details for " + role.title);
    toggle.setAttribute("aria-controls", "status-detail-" + index);
    progress.firstElementChild.replaceWith(toggle);
    const expanded = el("tr", "", "status-detail-row");
    expanded.id = "status-detail-" + index;
    const body = el("div", "", "status-detail");
    body.append(el("strong", role.company + " · " + role.title), ...messages.map((message) => el("p", message)));
    if (handoff?.form_url) body.append(action("Open application form", handoff.form_url, role.title));
    const content = cell(body);
    content.colSpan = row.cells.length;
    expanded.append(content);
    const key = "status-details:" + role.id;
    const sync = () => {
      expanded.hidden = !disclosureState.get(key);
      toggle.setAttribute("aria-expanded", String(!expanded.hidden));
    };
    toggle.addEventListener("click", () => {
      disclosureState.set(key, expanded.hidden);
      sync();
    });
    sync();
    resultRows.push(expanded);
  }
  const draftRow = el("tr", "", "draft-row");
  draftRow.id = "role-drafts-" + index;
  const pane = el("div", "", "draft-list");
  const detailCell = cell(pane);
  detailCell.colSpan = row.cells.length;
  draftRow.append(detailCell);
  draftRow.hidden = !expandedDrafts.has(role.id);
  const fill = () => {
    if (pane.childElementCount) return;
    pane.append(referralDetails(role), auditPanel(role));
    const drafts = el("div", "", "draft-list");
    pane.append(drafts);
    showDrafts(drafts, role);
  };
  if (!draftRow.hidden) fill();
  const button = el("button", "Audit & outreach", "button draft-toggle");
  button.type = "button";
  button.setAttribute("aria-controls", draftRow.id);
  button.setAttribute("aria-expanded", !draftRow.hidden);
  button.addEventListener("click", () => {
    draftRow.hidden = !draftRow.hidden;
    if (draftRow.hidden) expandedDrafts.delete(role.id);
    else {
      expandedDrafts.add(role.id);
      fill();
    }
    button.setAttribute("aria-expanded", !draftRow.hidden);
  });
  row.lastElementChild.append(button);
  return [...resultRows, draftRow];
}

function prepCard(role) {
  const wrapper = el("article", "", "linkedin-role");
  wrapper.dataset.linkedinRole = role.id;
  const header = el("div", "", "linkedin-role-head");
  const who = el("div", "", "company-heading");
  const title = el("div");
  title.append(el("h3", role.title, "name"), el("p", [role.company, role.location].filter(Boolean).join(" · "), "detail"));
  who.append(companyMark(role.company), title);
  const submitted = isSubmitted(role);
  const closed = isRoleClosed(role);
  const current = checkoffs.get(checkKey("easy_apply", role.id));
  const tag = submitted ? (sourceSubmitted(role) ? "Submitted" : "Applied · you marked it")
    : closed ? "Closed · no longer available"
    : role.route === "check" ? "Job Hunter to verify" : current?.checked === false ? "Not applied" : "Ready to apply";
  const state = el("span", tag, "tag " + (submitted ? "submitted" : closed ? "closed" : role.route));
  title.append(state);
  const saved = el("span", "Reviewed", "tag strong");
  saved.hidden = !reviewed.has(role.id);
  title.append(saved);
  const quick = el("div", "", "linkedin-role-actions");
  const link = action(submitted || role.route === "check" ? "View LinkedIn posting" : "Open LinkedIn job", role.linkedin_url, role.title);
  link.classList.add("button", "open-linkedin");
  if (!submitted && role.route === "linkedin") link.classList.add("primary");
  quick.append(link);
  if (!sourceSubmitted(role) && (role.route === "linkedin" || current)) quick.append(linkedinStatusControls(role));
  header.append(who, quick);
  wrapper.append(header);
  if (!focusedRole) {
    const prep = el("a", "Screening questions & suggested answers", "prep-open");
    prep.href = itemViewHash("linkedin", role.id);
    prep.dataset.navAnchor = "prep-" + role.id;
    prep.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      goTo("linkedin", {}, role.id, prep);
    });
    wrapper.append(prep);
    return wrapper;
  }

  const content = el("div", "", "prep-body");
  content.append(el("h4", "Screening questions & suggested answers"));
  const prepChecklist = el("details", "", "prep-checklist");
  const checklist = el("ol");
  const instructions = [
    "Have your current CV and LinkedIn sign-in ready.",
    role.route === "check"
      ? "Job Hunter checks unconfirmed routes. This is the original posting, not a confirmed Easy Apply route."
      : "Check the details LinkedIn pre-fills before you submit.",
    "Replace placeholders and confirm every answer against the form.",
  ];
  checklist.append(...instructions.map((instruction) => el("li", instruction)));
  prepChecklist.append(el("summary", "Before you open LinkedIn"), checklist);
  content.append(prepChecklist);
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
        const answer = el("div", "", "prep-answer");
        const text = el("p", entry.answer, "prep-answer-text");
        const copy = el("button", "Copy answer", "button");
        copy.type = "button";
        copy.setAttribute("aria-label", "Copy answer for: " + entry.question);
        copy.addEventListener("click", () => copyField(
          entry.answer, copy, text, "Copy answer", "Answer copied. Check it before submitting."
        ));
        const answerHead = el("div", "", "prep-answer-head");
        answerHead.append(el("strong", "Suggested answer"), copy);
        answer.append(answerHead, text);
        item.append(answer);
      } else if (!entry.prep_note) {
        item.append(el("p", "No suggested answer logged.", "detail"));
      }
      if (entry.prep_note) {
        const prepNote = el("aside", "", "prep-note");
        prepNote.append(el("strong", "Prep note · not copied"), el("p", entry.prep_note));
        item.append(prepNote);
      }
      content.append(item);
    }
  }
  const actions = el("div", "", "prep-actions");
  if (!submitted) {
    const review = el("button", reviewed.has(role.id) ? "Undo reviewed" : "Mark prep reviewed", "button");
    review.type = "button";
    review.addEventListener("click", () => recordReview(role.id, review, saved));
    actions.append(review);
    content.append(actions);
  }
  const audit = el("details", "", "nested-drafts");
  audit.append(el("summary", "Application trail"), auditPanel(role));
  content.append(referralDetails(role), audit);
  if (role.outreach_drafts?.length) {
    const details = el("details", "", "nested-drafts");
    const pane = el("div", "", "draft-list");
    details.append(el("summary", draftCount(role)), pane);
    details.open = expandedDrafts.has(role.id);
    if (details.open) showDrafts(pane, role);
    details.addEventListener("toggle", () => {
      if (details.open) {
        expandedDrafts.add(role.id);
        showDrafts(pane, role);
      } else expandedDrafts.delete(role.id);
    });
    content.append(details);
  }
  wrapper.append(content);
  return wrapper;
}

function prepRows() {
  return payload.roles.filter((r) => r.linkedin_url && !r.ineligible_reason).sort((a, b) => (b.posted || "").localeCompare(a.posted || "") || Number(b.route === "linkedin") - Number(a.route === "linkedin"));
}

function updatePrepProgress() {
  const progress = byId("prep-progress");
  if (!progress) return;
  const displayed = new Set([...byId("records").querySelectorAll("[data-linkedin-role]")].map((card) => card.dataset.linkedinRole));
  const eligible = prepRows().filter((row) => !isSubmitted(row) && displayed.has(row.id));
  const total = eligible.filter((row) => reviewed.has(row.id)).length;
  progress.textContent = eligible.length
    ? total + " of " + eligible.length + " visible roles reviewed on this device"
    : "No prep to do in this view";
  byId("next-prep").disabled = total === eligible.length;
}

function renderPrep(selection) {
  const rows = prepRows();
  const list = el("div", "", "prep-list");
  if (focusedRole) {
    const role = rows.find((row) => row.id === focusedRole);
    byId("result-count").textContent = "";
    list.append(role ? prepCard(role) : el("p", "This LinkedIn role is no longer available.", "empty"));
    byId("records").replaceChildren(list);
    return;
  }
  const rules = {
    all: () => true, todo: (r) => r.route === "linkedin" && !isSubmitted(r),
    check: (r) => r.route === "check" && !isSubmitted(r), submitted: isSubmitted,
    reviewed: (r) => reviewed.has(r.id),
  };
  const visible = rows.filter((r) =>
    rules[selection.category](r) &&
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
    const role = visible.find((r) => !isSubmitted(r) && !reviewed.has(r.id));
    if (role) goTo("linkedin", {}, role.id, next);
  });
  next.dataset.navAnchor = "next-prep";
  toolbar.append(label, next);
  list.append(...visible.map(prepCard));
  const none = selection.category === "todo" && !selection.query
    ? "No confirmed Easy Apply tasks left. Choose Applied to see what you marked done."
    : "No LinkedIn roles match this filter.";
  byId("records").replaceChildren(toolbar, visible.length ? list : el("p", none, "empty"));
  updatePrepProgress();
}

function auditEntry(event, includeRole = false) {
  const item = el("li", "", "audit-entry");
  const role = includeRole ? [event.company, event.title].filter(Boolean).join(" · ") : "";
  const step = statusName(event.step);
  const meta = el("p", "", "audit-meta");
  if (event.at) {
    const time = el("time", activityTime(event.at));
    time.dateTime = event.at;
    meta.append(time);
  }
  if (role) meta.append(event.at ? " · " + step : step);
  if (meta.hasChildNodes()) item.append(meta);
  item.append(el("strong", role || step, "audit-label"));
  if (event.text) item.append(el("blockquote", event.text));
  if (event.form_answer) {
    item.append(el("p", event.form_answer.question, "detail"), el("p", "Answer given: " + event.form_answer.answer, "audit-answer"));
  }
  if (event.proof) item.append(proofDetails(event.proof, "Screenshot for this step", event.title || event.company || event.step));
  return item;
}

function proofDetails(url, title, name) {
  const details = el("details", "", "proof");
  details.append(el("summary", title), action("Open screenshot", url, name));
  details.addEventListener("toggle", () => {
    if (!details.open || details.querySelector("img")) return;
    const image = el("img");
    image.alt = title + " for " + name;
    image.addEventListener("error", () => image.remove(), { once: true });
    image.src = url;
    details.append(image);
  });
  return details;
}

function auditPanel(role, includeProof = true) {
  const panel = el("section", "", "role-audit");
  const links = el("div", "", "inline-links");
  if (role.listing_url === role.employer_url) {
    links.append(action("Employer listing · original source", role.employer_url, role.title));
  } else {
    links.append(action("Source listing", role.listing_url, role.title));
    if (role.employer_url) links.append(action("Employer listing", role.employer_url, role.title));
  }
  panel.append(el("h3", "Application trail"), el("p", roleState(role), "detail"), links);
  if (role.apply_channel) panel.append(el("p", "Route logged: " + ({
    linkedin_easy_apply: "LinkedIn Easy Apply", linkedin_redirect: "LinkedIn → employer",
    external: "Employer site / ATS",
  }[role.apply_channel] || statusName(role.apply_channel)), "detail"));
  if (!role.audit.length && role.result_summary) panel.append(el("p", role.result_summary));
  const manual = checkedEvent("easy_apply", role.id);
  if (manual) panel.append(el("p", "Easy Apply marked done " + activityTime(manual.at), "detail"));
  if (role.submitted_at) panel.append(el("p", "Submission logged " + activityTime(role.submitted_at), "detail"));
  if (role.audit.length) {
    const list = el("ol", "", "audit-list");
    list.append(...role.audit.map((event) => auditEntry(event)));
    panel.append(list);
  } else {
    panel.append(el("p", "No site transcript logged for this role.", "detail"));
  }
  if (role.screening_questions) {
    const prompts = el("details", "", "form-questions");
    const questions = el("ul");
    questions.append(...role.screening_questions.split(/;\s+/).map((question) => el("li", question)));
    prompts.append(el("summary", "Form questions recorded"), questions);
    panel.append(prompts);
  }
  if (role.proof.length && includeProof) {
    for (const [i, url] of role.proof.entries()) {
      const title = (isSubmitted(role) ? "Confirmation screenshot" : "Outcome screenshot") + (role.proof.length > 1 ? " " + (i + 1) : "");
      panel.append(proofDetails(url, title, role.title));
    }
  } else if (includeProof && isSubmitted(role)) {
    panel.append(el("p", "Confirmation screenshot not on file.", "proof-missing"));
  }
  return panel;
}

const emailEvents = {
  handed_off: "Handed to Email Drafter", draft_ready: "Draft ready", sent: "Sent",
  reply_received: "Reply received", follow_up_draft: "Follow-up draft ready",
  follow_up_sent: "Follow-up sent", bounced: "Delivery failed",
};

function refreshEmailOutreach() {
  if (emailOutreachLoading) return emailOutreachLoading;
  emailOutreachLoading = (async () => {
    let next;
    try {
      const response = await fetch("/api/email-outreach", { cache: "no-store" });
      if (response.status === 404) next = null;
      else if (response.ok) next = await response.json();
      else throw new Error();
    } catch {
      next = { error: true };
    }
    if (JSON.stringify(next) === JSON.stringify(emailOutreachSnapshot)) return;
    emailOutreachSnapshot = next;
    if (view === "people") {
      const emailHeadingFocused = document.activeElement?.id === "contact-email-heading";
      render();
      if (emailHeadingFocused) byId("contact-email-heading")?.focus({ preventScroll: true });
    }
  })().finally(() => { emailOutreachLoading = null; });
  return emailOutreachLoading;
}

function emailDraft(event) {
  const draft = el("details", "", "email-draft");
  draft.append(el("summary", event.kind === "follow_up_draft" ? "Read follow-up draft" : "Read email draft"),
    el("p", "Subject: " + event.subject), el("p", event.body, "email-body"));
  return draft;
}

function emailRecord(request) {
  const record = el("div", "", "email-record");
  const latest = request.history.at(-1);
  const pending = request.relay_state === "queued" ? "Saved · queued for Email Drafter"
    : request.relay_state === "claimed" ? "Saved · handoff not yet confirmed" : "Saved · not handed off";
  if (request.source !== "tracker") record.append(el("p", request.email, "email-address"),
      el("p", [request.role_title, latest ? emailEvents[latest.kind] : pending]
        .filter(Boolean).join(" · "), "detail"));
  else if (!request.history.length) return record;
  if (latest?.body) record.append(emailDraft(latest));
  const history = el("details", "", "email-history");
  const events = el("ol");
  const historyItem = (label, at) => {
    const item = el("li", label);
    const time = el("time", activityTime(at).replace(/ UAE$/, "\u00a0UAE"), "detail");
    time.dateTime = at;
    item.append(time);
    return item;
  };
  if (request.at) events.append(historyItem(request.source === "screenshot" ? "Recruiter lead logged" : "Work email saved", request.at));
  for (const event of request.history) {
    const item = historyItem(emailEvents[event.kind], event.at);
    if (event.body && event !== latest) item.append(emailDraft(event));
    events.append(item);
  }
  history.append(el("summary", "Email history"), events);
  record.append(history);
  return record;
}

function emailOutreachPanel(person, related) {
  const panel = el("section", "", "email-outreach");
  const links = el("div", "", "quick-status");
  links.append(action("Open Apollo", "https://app.apollo.io/", "Find a work email"));
  const chat = payload.workspace?.outreach_chat_url;
  if (chat) links.append(action("Open Job Hunter chat", chat, "Request an email draft privately"));
  const heading = el("h4", "Work email in three steps");
  heading.id = "contact-email-heading";
  heading.tabIndex = -1;
  panel.append(heading,
    el("ol", "", "email-steps"), links);
  const stepList = panel.querySelector(".email-steps");
  stepList.append(el("li", "Mark LinkedIn inactive or choose email."), el("li", "Add the confirmed Apollo work email."), el("li", "Review the draft here. Nothing sends without you."));
  if (!emailOutreachSnapshot?.requests) {
    const status = emailOutreachSnapshot === undefined ? "Checking private email availability."
      : emailOutreachSnapshot?.error ? "Private email entry and drafts are temporarily unavailable."
      : "Private email entry and drafts aren’t available in this portal yet.";
    panel.append(el("p", status, "detail"));
    panel.append(el("p", "Share the contact name, role and confirmed work email privately with Job Hunter. Email Drafter can prepare a draft for you to review in chat.", "detail"));
    return panel;
  }
  const thisPerson = (entry) => entry.linkedin_url === person.url &&
    entry.company.toLowerCase() === person.company.toLowerCase();
  for (const entry of (emailOutreachSnapshot.unverified_addresses || []).filter(thisPerson)) {
    panel.append(el("p", entry.email + " · Unverified address on file. Confirm before use.", "detail email-address"));
  }
  const preference = (emailOutreachSnapshot.preferences || []).find(thisPerson);
  const personKey = JSON.stringify([person.url, person.company]);
  const choose = el("button", "1 · Mark for email", "button quick-choice");
  choose.type = "button";
  choose.dataset.emailPerson = personKey;
  choose.setAttribute("aria-pressed", String(Boolean(preference)));
  const choiceStatus = el("p", preference
    ? "Marked for email. Nothing has been sent."
    : "Mark this contact to see any existing draft and add a confirmed address.", "detail");
  choiceStatus.setAttribute("role", "status");
  choose.addEventListener("click", async () => {
    if (choose.hasAttribute("aria-disabled")) return;
    choose.setAttribute("aria-disabled", "true");
    try {
      const result = await fetch("/api/email-outreach", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ linkedin_url: person.url, company: person.company, reach_by_email: !preference }),
      });
      if (!result.ok) throw new Error();
      await emailOutreachLoading;
      const moveFocus = document.activeElement === choose || document.activeElement === document.body;
      await refreshEmailOutreach();
      if (moveFocus && document.activeElement === document.body) {
        document.querySelector(`[data-email-person="${CSS.escape(personKey)}"]`)?.focus({ preventScroll: true });
      }
    } catch {
      choiceStatus.textContent = "Couldn’t update this contact. Try again.";
    } finally {
      choose.removeAttribute("aria-disabled");
    }
  });
  panel.append(choose, choiceStatus);
  const requests = emailOutreachSnapshot.requests.filter(thisPerson);
  if (!preference) {
    panel.append(...requests.map(emailRecord));
    return panel;
  }
  for (const draft of preference.drafts) {
    const savedDraft = el("div", "", "email-record");
    savedDraft.append(el("h5", "Existing email draft"), el("p", draft.role_title, "detail"),
      el("p", "Subject: " + draft.subject), el("p", draft.body, "email-body"));
    panel.append(savedDraft);
  }
  panel.append(el("p", emailOutreachSnapshot.draft_relay_enabled
    ? "Save the confirmed address once. Email Drafter’s draft will appear here for review; nothing is sent."
    : "Save the confirmed address, then ask Job Hunter to hand it to Email Drafter. New drafts appear below when ready.", "detail"));
  const form = el("form", "", "email-request");
  const label = el("label");
  label.append(el("span", "2 · Confirmed Apollo work email address"));
  const input = el("input");
  input.type = "email";
  input.autocomplete = "off";
  input.required = true;
  input.maxLength = 254;
  label.append(input);
  form.append(label);
  const roles = [...new Map(related.map(([role]) => [role.id, role])).values()];
  const select = el("select");
  if (roles.length > 1) {
    const roleLabel = el("label");
    roleLabel.append(el("span", "Role"), select);
    select.append(new Option("General outreach", ""), ...roles.map((role) => new Option(role.title, role.id)));
    form.append(roleLabel);
  } else if (roles.length === 1) {
    form.append(el("p", "Role: " + roles[0].title, "detail"));
  }
  const save = el("button", "3 · Start the draft", "button");
  save.type = "submit";
  form.dataset.emailRequest = personKey;
  const feedback = el("p", emailSaveFeedback.get(personKey), "detail email-feedback");
  feedback.setAttribute("role", "status");
  form.append(save, feedback);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (save.hasAttribute("aria-disabled")) return;
    save.setAttribute("aria-disabled", "true");
    try {
      const result = await fetch("/api/email-outreach", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: input.value, linkedin_url: person.url, company: person.company,
          role_id: roles.length === 1 ? roles[0].id : select.value,
        }),
      });
      if (!result.ok) throw new Error("Could not save that address. Check it and try again.");
      const saved = await result.json();
      input.value = "";
      const message = saved.queued ? "Saved. The current draft status is below." : "Saved. Not yet handed to Email Drafter.";
      emailSaveFeedback.set(personKey, message);
      feedback.textContent = message;
      const moveFocus = form.contains(document.activeElement) || document.activeElement === document.body;
      await emailOutreachLoading;
      await refreshEmailOutreach();
      if (moveFocus && (form.contains(document.activeElement) || document.activeElement === document.body)) {
        const current = [...document.querySelectorAll(".email-request")]
          .find((candidate) => candidate.dataset.emailRequest === personKey);
        current?.querySelector(".email-feedback")?.focus({ preventScroll: true });
      }
    } catch (error) {
      feedback.textContent = error.message;
    } finally {
      save.removeAttribute("aria-disabled");
    }
  });
  let autoDraftTimer;
  input.addEventListener("input", () => {
    window.clearTimeout(autoDraftTimer);
    if (!input.checkValidity()) return;
    autoDraftTimer = window.setTimeout(() => {
      if (input.checkValidity() && !save.hasAttribute("aria-disabled")) form.requestSubmit();
    }, 700);
  });
  feedback.tabIndex = -1;
  panel.append(form);
  panel.append(...requests.map(emailRecord));
  return panel;
}

function emailRecruiterLeads() {
  const section = el("section", "", "email-recruiters");
  const { query, category } = viewState.people;
  if (!["active", "Recruiter"].includes(category)) return section;
  const leads = (emailOutreachSnapshot?.requests || []).filter((request) =>
    request.source === "screenshot" &&
    matches([request.name, request.company, request.role_title], query));
  if (!leads.length) return section;
  section.append(el("h3", "Recruiter leads by email"));
  for (const lead of leads) {
    const card = el("article", "", "email-lead");
    card.append(el("h4", lead.name), el("p", [lead.company, lead.role_title].filter(Boolean).join(" · "), "detail"));
    if (lead.linkedin_url) card.append(action("LinkedIn profile", lead.linkedin_url, lead.name));
    if (lead.role_url) card.append(action("Open listing", lead.role_url, lead.role_title));
    card.append(emailRecord(lead));
    section.append(card);
  }
  return section;
}

function emailContactCard(person) {
  const key = "email-contact:" + person.id;
  const card = el("details", "", "email-contact");
  card.open = disclosureState.get(key) || false;
  card.addEventListener("toggle", () => disclosureState.set(key, card.open));
  const summary = el("summary");
  summary.append(el("strong", person.name), el("span", person.company, "detail"));
  card.append(summary);
  const info = el("dl", "", "email-contact-details");
  const details = [
    ["Role", person.role],
    ["Why contact them", person.why_contacted],
    ["Work email", person.email],
    ["Email verification", person.email_verified ? "Verified" : "Unverified"],
  ];
  const draft = person.history.findLast((event) => ["draft_ready", "follow_up_draft", "sent", "follow_up_sent"].includes(event.kind));
  details.push(["Draft status", draft ? emailEvents[draft.kind] : person.draft_state || "Not recorded"]);
  for (const [label, kind, value] of [["Sent", "sent", person.sent_at], ["Reply", "reply_received", person.replied_at],
    ["Follow-up", "follow_up_sent", person.followed_up_at]]) {
    const at = person.history.findLast((event) => event.kind === kind)?.at || value;
    details.push([label, at ? activityTime(at).replace(/ UAE$/, "\u00a0UAE") : "Not recorded"]);
  }
  const job = person.application;
  if (job.id) details.push(["Linked job", job.title]);
  else if (person.linked_opening) details.push(["Linked opening", person.linked_opening]);
  for (const [label, value] of details) if (value) info.append(el("dt", label), el("dd", value));
  card.append(info);
  const links = el("div", "", "inline-links");
  if (person.linkedin_url) links.append(action("LinkedIn profile", person.linkedin_url, person.name));
  else links.append(el("span", "No verified LinkedIn profile on file", "detail"));
  if (job.applied) {
    const application = el("a", "Open application", "action");
    application.href = appliedRoleHash(job.id);
    application.dataset.navAnchor = key;
    application.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      goTo("applied", { ...defaultViewState.applied }, job.id, application);
    });
    links.append(application);
  } else if (job.url) {
    links.append(action("Open listing", job.url, job.title), el("span", "No submission logged", "detail"));
  } else {
    links.append(el("span", "No linked application on file", "detail"));
  }
  card.append(links);
  if (person.history.length) card.append(emailRecord(person));
  return card;
}

function emailContactsPanel() {
  const { category, query } = viewState.people;
  const contacts = (emailOutreachSnapshot?.contacts || []).filter((person) =>
    (category === "active" || category === person.category) &&
    matches([person.name, person.company, person.role, person.linked_opening, person.application.title], query));
  if (!contacts.length) return null;
  const section = el("section", "", "email-contacts");
  section.dataset.count = contacts.length;
  section.append(el("h3", "Outreach contacts"),
    el("p", contacts.length + " email " + (contacts.length === 1 ? "contact" : "contacts") + " · saving details does not send mail.", "detail"));
  section.append(...contacts.slice(0, emailContactLimit).map(emailContactCard));
  if (contacts.length > emailContactLimit) {
    const more = el("button", "Show more email contacts", "button email-contact-more");
    more.type = "button";
    more.addEventListener("click", () => {
      const top = emailContactLimit;
      emailContactLimit += 12;
      render();
      document.querySelectorAll(".email-contact > summary")[top]?.focus();
    });
    section.append(more);
  }
  return section;
}

function outreachChart() {
  const start = payload.workspace?.sprint_start || "2026-11-30";
  const dayNumber = Math.max(1, Math.min(30, Math.floor((Date.parse(uaeDay(new Date())) - Date.parse(start)) / 86400000) + 1));
  const submissions = payload.roles.filter(isSubmitted);
  const chart = sprintTrendChart(start, dayNumber, submissions, payload.application_responses?.roles || []);
  chart.classList.add("outreach-sprint-chart");
  for (const bar of chart.querySelectorAll(".trend-bar")) {
    const height = Number.parseFloat(bar.style.height);
    bar.style.height = height <= 2 ? "4px" : Math.max(28, height) + "%";
  }
  return chart;
}

function outreachHero(rows) {
  const section = el("nav", "", "outreach-queue-filters");
  section.setAttribute("aria-label", "Outreach queue");
  const journeys = rows.map(contactJourney);
  const values = [
    ["needs", "Due now", journeys.filter(outreachDueNow).length],
    ["backlog", "Not requested", journeys.filter(outreachBacklog).length],
    ["waiting", "Waiting", journeys.filter((journey) => !outreachDueNow(journey) && !outreachBacklog(journey) && !journey.reply && !journey.emailReply).length],
    ["replied", "Replied", journeys.filter((journey) => journey.reply || journey.emailReply).length],
    ["all", "All", rows.length],
  ];
  for (const [key, label, count] of values) {
    const button = el("button", label + " · " + count, "button");
    button.type = "button";
    button.setAttribute("aria-pressed", String(outreachPipelineFilter === key));
    button.addEventListener("click", () => {
      outreachPipelineFilter = key;
      try { sessionStorage.setItem("precision-outreach-filter", key); } catch {}
      render();
    });
    section.append(button);
  }
  return section;
}

function outreachCopyButton(label, text, container) {
  const button = el("button", label, "button");
  button.type = "button";
  button.addEventListener("click", () => copyField(text, button, container, label, label.replace("Copy ", "") + " copied."));
  return button;
}

function focusOutreachPersonAfterSave(profile) {
  render();
  const card = document.querySelector(`[data-person-card="${CSS.escape(profile)}"]`);
  if (card) {
    card.focus({ preventScroll: true });
    card.scrollIntoView({ block: "center" });
  }
}

function sharedPersonActions(person, journey, row, options = {}) {
  const links = el("div", "", "inline-links outreach-actions shared-person-actions");
  if (person.url) {
    const linkedin = action("LinkedIn", person.url, person.name);
    linkedin.addEventListener("click", () => saveEvent({ step: "profile_opened", profile: person.url }));
    links.append(linkedin);
    const requestDone = Boolean(journey.request || journey.accepted);
    const sent = el("button", requestDone ? "Request sent ✓" : "Request sent", "button sent-button");
    sent.type = "button";
    sent.disabled = requestDone || historyEvents === null;
    sent.setAttribute("aria-label", "Record LinkedIn connection request sent to " + person.name);
    sent.addEventListener("click", async () => {
      sent.disabled = true;
      sent.textContent = "Saving…";
      if (await saveEvent({ step: "outreach_status", profile: person.url, status: "sent", method: "connection_request" })) {
        focusOutreachPersonAfterSave(person.url);
      } else {
        sent.disabled = false;
        sent.textContent = "Request sent";
      }
    });
    links.append(sent);
    if (journey.accepted && !journey.message) {
      const messageSent = el("button", "Message sent", "button message-sent-button");
      messageSent.type = "button";
      messageSent.disabled = historyEvents === null;
      messageSent.setAttribute("aria-label", "Record LinkedIn message sent to " + person.name);
      messageSent.addEventListener("click", async () => {
        messageSent.disabled = true;
        messageSent.textContent = "Saving…";
        if (await saveEvent({ step: "outreach_status", profile: person.url, status: "message_sent" })) {
          focusOutreachPersonAfterSave(person.url);
        } else {
          messageSent.disabled = false;
          messageSent.textContent = "Message sent";
        }
      });
      links.append(messageSent);
    }
    if (journey.message) links.append(el("span", "Message sent ✓", "tag submitted"));
    if (options.email !== false) {
      const emailLabel = journey.state === "Switch to email" ? "Add work email" : "Email options";
      const emailLink = openContactLink(person, emailLabel, "outreach-email-" + person.url, true);
      if (journey.state === "Switch to email") emailLink.classList.add("email-needed-action");
      links.append(emailLink);
    }
  }
  if (options.copyNote) links.append(outreachCopyButton("Copy note", options.copyNote, row));
  if (options.copyMessage) links.append(outreachCopyButton("Copy message", options.copyMessage, row));
  return links;
}

function outreachPersonRow(person, related) {
  const journey = contactJourney(person);
  const row = el("section", "", "outreach-person-row");
  const head = el("div", "", "outreach-person-head");
  const identity = el("div", "", "outreach-person-identity");
  const name = el("button", person.name, "role-title-button");
  name.type = "button";
  name.addEventListener("click", () => goTo("people", {}, "", name, person.url));
  identity.append(personAvatar(person), el("div", "", "outreach-person-copy"));
  identity.lastElementChild.append(name, el("p", [(person.title || "Contact").split(";")[0], person.type].filter(Boolean).join(" · "), "detail"));
  head.append(identity, el("span", journey.state, "tag " + journey.tone));
  row.append(head);
  const roles = related.map(([role]) => role.title).filter(Boolean);
  row.append(el("p", roles.length ? roles.join(" · ") : "Role not on file", "detail outreach-role-line"));
  const facts = el("div", "", "outreach-facts");
  if (journey.request) facts.append(el("span", "Request " + activityTime(journey.request.at)));
  if (journey.accepted) facts.append(el("span", "Accepted " + activityTime(journey.accepted.accepted_at)));
  if (journey.emailed) facts.append(el("span", "Emailed"));
  if (journey.emailReply || journey.reply) facts.append(el("span", "Reply received"));
  if (!facts.childElementCount) facts.append(el("span", "No outreach saved yet"));
  row.append(facts);
  if (journey.todo) row.append(el("p", journey.todo, "next-step"));
  const shared = related.map(([, draft]) => draft).find((draft) => draft.connection_note || draft.linkedin_message);
  row.append(sharedPersonActions(person, journey, row, {
    copyNote: shared?.connection_note,
    copyMessage: shared?.linkedin_message,
  }));
  return row;
}

function outreachCompanyCard(company, people, grouped) {
  const card = el("article", "", "company-card company-heading careers-company-card outreach-company-card");
  const body = el("div", "", "company-card-body");
  body.append(el("h3", company));
  const collapse = el("details", "", "career-company-collapse outreach-company-collapse");
  const summary = el("summary", "", "career-summary-line");
  const journeys = people.map((person) => contactJourney(person));
  const sentCount = journeys.filter((journey) => journey.request).length;
  const acceptedCount = journeys.filter((journey) => journey.accepted).length;
  const repliedCount = journeys.filter((journey) => journey.state === "Replied").length;
  const needRequests = journeys.filter(outreachBacklog).length;
  const actionCount = journeys.filter(outreachDueNow).length;
  summary.append(el("span", people.length + (people.length === 1 ? " person" : " people") + " · " + actionCount + " due now", "career-summary-count"));
  const context = el("span", "", "career-summary-context");
  context.textContent = [sentCount + " sent", acceptedCount + " accepted", repliedCount + " replied", needRequests + " not requested"].join(" · ");
  summary.append(context);
  collapse.append(summary);
  for (const person of people) {
    const related = grouped.get(JSON.stringify([person.url, person.company.toLowerCase()])) || [];
    collapse.append(outreachPersonRow(person, related));
  }
  body.append(collapse);
  card.append(companyMark(company), body);
  return card;
}

function outreachBucketFor(journey) {
  if (journey.reply || journey.emailReply) return "replied";
  if (journey.state === "Switch to email") return "email";
  if (journey.message || journey.emailed) return "message";
  if (journey.accepted) return "accepted";
  if (journey.request) return "pending";
  return "request";
}

const outreachPipeline = [
  ["request", "To request", "Send the first LinkedIn connection request."],
  ["pending", "Request sent / pending", "Waiting for LinkedIn acceptance."],
  ["accepted", "Accepted", "Accepted; send the prepared LinkedIn message."],
  ["message", "Message sent", "Message or email is out; watch for a reply or follow up."],
  ["email", "Email needed", "LinkedIn has not moved; Fahad needs to confirm a work email himself."],
  ["replied", "Replied", "People who responded and are now real connections."],
];

function outreachPersonCard(person, related) {
  const journey = contactJourney(person);
  const bucket = outreachBucketFor(journey);
  const card = el("article", "", "pipeline-person-card pipeline-" + bucket);
  card.tabIndex = -1;
  card.dataset.personCard = person.url;
  const head = el("div", "", "pipeline-person-head");
  const identity = el("div", "", "pipeline-person-identity");
  identity.append(companyMark(person.company));
  const copy = el("div", "", "pipeline-person-copy");
  const name = el("button", person.name, "role-title-button");
  name.type = "button";
  name.addEventListener("click", () => goTo("people", {}, "", name, person.url));
  copy.append(el("strong", person.company, "pipeline-company-name"), name,
    el("p", (person.title || "Contact").split(";")[0], "detail"));
  identity.append(copy);
  const stateLabel = outreachPipeline.find(([key]) => key === bucket)?.[1] || journey.state;
  const headBadges = el("div", "", "pipeline-card-badges");
  if (person.priority) headBadges.append(el("span", "Priority", "tag attention"));
  headBadges.append(el("span", stateLabel, "tag " + (bucket === "email" || bucket === "request" ? "attention" : bucket === "pending" ? "check" : "submitted")));
  head.append(identity, headBadges);
  card.append(head);
  const roleTitles = [...new Set([
    ...related.map(([role]) => role.title),
    ...(person.roles || []).map((entry) => entry.title),
  ].filter(Boolean))];
  card.append(el("p", roleTitles.length ? roleTitles.join(" · ") : "Role not on file", "detail pipeline-role-line"));
  const facts = el("div", "", "pipeline-facts");
  if (journey.request) facts.append(el("span", "Request " + activityTime(journey.request.at)));
  if (journey.accepted) facts.append(el("span", "Accepted " + activityTime(journey.accepted.accepted_at)));
  if (journey.message) facts.append(el("span", "Message " + activityTime(journey.message.at)));
  if (journey.emailed) facts.append(el("span", "Email sent"));
  if (journey.emailReply || journey.reply) facts.append(el("span", "Reply received"));
  if (!facts.childElementCount) facts.append(el("span", "Nothing sent yet"));
  card.append(facts);
  if (journey.todo) card.append(el("p", "Fahad · " + journey.todo + (journey.dueAt ? " Due " + activityTime(new Date(journey.dueAt).toISOString()) : ""), "next-step"));
  else if (bucket === "pending") card.append(el("p", "Waiting for acceptance. If nothing moves, email becomes the next route.", "next-step"));
  const shared = related.map(([, draft]) => draft).find((draft) => draft.connection_note || draft.linkedin_message);
  const actions = sharedPersonActions(person, journey, card, {
    copyNote: shared?.connection_note,
    copyMessage: shared?.linkedin_message,
  });
  const primary = actions.querySelector(journey.state === "Switch to email" ? ".email-needed-action" : journey.accepted && !journey.message ? ".message-sent-button" : ".sent-button:not(:disabled)");
  primary?.classList.add("primary");
  const more = el("details", "", "contact-secondary-actions");
  more.append(el("summary", "Drafts and email options"));
  for (const node of [...actions.children]) {
    if (node !== primary && !(node.tagName === "A" && node.getAttribute("href") === person.url)) more.append(node);
  }
  card.append(actions);
  if (more.children.length > 1) card.append(more);
  return card;
}


function refreshScreenshotUploads() {
  if (screenshotUploadsLoading) return screenshotUploadsLoading;
  screenshotUploadsLoading = (async () => {
    let next;
    try {
      const response = await fetch("/api/screenshot-uploads", { cache: "no-store" });
      if (!response.ok) throw new Error();
      next = await response.json();
    } catch {
      next = { error: true };
    }
    if (JSON.stringify(next) === JSON.stringify(screenshotUploads)) return;
    screenshotUploads = next;
    const uploadInUse = document.activeElement?.closest(".screenshot-upload-card") ||
      document.querySelector("#screenshot-upload-files")?.files.length;
    if (view === "people" && !focusedPerson && !uploadInUse) render();
  })().finally(() => { screenshotUploadsLoading = null; });
  return screenshotUploadsLoading;
}

function screenshotFileSize(bytes) {
  if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  return Math.max(1, Math.round(bytes / 1024)) + " KB";
}

function screenshotUploadsPanel() {
  const panel = el("section", "", "screenshot-upload-card");
  const heading = el("div", "", "screenshot-upload-heading");
  const copy = el("div", "", "screenshot-upload-copy");
  copy.append(el("h3", "Upload screenshots"),
    el("p", "Add LinkedIn or application screenshots from a phone gallery. Job Hunter can use them later for Outreach and Careers.", "detail"));
  heading.append(copy);
  const count = screenshotUploads?.uploads?.length || 0;
  if (count) heading.append(el("span", count + (count === 1 ? " saved" : " saved"), "pipeline-count"));
  panel.append(heading);

  const form = el("form", "", "screenshot-upload-form");
  const input = el("input");
  input.type = "file";
  input.id = "screenshot-upload-files";
  input.name = "images";
  input.accept = "image/png,image/jpeg,image/webp";
  input.multiple = true;
  input.className = "visually-hidden";
  const chooser = el("label", "", "screenshot-drop");
  chooser.htmlFor = input.id;
  const chooserTitle = el("strong", "Tap to choose screenshots");
  const chooserDetail = el("span", "PNG, JPEG or WebP · up to 8 at once");
  chooser.append(input, chooserTitle, chooserDetail);
  const chosen = el("p", "No screenshots selected yet.", "detail screenshot-chosen");
  input.addEventListener("change", () => {
    const files = [...input.files];
    chosen.textContent = files.length
      ? files.length + (files.length === 1 ? " screenshot selected: " : " screenshots selected: ") + files.map((file) => file.name).slice(0, 4).join(", ") + (files.length > 4 ? "…" : "")
      : "No screenshots selected yet.";
    submit.disabled = !files.length;
  });

  const noteLabel = el("label", "", "screenshot-note-label");
  noteLabel.append(el("span", "Short note (optional)"));
  const note = el("textarea");
  note.name = "note";
  note.rows = 2;
  note.maxLength = 600;
  note.placeholder = "Example: LinkedIn replies from today";
  noteLabel.append(note);

  const submit = el("button", "Upload screenshots", "button screenshot-submit");
  submit.type = "submit";
  submit.disabled = true;
  const feedback = el("p", screenshotUploadFeedback, "detail screenshot-upload-feedback");
  feedback.setAttribute("role", "status");
  form.append(chooser, chosen, noteLabel, submit, feedback);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    const files = [...input.files];
    if (!files.length) return;
    submit.disabled = true;
    submit.textContent = "Uploading…";
    feedback.textContent = "Uploading…";
    try {
      const data = new FormData();
      data.append("note", note.value);
      for (const file of files) data.append("images", file, file.name);
      const response = await fetch("/api/screenshot-uploads", { method: "POST", body: data });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Could not upload those screenshots. Try again.");
      const message = "Saved " + result.saved + (result.saved === 1 ? " screenshot" : " screenshots") + " to the portal.";
      screenshotUploadFeedback = message;
      screenshotUploads = {
        ...(screenshotUploads && !screenshotUploads.error ? screenshotUploads : {}),
        uploads: [...result.uploads, ...(screenshotUploads?.uploads || [])],
      };
      render();
    } catch (error) {
      feedback.textContent = error.message || "Could not upload those screenshots. Try again.";
      submit.disabled = false;
    } finally {
      submit.textContent = "Upload screenshots";
    }
  });
  panel.append(form);

  const list = el("div", "", "screenshot-upload-list");
  if (screenshotUploads === undefined) {
    list.append(el("p", "Checking uploaded screenshots…", "detail"));
  } else if (screenshotUploads?.error) {
    list.append(el("p", "Uploaded screenshots are temporarily unavailable.", "detail"));
  } else if (!screenshotUploads?.uploads?.length) {
    list.append(el("p", "No screenshots uploaded yet.", "empty"));
  } else {
    for (const upload of screenshotUploads.uploads) {
      const item = el("article", "", "screenshot-upload-item");
      const image = el("img");
      image.src = upload.url;
      image.alt = "Uploaded screenshot: " + upload.original_name;
      image.loading = "lazy";
      const itemCopy = el("div", "", "screenshot-upload-item-copy");
      itemCopy.append(el("strong", upload.original_name),
        el("span", activityTime(upload.at) + " · " + screenshotFileSize(upload.size), "detail"),
        el("p", upload.note || "No note", "detail"));
      item.append(image, itemCopy);
      list.append(item);
    }
  }
  panel.append(list);
  return panel;
}

function outreachPriorityScore(person, related, journey) {
  let score = 0;
  if (person.priority) score += 1000;
  if (journey.todo) score += 100;
  if (related.some(([role]) => isSubmitted(role))) score += 40;
  if (related.some(([role]) => role.fit === "strong")) score += 25;
  else if (related.some(([role]) => role.fit === "ok")) score += 12;
  else if (related.some(([role]) => role.fit === "stretch")) score += 4;
  if (person.type === "Hiring manager") score += 20;
  else if (person.type === "Recruiter") score += 12;
  else if (person.type === "CFO / mentor") score += 8;
  if (related.some(([, draft]) => draft.connection_note || draft.linkedin_message)) score += 10;
  return score;
}

function renderOutreachOverview(rows, sections, grouped, groupedByUrl) {
  const page = el("div", "", "careers-page outreach-page");
  page.append(outreachHero(rows));
  const visibleRows = rows.filter((person) => {
    const journey = contactJourney(person);
    if (outreachPipelineFilter === "needs") return outreachDueNow(journey);
    if (outreachPipelineFilter === "backlog") return outreachBacklog(journey);
    if (outreachPipelineFilter === "waiting") return !outreachDueNow(journey) && !outreachBacklog(journey) && !journey.reply && !journey.emailReply;
    if (outreachPipelineFilter === "replied") return Boolean(journey.reply || journey.emailReply);
    return true;
  });
  const buckets = Object.fromEntries(outreachPipeline.map(([key]) => [key, []]));
  for (const person of visibleRows) {
    buckets[outreachBucketFor(contactJourney(person))].push(person);
  }
  const relatedFor = (person) => grouped.get(JSON.stringify([person.url, person.company.toLowerCase()])) || groupedByUrl.get(person.url) || [];
  const pipeline = el("div", "", "outreach-pipeline");
  const visiblePipeline = outreachPipeline.filter(([key]) => buckets[key].length);
  for (const [key, label, detail] of visiblePipeline) {
    const people = buckets[key].sort((a, b) => {
      const aDue = contactJourney(a).dueAt || Infinity;
      const bDue = contactJourney(b).dueAt || Infinity;
      if (aDue !== bDue) return aDue - bDue;
      const scoreDiff = outreachPriorityScore(b, relatedFor(b), contactJourney(b)) - outreachPriorityScore(a, relatedFor(a), contactJourney(a));
      if (scoreDiff !== 0) return scoreDiff;
      return (a.company || "").localeCompare(b.company || "") || a.name.localeCompare(b.name);
    });
    const section = el("section", "", "sprint-box outreach-pipeline-section pipeline-section-" + key);
    const heading = el("div", "", "pipeline-section-heading");
    heading.append(el("h3", label), el("span", people.length + (people.length === 1 ? " person" : " people"), "pipeline-count"));
    section.append(heading, el("p", detail, "detail"));
    if (people.length) {
      const grid = el("div", "", "outreach-pipeline-grid");
      for (const person of people) {
        grid.append(outreachPersonCard(person, relatedFor(person)));
      }
      section.append(grid);
    } else {
      section.append(el("p", "Nobody is in this stage right now.", "empty pipeline-empty"));
    }
    pipeline.append(section);
  }
  if (!visibleRows.length) {
    pipeline.append(el("p", outreachPipelineFilter === "needs" ? "No follow-ups due." : "No contacts match this filter.", "empty"));
    const reset = el("button", "Show all contacts", "button");
    reset.type = "button";
    reset.addEventListener("click", () => { outreachPipelineFilter = "all"; render(); });
    pipeline.append(reset);
  }
  page.append(pipeline);
  const supporting = el("details", "", "secondary-workflows");
  rememberDisclosure(supporting, "precision-outreach-supporting");
  supporting.append(el("summary", "Screenshot intake and email activity"), screenshotUploadsPanel(), ...sections);
  page.append(supporting);
  byId("records").replaceChildren(page);
}

function renderPeople(rows, sections) {
  const grouped = new Map();
  const groupedByUrl = new Map();
  for (const role of payload.roles) {
    for (const draft of role.outreach_drafts) {
      if (!draft.url) continue;
      const key = JSON.stringify([draft.url, role.company.toLowerCase()]);
      const records = grouped.get(key) || [];
      records.push([role, draft]);
      grouped.set(key, records);
      const byUrl = groupedByUrl.get(draft.url) || [];
      byUrl.push([role, draft]);
      groupedByUrl.set(draft.url, byUrl);
    }
  }
  if (!focusedPerson) {
    renderOutreachOverview(rows, sections, grouped, groupedByUrl);
    return;
  }
  const list = el("div", "", "people-list contacts-list");
  if (focusedPerson) {
    const switcher = el("div", "", "contact-switcher");
    const label = el("label", "CONTACT WORKSPACE");
    const select = el("select");
    select.setAttribute("aria-label", "Switch contact");
    for (const person of payload.contacts.filter((person) => !person.inactive || person.url === focusedPerson)) {
      const option = el("option", person.name + " · " + person.company);
      option.value = person.url;
      option.selected = person.url === focusedPerson;
      select.append(option);
    }
    select.addEventListener("change", () => goTo("people", {}, "", select, select.value));
    label.append(select);
    const back = el("button", "All contacts", "button");
    back.type = "button";
    back.addEventListener("click", () => goTo("people", {}, "", back));
    switcher.append(label, back);
    list.append(switcher);
  }
  if (!focusedPerson) {
    const selection = viewState.people;
    const heading = el("div", "", "outreach-directory-heading");
    heading.append(el("h3", "LinkedIn contacts"));
    const modes = el("div", "", "quick-status");
    modes.setAttribute("role", "group");
    modes.setAttribute("aria-label", "Group LinkedIn contacts by");
    for (const [layout, label] of [["roles", "By role"], ["people", "By person"]]) {
      const control = el("button", label, "button quick-choice");
      control.type = "button";
      control.dataset.outreachLayout = layout;
      control.setAttribute("aria-pressed", String(selection.layout === layout));
      control.addEventListener("click", () => {
        if (selection.layout === layout) return;
        selection.layout = layout;
        rememberView();
        render();
        document.querySelector(`[data-outreach-layout="${layout}"]`)?.focus({ preventScroll: true });
      });
      modes.append(control);
    }
    heading.append(modes);
    list.append(heading);
    if (selection.layout === "roles") {
      renderRoleContacts(list, rows);
      byId("records").replaceChildren(...sections, list);
      return;
    }
  }
  for (const person of rows) {
    const card = el("article", "", "person-card contact-card");
    const identity = el("div", "", "contact-identity");
    const title = el("h3", focusedPerson ? person.name : "");
    if (!focusedPerson) {
      const open = el("button", person.name, "role-title-button");
      open.type = "button";
      open.dataset.navAnchor = "person-" + person.url;
      open.addEventListener("click", () => goTo("people", {}, "", open, person.url));
      title.append(open);
    }
    const record = el("div");
    const related = grouped.get(JSON.stringify([person.url, person.company.toLowerCase()])) || [];
    const journey = contactJourney(person);
    const links = el("div", "", "inline-links contact-destinations");
    const profileLink = action("LinkedIn profile", person.url, person.name);
    profileLink.addEventListener("click", () => saveEvent({ step: "profile_opened", profile: person.url }));
    links.append(profileLink);
    const sent = el("button", journey.request ? "Sent ✓" : "Sent", "button sent-button");
    sent.type = "button";
    sent.disabled = Boolean(journey.request) || historyEvents === null;
    sent.setAttribute("aria-label", "Record LinkedIn request sent to " + person.name);
    sent.addEventListener("click", async () => {
      sent.disabled = true;
      if (!(await saveEvent({ step: "outreach_status", profile: person.url, status: "sent", method: "connection_request" }))) sent.disabled = false;
      else document.dispatchEvent(new Event("progress-saved"));
    });
    links.append(sent);
    for (const [role] of related) {
      if (role.listing_url) links.append(action("Job page: " + role.title, role.listing_url, role.title));
    }
    if (!related.some(([role]) => role.listing_url)) links.append(el("span", "Job page not on file", "detail"));
    record.append(title, el("p", [person.title, person.company, person.type].filter(Boolean).join(" · "), "detail"));
    const stateLine = el("div", "", "contact-journey");
    stateLine.append(el("span", journey.state, "tag " + journey.tone));
    if (journey.request) stateLine.append(el("span", "Request " + activityTime(journey.request.at), "detail"));
    if (journey.accepted) stateLine.append(el("span", "Accepted " + activityTime(journey.accepted.accepted_at), "detail"));
    if (journey.emailed) stateLine.append(el("span", "Email sent", "tag check"));
    else if (!journey.accepted) stateLine.append(el("span", "No acceptance or email yet", "tag attention"));
    if (journey.emailReply || journey.reply) stateLine.append(el("span", "Reply received", "tag submitted"));
    record.append(stateLine);
    if (journey.todo) record.append(el("p", journey.todo, "next-step"));
    record.append(links);
    const company = el("div", "", "company-heading contact-company");
    company.append(companyMark(person.company), personAvatar(person), record);
    if (!Object.hasOwn(companyIcons, person.company)) record.append(el("small", "Logo not on file", "detail"));
    identity.append(company);
    card.append(identity);
    const messages = el("div", "", "contact-messages");
    if (focusedPerson) messages.append(emailOutreachPanel(person, related));
    if (person.inactive) {
      identity.append(el("p", "LinkedIn inactive · email preparation is available.", "detail"));
    } else {
      identity.append(outreachControls(person.url, person.name));
      if (related.length) {
        const shared = related.map(([, draft]) => draft).find((draft) => draft.connection_note || draft.linkedin_message);
        if (shared) messages.append(draftFields(shared, null, false, "linkedin"));
        messages.append(...related.map(([role, draft]) => draftFields(draft, role, false, "role")));
      }
      else messages.append(el("p", "No uniquely matched opening or message draft logged yet.", "detail"));
    }
    card.append(messages);
    list.append(card);
  }
  if (!focusedPerson && !rows.length) list.append(el("p", "No people match this filter.", "empty"));
  byId("records").replaceChildren(...sections, list);
}

function renderRoleContacts(list, rows) {
  const key = (url, company) => JSON.stringify([url.toLowerCase(),
    company.normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}_]+/gu)?.join(" ") || ""]);
  const visible = new Set(rows.map((person) => key(person.url, person.company)));
  const found = new Set();
  for (const role of payload.roles) {
    const contacts = outreachContacts(role).filter((person) => visible.has(key(person.url, role.company)));
    if (!contacts.length) continue;
    const card = el("article", "", "role-contact-card");
    const heading = el("div", "", "company-heading");
    const record = el("div");
    record.append(el("h4", role.title), el("p", [role.company, roleState(role)].join(" · "), "detail"),
      role.listing_url ? action("Job page", role.listing_url, role.title) : el("p", "Job page not on file", "detail"));
    if (!Object.hasOwn(companyIcons, role.company)) record.append(el("small", "Logo not on file", "detail"));
    heading.append(companyMark(role.company), record);
    card.append(heading);
    const people = el("ul", "", "role-contact-list");
    for (const person of contacts) {
      found.add(key(person.url, role.company));
      const row = el("li");
      const identity = el("div");
      identity.append(el("strong", person.name), el("p",
        [person.contact_type, person.title].filter(Boolean).join(" · "), "detail"));
      const links = el("div", "", "role-contact-links");
      const open = el("button", "Outreach options", "back-link");
      open.type = "button";
      open.setAttribute("aria-label", "Outreach options for " + person.name);
      open.dataset.navAnchor = "role-contact-" + role.id + ":" + person.url;
      open.addEventListener("click", () => goTo("people", {}, "", open, person.url));
      const linkedin = action("LinkedIn", person.url, person.name);
      linkedin.addEventListener("click", () => saveEvent({ step: "profile_opened", profile: person.url }));
      const sent = el("button", contactJourney(person).request ? "Sent ✓" : "Sent", "button sent-button");
      sent.type = "button";
      sent.disabled = Boolean(contactJourney(person).request) || historyEvents === null;
      sent.addEventListener("click", async () => {
        sent.disabled = true;
        if (!(await saveEvent({ step: "outreach_status", profile: person.url, status: "sent", method: "connection_request" }))) sent.disabled = false;
      });
      links.append(linkedin, sent, open, openContactLink(person, "Email options", "role-email-" + role.id + "-" + person.url, true));
      row.append(identity, links);
      people.append(row);
    }
    card.append(people);
    list.append(card);
  }
  if (!found.size || found.size < visible.size) {
    list.append(el("p", found.size
      ? "Some contacts aren’t linked to a unique role. Use By person to see them."
      : "No contacts match a role in this filter. Use By person to see unlinked contacts.", "detail outreach-directory-note"));
  }
}


function applicationTrack(role) {
  const response = responseForRole(role);
  const notes = (historyEvents || []).filter((event) => event.step === "application_note" && event.role_id === role.id);
  const section = el("section", "", "application-track");
  const stages = ["applied", "assessment", "interview", "offer", "closed"];
  const names = { applied: "Applied", assessment: "Assessment", interview: "Interview rounds", offer: "Offer", closed: "Closed" };
  const currentStage = isRoleClosed(role) ? "closed"
    : response?.status === "assessment_invited" ? "assessment"
    : response?.status === "interview_invited" ? "interview"
    : response?.status === "not_this_time" ? "closed"
    : notes.at(-1)?.stage || "applied";
  const list = el("ol", "", "track-stages");
  for (const stage of stages) {
    const completed = stage === "applied" || notes.some((note) => note.stage === stage);
    const item = el("li", names[stage], stage === currentStage ? "current" : completed ? "done" : "");
    list.append(item);
  }
  section.append(el("h4", "Progress"), list);
  const responseCopy = el("div", "", "track-response");
  if (response && response.status !== "not_checked") {
    responseCopy.append(el("strong", (isRoleClosed(role) ? "Closed · " : "") + statusName(response.status)), el("p", response.summary || response.subject || "Reply details not on file.", "detail"));
    if (response.stage) responseCopy.append(el("p", "Stage source: response log · " + (response.stage_at ? "Recorded " + activityTime(response.stage_at) : "Stage date not on file"), "detail"));
    if (response.deadline || response.deadline_at) responseCopy.append(el("p", "Next step date: " + (response.deadline_at || response.deadline), "next-step"));
  } else responseCopy.append(el("p", "No reply or next step on file yet.", "detail"));
  const replies = outreachContacts(role).map((person) => ({ person, journey: contactJourney(person) })).filter(({ journey }) => journey.reply || journey.emailReply);
  if (replies.length) {
    const people = el("ul", "", "track-replies");
    for (const { person } of replies) people.append(el("li", person.name + " replied · details in outreach history"));
    responseCopy.append(people);
  }
  section.append(responseCopy);
  if (notes.length) {
    const noteList = el("ul", "", "track-notes");
    for (const note of notes.slice(-3).reverse()) {
      noteList.append(el("li", [activityTime(note.at), names[note.stage], note.note, note.next_step && "Next: " + note.next_step + (note.next_date ? " · " + note.next_date : "")].filter(Boolean).join(" · ")));
    }
    section.append(noteList);
  }
  const form = el("form", "", "track-note-form");
  const noteLabel = el("label", "Add interview or progress note");
  const note = el("textarea");
  note.rows = 3;
  note.maxLength = 1200;
  note.required = true;
  noteLabel.append(note);
  const stageLabel = el("label", "Stage");
  const stage = el("select");
  stage.append(...stages.map((value) => new Option(names[value], value)));
  stage.value = currentStage;
  stageLabel.append(stage);
  const stepLabel = el("label", "Next step");
  const nextStep = el("input");
  nextStep.maxLength = 240;
  stepLabel.append(nextStep);
  const dateLabel = el("label", "Next step date");
  const nextDate = el("input");
  nextDate.type = "date";
  dateLabel.append(nextDate);
  const save = el("button", "Save note", "button");
  save.type = "submit";
  form.append(noteLabel, stageLabel, stepLabel, dateLabel, save);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    save.disabled = true;
    if (await saveEvent({ step: "application_note", role_id: role.id, note: note.value, stage: stage.value, next_step: nextStep.value, next_date: nextDate.value })) {
      note.value = "";
      render();
    } else save.disabled = false;
  });
  section.append(form);
  return section;
}

function renderApplied(roles) {
  const list = el("div", "", "people-list applied-list");
  for (const role of roles) {
    const card = el("article", "", "person-card applied-card");
    const heading = el("div", "", "company-heading");
    const record = el("div");
    const title = el("h3", focusedRole ? role.title : "");
    if (!focusedRole) {
      const open = el("button", role.title, "role-title-button");
      open.type = "button";
      open.dataset.navAnchor = "applied-role-" + role.id;
      open.addEventListener("click", () => goTo("applied", defaultViewState.applied, role.id, open));
      title.append(open);
    }
    record.append(title, el("p", [role.company, activityTime(role.submitted_at)].filter(Boolean).join(" · "), "detail"));
    heading.append(companyMark(role.company), record);
    card.append(heading, el("span", sourceSubmitted(role) ? "Submitted" : "Applied · you marked it", "tag submitted"));
    card.append(applicationTrack(role));
    if (role.result_summary) card.append(el("p", role.result_summary, "applied-summary"));
    const evidence = el("div", "", "applied-evidence");
    const receipts = el("div", "", "applied-receipts");
    for (const [i, url] of role.proof.entries()) {
      const figure = el("figure", "", "receipt");
      const image = el("img");
      image.alt = "Confirmation screenshot for " + role.title;
      image.loading = "eager";
      image.addEventListener("load", () => {
        figure.classList.toggle("receipt-tall", image.naturalHeight > image.naturalWidth);
      }, { once: true });
      image.src = url;
      const fallback = el("p", "Screenshot couldn’t load.", "proof-missing");
      fallback.hidden = true;
      image.addEventListener("error", () => { image.hidden = true; fallback.hidden = false; }, { once: true });
      const caption = el("figcaption", role.proof.length > 1 ? "Application receipt " + (i + 1) : "Application receipt");
      const zoom = el("button", "", "button");
      zoom.type = "button";
      const zoomKey = "receipt:" + role.id + ":" + i;
      const preview = el("div", "", "receipt-preview");
      preview.id = "receipt-preview-" + role.id + "-" + i;
      preview.setAttribute("role", "region");
      preview.setAttribute("aria-label", caption.textContent + " for " + role.title);
      preview.append(image);
      const filename = url.split("/").pop();
      const verifiedCrop = receiptCrops[filename] || (filename?.startsWith("amazon-") ? [4, 19, 92, 30] : null);
      if (verifiedCrop) {
        const crop = el("div", "", "receipt-crop");
        const excerpt = el("img");
        const [x, y, width, height] = verifiedCrop;
        excerpt.alt = "Confirmation area for " + role.title;
        excerpt.loading = "lazy";
        excerpt.src = url;
        excerpt.style.setProperty("--crop-width", (10000 / width) + "%");
        excerpt.style.setProperty("--crop-x", (-100 * x / width) + "%");
        excerpt.style.setProperty("--crop-y", "-" + y + "%");
        const sizeCrop = (original) => crop.style.setProperty("--crop-ratio", (original.naturalWidth * width) + " / " + (original.naturalHeight * height));
        if (image.naturalWidth) sizeCrop(image);
        if (excerpt.naturalWidth) sizeCrop(excerpt);
        else excerpt.addEventListener("load", () => sizeCrop(excerpt), { once: true });
        excerpt.addEventListener("error", () => figure.classList.remove("has-crop"), { once: true });
        crop.append(excerpt);
        preview.append(crop);
        figure.classList.add("has-crop");
      }
      zoom.setAttribute("aria-controls", preview.id);
      const updateZoom = () => {
        const expanded = disclosureState.get(zoomKey) === true;
        figure.classList.toggle("expanded", expanded);
        zoom.setAttribute("aria-expanded", String(expanded));
        zoom.textContent = expanded ? "Fit receipt" : "Enlarge receipt";
        preview.tabIndex = expanded ? 0 : -1;
        if (!expanded) {
          preview.scrollTop = 0;
          preview.scrollLeft = 0;
        }
      };
      image.addEventListener("error", () => { preview.hidden = true; zoom.hidden = true; }, { once: true });
      zoom.addEventListener("click", () => {
        disclosureState.set(zoomKey, !disclosureState.get(zoomKey));
        updateZoom();
      });
      updateZoom();
      caption.append(zoom);
      figure.append(caption, preview, fallback);
      receipts.append(figure);
    }
    if (!role.proof.length) receipts.append(el("p", "Confirmation screenshot not on file.", "proof-missing"));
    const answers = el("section", "", "applied-answers");
    answers.append(el("h4", "Answers entered"));
    const rows = new Map(role.submitted_answers.map((entry) => [entry.question.toLowerCase(), entry]));
    if (sourceSubmitted(role)) {
      for (const { form_answer: entry } of role.audit) {
        if (entry && !rows.has(entry.question.toLowerCase())) rows.set(entry.question.toLowerCase(), entry);
      }
    }
    if (rows.size) {
      const entries = [...rows.values()];
      const appendAnswers = (container, values) => {
        const list = el("dl");
        for (const entry of values) {
          list.append(el("dt", entry.question), el("dd", entry.answer || "Not recoverable", entry.answer ? "" : "detail"));
        }
        container.append(list);
      };
      appendAnswers(answers, entries.slice(0, 3));
      if (entries.length > 3) {
        const more = el("details", "", "nested-drafts");
        rememberDisclosure(more, "answers:" + role.id);
        more.append(el("summary", "Show " + (entries.length - 3) + " more " + (entries.length === 4 ? "answer" : "answers")));
        appendAnswers(more, entries.slice(3));
        answers.append(more);
      }
    } else {
      answers.append(el("p", "No shareable answers recorded for this role yet.", "detail"));
    }
    evidence.append(receipts, answers);
    card.append(evidence);
    const trail = el("details", "", "nested-drafts");
    rememberDisclosure(trail, "trail:" + role.id);
    trail.append(el("summary", "Application trail & form details"), auditPanel(role, false));
    card.append(trail, referralDetails(role));
    const outreach = el("section", "", "applied-outreach");
    outreach.append(el("h4", "Who to reach next"), contactLinks(role));
    const drafts = el("div", "", "draft-list");
    showDrafts(drafts, role);
    if (drafts.childElementCount) {
      const details = el("details", "", "nested-drafts");
      rememberDisclosure(details, "drafts:" + role.id, role.id === focusedRole);
      details.append(el("summary", "Messages to send · " + draftCount(role)), drafts);
      outreach.append(details);
    }
    card.append(outreach);
    list.append(card);
  }
  byId("records").replaceChildren(list);
}

function renderAudit(selection) {
  const entries = payload.audit_log.filter((event) =>
    matches([event.company, event.title, event.step.replaceAll("_", " "), event.text, event.at], selection.query));
  byId("result-count").textContent = entries.length + " events";
  if (!entries.length) {
    byId("records").replaceChildren(el("p", selection.query ? "No matching audit events." : "No portal or application responses have been synced yet.", "empty"));
    return;
  }
  const list = el("ol", "", "audit-list global-audit");
  list.append(...entries.map((event) => auditEntry(event, true)));
  byId("records").replaceChildren(list);
}

function field(title, type, maxLength) {
  const label = el("label", title);
  const input = el("input");
  input.type = type;
  input.required = true;
  if (maxLength) input.maxLength = maxLength;
  label.append(input);
  return [label, input];
}

function rememberDisclosure(details, key, initiallyOpen = false) {
  details.open = disclosureState.get(key) ?? initiallyOpen;
  details.addEventListener("toggle", () => {
    if (details.isConnected) disclosureState.set(key, details.open);
  });
}

function postLog(today) {
  const panel = el("section", "", "workspace-block");
  panel.append(el("h3", "Published posts"),
    el("p", "Log published posts and observed replies or mentions. Timing alone doesn’t prove a post caused a reply.", "detail"));
  const form = el("form", "", "post-form");
  const [dayLabel, day] = field("Post date", "date");
  const [topicLabel, topic] = field("Topic", "text", 180);
  const [urlLabel, url] = field("LinkedIn post link", "url", 1000);
  const [observedLabel, observed] = field("Observed impact (optional)", "text", 400);
  for (const [key, input] of Object.entries({ day, topic, url, observed })) {
    input.value = postDraft[key] ?? (key === "day" ? today : "");
    input.addEventListener("input", () => { postDraft[key] = input.value; });
  }
  day.max = today;
  observed.required = false;
  const submit = el("button", "Log published post", "button primary");
  submit.type = "submit";
  submit.disabled = historyEvents === null;
  form.append(dayLabel, topicLabel, urlLabel, observedLabel, submit);
  form.addEventListener("submit", async (evt) => {
    evt.preventDefault();
    submit.disabled = true;
    if (await saveEvent({ step: "post_logged", day: day.value, topic: topic.value, url: url.value, observed: observed.value })) {
      postDraft = {};
      render();
      byId("records").querySelector(".post-form button").focus();
    } else {
      submit.disabled = false;
    }
  });
  const list = el("ul", "", "post-list");
  const publishedDrafts = [...voicePosted.values()].sort((a, b) => b.day.localeCompare(a.day));
  for (const posted of publishedDrafts) {
    const proposal = voiceDraft(posted.draft_id);
    const title = proposal?.title || "Draft no longer in the source snapshot";
    const item = el("li");
    item.append(el("span", "Posted on " + posted.day + " · " + title, "name"),
      el("p", "Manually recorded by you. No LinkedIn post link is on file for this entry.", "detail"));
    if (proposal) {
      const review = el("button", "View posted draft", "button");
      review.type = "button";
      review.addEventListener("click", () => goTo("voice-proposals", {}, proposal.id, review));
      item.append(review);
    }
    list.append(item);
  }
  for (const post of posts) {
    const item = el("li");
    const remove = el("button", "Remove", "button");
    remove.type = "button";
    remove.setAttribute("aria-label", "Remove post: " + post.topic);
    remove.addEventListener("click", async () => {
      if (!window.confirm("Remove this post from the published log?")) return;
      remove.disabled = true;
      if (await saveEvent({ step: "post_removed", post_id: post.post_id })) render();
      else remove.disabled = false;
    });
    item.append(el("span", post.day + " · " + post.topic, "name"), action("View post", post.url, post.topic));
    if (post.observed) item.append(el("p", post.observed, "detail"));
    item.append(remove);
    list.append(item);
  }
  if (!posts.length && !publishedDrafts.length) panel.append(el("p", "No posts logged.", "detail"));
  panel.append(list);
  const manual = el("details", "", "secondary-workflows");
  rememberDisclosure(manual, "voice-manual-publication");
  manual.append(el("summary", "Log a different LinkedIn post"), form);
  panel.append(manual);
  return panel;
}

function rememberView(focus = "") {
  history.replaceState({ jobHunter: {
    view, filters: { ...viewState[view] }, backTo, role: focusedRole, person: focusedPerson, scroll: window.scrollY, focus,
  } }, "");
}

function viewHeading() {
  return byId("home-view-title") || byId("view-title");
}

function goTo(target, settings = {}, role = "", trigger = null, person = "", replace = false, email = false) {
  const before = view;
  const changed = target !== view || role !== focusedRole || person !== focusedPerson;
  if (changed && !replace) rememberView(trigger?.dataset.navAnchor);
  view = target;
  focusedRole = role;
  focusedPerson = person;
  if (target === "applied" && role) disclosureState.set("drafts:" + role, true);
  Object.assign(viewState[target], settings);
  if (changed) {
    backTo = replace ? "" : before;
    history[replace ? "replaceState" : "pushState"]({ jobHunter: { view, filters: { ...viewState[view] }, backTo, role, person } },
      "", role || person ? itemViewHash(view, role || person) + (email ? "&focus=email" : "") : "#" + view);
  } else {
    rememberView();
  }
  closeWorkspaceMenus();
  showWriteError("");
  render();
  if (isCommunityView() || view === "voice-proposals") refreshCommunity();
  if (view === "responses") refreshResponses();
  if (view === "people") {
    refreshEmailOutreach();
    refreshScreenshotUploads();
  }
  viewHeading().focus({ preventScroll: true });
  byId("workspace").scrollIntoView({ block: "start" });
  if (email) focusContactEmail();
}

function focusContactEmail() {
  const heading = byId("contact-email-heading");
  if (!heading) return;
  heading.scrollIntoView({ block: "start" });
  heading.focus({ preventScroll: true });
}

function restoreView() {
  view = hashView();
  const entry = history.state?.jobHunter;
  const saved = entry?.view === view ? entry : null;
  backTo = saved?.backTo || saved?.drillFrom || "";
  focusedRole = view === "people" ? "" : routeItem(view);
  focusedPerson = view === "people" ? routeItem(view) || saved?.person || "" : "";
  if (saved?.filters) Object.assign(viewState[view], saved.filters);
  if (view === "home") {
    const requestedDay = new URLSearchParams(location.hash.split("?")[1]).get("day");
    if (/^\d{4}-\d{2}-\d{2}$/.test(requestedDay || "") && Number.isFinite(Date.parse(requestedDay))) viewState.home.day = requestedDay;
  }
  closeWorkspaceMenus();
  showWriteError("");
  render();
  if (isCommunityView() || view === "voice-proposals") refreshCommunity();
  if (view === "responses") refreshResponses();
  if (view === "people") refreshEmailOutreach();
  const trigger = saved?.focus ? document.querySelector(`[data-nav-anchor="${CSS.escape(saved.focus)}"]`) : null;
  const focusTarget = trigger?.closest("details:not([open])")?.querySelector("summary") || trigger
    || (saved?.focus?.startsWith("voice-post-") && byId("voice-skipped")) || viewHeading();
  focusTarget.focus({ preventScroll: true });
  if (view === "people" && new URLSearchParams(location.hash.split("?")[1]).get("focus") === "email") focusContactEmail();
  else if (Number.isFinite(saved?.scroll)) window.scrollTo(0, saved.scroll);
  else byId("workspace").scrollIntoView({ block: "start" });
}

function sprintShortcut(label, caption, target, settings = {}) {
  const button = el("a", "", "metric sprint-shortcut");
  button.href = "#" + target;
  button.dataset.navAnchor = "sprint-" + target + (settings.category ? "-" + settings.category : "");
  const head = el("span", "", "metric-heading");
  const [, count, category] = /^(\d+) (.*)$/.exec(label) || [];
  const name = el("strong");
  if (count) name.append(el("span", count, "metric-count"), document.createTextNode(category));
  else name.textContent = label;
  const arrow = el("span", "→", "metric-arrow");
  arrow.setAttribute("aria-hidden", "true");
  head.append(name, arrow);
  button.append(head, el("span", caption, "metric-caption"));
  button.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    goTo(target, { ...defaultViewState[target], ...settings }, "", button);
  });
  return button;
}

function sectionShortcuts(label, links) {
  const navigation = el("nav", "", "sprint-shortcuts section-shortcuts");
  navigation.setAttribute("aria-label", label);
  navigation.append(...links.map(([target, caption]) => sprintShortcut(pageInfo[target][0], caption, target)));
  return navigation;
}

function applicationHandoffs(roles, forOwner) {
  const section = el("section", "", "sprint-box " + (forOwner ? "owner-actions" : "bot-follow-ups"));
  const title = el("h3", forOwner ? "Needs your attention" : "Job Hunter is following up");
  title.id = forOwner ? "owner-actions-title" : "bot-follow-ups-title";
  section.setAttribute("aria-labelledby", title.id);
  section.append(title, el("p", forOwner
    ? "These applications need something from you and aren’t counted as applied."
    : "No action needed from you. These aren’t counted as applied until a submission is confirmed."));
  const list = el("ul", "", "owner-action-list");
  for (const role of roles) {
    const item = el("li");
    const handoff = forOwner ? role.owner_action : role.bot_follow_up;
    const steps = el("dl", "", "handoff-steps");
    for (const [label, text] of [
      ["What Job Hunter did", handoff.completed_work || "Completed steps weren’t logged."],
      ["Where it stopped", handoff.reason],
      [forOwner ? "Your next step" : "What Job Hunter will do", handoff.next_step],
    ]) {
      const step = el("div");
      step.append(el("dt", label), el("dd", text));
      steps.append(step);
    }
    const audit = el("button", "View application trail", "button");
    audit.type = "button";
    audit.dataset.navAnchor = "handoff-audit-" + role.id;
    audit.addEventListener("click", () => goTo("audit", { query: role.company + " " + role.title }, "", audit));
    const links = el("div", "", "owner-action-links");
    if (forOwner && (handoff.form_url || role.employer_url)) {
      const open = action(handoff.form_url ? "Open application form" : "Open employer listing", handoff.form_url || role.employer_url, role.title);
      open.classList.add("button", "primary");
      links.append(open);
    }
    links.append(audit);
    item.append(el("h4", role.company + " · " + role.title));
    if (forOwner) {
      const context = el("details", "", "handoff-context");
      rememberDisclosure(context, "handoff:" + role.id);
      context.append(el("summary", "What happened and what to do next"), steps);
      item.append(links, context);
    } else item.append(steps, links);
    list.append(item);
  }
  section.append(list);
  return section;
}

function outreachAfterApplying(roles) {
  const section = el("section", "", "sprint-box sprint-outreach");
  section.append(el("h3", "Applied → who to reach"), el("p", "After you send a request on LinkedIn, log it here. Nothing is sent from the workspace.", "detail"));
  const list = (items) => {
    const rows = el("ul", "", "outreach-journey");
    for (const role of items) {
      const row = el("li");
      const heading = el("div", "", "company-heading");
      const record = el("div");
      record.append(el("span", role.title, "name"), el("span", role.company, "detail"),
        el("span", sourceSubmitted(role) ? "Submitted" : "Applied · you marked it", "tag submitted"));
      heading.append(companyMark(role.company), record);
      const link = el("button", "Receipt & drafts", "button");
      link.type = "button";
      link.dataset.navAnchor = "receipt-" + role.id;
      link.addEventListener("click", () => goTo("applied", defaultViewState.applied, role.id, link));
      row.append(heading, contactLinks(role, true), link);
      rows.append(row);
    }
    return rows;
  };
  section.append(list(roles.slice(0, 3)));
  if (roles.length > 3) {
    const more = el("details", "", "sprint-disclosure");
    rememberDisclosure(more, "sprint-outreach");
    more.append(el("summary", "See " + (roles.length - 3) + " more applied roles and their contacts"), list(roles.slice(3)));
    section.append(more);
  }
  return section;
}

function postingAge(posted) {
  if (!posted || Number.isNaN(Date.parse(posted))) return "Posting date not on file";
  const days = Math.max(0, Math.floor((Date.parse(uaeDay(new Date())) - Date.parse(posted)) / 86400000));
  return days === 0 ? "Posted today" : days === 1 ? "Posted 1 day ago" : "Posted " + days + " days ago";
}

function copyAnswerControl(entry) {
  const row = el("div", "", "career-answer");
  row.append(el("strong", entry.question));
  if (!entry.answer) {
    row.append(el("p", "No suggested answer on file.", "detail"));
    return row;
  }
  const text = el("p", entry.answer, "draft-text");
  const copy = el("button", "Copy answer", "button");
  copy.type = "button";
  copy.setAttribute("aria-label", "Copy answer for: " + entry.question);
  copy.addEventListener("click", () => copyField(entry.answer, copy, text, "Copy answer", "Answer copied. Check it before submitting."));
  row.append(text, copy);
  return row;
}

function careersPeopleList(role) {
  const people = peopleForRole(role);
  if (!people.length) return el("p", "People not on file.", "detail");
  const list = el("ul", "", "company-people");
  for (const person of people.slice(0, 4)) {
    const journey = person.url ? contactJourney(person) : { state: person.contact_type || "Fahad sends himself", tone: "check", todo: "" };
    const item = el("li");
    item.append(personAvatar(person), el("span", person.name + " · " + ((person.title || "Contact").split(";")[0]), "person-line"), el("span", journey.state, "tag " + journey.tone));
    if (person.url) {
      item.append(sharedPersonActions(person, journey, item));
    } else if (person.connection_note || person.linkedin_message) {
      const copy = el("button", "Copy referral ask", "button");
      copy.type = "button";
      const text = person.linkedin_message || person.connection_note;
      copy.addEventListener("click", () => copyField(text, copy, item, "Copy referral ask", "Referral ask copied."));
      item.append(copy);
    }
    list.append(item);
  }
  return list;
}

function careersCompanyCard(company, roles, mode) {
  const card = el("article", "", "company-card company-heading careers-company-card");
  const body = el("div", "", "company-card-body");
  body.append(el("h3", company));
  const collapse = el("details", "", "career-company-collapse");
  const appliedCount = roles.filter(isSubmitted).length;
  const summary = el("summary", "", "career-summary-line");
  summary.append(el("span", roles.length + (roles.length === 1 ? " role" : " roles") + (appliedCount ? " · " + appliedCount + " applied" : " · open"), "career-summary-count"));
  const context = el("span", "", "career-summary-context");
    context.textContent = roles.map((role) => {
      const response = responseForRole(role);
      return [role.title, stageForRole(role), response && statusName(response.status),
        response?.deadline_at && "Due " + activityTime(response.deadline_at),
        response?.stage && !response.stage_at && "Stage date not on file", postingAge(role.posted)].filter(Boolean).join(" · ");
    }).join("  •  ");
  summary.append(context);
  collapse.append(summary);
  for (const role of roles) {
    const row = el("section", "", "company-role-row career-role-row");
    const head = el("div", "", "role-line");
    head.append(el("strong", role.title), el("span", stageForRole(role), "tag " + (stageForRole(role) === "Closed" ? "" : stageForRole(role) === "Applied" ? "submitted" : "check")));
    if (role.route === "linkedin" || role.apply_channel === "linkedin_easy_apply") head.append(linkedinMark());
    row.append(head);
    const response = responseForRole(role);
    row.append(el("p", [
      mode === "apply" ? postingAge(role.posted) : role.posted && "Posted " + (shortDate(role.posted) === role.posted ? "not on file" : shortDate(role.posted)),
      role.submitted_at && "Applied " + activityTime(role.submitted_at),
      response?.deadline_at && "Next step " + response.deadline_at,
      response?.deadline && "Assessment due " + response.deadline,
      role.location && "Location " + role.location,
      role.salary && "Salary " + role.salary,
    ].filter(Boolean).join(" · ") || "Date not on file", "detail"));
    const nextLine = role.owner_action?.note || role.owner_action?.summary || role.bot_follow_up?.note || role.bot_follow_up?.summary ||
      (response && response.status !== "not_checked" ? response.summary || response.subject : "");
    if (nextLine) row.append(el("p", nextLine, "career-next"));
    const links = el("div", "", "inline-links");
    const job = role.employer_url || role.listing_url || role.linkedin_url;
    if (job) links.append(action(role.route === "linkedin" ? "Open LinkedIn job" : "Job page", job, role.title));
    if (role.employer_url && role.linkedin_url && role.employer_url !== role.linkedin_url) links.append(action("Employer listing", role.employer_url, role.title));
    const proof = proofAction(role);
    if (proof) links.append(proof);
    if (role.linkedin_url) {
      const prep = el("button", "Prepared answers", "button");
      prep.type = "button";
      prep.addEventListener("click", () => goTo("linkedin", defaultViewState.linkedin, role.id, prep));
      links.append(prep);
    }
    if (isSubmitted(role)) {
      const track = el("button", "Screenshot & Q&A", "button");
      track.type = "button";
      track.addEventListener("click", () => goTo("applied", defaultViewState.applied, role.id, track));
      links.append(track);
    }
    row.append(links);
    if (mode === "apply" && !isSubmitted(role) && role.route === "linkedin") row.append(linkedinStatusControls(role));
    if (mode === "apply" && role.questions?.length) {
      const answers = el("details", "", "career-answers");
      answers.append(el("summary", "Prepared answers · " + role.questions.length));
      for (const entry of role.questions.slice(0, 3)) answers.append(copyAnswerControl(entry));
      row.append(answers);
    }
    if (isSubmitted(role)) {
      row.append(inlineEvidencePanel(role, "careers"));
      const trackDetails = el("details", "", "career-track-details");
      trackDetails.append(el("summary", "Progress track, replies and interview notes"), applicationTrack(role));
      row.append(trackDetails);
    }
    row.append(careersPeopleList(role));
    collapse.append(row);
  }
  body.append(collapse);
  card.append(companyMark(company), body);
  return card;
}

function careersCompanySection(title, description, roles, mode, limit = 0) {
  const section = homeSection(title, description);
  if (!roles.length) {
    section.append(el("p", "Nothing here right now.", "detail"));
    return section;
  }
  const companies = new Map();
  for (const role of careerSortRoles(roles)) {
    if (!companies.has(role.company)) companies.set(role.company, []);
    companies.get(role.company).push(role);
  }
  const groups = [...companies.entries()];
  const grid = el("div", "", "careers-company-grid");
  for (const [company, items] of groups.slice(0, limit || groups.length)) grid.append(careersCompanyCard(company, items, mode));
  section.append(grid);
  if (limit && groups.length > limit) {
    const rest = el("details", "", "see-all-done");
    rememberDisclosure(rest, "careers:" + title);
    rest.append(el("summary", "See all " + groups.length + " companies"));
    const restGrid = el("div", "", "careers-company-grid");
    for (const [company, items] of groups.slice(limit)) restGrid.append(careersCompanyCard(company, items, mode));
    rest.append(restGrid);
    section.append(rest);
  }
  return section;
}

const careersSystemState = { stage: "all", source: "all", sort: "newest" };
try { Object.assign(careersSystemState, JSON.parse(sessionStorage.getItem("precision-careers-filters") || "{}")); } catch {}

function careerStageForFilter(role) {
  if (isRoleClosed(role)) return "Closed";
  if (role.owner_action && !isSubmitted(role)) return "Needs Fahad";
  return isSubmitted(role) ? stageForRole(role) : "Open";
}

function careerPostedValue(role) {
  const value = Date.parse(role.posted || "");
  return Number.isNaN(value) ? 0 : value;
}

function careerSortRoles(roles) {
  const sorted = [...roles];
  if (careersSystemState.sort === "oldest") sorted.sort((a, b) => careerPostedValue(a) - careerPostedValue(b));
  else if (careersSystemState.sort === "company") sorted.sort((a, b) => a.company.localeCompare(b.company) || careerPostedValue(b) - careerPostedValue(a));
  else sorted.sort((a, b) => careerPostedValue(b) - careerPostedValue(a));
  return sorted;
}

function careerSystemMatch(role) {
  const stage = careerStageForFilter(role);
  const source = role.source || "not on file";
  return (careersSystemState.stage === "all" || stage === careersSystemState.stage) &&
    (careersSystemState.source === "all" || source === careersSystemState.source);
}

function careersControlBar(allRoles) {
  const bar = el("section", "", "careers-system-bar");
  const title = el("div");
  title.append(el("h4", "System of record"), el("p", "Filter the whole pipeline without touching the saved application record.", "detail"));
  bar.append(title);
  const controls = el("div", "", "careers-system-controls");
  const make = (labelText, key, options) => {
    const label = el("label", labelText);
    const select = el("select");
    select.append(...options.map((value) => new Option(value === "all" ? "All" : value, value)));
    select.value = careersSystemState[key];
    select.addEventListener("change", () => {
      careersSystemState[key] = select.value;
      try { sessionStorage.setItem("precision-careers-filters", JSON.stringify(careersSystemState)); } catch {}
      render();
    });
    label.append(select);
    controls.append(label);
  };
  make("Stage", "stage", ["all", "Needs Fahad", "Open", "Applied", "Assessment", "Interview", "Offer", "Closed"]);
  make("Source", "source", ["all", ...new Set(allRoles.map((role) => role.source || "not on file"))].sort((a, b) => a === "all" ? -1 : b === "all" ? 1 : a.localeCompare(b)));
  make("Sort", "sort", ["newest", "oldest", "company"]);
  bar.append(controls);
  return bar;
}

function sourceReplyRates(submitted) {
  const wrap = el("div", "", "source-rates");
  const groups = new Map();
  for (const role of submitted) {
    const source = role.source || "not on file";
    const entry = groups.get(source) || { sent: 0, replies: 0 };
    entry.sent++;
    const response = responseForRole(role);
    if (response && !["not_checked", "application_received"].includes(response.status)) entry.replies++;
    groups.set(source, entry);
  }
  wrap.append(el("strong", "Reply rate by source"));
  for (const [source, entry] of [...groups.entries()].sort((a, b) => b[1].sent - a[1].sent)) {
    const rate = entry.sent ? Math.round(entry.replies / entry.sent * 100) : 0;
    const chip = el("span", source + " · " + entry.replies + "/" + entry.sent + " · " + rate + "%", "source-rate-chip");
    chip.style.setProperty("--rate", rate + "%");
    wrap.append(chip);
  }
  return wrap;
}

function careersHeader(ready, employerOpen, submitted, replies) {
  const section = el("nav", "", "record-tabs");
  section.setAttribute("aria-label", "Career records");
  for (const [label, target] of [["Applications", "sprint"], ["LinkedIn Easy Apply · " + ready.length, "linkedin"], ["All roles", "roles"]]) {
    const link = el("button", label, "button");
    link.type = "button";
    link.setAttribute("aria-pressed", String(target === view));
    link.addEventListener("click", () => goTo(target, defaultViewState[target], "", link));
    section.append(link);
  }
  return section;
}

function careersRepliesSection() {
  const items = [];
  for (const response of payload.application_responses?.roles || []) {
    if (!response.status || response.status === "not_checked") continue;
    items.push({
      company: response.company,
      title: response.title,
      at: response.at || "",
      status: response.stage === "Closed" ? "Closed · " + statusName(response.status) : statusName(response.status),
      summary: response.summary || response.subject || "Reply details not on file.",
      channel: "Company email",
      url: response.gmail_url || "",
    });
  }
  for (const row of payload.contact_emails || []) {
    if (!row.replied_at) continue;
    const person = payload.contacts.find((contact) => contact.name.toLowerCase() === row.person.toLowerCase());
    items.push({
      company: person?.company || "Company not on file",
      title: row.person,
      at: row.replied_at,
      status: "Replied",
      summary: "Reply received by email; details not copied into the portal.",
      channel: "Direct email",
      url: row.email_link || "",
    });
  }
  for (const person of payload.contacts || []) {
    const reply = latestPersonEvent(person.url, (event) => ["reply_received", "replied"].includes(event.step) || event.status === "replied");
    if (!reply) continue;
    items.push({
      company: person.company,
      title: person.name,
      at: reply.at,
      status: "Replied",
      summary: reply.note || reply.observed || reply.text || "Reply logged in outreach history.",
      channel: "LinkedIn",
      url: person.url || "",
    });
  }
  items.sort((a, b) => Date.parse(b.at || 0) - Date.parse(a.at || 0));
  const section = el("section", "", "sprint-box careers-replies");
  section.append(el("h3", "Replies"), el("p", "Every company or contact reply on file, newest first.", "detail"));
  if (!items.length) {
    section.append(el("p", "No replies on file yet.", "empty"));
    return section;
  }
  const list = el("div", "", "careers-reply-list");
  const appendItem = (container, item) => {
    const row = el("article", "", "careers-reply-row");
    row.append(companyMark(item.company));
    const copy = el("div", "", "careers-reply-copy");
    const head = el("div", "", "careers-reply-head");
    head.append(el("strong", item.company), el("span", item.status, "tag " + (item.status === "not this time" ? "closed" : "submitted")));
    copy.append(head, el("p", item.title + " · " + item.channel + (item.at ? " · " + activityTime(item.at) : ""), "detail"),
      el("p", item.summary, "careers-reply-summary"));
    row.append(copy);
    if (item.url) {
      const link = action(item.channel === "LinkedIn" ? "LinkedIn" : "Open email", item.url, item.company + " reply");
      row.append(link);
    }
    container.append(row);
  };
  for (const item of items.slice(0, 6)) appendItem(list, item);
  if (items.length > 6) {
    const rest = el("details", "", "see-all-done careers-replies-more");
    rememberDisclosure(rest, "careers-replies");
    rest.append(el("summary", "See all " + items.length + " replies"));
    for (const item of items.slice(6)) appendItem(rest, item);
    list.append(rest);
  }
  section.append(list);
  return section;
}

function renderSprint() {
  const allRoles = payload.roles.filter(careerSystemMatch);
  const submitted = careerSortRoles(allRoles.filter(isSubmitted));
  const ready = careerSortRoles(prepRows().filter((role) => careerSystemMatch(role) && !role.owner_action && role.route === "linkedin" && !isHiddenFromHomePending(role)));
  const employerOpen = careerSortRoles(allRoles.filter((role) => role.route === "external" && !role.owner_action && !isSubmitted(role) && !role.ineligible_reason && !isRoleClosed(role)));
  const closedRoles = careerSortRoles(allRoles.filter((role) => !isSubmitted(role) && isRoleClosed(role)));
  const needs = careerSortRoles(allRoles.filter((role) => role.owner_action && !isSubmitted(role) && !isRoleClosed(role)));
  const replies = submitted.filter((role) => {
    const response = responseForRole(role);
    return response && !["not_checked", "application_received"].includes(response.status);
  });
  const followUps = payload.roles.filter((role) => role.owner_action || role.bot_follow_up);
  const page = el("div", "", "careers-page");
  page.append(careersHeader(ready, employerOpen, submitted, replies));
  page.append(careersControlBar(payload.roles));
  if (needs.length) page.append(careersCompanySection("Needs you", "Forms or decisions waiting on Fahad.", needs, "needs"));
  const workbench = el("div", "", "careers-workbench");
  workbench.append(careersCompanySection("Applications", "Open a company for its stage, latest reply, next deadline, proof and related people.", submitted, "progress", 8), careersRepliesSection());
  page.append(workbench);
  const other = el("details", "", "secondary-workflows");
  rememberDisclosure(other, "precision-careers-other");
  other.append(el("summary", "Open roles and application preparation"),
    careersCompanySection("Apply on LinkedIn", "Newest first. Prepared answers and explicit Done; opening LinkedIn does not mark done.", ready, "apply"),
    careersCompanySection("Employer applications", "Open company-site applications and recruiter-led routes.", employerOpen, "external", 6));
  if (closedRoles.length) other.append(careersCompanySection("Closed / no longer available", "Roles marked closed or no longer available. Reopen any role at any time.", closedRoles, "apply"));
  page.append(other);
  byId("result-count").textContent = ready.length + " ready · " + submitted.length + " applied";
  byId("records").replaceChildren(page);
}

const homeLanes = {
  jobs: ["Job Hunter", "Applications and preparation", "sprint"],
  outreach: ["Email Drafter & outreach", "Contacts and logged LinkedIn activity", "people"],
  community: ["Community Host", "Event planning", "community"],
  voice: ["LinkedIn Voice", "Content review and publication log", "voice"],
};
const homeStates = {
  plan: "Planned", preparation: "Preparing", receipt: "Applied",
  reported: "Waiting for reply", observed: "Logged", blocked: "Blocked", decision: "Needs you",
};
const prepSteps = new Set(["application_started", "resume_uploaded", "work_eligibility_answered",
  "job_specific_questions_answered", "retry_form_completed", "profile_completed"]);

function homeActivity() {
  const events = new Map();
  const roles = new Map(payload.roles.map((role) => [role.id, role]));
  const people = new Map(payload.contacts.map((person) => [person.url, person]));
  const add = (lane, state, at, title, key, role, person, company) => {
    const day = activityDay(at);
    if (!day || !title) return;
    const id = JSON.stringify([day, lane, state, key]);
    const entry = { day, lane, state, at, title, role, person, company: company || role?.company || person?.company || "" };
    const existing = events.get(id);
    if (!existing || existing.at < at) events.set(id, entry);
  };
  const seenSubmissions = new Set();
  for (const role of payload.roles.filter(sourceSubmitted)) {
    if (!activityDay(role.submitted_at)) continue;
    seenSubmissions.add(role.id);
    add("jobs", role.proof.length ? "receipt" : "observed", role.submitted_at,
      role.proof.length ? "Application submitted" : "Submission logged · no receipt", role.id, role);
  }
  for (const event of payload.audit_log) {
    const role = roles.get(event.role_id);
    if (prepSteps.has(event.step) && role) {
      add("jobs", "preparation", event.at, "Application preparation", role.id, role);
    } else if (/^blocked(?:_|$)/.test(event.step)) {
      add("jobs", "blocked", event.at, statusName(event.step), event.role_id || event.company, role, null, event.company);
    }
  }
  for (const event of [...checkoffs.values()].filter((event) => event.checked)) {
    const role = roles.get(event.role_id);
    if (event.step === "easy_apply") {
      if (!seenSubmissions.has(event.role_id)) add("jobs", "reported", event.at, "Easy Apply marked done", event.role_id, role);
    } else if (event.profile && event.step !== "follow_up_due") {
      const person = people.get(event.profile);
      add("outreach", "reported", event.at, steps[event.step] || statusName(event.step),
        JSON.stringify([event.step, event.profile, event.role_id]), role, person);
    }
  }
  for (const event of historyEvents || []) {
    if (event.step !== "outreach_status" || event.status === "not_started") continue;
    const person = people.get(event.profile);
    add("outreach", "reported", event.at, outreachEventLabel(event),
      JSON.stringify([event.method === "connection_request" ? "request_sent" : event.status, event.profile, ""]), null, person);
  }
  for (const event of payload.workspace?.community || []) {
    add("community", "plan", event.date, event.title, JSON.stringify([event.title, event.city]));
  }
  for (const proposal of payload.workspace?.voice || []) {
    const review = voiceReviews.get(proposal.id);
    if (review?.at) add("voice", "observed", review.at,
      proposal.title + " · " + voiceReviewState(proposal, review, false), proposal.id);
  }
  for (const posted of voicePosted.values()) {
    const proposal = voiceDraft(posted.draft_id);
    add("voice", "observed", posted.day, "Publication logged · " + (proposal?.title || "Draft no longer in the source snapshot"),
      "posted-" + posted.draft_id);
  }
  for (const post of posts) {
    add("voice", "observed", post.day, "Publication logged · " + post.topic, post.url || post.id || post.topic);
  }
  return [...events.values()].sort((a, b) => b.at.localeCompare(a.at) || a.title.localeCompare(b.title));
}

function homeTaskCard(entry) {
  const card = el("article", "", "home-task company-heading");
  const body = el("div");
  const status = el("div", "", "home-task-meta");
  status.append(el("span", homeStates[entry.state], "tag " + (entry.state === "receipt" ? "submitted" : "check")));
  if (entry.at && !/^\d{4}-\d{2}-\d{2}$/.test(entry.at) && Number.isFinite(Date.parse(entry.at))) {
    status.append(el("time", dubaiTime.format(new Date(entry.at)), "detail"));
  }
  body.append(status, el("h4", entry.title), el("p", [entry.company || "Company not on file",
    entry.role?.title, entry.person?.name].filter(Boolean).join(" · "), "detail"));
  if (!Object.hasOwn(companyIcons, entry.company)) body.append(el("small", "Logo not on file", "detail"));
  const links = el("div", "", "inline-links contact-destinations");
  const job = entry.role?.employer_url || entry.role?.listing_url;
  if (job) links.append(action("Job page", job, entry.role.title));
  else links.append(el("span", "Job page not on file", "detail"));
  const contacts = entry.person ? [entry.person] : entry.role ? outreachContacts(entry.role) : [];
  for (const person of contacts) links.append(action(person.name + " on LinkedIn", person.url, person.name));
  if (!contacts.length) links.append(el("span", "LinkedIn contact not on file", "detail"));
  if (entry.state === "receipt") {
    const link = el("a", "View receipts", "button");
    link.href = appliedRoleHash(entry.role.id);
    link.dataset.navAnchor = "home-receipt-" + entry.role.id;
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      goTo("applied", defaultViewState.applied, entry.role.id, link);
    });
    links.append(link);
  }
  body.append(links);
  card.append(companyMark(entry.company), body);
  return card;
}

function homeTrackerLink(label, target) {
  const link = el("a", label, "home-tracker-link");
  link.href = "#" + target;
  link.dataset.navAnchor = "home-tracker-" + target + "-" + label;
  link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    goTo(target, { ...defaultViewState[target] }, "", link);
  });
  return link;
}

function responseForRole(role) {
  return payload?.application_responses?.roles?.find((item) => item.id === role.id) || null;
}

function latestPersonEvent(profile, matcher) {
  return [...(outreachHistoryByProfile.get(profile) || [])].reverse().find(matcher) || null;
}

function contactJourney(person) {
  const accepted = (payload.linkedin_acceptances || []).find((row) => row.linkedin_url === person.url) || null;
  const opened = latestPersonEvent(person.url, (event) => event.step === "profile_opened");
  const explicitStatus = outreachStatusesByProfile.get(person.url);
  const request = explicitStatus?.status === "not_started" ? null
    : explicitStatus?.method === "connection_request" ? explicitStatus
    : latestPersonEvent(person.url, (event) => event.step === "request_sent" || event.method === "connection_request");
  const message = latestPersonEvent(person.url, (event) => (["message_sent", "sent"].includes(event.step) || event.status === "message_sent") && event.checked !== false);
  const reply = latestPersonEvent(person.url, (event) => ["reply_received", "replied"].includes(event.step) || event.status === "replied");
  const ageDays = (at) => at ? Math.floor((Date.now() - Date.parse(at)) / 86400000) : 0;
  const emailEventsFor = emailOutreachSnapshot?.contacts?.find((contact) => contact.linkedin_url === person.url)?.events || [];
  const gmailContact = (payload.contact_emails || []).find((row) => row.person.toLowerCase() === person.name.toLowerCase());
  const emailed = Boolean(gmailContact?.emailed_at) || emailEventsFor.some((event) => ["sent", "follow_up_sent"].includes(event.event));
  const emailReply = Boolean(gmailContact?.replied_at) || emailEventsFor.some((event) => event.event === "reply_received");
  let state = "Not started";
  let tone = "check";
  let todo = "";
  if (accepted) {
    state = "Accepted";
    tone = "submitted";
    if (!message) {
      state = "Message due";
      tone = "attention";
      todo = "Send the prepared LinkedIn message.";
    } else if (!reply && ageDays(message.at) >= 2) {
      state = "Follow-up due";
      tone = "attention";
      todo = "Follow up two days after the message.";
    }
  } else if (request) {
    state = "Request sent";
    if (person.inactive || ageDays(request.at) >= 2) {
      state = "Switch to email";
      tone = "attention";
      todo = "Find a confirmed work email in Apollo.";
    }
  } else if (person.inactive) {
    state = "Switch to email";
    tone = "attention";
    todo = "LinkedIn looks inactive; find a confirmed work email in Apollo.";
  } else if (opened && activityDay(opened.at) < uaeDay(new Date())) {
    state = "Mark Sent?";
    tone = "attention";
    todo = "You opened this profile earlier; tap Sent if the request went out.";
  }
  if (state === "Not started" && !person.inactive) {
    tone = "attention";
    todo = "Send the connection request.";
  }
  if (emailReply || reply) {
    state = "Replied";
    tone = "submitted";
    todo = "";
  } else if (emailed && ["Not started", "Switch to email", "Request sent"].includes(state)) {
    state = "Emailed";
    tone = "submitted";
    todo = "";
  }
  const dueBase = state === "Message due" ? accepted?.accepted_at : state === "Follow-up due" ? message?.at : state === "Switch to email" ? request?.at : null;
  const dueAt = todo && dueBase && Number.isFinite(Date.parse(dueBase)) ? Date.parse(dueBase) + (state === "Message due" ? 0 : 2 * 86400000) : null;
  return { accepted, request, message, reply, emailed, emailReply, state, tone, todo, dueAt };
}

function outreachDueNow(journey) {
  return ["Message due", "Follow-up due", "Switch to email"].includes(journey.state);
}

function outreachBacklog(journey) {
  return ["Not started", "Mark Sent?"].includes(journey.state);
}

function botAvatar(name) {
  const mark = el("span", name.split(/\s+/).slice(0, 2).map((word) => word[0]).join(""), "bot-avatar");
  mark.setAttribute("aria-hidden", "true");
  return mark;
}

function ownerNeeds() {
  const roles = payload.roles.filter((role) => !isSubmitted(role) && !role.ineligible_reason && role.owner_action);
  const people = payload.contacts.map((person) => ({ person, journey: contactJourney(person) }))
    .filter(({ journey }) => outreachDueNow(journey));
  return { roles, people };
}

function outreachCountSummary(journeys) {
  return {
    requests: journeys.filter((journey) => journey.request || journey.accepted).length,
    accepted: journeys.filter((journey) => journey.accepted).length,
    replies: journeys.filter((journey) => journey.reply || journey.emailReply).length,
    waiting: journeys.filter(outreachDueNow).length,
    backlog: journeys.filter(outreachBacklog).length,
  };
}

function chartBars(items, label) {
  const chart = el("div", "", "metric-bars");
  chart.setAttribute("role", "img");
  chart.setAttribute("aria-label", label + ": " + items.map((item) => item[0] + " " + item[1]).join(", "));
  const max = Math.max(1, ...items.map((item) => item[1]));
  for (const [name, value] of items) {
    const row = el("div", "", "metric-bar");
    const fill = el("span");
    fill.style.width = value ? Math.max(22, value / max * 100) + "%" : "0%";
    row.append(el("span", name), fill, el("strong", String(value)));
    chart.append(row);
  }
  return chart;
}

function sprintTrendChart(start, dayNumber, submissions, responses) {
  const replyStatuses = new Set(["assessment_invited", "assessment_completed", "interview_invited", "action_needed", "in_progress", "not_this_time"]);
  const days = Array.from({ length: Math.max(1, dayNumber) }, (_, index) => ({
    label: "Day " + (index + 1), applications: 0, replies: 0, interviews: 0,
  }));
  const indexFor = (date) => {
    const day = activityDay(date);
    if (!day) return -1;
    const index = Math.floor((Date.parse(day) - Date.parse(start)) / 86400000);
    return index >= 0 && index < days.length ? index : -1;
  };
  for (const role of submissions) {
    const index = indexFor(role.submitted_at);
    if (index >= 0) days[index].applications++;
  }
  for (const role of responses) {
    if (!replyStatuses.has(role.status)) continue;
    const index = indexFor(role.at);
    if (index < 0) continue;
    days[index].replies++;
    if (role.status === "interview_invited") days[index].interviews++;
  }
  const max = Math.max(1, ...days.flatMap((day) => [day.applications, day.replies, day.interviews]));
  const wrap = el("div", "", "trend-wrap");
  const header = el("div", "", "trend-header");
  header.append(el("strong", "Over the sprint"), el("span", "Applications, real replies and interviews by day", "detail"));
  const legend = el("div", "", "trend-legend");
  for (const [label, className] of [["Applications", "applications"], ["Replies", "replies"], ["Interviews", "interviews"]]) {
    const item = el("span", "", "trend-key " + className);
    item.append(el("i"), document.createTextNode(label));
    legend.append(item);
  }
  header.append(legend);
  const chart = el("div", "", "sprint-trend");
  chart.setAttribute("role", "img");
  chart.setAttribute("aria-label", days.map((day) => day.label + ": " + day.applications + " applications, " + day.replies + " replies, " + day.interviews + " interviews").join("; "));
  for (const day of days) {
    const group = el("div", "", "trend-day");
    group.title = day.label + ": " + day.applications + " applications, " + day.replies + " replies, " + day.interviews + " interviews";
    for (const [key, className] of [["applications", "applications"], ["replies", "replies"], ["interviews", "interviews"]]) {
      const bar = el("span", "", "trend-bar " + className);
      bar.style.height = Math.max(day[key] ? 18 : 2, day[key] / max * 88) + "%";
      bar.setAttribute("aria-hidden", "true");
      group.append(bar);
    }
    const label = el("small", String(days.indexOf(day) + 1));
    group.append(label);
    chart.append(group);
  }
  const label = el("label", "Daily trend counts", "trend-inspector");
  const select = el("select");
  for (const day of days) select.append(new Option(day.label + ": " + day.applications + " applications, " + day.replies + " replies, " + day.interviews + " interviews", day.label));
  const values = el("p", select.selectedOptions[0]?.textContent || "No trend data on file.", "detail");
  values.setAttribute("aria-live", "polite");
  select.addEventListener("change", () => { values.textContent = select.selectedOptions[0].textContent; });
  label.append(select);
  wrap.append(header, chart, label, values);
  return wrap;
}

function sprintProgress(start, day, dayNumber) {
  const sprintStart = new Date(Date.parse(day) - (dayNumber - 1) * 86400000).toISOString().slice(0, 10);
  const submissions = payload.roles.filter((role) => {
    if (!sourceSubmitted(role)) return false;
    const submittedDay = activityDay(role.submitted_at);
    return submittedDay >= sprintStart && submittedDay <= day;
  });
  const lifetimeCount = payload.roles.filter((role) => sourceSubmitted(role) && activityDay(role.submitted_at) <= day).length;
  const receipts = submissions.filter((role) => role.proof.length);
  const target = 150;
  const section = el("section", "", "sprint-progress-card");
  const ring = el("div", "", "progress-ring");
  const percent = Math.min(100, Math.round(submissions.length / target * 100));
  ring.style.setProperty("--progress", percent * 3.6 + "deg");
  ring.append(el("strong", percent + "%"), el("span", "of sprint target"));
  const copy = el("div", "", "sprint-progress-copy");
  copy.append(el("h3", "Sprint day " + dayNumber + " of 30"),
    el("p", submissions.length + " sprint applications against a " + target + " target · " + receipts.length + " with proof" + (lifetimeCount > submissions.length ? " · " + lifetimeCount + " lifetime" : ""), "detail"));
  const meter = el("div", "", "sprint-meter large-meter");
  for (let index = 1; index <= 30; index++) {
    const bar = el("span", "", index === dayNumber ? "today" : index < dayNumber ? "past" : "");
    bar.setAttribute("aria-hidden", "true");
    meter.append(bar);
  }
  copy.append(meter);
  copy.append(sprintTrendChart(sprintStart, dayNumber, submissions, payload.application_responses?.roles || []));
  section.append(ring, copy);
  return section;
}

function sprintFocus(day, dayNumber) {
  const start = new Date(Date.parse(day) - (dayNumber - 1) * 86400000).toISOString().slice(0, 10);
  const submitted = payload.roles.filter((role) => sourceSubmitted(role)
    && activityDay(role.submitted_at) >= start && activityDay(role.submitted_at) <= day).length;
  const focus = el("section", "", "sprint-focus");
  focus.setAttribute("aria-label", "Application sprint progress");
  const copy = el("div", "", "sprint-focus-copy");
  copy.append(el("strong", "Day " + dayNumber + " of 30"),
    el("span", submitted + " of 150 sprint applications logged", "detail"));
  const progress = el("progress");
  progress.max = 150;
  progress.value = submitted;
  progress.setAttribute("aria-label", submitted + " of 150 sprint applications logged");
  progress.textContent = submitted + " of 150";
  const open = el("button", "View applications", "button");
  open.type = "button";
  open.addEventListener("click", () => goTo("applied", defaultViewState.applied, "", open));
  focus.append(copy, progress, open);
  return focus;
}

function proofLinkFor(entry) {
  const url = entry.role?.proof?.[0] || entry.proof || "";
  if (!url) return null;
  return action("Proof", url, entry.title || entry.company || "proof");
}

function enrichedHomeCard(entry) {
  const card = el("article", "", "home-task company-heading lane-card");
  const body = el("div", "", "lane-card-body");
  const meta = el("div", "", "home-task-meta");
  const statusText = entry.state === "receipt" ? "Applied" : entry.state === "reported" ? "Waiting for reply"
    : entry.state === "decision" ? "Needs you" : homeStates[entry.state] || "Logged";
  meta.append(el("span", statusText, "tag " + (entry.state === "receipt" ? "submitted" : entry.state === "decision" ? "attention" : "check")));
  if (entry.at) {
    const time = el("time", activityTime(entry.at), "detail");
    time.dateTime = entry.at;
    meta.append(time);
  }
  body.append(meta, el("h4", entry.title));
  body.append(el("p", [entry.company || "Company not on file", entry.role?.title, entry.person?.name].filter(Boolean).join(" · "), "detail"));
  const facts = el("dl", "", "lane-facts");
  const role = entry.role;
  const owner = entry.state === "decision" || entry.person ? "Fahad" : entry.lane === "jobs" ? "Job Hunter" : "Bot team";
  facts.append(el("dt", "Next"), el("dd", role?.owner_action?.next_step || entry.person ? contactJourney(entry.person).todo || "Keep the thread moving" : "Watch for the next update"));
  facts.append(el("dt", "Owner"), el("dd", owner));
  if (role?.salary) facts.append(el("dt", "Salary"), el("dd", role.salary));
  if (role?.posted) facts.append(el("dt", "Posted"), el("dd", shortDate(role.posted)));
  body.append(facts);
  const links = el("div", "", "inline-links contact-destinations");
  const job = role?.employer_url || role?.listing_url;
  if (job) links.append(action("Job page", job, role.title));
  else if (entry.lane !== "community" && entry.lane !== "voice") links.append(el("span", "Job page not on file", "detail"));
  const proof = proofLinkFor(entry);
  if (proof) links.append(proof);
  if (role) {
    const open = el("a", "Open role", "button");
    open.href = appliedRoleHash(role.id);
    open.dataset.navAnchor = "home-role-" + role.id;
    open.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      saveEvent({ step: "role_opened", role_id: role.id });
      goTo(isSubmitted(role) ? "applied" : "sprint", { ...defaultViewState[isSubmitted(role) ? "applied" : "sprint"] }, role.id, open);
    });
    links.append(open);
  }
  if (links.childElementCount) body.append(links);
  card.append(companyMark(entry.company || "Company"), body);
  return card;
}

function laneInsight(lane, day) {
  const roles = payload.roles;
  const needs = ownerNeeds();
  const yesterday = new Date(Date.parse(day) - 86400000).toISOString().slice(0, 10);
  const acceptedToday = (payload.linkedin_acceptances || []).filter((row) => activityDay(row.accepted_at) === day).length;
  const submittedToday = roles.filter((role) => activityDay(role.submitted_at) === day && sourceSubmitted(role)).length;
  const lines = {
    jobs: [
      ["Plan", roles.filter((role) => !isSubmitted(role) && !role.ineligible_reason).length + " open roles in the pipeline"],
      ["Finished yesterday", roles.filter((role) => activityDay(role.submitted_at) === yesterday && sourceSubmitted(role)).length + " applications logged"],
      ["Waiting on", needs.roles.length ? needs.roles.length + " choices from Fahad" : "No owner choices on file"],
    ],
    outreach: [
      ["Plan", needs.people.length + " contact follow-ups need Fahad"],
      ["Finished yesterday", (payload.linkedin_acceptances || []).filter((row) => activityDay(row.accepted_at) === yesterday).length + " accepted requests"],
      ["Waiting on", needs.people.length ? needs.people.length + " follow-ups, detailed in Outreach" : "No contact follow-ups on file"],
    ],
    community: [
      ["Plan", (payload.workspace?.community || [])[0]?.title || "No event plan on file"],
      ["Finished yesterday", "No completed event work on file"],
      ["Waiting on", "Community Host approval or research not on file"],
    ],
    voice: [
      ["Plan", (payload.workspace?.voice || []).filter((post) => !voiceReviews.get(post.id) || voiceReviews.get(post.id)?.decision !== "approved").length + " posts need review"],
      ["Finished yesterday", posts.filter((post) => post.day === yesterday).length + " posts logged"],
      ["Waiting on", "Fahad's review on open drafts"],
    ],
  };
  return { lines: lines[lane] || [], acceptedToday, submittedToday };
}

function laneCard(lane, [name, description, route], current, day) {
  const column = el("details", "", "sprint-box home-lane lane-" + lane);
  const laneKey = "precision-lane-" + lane;
  try { if (!disclosureState.has(laneKey)) disclosureState.set(laneKey, localStorage.getItem(laneKey) !== "closed"); } catch {}
  rememberDisclosure(column, laneKey, true);
  column.addEventListener("toggle", () => {
    try { localStorage.setItem(laneKey, column.open ? "open" : "closed"); } catch {}
  });
  const heading = el("summary", "", "home-lane-heading bot-heading");
  const identity = el("div", "", "bot-identity");
  identity.replaceChildren(botAvatar(name), (() => {
    const copy = el("div");
    copy.append(el("h3", name), el("p", description, "detail"));
    return copy;
  })());
  heading.append(identity, el("span", String(current.filter((entry) => entry.lane === lane).length) + " updates", "lane-count"));
  const insight = laneInsight(lane, day);
  const run = el("p", "Last data update " + activityTime(payload.source_synced_at) + " · next morning run not on file", "lane-run detail");
  const facts = el("dl", "", "lane-insights");
  for (const [label, value] of insight.lines) facts.append(el("dt", label), el("dd", value));
  column.append(heading);
  const laneBody = el("div", "", "lane-body");
  laneBody.append(run, facts);
  const needs = lane === "jobs" ? ownerNeeds().roles : [];
  if (needs.length) {
    const todo = el("div", "", "lane-needs");
    todo.append(el("span", "Needs you", "tag attention"));
    const list = el("ul");
    for (const item of needs.slice(0, 3)) {
      list.append(el("li", item.title || item.name));
    }
    todo.append(list);
    laneBody.append(todo);
  }
  if (lane === "outreach") {
    laneBody.append(el("p", "Names, messages and next actions stay in Outreach.", "detail"));
  } else {
    const tasks = current.filter((entry) => entry.lane === lane);
    if (!tasks.length) laneBody.append(el("p", "No activity logged for this day.", "detail"));
    else {
      laneBody.append(...tasks.slice(0, 2).map(enrichedHomeCard));
      if (tasks.length > 2) {
        const more = el("details", "", "sprint-disclosure");
        rememberDisclosure(more, "home-lane-" + day + "-" + lane);
        more.append(el("summary", "Show " + (tasks.length - 2) + " more"), ...tasks.slice(2).map(enrichedHomeCard));
        laneBody.append(more);
      }
    }
  }
  laneBody.append(homeTrackerLink("Open " + pageInfo[route][0], route));
  column.append(laneBody);
  return column;
}

function assessmentPanel() {
  const responses = (payload.application_responses?.roles || []).filter((role) => role.stage !== "Closed" && ["assessment_invited", "assessment_completed", "interview_invited", "action_needed"].includes(role.status));
  if (!responses.length) return null;
  const panel = el("section", "", "sprint-box assessments-panel");
  panel.append(el("h3", "Assessments and interviews"), el("p", "Dates come from the daily Gmail check; missing dates read not on file.", "detail"));
  const list = el("div", "", "assessment-list");
  for (const item of responses) {
    const card = el("article", "", "assessment-card");
    const due = item.deadline_at || item.deadline || "";
    const label = "Due or interview time";
    const detail = due || "not on file";
    card.append(el("strong", item.company + " · " + item.title), el("span", statusName(item.status), "tag " + (item.status === "assessment_completed" ? "submitted" : "attention")), el("p", label + ": " + detail, "detail"));
    if (item.status === "assessment_completed" && item.summary) card.append(el("p", item.summary, "detail"));
    list.append(card);
  }
  panel.append(list);
  return panel;
}

function celebration(entries, day) {
  const wins = entries.filter((entry) => entry.day === day && (entry.state === "receipt" || entry.title.includes("accepted")));
  const accepted = (payload.linkedin_acceptances || []).filter((row) => activityDay(row.accepted_at) === day);
  if (!wins.length && !accepted.length) return null;
  const banner = el("section", "", "celebration");
  banner.setAttribute("role", "status");
  banner.append(el("span", "✦", "celebration-mark"), el("strong", wins.length ? "An application landed." : "Someone accepted."), el("span", "A small win for today."));
  return banner;
}


function linkedinMark() {
  const mark = el("span", "in", "linkedin-mark");
  mark.setAttribute("aria-label", "LinkedIn Easy Apply");
  return mark;
}
function stageForRole(role) {
  if (isRoleClosed(role)) return "Closed";
  const response = responseForRole(role);
  if (["assessment_invited", "assessment_completed"].includes(response?.status)) return "Assessment";
  if (response?.status === "interview_invited") return "Interview";
  if (response?.status === "not_this_time") return "Closed";
  if (isSubmitted(role)) return "Applied";
  return "Open";
}
function companyRoles(roles) {
  const groups = new Map();
  for (const role of roles) {
    const key = role.company || "Company not on file";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(role);
  }
  return [...groups.entries()].sort(([a],[b]) => a.localeCompare(b));
}
function peopleForRole(role) {
  return role.outreach_drafts.filter((draft) => draft.status !== "not_pursuing").map((draft) => payload.contacts.find((person) => person.url && person.url === draft.url) || draft);
}
function proofAction(role) {
  return role.proof?.length ? action("Proof", role.proof[0], role.title) : null;
}
function todoButton(key,label) {
  if (todoDone.has(key)) return el("span", "Done " + activityTime(todoDone.get(key).at), "tag submitted");
  const button = el("button", "Done", "button done-button");
  button.type = "button";
  button.addEventListener("click", async () => {
    button.disabled = true;
    if (await saveEvent({ step: "todo_done", todo_key: key, label })) render();
    else button.disabled = false;
  });
  return button;
}
function roleSubmittedAnswersList(role) {
  const rows = new Map((role.submitted_answers || []).map((entry) => [entry.question.toLowerCase(), entry]));
  if (sourceSubmitted(role)) {
    for (const { form_answer: entry } of role.audit || []) {
      if (!entry || !entry.answer) continue;
      const key = entry.question.toLowerCase();
      const existing = rows.get(key);
      if (!existing || !existing.answer || existing.answer.trim().toLowerCase() === "not recoverable") {
        rows.set(key, entry);
      }
    }
  }
  return [...rows.values()];
}

function inlineEvidencePanel(role, scope) {
  const answers = roleSubmittedAnswersList(role);
  const hasProof = Boolean(role.proof?.length);
  const wrap = el("details", "", "inline-evidence-panel");
  rememberDisclosure(wrap, "evidence-" + scope + "-" + role.id);
  const summaryParts = [];
  if (hasProof) summaryParts.push("Confirmation screenshot");
  if (answers.length) summaryParts.push(answers.length + (answers.length === 1 ? " submitted answer" : " submitted answers"));
  wrap.append(el("summary", summaryParts.length ? summaryParts.join(" · ") : "Screenshot & submitted Q&A"));
  const body = el("div", "", "inline-evidence-body");
  if (hasProof) {
    const thumbLink = el("a", "", "inline-evidence-thumb-link");
    thumbLink.href = role.proof[0];
    thumbLink.target = "_blank";
    thumbLink.rel = "noopener noreferrer";
    const img = el("img", "", "inline-evidence-thumb");
    img.src = role.proof[0];
    img.alt = "Confirmation screenshot for " + role.company + " — " + role.title;
    img.loading = "lazy";
    thumbLink.append(img);
    body.append(thumbLink);
  } else {
    body.append(el("p", "Confirmation screenshot not on file.", "detail"));
  }
  if (answers.length) {
    const list = el("dl", "", "inline-answers-list");
    for (const entry of answers) {
      list.append(el("dt", entry.question), el("dd", entry.answer || "Not recoverable", entry.answer ? "" : "detail"));
    }
    body.append(list);
  } else {
    body.append(el("p", "No shareable submitted answers on file yet.", "detail"));
  }
  wrap.append(body);
  return wrap;
}

function companyCard(company, roles, mode) {
  const card = el("article", "", "company-card company-heading");
  const body = el("div", "", "company-card-body");
  body.append(el("h3", company));
  const collapse = el("details", "", "career-company-collapse home-company-collapse");
  rememberDisclosure(collapse, "home-company-" + mode + "-" + company);
  const summary = el("summary", "", "career-summary-line");
  const appliedCount = roles.filter(isSubmitted).length;
  summary.append(el("span", roles.length + (roles.length === 1 ? " role" : " roles") + (appliedCount ? " · " + appliedCount + " applied" : " · open"), "career-summary-count"));
  const context = el("span", "", "career-summary-context");
  context.textContent = roles.map((role) => [role.title, stageForRole(role), postingAge(role.posted)].join(" · ")).join("  •  ");
  summary.append(context);
  collapse.append(summary);
  for (const role of roles) {
    const row = el("section", "", "company-role-row");
    const head = el("div", "", "role-line");
    head.append(el("strong", role.title), el("span", stageForRole(role), "tag " + (stageForRole(role) === "Closed" ? "" : stageForRole(role) === "Applied" ? "submitted" : "check")));
    if (role.route === "linkedin" || role.apply_channel === "linkedin_easy_apply") head.append(linkedinMark());
    row.append(head);
    row.append(el("p", [role.posted && "Posted " + (shortDate(role.posted) === role.posted ? "not on file" : shortDate(role.posted)), role.submitted_at && "Applied " + activityTime(role.submitted_at), responseForRole(role)?.deadline_at && "Due " + responseForRole(role).deadline_at].filter(Boolean).join(" · ") || "Date not on file", "detail"));
    const links = el("div", "", "inline-links");
    const job = role.employer_url || role.listing_url;
    if (job) links.append(action("Job page", job, role.title));
    const proof = proofAction(role);
    if (proof) links.append(proof);
    if (isSubmitted(role)) {
      const qaBtn = el("button", "Screenshot & Q&A", "button");
      qaBtn.type = "button";
      qaBtn.addEventListener("click", () => goTo("applied", defaultViewState.applied, role.id, qaBtn));
      links.append(qaBtn);
    }
    row.append(links);
    if (isSubmitted(role)) row.append(inlineEvidencePanel(role, "home-" + mode));
    collapse.append(row);
  }
  body.append(collapse);
  card.append(companyMark(company), body);
  return card;
}
function homeSection(title, description) {
  const section = el("section", "", "home-section");
  const head = el("header");
  head.append(el("h3", title), el("p", description, "detail"));
  section.append(head);
  return section;
}
function doneSection() {
  const submitted = payload.roles.filter(isSubmitted).sort((a,b) => (b.submitted_at || "").localeCompare(a.submitted_at || ""));
  const section = homeSection("Done", "Latest applications first, with proof. Open See all for the full record.");
  if (!submitted.length) section.append(el("p", "No applications are logged yet.", "detail"));
  const groups = companyRoles(submitted).map(([company, roles]) => [company, roles.sort((a,b) => (b.submitted_at || "").localeCompare(a.submitted_at || ""))])
    .sort((a,b) => (b[1][0].submitted_at || "").localeCompare(a[1][0].submitted_at || ""));
  for (const [company, roles] of groups.slice(0, 4)) section.append(companyCard(company, roles, "done"));
  const voiceDone = [...voiceReviews.values()]
    .filter((event) => ["approved", "changes_requested", "skipped"].includes(event.decision))
    .map((event) => ({
      at: event.at,
      label: ((payload.workspace?.voice || []).find((post) => post.id === event.draft_id)?.title || "LinkedIn Voice post") + " · " + statusName(event.decision),
    }));
  const doneTodos = [
    ...[...todoDone.entries()].filter(([key]) => !key.startsWith("person:")).map(([, todo]) => todo),
    ...voiceDone,
  ].sort((a, b) => (b.at || "").localeCompare(a.at || ""));
  if (doneTodos.length) {
    const list = el("div", "", "done-todo-list");
    for (const todo of doneTodos.slice(0, 5)) {
      const row = el("div", "", "todo-row");
      row.append(el("span", todo.label), el("span", "Done " + activityTime(todo.at), "tag submitted"));
      list.append(row);
    }
    section.append(list);
  }
  if (groups.length > 4) {
    const more = el("details", "", "see-all-done");
    rememberDisclosure(more, "home-done-all");
    more.append(el("summary", "See all " + submitted.length + " applications"));
    for (const [company, roles] of groups.slice(4)) more.append(companyCard(company, roles, "done"));
    section.append(more);
  }
  return section;
}
function voiceReviewTodoItems() {
  return (payload.workspace?.voice || [])
    .filter((post) => post.format !== "slot" && post.approval_ready)
    .filter((post) => !voiceReviews.get(post.id) || voiceReviews.get(post.id)?.decision === "reopened")
    .map((post) => ({
      key: "voice-review:" + post.id,
      label: post.title + " · Review the LinkedIn Voice post",
      owner: "LinkedIn Voice",
      post,
    }));
}

function homeOutreachStats() {
  const people = payload.contacts.filter((person) => !person.inactive || outreachDueNow(contactJourney(person)));
  const journeys = people.map((person) => contactJourney(person));
  const counts = outreachCountSummary(journeys);
  const wrap = el("div", "", "home-outreach-stats");
  const copy = el("div", "", "home-outreach-copy");
  copy.append(el("strong", "Outreach snapshot"), el("span", "Lifetime pipeline below vs. today’s activity. Names and drafts live in Outreach.", "detail"));
  const openOutreach = el("button", "Open Outreach", "button");
  openOutreach.type = "button";
  openOutreach.addEventListener("click", () => goTo("people", defaultViewState.people, "", openOutreach));
  copy.append(openOutreach);
  const todayStr = uaeDay(new Date());
  const yesterdayStr = uaeDay(new Date(Date.now() - 86400000));
  const requestsOn = (targetDay) => (historyEvents || []).filter((event) => event.step === "outreach_status"
    && event.status === "sent" && event.method === "connection_request" && uaeDay(new Date(event.at)) === targetDay);
  const acceptedOn = (targetDay) => (payload.linkedin_acceptances || []).filter((row) => activityDay(row.accepted_at) === targetDay);
  const todayRequests = requestsOn(todayStr);
  const todayAccepted = acceptedOn(todayStr);
  const yesterdayRequests = requestsOn(yesterdayStr);
  const yesterdayAccepted = acceptedOn(yesterdayStr);
  const dailyStrip = el("div", "", "outreach-today-strip");
  dailyStrip.append(
    el("span", "Today: " + todayRequests.length + " requests sent · " + todayAccepted.length + " accepted", "outreach-daily-pill"),
    el("span", "Yesterday: " + yesterdayRequests.length + " requests sent · " + yesterdayAccepted.length + " accepted", "outreach-daily-pill muted"),
  );
  copy.append(dailyStrip);
  wrap.append(copy, chartBars([
    ["Requests sent", counts.requests],
    ["Accepted", counts.accepted],
    ["Replies", counts.replies],
    ["Due now", counts.waiting],
    ["Not requested", counts.backlog],
  ], "Lifetime outreach pipeline"));
  return wrap;
}

function nextActionsSection() {
  const items = [];
  for (const item of (payload.application_responses?.roles || [])) {
    if (["assessment_invited", "interview_invited", "action_needed"].includes(item.status)) {
      items.push({
        priority: item.stage === "Closed" ? 4 : 1,
        company: item.company,
        badge: item.stage === "Closed" ? "Closed · response requested" : statusName(item.status),
        title: item.company + " · " + item.title,
        detail: item.stage === "Closed" ? "Application closed in the response log. A separate response needs review. Stage date " + (item.stage_at ? activityTime(item.stage_at) : "not on file") + "."
          : item.deadline_at || item.deadline ? "Due " + (item.deadline_at || item.deadline) : "Date not on file · review the response",
        actionLabel: "View application",
        onClick: (btn) => goTo("applied", defaultViewState.applied, item.id, btn),
      });
    }
  }
  const pendingLinkedin = payload.roles.filter((role) => !isHiddenFromHomePending(role) && role.route === "linkedin");
  if (pendingLinkedin.length) {
    items.push({
      priority: 2,
      badge: "LinkedIn",
      title: pendingLinkedin.length + (pendingLinkedin.length === 1 ? " Easy Apply role waiting" : " Easy Apply roles waiting"),
      detail: "Prepared answers and application logging are in Careers.",
      actionLabel: "Review roles",
      onClick: (btn) => goTo("linkedin", defaultViewState.linkedin, "", btn),
    });
  }
  const peopleWaiting = payload.contacts.filter((person) => outreachDueNow(contactJourney(person)));
  if (peopleWaiting.length) {
    items.push({
      priority: 3,
      badge: "Outreach",
      title: peopleWaiting.length + (peopleWaiting.length === 1 ? " outreach action due now" : " outreach actions due now"),
      detail: "Messages, follow-ups and email switches only. Never-requested contacts are a separate backlog.",
      actionLabel: "Open Outreach",
      onClick: (btn) => goTo("people", defaultViewState.people, "", btn),
    });
  }
  const voiceTodos = voiceReviewTodoItems();
  if (voiceTodos.length) {
    items.push({
      priority: 4,
      badge: "LinkedIn Voice",
      title: voiceTodos.length + (voiceTodos.length === 1 ? " post draft ready to review" : " post drafts ready to review"),
      detail: voiceTodos[0].post.title,
      actionLabel: "Review drafts",
      onClick: (btn) => goTo("voice-proposals", defaultViewState["voice-proposals"], voiceTodos[0].post.id, btn),
    });
  }
  for (const role of payload.roles.filter((role) => role.owner_action && !isSubmitted(role) && !isRoleClosed(role))) {
    items.push({ priority: 2, company: role.company, badge: "Decision", title: role.company + " · " + role.title,
      detail: role.owner_action.next_step || role.owner_action.reason, actionLabel: "Review decision",
      onClick: (btn) => goTo("sprint", { ...defaultViewState.sprint }, "", btn) });
  }
  items.sort((a, b) => a.priority - b.priority);
  const section = homeSection("Next actions", "Your decisions first. Bot-owned work stays in the lanes below.");
  section.classList.add("home-next-actions");
  section.querySelector("header")?.append(el("span", items.length + " waiting", "queue-count"));
  const list = el("div", "", "next-actions-list");
  if (!items.length) list.append(el("p", payload.stale || historyEvents === null ? "Some records are unavailable. Refresh data before checking your queue." : "All caught up. Your bots’ latest work is below.", "empty"));
  const appendAction = (item, index) => {
    const row = el("article", "", "next-action-row");
    row.append(item.company ? companyMark(item.company) : el("span", String(index + 1).padStart(2, "0"), "action-rank"));
    const copy = el("div", "", "next-action-copy");
    copy.append(el("span", item.badge, "tag" + (item.priority === 1 ? " attention" : "")), el("strong", item.title), el("span", item.detail, "detail"));
    const btn = el("button", item.actionLabel, "button");
    btn.type = "button";
    btn.addEventListener("click", () => item.onClick(btn));
    row.append(copy, btn);
    return row;
  };
  items.slice(0, 5).forEach((item, index) => list.append(appendAction(item, index)));
  if (items.length > 5) {
    const more = el("details", "", "queue-more");
    rememberDisclosure(more, "next-actions-more");
    more.append(el("summary", "Show " + (items.length - 5) + " more actions"));
    items.slice(5).forEach((item, index) => more.append(appendAction(item, index + 5)));
    list.append(more);
  }
  section.append(list);
  return section;
}

function linkedinTodaySection() {
  const roles = payload.roles
    .filter((role) => !isHiddenFromHomePending(role) && role.route === "linkedin")
    .sort((a, b) => (a.posted || "").localeCompare(b.posted || "") || a.company.localeCompare(b.company));
  const section = homeSection("Apply on LinkedIn today", roles.length ? roles.length + " Easy Apply roles are waiting. Mark Done, Not applied, or Closed to clear each card." : "No pending LinkedIn Easy Apply roles.");
  if (!roles.length) {
    section.append(el("p", "Nothing is waiting right now.", "detail"));
    return section;
  }
  const list = el("div", "", "home-linkedin-list");
  for (const role of roles) list.append(prepCard(role));
  section.append(list);
  return section;
}

function agendaSection(day) {
  const open = payload.roles.filter((role) => !isHiddenFromHomePending(role));
  const section = homeSection("Today’s agenda", "Roles to move today plus your follow-ups.");
  const easy = el("div", "", "agenda-filter-row");
  const filter = el("button", "Easy Apply", "button filter-chip");
  filter.type = "button";
  filter.setAttribute("aria-pressed", String((viewState.home.agendaFilter || "all") === "easy"));
  filter.addEventListener("click", () => {
    viewState.home.agendaFilter = (viewState.home.agendaFilter || "all") === "easy" ? "all" : "easy";
    rememberView(); renderHome();
  });
  easy.append(filter, el("span", "LinkedIn Easy Apply roles carry the blue in mark.", "detail"));
  section.append(easy);
  const visible = (viewState.home.agendaFilter || "all") === "easy" ? open.filter((role) => role.route === "linkedin" || role.apply_channel === "linkedin_easy_apply") : open;
  const groups = companyRoles(visible);
  const agendaGrid = el("div", "", "agenda-companies");
  for (const [company, roles] of groups.slice(0, 6)) agendaGrid.append(companyCard(company, roles, "agenda"));
  section.append(agendaGrid);
  if (groups.length > 6) {
    const rest = el("details", "", "see-all-done agenda-see-all");
    rememberDisclosure(rest, "home-agenda-companies");
    rest.append(el("summary", "See all " + groups.length + " companies"));
    const restGrid = el("div", "", "agenda-companies");
    for (const [company, roles] of groups.slice(6)) restGrid.append(companyCard(company, roles, "agenda"));
    rest.append(restGrid);
    section.append(rest);
  }
  const todos = [];
  for (const role of open.filter((role) => role.owner_action)) todos.push({ key: "role:" + role.id, label: role.company + " · " + role.owner_action.next_step, owner: "Application" });
  todos.push(...voiceReviewTodoItems());
  const list = el("div", "", "todo-list");
  const active = todos.filter((todo) => !todoDone.has(todo.key));
  if (!active.length) list.append(el("p", "No open to-dos for you.", "detail"));
  const appendTodo = (todo) => {
    const row = el("div", "", "todo-row");
    row.append(el("span", todo.label), el("span", todo.owner, "tag attention"));
    if (todo.post) {
      const open = el("button", "Open post", "button");
      open.type = "button";
      open.addEventListener("click", () => goTo("voice-proposals", defaultViewState["voice-proposals"], todo.post.id, open));
      row.append(open);
    } else {
      row.append(todoButton(todo.key, todo.label));
    }
    return row;
  };
  for (const todo of active.slice(0, 8)) list.append(appendTodo(todo));
  if (active.length > 8) {
    const rest = el("details", "", "see-all-done todo-see-all");
    rememberDisclosure(rest, "home-agenda-todos");
    rest.append(el("summary", "See all " + active.length + " to-dos"));
    for (const todo of active.slice(8)) rest.append(appendTodo(todo));
    list.append(rest);
  }
  section.append(list);
  return section;
}
function progressSection() {
  const roles = payload.roles.filter((role) => isSubmitted(role) || responseForRole(role));
  const section = homeSection("Full progress", "Compact stage board for every application.");
  const board = el("div", "", "progress-board");
  for (const stage of ["Applied", "Assessment", "Interview", "Offer", "Closed"]) {
    const column = el("div", "", "progress-column");
    const matching = roles.filter((role) => stageForRole(role) === stage);
    column.append(el("h4", stage + " · " + matching.length));
    for (const role of matching.slice(0, 4)) {
      const item = el("article", "", "progress-item");
      const copy = el("div");
      copy.append(el("strong", role.company), el("span", role.title, "detail"));
      item.append(companyMark(role.company), copy);
      column.append(item);
    }
    if (matching.length > 4) column.append(el("p", "+ " + (matching.length - 4) + " more", "detail"));
    if (!matching.length) column.append(el("p", "None yet", "detail"));
    board.append(column);
  }
  section.append(board);
  return section;
}
function renderHome() {
  const root = byId("records");
  byId("result-count").textContent = "";
  if (!payload) {
    const status = el("p", workspaceLoadError ? "Couldn’t load your day. Use Data → Refresh data to retry." : "Loading your day…", "empty");
    status.setAttribute("role", "status");
    root.replaceChildren(status);
    return;
  }
  const entries = homeActivity();
  const today = uaeDay(new Date());
  const start = payload.workspace?.sprint_start || "2026-11-30";
  const dayMs = 86400000;
  const offset = Math.max(0, Math.floor((Date.parse(today) - Date.parse(start)) / dayMs));
  const last = new Date(Date.parse(start) + (Math.floor(offset / sprintLength) + 1) * sprintLength * dayMs - dayMs).toISOString().slice(0, 10);
  const day = viewState.home.day >= start && viewState.home.day <= last ? viewState.home.day : today < start ? start : today;
  const current = entries.filter((entry) => entry.day === day);
  const dayNumber = (Math.round((Date.parse(day) - Date.parse(start)) / dayMs) % sprintLength) + 1;
  const content = el("div", "", "home-content sprint-layout redesigned-home");
  const hero = el("section", "", "home-hero");
  const portrait = el("img");
  portrait.src = "/fahad-portrait.webp";
  portrait.alt = "Fahad Tahir";
  portrait.className = "home-portrait";
  const heroCopy = el("div", "", "home-hero-copy");
  const goal = day === today ? "Today’s goal: 5 applications and 5 outreach notes." : "Recorded activity for your selected day.";
  const heading = el("h2", "Good day, Fahad.");
  heading.id = "home-view-title";
  heading.tabIndex = -1;
  heroCopy.append(heading, el("p", goal, "lede"));
  const controls = el("div", "", "home-day-controls");
  const setDay = (value, focus) => {
    if (!value || value < start || value > last) return;
    viewState.home.day = value;
    rememberView();
    history.replaceState(history.state, "", "#home?day=" + value);
    renderHome();
    byId(focus)?.focus({ preventScroll: true });
  };
  for (const [label, diff] of [["Yesterday", -1], ["Today", 0], ["Tomorrow", 1]]) {
    const value = new Date(Date.parse(today) + diff * dayMs).toISOString().slice(0, 10);
    const control = el("button", label, "button");
    control.id = "home-" + label.toLowerCase();
    control.type = "button";
    control.setAttribute("aria-pressed", String(value === day));
    control.disabled = value < start || value > last;
    control.addEventListener("click", () => setDay(value, control.id));
    controls.append(control);
  }
  const field = el("label", "Sprint day");
  const calendar = el("input");
  calendar.id = "home-day-picker";
  calendar.type = "date";
  calendar.min = start;
  calendar.max = last;
  calendar.value = day;
  calendar.addEventListener("change", () => {
    if (calendar.value && calendar.validity.valid) setDay(calendar.value, calendar.id);
    else calendar.value = day;
  });
  field.append(calendar);
  controls.append(field);
  heroCopy.append(el("p", dayLabel.format(new Date(day + "T00:00:00Z")) + " · UAE time · Sprint day " + dayNumber + " of 30", "detail"));
  hero.append(portrait, heroCopy, controls);
  content.append(hero, sprintFocus(day, dayNumber));
  const nextActions = nextActionsSection();
  if (nextActions) content.append(nextActions);
  if (payload.stale || workspaceLoadError || historyEvents === null) {
    content.append(el("p", "Some data is unavailable. Counts show the records we could load.", "notice home-notice"));
  }
  const lanes = el("div", "", "home-lanes");
  for (const [lane, laneInfo] of Object.entries(homeLanes)) lanes.append(laneCard(lane, laneInfo, current, day));
  const laneSection = homeSection("Bot lanes", "The plan, the proof, and who owns the next step.");
  laneSection.classList.add("bot-lanes-section");
  laneSection.append(lanes);
  content.append(laneSection);
  const momentum = el("details", "", "momentum-disclosure");
  rememberDisclosure(momentum, "precision-momentum");
  momentum.append(el("summary", "Sprint momentum & activity"), sprintProgress(start, day, dayNumber), homeOutreachStats());
  content.append(momentum, homeContactSearch());
  root.replaceChildren(content);
}

function homeContactSearch() {
  const section = el("section", "", "sprint-box home-contact-search");
  const copy = el("div");
  copy.append(el("h3", "Find a company"), el("p", "Type to search. Roles and people stay grouped under their company.", "detail"));
  const label = el("label", "Search company, person, or role");
  label.htmlFor = "home-contact-query";
  const input = el("input");
  input.id = label.htmlFor;
  input.type = "search";
  input.placeholder = "Try Vanderlande, Alana, or finance";
  input.value = viewState.home.contactQuery;
  const form = el("form", "", "home-search-form");
  form.append(label, input);
  const filters = el("div", "", "quick-filters");
  for (const [value, labelText] of [["all", "All"], ["needs", "Needs me"], ["waiting", "Waiting"], ["closed", "Closed"]]) {
    const button = el("button", labelText, "button filter-chip");
    button.type = "button";
    button.dataset.filter = value;
    button.setAttribute("aria-pressed", String((viewState.home.contactFilter || "all") === value));
    button.addEventListener("click", () => {
      viewState.home.contactFilter = value;
      rememberView();
      for (const chip of filters.querySelectorAll("button")) {
        chip.setAttribute("aria-pressed", String(chip.dataset.filter === value));
      }
      update();
    });
    filters.append(button);
  }
  const status = el("p", "", "detail search-status");
  status.setAttribute("role", "status");
  const results = el("div", "", "home-search-results");

  const roleMatches = (role, query) => matches([role.company, role.title, role.location], query);
  const personMatches = (person, query) => matches([person.name, person.company, person.title, ...person.roles.map((role) => role.title)], query);
  const responseById = new Map((payload.application_responses?.roles || []).map((item) => [item.id, item]));
  const rolePasses = (role, filter) => {
    const response = responseById.get(role.id);
    if (filter === "needs") return Boolean(role.owner_action) || ["assessment_invited", "interview_invited", "action_needed"].includes(response?.status);
    if (filter === "waiting") return isSubmitted(role) && response?.status !== "not_this_time";
    if (filter === "closed") return response?.status === "not_this_time" || Boolean(role.ineligible_reason) || isRoleClosed(role);
    return true;
  };
  const personPasses = (person, filter) => {
    const journey = contactJourney(person);
    if (filter === "needs") return outreachDueNow(journey);
    if (filter === "waiting") return ["Request sent", "Message due", "Follow-up due", "Switch to email"].includes(journey.state);
    if (filter === "closed") return false;
    return true;
  };
  const roleLine = (role) => {
    const row = el("div", "", "search-role-row");
    const head = el("div", "", "role-line");
    head.append(el("strong", role.title), el("span", stageForRole(role), "tag " + (stageForRole(role) === "Applied" ? "submitted" : "check")));
    if (role.route === "linkedin" || role.apply_channel === "linkedin_easy_apply") head.append(linkedinMark());
    row.append(head, el("p", [roleState(role), role.posted && "Posted " + (shortDate(role.posted) === role.posted ? "not on file" : shortDate(role.posted))].filter(Boolean).join(" · "), "detail"));
    const links = el("div", "", "inline-links");
    const job = role.employer_url || role.listing_url;
    if (job) links.append(action("Job page", job, role.title));
    const open = el("button", "Open role", "button");
    open.type = "button";
    open.addEventListener("click", () => {
      saveEvent({ step: "role_opened", role_id: role.id });
      goTo(isSubmitted(role) ? "applied" : "sprint", defaultViewState[isSubmitted(role) ? "applied" : "sprint"], role.id, open);
    });
    links.append(open);
    row.append(links);
    return row;
  };
  const personLine = (person) => {
    const journey = contactJourney(person);
    const row = el("div", "", "search-person-row");
    row.append(personAvatar(person));
    const copy = el("div", "", "search-person-copy");
    copy.append(el("strong", person.name), el("span", [person.title, journey.state].filter(Boolean).join(" · "), "detail"));
    row.append(copy);
    const links = el("div", "", "inline-links");
    links.append(openContactLink(person, "Open contact", "home-person-" + person.url), action("LinkedIn", person.url, person.name));
    row.append(links);
    return row;
  };
  const update = () => {
    results.replaceChildren();
    const query = input.value.trim();
    const filter = viewState.home.contactFilter || "all";
    if (!query) {
      status.textContent = "Type to search. Results stay grouped by company.";
      const opened = (historyEvents || []).filter((event) => event.step === "role_opened").slice(-3).reverse();
      const recentRoles = opened.length
        ? opened.map((event) => payload.roles.find((item) => item.id === event.role_id)).filter(Boolean)
        : payload.roles.filter(isSubmitted).sort((a, b) => (b.submitted_at || "").localeCompare(a.submitted_at || "")).slice(0, 3);
      if (recentRoles.length) {
        const row = el("div", "", "recent-row");
        row.append(el("strong", opened.length ? "Recently opened" : "Recent applications"), ...recentRoles.map((role) => {
          const link = el("button", role.company + " · " + role.title, "button text-button");
          link.type = "button";
          link.addEventListener("click", () => goTo(isSubmitted(role) ? "applied" : "sprint", defaultViewState[isSubmitted(role) ? "applied" : "sprint"], role.id, link));
          return link;
        }));
        results.append(row);
      }
      return;
    }
    const byCompany = new Map();
    for (const role of payload.roles) {
      if (!byCompany.has(role.company)) byCompany.set(role.company, { roles: [], people: [] });
      byCompany.get(role.company).roles.push(role);
    }
    for (const person of payload.contacts.filter((person) => !person.inactive)) {
      if (!byCompany.has(person.company)) byCompany.set(person.company, { roles: [], people: [] });
      byCompany.get(person.company).people.push(person);
    }
    let resultCount = 0;
    const groups = el("div", "", "company-result-groups grouped-results");
    for (const [company, data] of [...byCompany.entries()].sort(([a], [b]) => a.localeCompare(b))) {
      const companyMatch = matches([company], query);
      const roles = data.roles.filter((role) => rolePasses(role, filter) && (companyMatch || roleMatches(role, query)));
      const people = data.people.filter((person) => personPasses(person, filter) && (companyMatch || personMatches(person, query)));
      if (!roles.length && !people.length) continue;
      resultCount += roles.length + people.length;
      const group = el("article", "", "company-search-group company-heading");
      const body = el("div", "", "company-search-body");
      body.append(el("h4", company));
      const counts = [roles.length + " " + (roles.length === 1 ? "role" : "roles"), people.length + " " + (people.length === 1 ? "person" : "people")];
      body.append(el("p", counts.join(" · "), "detail"));
      for (const role of roles.slice(0, 4)) body.append(roleLine(role));
      if (roles.length > 4) body.append(el("p", "+ " + (roles.length - 4) + " more roles at this company", "detail"));
      if (people.length) {
        const peopleList = el("div", "", "search-people-list");
        for (const person of people.slice(0, 4)) peopleList.append(personLine(person));
        if (people.length > 4) peopleList.append(el("p", "+ " + (people.length - 4) + " more people", "detail"));
        body.append(peopleList);
      }
      group.append(companyMark(company), body);
      groups.append(group);
    }
    status.textContent = resultCount ? resultCount + (resultCount === 1 ? " result" : " results") + ", grouped by company." : "No matching companies, roles, or people.";
    if (groups.childElementCount) results.append(groups);
  };
  input.addEventListener("input", () => {
    viewState.home.contactQuery = input.value;
    rememberView();
    update();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    results.querySelector("button,a")?.focus();
  });
  update();
  section.append(copy, form, filters, status, results);
  return section;
}

function personAvatar(person) {
  const initials = person.name.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase() || "—";
  const avatar = el("span", initials, "person-avatar");
  avatar.setAttribute("aria-hidden", "true");
  if (person.photo_url && /^https:\/\//.test(person.photo_url)) {
    const image = el("img");
    image.alt = "";
    image.src = person.photo_url;
    image.loading = "lazy";
    image.addEventListener("error", () => { avatar.textContent = initials; }, { once: true });
    avatar.replaceChildren(image);
  }
  return avatar;
}

let designArchive;
let designLoading = false;
const designStates = {
  superseded_proposal: ["Superseded proposal"],
  proposed_not_released: ["Proposed"],
  selected_direction_additions_queued: ["Selected direction", "Queued additions"],
  requested_not_implemented: ["Queued"],
  "resolved in v29": ["Implemented · observed on local v29"],
  "resolved in v29; relay display simulated": ["Implemented · local v29; relay simulated"],
  "proposed; carried forward": ["Proposed · carried forward"],
};

function renderDesignLog() {
  const records = byId("records");
  byId("result-count").textContent = "";
  if (!designArchive) {
    records.replaceChildren(el("p", "Loading design history…", "empty"));
    if (!designLoading) loadDesignLog();
    return;
  }
  if (designArchive.error) {
    const retry = el("button", "Retry design history", "button");
    retry.type = "button";
    retry.addEventListener("click", () => {
      designArchive = undefined;
      renderDesignLog();
    });
    const empty = el("div", "", "empty");
    empty.append(el("p", "Couldn’t load the design history."), retry);
    records.replaceChildren(empty);
    return;
  }
  const { entries, implementer, release_owner: releaseOwner } = designArchive;
  const archive = el("div", "", "design-history");
  if (!entries.length) archive.append(el("p", "No design changes have been recorded yet.", "detail"));
  else archive.append(el("p", "B · Bot lanes is the selected direction, not approval of every proposal. A and C remain alternatives. " +
    implementer + " implements; " + releaseOwner + " approves release.", "detail"));
  archive.append(el("p", "Imported reviews use local or fictional evidence. A release or post-release validation is only shown when recorded for that change.", "detail"));
  for (const entry of [...entries].reverse()) {
    const item = el("details", "", "design-entry");
    rememberDisclosure(item, "design-" + entry.id + "-" + entry.revision);
    const summary = el("summary");
    const title = el("span", entry.title, "name");
    const states = (designStates[entry.status] || [entry.status]).join(" · ");
    summary.append(title, el("span", [entry.area, entry.revision, states].filter(Boolean).join(" · "), "detail"));
    item.append(summary);
    const body = el("div", "", "design-entry-body");
    for (const [label, value] of [
      ["Recorded date", entry.recorded_at || entry.recorded_on || "Not on file"],
      ["Problem", entry.problem], ["Research rationale", entry.research_rationale],
      ["Proposed change", entry.proposed_change], ["Trade-off", entry.trade_off],
      ["Acceptance", entry.acceptance], ["Decision and implementation", entry.implementation_boundary || entry.decision_note || states],
      ["Original build target", entry.build_target],
    ]) {
      if (!value) continue;
      body.append(el("h3", label), el("p", value));
    }
    const research = el("ul", "", "design-research");
    for (const source of entry.research || []) {
      const url = typeof source === "string" ? source : source.url;
      if (!/^https:\/\//i.test(url ?? "")) continue;
      const link = el("a", source.title || url);
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      const line = el("li");
      line.append(link);
      research.append(line);
    }
    if (research.childElementCount) body.append(el("h3", "Research sources"), research);
    body.append(el("h3", "Provenance"));
    const facts = el("dl", "", "design-provenance");
    for (const [key, value] of Object.entries({ ...entry.provenance, ...(entry.sourceRevision ? { source_revision: entry.sourceRevision } : {}) })) {
      facts.append(el("dt", key.replaceAll("_", " ")), el("dd", value === null ? "Not on file" :
        typeof value === "object" ? JSON.stringify(value) : String(value)));
    }
    body.append(facts);
    const proof = el("div", "", "design-proof");
    const seen = new Set();
    const capture = (images, label) => {
      if (Array.isArray(images)) {
        for (const image of images) capture(image, label);
        return;
      }
      if (!images || typeof images !== "object") return;
      if (!images.path) {
        for (const [key, value] of Object.entries(images)) capture(value,
          key === "before" ? "Before" : key === "after" ? "Proposal or local comparison" : label);
        return;
      }
      if (!/^assets\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.png$/i.test(images.path) || seen.has(images.path)) return;
      seen.add(images.path);
      const figure = el("figure");
      const link = el("a");
      link.href = "/design-evidence/" + images.path;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      const caption = images.alt || [entry.title, images.meaning || label].join(" — ");
      link.setAttribute("aria-label", "Open full size: " + caption);
      const summary = el("figcaption", [label, images.meaning, images.dataset && "Dataset: " + images.dataset,
        images.capture_class, images.source_revision && "Revision: " + images.source_revision,
        images.capture_metadata?.route, images.width && images.width + " × " + images.height].filter(Boolean).join(" · "), "detail");
      const image = el("img");
      image.src = link.href;
      image.alt = caption;
      image.loading = "eager";
      image.addEventListener("error", () => link.replaceWith(el("p", "Image unavailable or checksum did not match.", "detail")), { once: true });
      link.append(image);
      figure.append(link, summary, el("code", "SHA-256: " + images.sha256));
      proof.append(figure);
    };
    capture(entry.evidence.before, "Before");
    capture(entry.evidence.after, "Proposal or local comparison");
    capture(entry.comparison_assets, "Comparison");
    capture(entry.supplemental_evidence, "Supplemental evidence");
    body.append(el("h3", "Screenshot evidence"), proof);
    if (!proof.childElementCount || entry.evidence.gap) body.append(el("p", entry.evidence.gap || "No screenshot evidence is on file.", "detail"));
    item.append(body);
    archive.append(item);
  }
  records.replaceChildren(archive);
}

async function loadDesignLog() {
  designLoading = true;
  try {
    const response = await fetch("/api/design-log");
    if (!response.ok) throw new Error();
    designArchive = await response.json();
    if (!Array.isArray(designArchive.entries)) throw new Error();
  } catch {
    designArchive = { error: true };
  } finally {
    designLoading = false;
  }
  if (view === "design-log") renderDesignLog();
}


function portalMetricGrid(items, className = "") {
  const metrics = el("div", "", "career-metrics " + className);
  for (const [value, label] of items) {
    const item = el("div", "", "career-metric");
    item.append(el("strong", String(value)), el("span", label));
    metrics.append(item);
  }
  return metrics;
}

function portalHero(kicker, title, detail, initials, botLabel, celebration) {
  const hero = el("section", "", "home-section careers-hero portal-page-hero");
  const heading = el("div", "", "careers-heading-row");
  const copy = el("div");
  copy.append(el("h3", title), el("p", detail, "detail"));
  const side = el("div", "", "careers-hero-side");
  const bot = el("div", initials, "careers-bot-avatar");
  bot.setAttribute("aria-label", botLabel);
  side.append(bot);
  if (celebration) side.append(el("span", celebration, "careers-celebration"));
  heading.append(copy, side);
  hero.append(heading);
  return hero;
}

function overviewLinkCard(title, detail, target, index) {
  const link = el("a", "", "community-path-card");
  link.href = "#" + target;
  const number = el("span", String(index).padStart(2, "0"), "path-number");
  const copy = el("span", "", "path-copy");
  copy.append(el("strong", title), el("span", detail));
  link.append(number, copy, el("span", "→", "path-arrow"));
  return link;
}

function voiceLanding(content) {
  const section = el("div", "", "voice-landing");
  const proposals = (content?.voice || []).filter((entry) => entry.format !== "slot" && voiceReviews.get(entry.id)?.decision !== "skipped");
  const scope = viewState.voice.scope || "review";
  const tabs = el("nav", "", "record-tabs");
  tabs.setAttribute("aria-label", "Voice queues");
  for (const [value, label] of [["review", "Needs review"], ["changes", "Changes"], ["upcoming", "Upcoming"]]) {
    const button = el("button", label, "button");
    button.type = "button";
    button.setAttribute("aria-pressed", String(scope === value));
    button.addEventListener("click", () => { viewState.voice.scope = value; viewState.voice.selected = ""; rememberView(); render(); });
    tabs.append(button);
  }
  const posted = el("button", "Posted", "button");
  posted.type = "button";
  posted.addEventListener("click", () => goTo("voice-published", {}, "", posted));
  tabs.append(posted);
  section.append(tabs);
  const candidates = scope === "upcoming" ? (content?.voice || []).filter((entry) => entry.format === "slot")
    : scope === "changes" ? proposals.filter((entry) => voiceReviews.get(entry.id)?.decision === "changes_requested" || entry.previous_versions?.length)
    : proposals.filter((entry) => !voicePosted.has(entry.id));
  const ordered = [...candidates].sort((a, b) => Number(Boolean(voiceReviews.get(a.id)?.decision)) - Number(Boolean(voiceReviews.get(b.id)?.decision)));
  const selected = ordered.find((entry) => entry.id === viewState.voice.selected) || ordered[0];
  if (!selected) {
    section.append(el("p", content ? scope === "review" ? "Nothing waiting for review." : "No items in this queue." : "Loading proposals…", "empty"));
    return section;
  }
  const desk = el("div", "", "voice-desk");
  const queue = el("aside", "", "voice-draft-queue");
  queue.setAttribute("aria-label", "Drafts in this queue");
  queue.append(el("h3", ordered.length + (ordered.length === 1 ? " draft" : " drafts")));
  for (const proposal of ordered) {
    const button = el("button", "", "voice-queue-item");
    button.type = "button";
    button.setAttribute("aria-pressed", String(proposal.id === selected.id));
    const format = proposal.format === "reel" ? "Reel" : proposal.format === "slot" ? "Plan" : proposal.images?.length || proposal.media_url ? "Image post" : "Text post";
    const thumbnail = proposal.images?.[0]?.url || proposal.poster_url || (proposal.format === "image" ? proposal.media_url : "");
    if (thumbnail) {
      const image = el("img", "", "voice-queue-thumb");
      image.src = thumbnail;
      image.alt = "";
      image.loading = "lazy";
      image.width = 52;
      image.height = 64;
      image.addEventListener("error", () => image.remove(), { once: true });
      button.append(image);
    }
    const copy = el("span", "", "voice-queue-copy");
    copy.append(el("span", format + (proposal.revision ? " · Revision " + proposal.revision : ""), "detail"),
      el("strong", proposal.title), el("span", voiceReviewState(proposal, voiceReviews.get(proposal.id)), "detail"));
    button.append(copy);
    button.addEventListener("click", () => { viewState.voice.selected = proposal.id; rememberView(); render(); });
    queue.append(button);
  }
  const canvas = voiceProposal(selected, true);
  canvas.classList.add("voice-canvas");
  const rail = el("aside", "", "voice-decision-rail");
  rail.append(el("h3", "Review this draft"));
  const controls = canvas.querySelector(".voice-review-controls");
  if (controls) rail.append(controls);
  rail.append(queue);
  desk.append(canvas, rail);
  section.append(desk);
  return section;
}

function communityLanding(content) {
  const section = el("div", "", "community-landing");
  const snapshot = communitySnapshot;
  const plan = snapshot?.plan;
  const choices = snapshot?.choices;
  if (!plan || !choices) {
    const message = !checkedCommunity ? "Loading planning…" : communityError || "Private planning isn’t available on this preview.";
    section.append(el("p", message, "empty"));
    return section;
  }
  if (communityError) section.append(el("p", communityError + " Showing the last saved plan.", "notice"));
  const ideas = plan.ideas || [];
  const benchmarks = plan.other_city_benchmarks || [];
  const nights = [...(plan.recommended_lineup || [])].sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
  const night = nights.find((entry) => choices.readiness?.[entry.night] !== "done" && (!entry.date || entry.date >= uaeDay(new Date())));
  const main = el("div", "", "community-overview-grid");
  const feature = el("section", "", "workspace-block community-next-card");
  feature.append(el("h2", "Next Finance Night", "event-section-title"));
  if (night) {
    const chosen = ideas.find((idea) => idea.id === choices.lineup?.[night.night]);
    const suggested = ideas.find((idea) => idea.id === night.recommended_idea_id);
    const runnerUp = ideas.find((idea) => idea.id === night.runner_up_idea_id);
    const venue = Object.values(plan.venues || {}).flat().find((item) => item.id === choices.venues?.[night.night]);
    const date = el("time", "", "event-date-tile");
    if (night.date) {
      date.dateTime = night.date;
      const eventDay = new Date(night.date + "T00:00:00Z");
      date.append(el("span", new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" }).format(eventDay)),
        el("strong", new Intl.DateTimeFormat("en", { day: "numeric", timeZone: "UTC" }).format(eventDay)),
        el("span", new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" }).format(eventDay) + " · " + eventDay.getUTCFullYear()));
    } else date.textContent = "Date not set";
    feature.append(date, el("h3", chosen?.title || suggested?.title || "Choose this night’s idea"),
      el("p", chosen ? "Saved lineup choice" : "Suggested option · not yet chosen", "tag"),
      el("p", [night.time || "Time not set", venue ? venue.name : "Venue not picked"].join(" · "), "event-facts"),
      el("p", (nightStatuses[choices.readiness?.[night.night]] || "Planning") + " · " + (night.subtitle || ""), "detail"),
      el("p", chosen?.summary || suggested?.summary || "Summary not on file.", "draft-text"));
    const decision = !chosen ? "Choose the idea for this night." : !venue ? "Pick a venue for the saved lineup." : "Review sponsor and co-host follow-ups.";
    feature.append(el("p", "Open decision · " + decision, "next-step"));
    const planner = el("button", "Plan with Community Host", "button primary");
    planner.type = "button";
    planner.addEventListener("click", () => goTo("community-season", {}, "", planner));
    feature.append(planner);
    if (content?.community_chat_url) feature.append(action("Open Community Host chat", content.community_chat_url, "Plan Finance Night"));
    const rationale = el("details", "", "community-detail event-choice");
    rememberDisclosure(rationale, "overview-choice");
    rationale.append(el("summary", chosen ? "Why this night is in your saved lineup" : "How this option was recommended"));
    for (const [label, idea] of [[chosen ? "Saved choice" : "Suggested", chosen || suggested], ["Alternative", runnerUp]]) {
      if (!idea) continue;
      rationale.append(el("h4", label + " · " + idea.title),
        el("p", [idea.effort && "Effort: " + idea.effort, idea.room_size && "Room: " + idea.room_size, idea.verdict].filter(Boolean).join(" · "), "detail"),
        el("p", idea.rationale || "Rationale not on file.", "draft-text"));
      if (idea.inspired_by?.length) rationale.append(el("p", "References: " + idea.inspired_by.join(" · "), "detail"));
    }
    if (chosen && suggested && chosen.id !== suggested.id) rationale.append(el("p", "Original suggestion: " + suggested.title + ". Your saved choice takes precedence.", "detail"));
    for (const benchmark of benchmarks.slice(0, 3)) {
      rationale.append(el("p", benchmark.city + " · " + benchmark.title + " — " + benchmark.copy_this, "detail"));
      if (benchmark.url) rationale.append(action("View city reference", benchmark.url, benchmark.title));
    }
    const research = homeTrackerLink("Read the full city comparison", "community-research");
    rationale.append(research);
    feature.append(rationale);
    const side = el("div", "", "community-side-stack");
    const readiness = el("section", "", "workspace-block");
    readiness.append(el("h3", "Planning readiness"), nightReadiness(plan, choices, night, chosen, venue));
    const people = el("section", "", "workspace-block community-people-panel");
    people.append(el("h3", "People and follow-ups"));
    const followups = (snapshot.people || snapshot.members || []).filter((person) => person.follow_up || person.referral_potential);
    if (!followups.length) people.append(el("p", "No follow-ups recorded in the approved planning data.", "detail"));
    for (const person of followups.slice(0, 4)) people.append(el("p", [person.name, person.topic, person.follow_up, person.referral_potential && "Referral possibility", person.owner && "Owner: " + person.owner].filter(Boolean).join(" · "), "detail"));
    side.append(readiness, people);
    main.append(feature, side);
  } else {
    feature.append(el("h3", "No upcoming Finance Night"), el("p", "Review the season to plan the next night.", "detail"),
      homeTrackerLink("Open season planner", "community-season"));
    main.append(feature);
  }
  section.append(main);
  const bridge = el("section", "", "workspace-block community-voice-bridge");
  const slots = (content?.voice || []).filter((entry) => entry.format === "slot");
  bridge.append(el("h3", "Event content → LinkedIn Voice"),
    el("p", slots.length ? slots.length + " genuine event-content plans are on file. Review them before posting." : "No event-content handoff is on file.", "detail"),
    homeTrackerLink("Review event-content plans", "voice-proposals"));
  section.append(bridge);
  const paths = el("nav", "", "community-path-grid");
  paths.setAttribute("aria-label", "Community planning and research");
  [["Season pass", "Your saved lineup and readiness.", "community-season"],
    ["Lineup & ideas", "Compare the chosen and suggested ideas.", "community-lineup"],
    ["Venues & partners", "Budgets, venues and partner decisions.", "community-logistics"],
    ["City & Dubai research", "Source observations behind the recommendations.", "community-research"]]
    .forEach(([title, detail, target], index) => paths.append(overviewLinkCard(title, detail, target, index + 1)));
  section.append(paths);
  return section;
}

function renderWorkspaceSection() {
  const section = el("div", "", "workspace-section");
  const content = payload?.workspace;
  if (view === "voice") {
    section.append(voiceLanding(content));
  } else if (view === "voice-published") {
    section.append(postLog(uaeDay(new Date())));
  } else if (view === "voice-proposals") {
    if (focusedRole) {
      const selected = voiceDraft(focusedRole);
      byId("result-count").textContent = "";
      section.append(selected ? voiceProposal(selected) : el("p",
        payload ? "This proposal is no longer available." : "Loading proposal…", "empty"));
      byId("records").replaceChildren(section);
      return;
    }
    const proposals = content?.voice?.filter((entry) => entry.format !== "slot" && voiceReviews.get(entry.id)?.decision !== "skipped");
    const skipped = content?.voice?.filter((entry) => entry.format !== "slot" && voiceReviews.get(entry.id)?.decision === "skipped");
    const slots = content?.voice?.filter((entry) => entry.format === "slot");
    const block = workspaceBlock("Proposed content", proposals, "No proposals ready for review yet.", voiceProposal);
    if (proposals?.length) block.querySelector("h3").after(el("p", "Nothing is published here. Fahad reviews and posts on LinkedIn himself.", "detail"));
    section.append(block);
    if (skipped?.length) {
      const archive = el("details", "", "workspace-block");
      rememberDisclosure(archive, "voice-skipped");
      const summary = el("summary", "Skipped posts · " + skipped.length);
      summary.id = "voice-skipped";
      archive.append(summary);
      for (const entry of skipped) {
        const item = el("div", "", "workspace-item voice-skipped");
        const restore = el("button", "Restore to queue", "button");
        restore.type = "button";
        restore.addEventListener("click", async () => {
          if (!await saveEvent({ step: "voice_review", draft_id: entry.id, decision: "reopened" })) return;
          render();
          document.querySelector(`[data-nav-anchor="voice-post-${CSS.escape(entry.id)}"]`)?.focus();
        });
        item.append(el("h4", entry.title), restore);
        archive.append(item);
      }
      section.append(archive);
    }
    if (slots?.length) section.append(workspaceBlock("Finance Nights content calendar", slots, "", voiceProposal));
    const handoff = voiceHandoff();
    if (handoff) section.append(handoff);
  } else if (view === "community") {
    section.append(communityLanding(content));
  } else if (communitySnapshot) {
    section.append(financeNights());
  } else {
    section.append(workspaceBlock("Finance Nights planning", [],
      checkedCommunity ? communityError || "Private planning is not available here." : "Loading planning…"));
  }
  byId("result-count").textContent = "";
  byId("records").replaceChildren(section);
}

const responseStates = {
  interview_invited: ["Interview invitation", "submitted"],
  action_needed: ["Action requested", "check"],
  assessment_invited: ["Assessment invitation", "check"],
  assessment_completed: ["Assessment completed", "submitted"],
  in_progress: ["In review", "linkedin"],
  application_received: ["Application received", ""],
  not_this_time: ["Not this time", ""],
  no_response: ["No employer reply found", ""],
  unclear: ["Match not confirmed", "check"],
  not_checked: ["Not yet checked", ""],
};

function renderResponses() {
  const section = el("div", "", "workspace-section responses");
  const snapshot = responsesSnapshot;
  byId("result-count").textContent = "";
  if (snapshot?.state !== "ready") {
    const message = {
      pending: "No Gmail check has been recorded yet.",
      error: "Couldn’t load the latest email updates. Use Refresh data to try again.",
    }[snapshot?.state] || "Loading email updates…";
    section.append(el("p", message, "empty"));
    byId("records").replaceChildren(section);
    return;
  }
  if (snapshot.checked_at) section.append(el("p", "Last recorded Gmail check: " + activityTime(snapshot.checked_at), "detail"));
  if (snapshot.email_evidence_hidden) section.append(el("p", "Email evidence is hidden until workspace sharing is limited to people with access.", "detail"));
  if (!snapshot.roles.length) section.append(el("p", "No submitted roles to check yet.", "empty"));
  const list = el("ul", "", "response-list");
  for (const role of snapshot.roles) {
    const row = el("li", "", "response-row");
    const identity = el("div", "", "response-identity");
    const button = el("button", role.title, "role-title-button");
    button.type = "button";
    button.dataset.navAnchor = "response-" + role.id;
    button.addEventListener("click", () => goTo("applied", { ...defaultViewState.applied }, role.id, button));
    const title = el("h3");
    title.append(button);
    identity.append(title, el("p", role.company, "detail"));
    const [label, tone] = responseStates[role.status] || responseStates.not_checked;
    const status = el("div", "", "response-status");
    status.append(el("span", label, "tag " + tone));
    if (role.at) status.append(el("p", activityTime(role.at), "detail"));
    row.append(identity, status);
    if (role.summary && role.summary !== role.next_step) row.append(el("p", role.summary, "response-summary"));
    const nextStep = role.next_step || (snapshot.email_evidence_hidden && role.status === "assessment_invited" ? "Complete the assessment." : "");
    const deadline = role.deadline_at ? activityTime(role.deadline_at) : role.deadline;
    if (nextStep || deadline) {
      const plan = el("dl", "", "response-plan");
      if (nextStep) plan.append(el("dt", "Next step"), el("dd", nextStep));
      if (deadline) plan.append(el("dt", "Due"), el("dd", deadline));
      row.append(plan);
    }
    if (role.subject || role.sender || role.excerpt || role.gmail_url) {
      const email = el("details", "", "response-email");
      rememberDisclosure(email, "response-email:" + role.id);
      email.append(el("summary", "Email behind this update"));
      if (role.subject) email.append(el("p", role.subject, "response-subject"));
      if (role.sender) email.append(el("p", "From: " + role.sender, "detail"));
      if (role.excerpt) email.append(el("blockquote", role.excerpt, "draft-text"));
      if (role.gmail_url) email.append(action("Open email in Gmail", role.gmail_url, role.title));
      row.append(email);
    }
    list.append(row);
  }
  section.append(list);
  byId("result-count").textContent = snapshot.roles.length + " applied";
  byId("records").replaceChildren(section);
}

async function refreshResponses() {
  if (responsesLoading) return;
  responsesLoading = true;
  let next;
  try {
    let response = await fetch("/api/responses", { cache: "no-store" });
    if (response.status === 404) response = await fetch("/api/response-statuses", { cache: "no-store" });
    if (!response.ok) throw new Error("Responses unavailable");
    next = await response.json();
  } catch {
    next = { state: "error" };
  } finally {
    responsesLoading = false;
  }
  if (JSON.stringify(responsesSnapshot) === JSON.stringify(next)) return;
  responsesSnapshot = next;
  if (view === "responses") renderResponses();
}

function voiceImages(proposal) {
  const images = proposal.images || (proposal.media_url && proposal.format === "image"
    ? [{ url: proposal.media_url, alt: proposal.media_alt || proposal.title }] : []);
  if (!images.length) return null;
  const gallery = el("div", "", "voice-images");
  const slides = el("div", "", "voice-slides");
  for (const { url, alt } of images) {
    const frame = el("div");
    const image = el("img");
    image.src = url;
    image.alt = alt;
    image.loading = "lazy";
    frame.append(image);
    slides.append(frame);
  }
  gallery.append(slides);
  if (images.length > 1) {
    slides.tabIndex = 0;
    slides.role = "region";
    slides.setAttribute("aria-label", "Slides for " + proposal.title);
    const controls = el("div", "", "voice-slider-controls");
    const prev = el("button", "Previous", "button");
    const next = el("button", "Next", "button");
    prev.type = next.type = "button";
    const position = el("span", "", "detail");
    position.setAttribute("aria-live", "polite");
    let index = 0;
    const sync = () => {
      index = Math.max(0, Math.min(images.length - 1, Math.round(slides.scrollLeft / (slides.clientWidth || 1))));
      position.textContent = "Slide " + (index + 1) + " of " + images.length;
      prev.setAttribute("aria-disabled", index === 0);
      next.setAttribute("aria-disabled", index === images.length - 1);
    };
    prev.addEventListener("click", () => slides.scrollTo({ left: Math.max(0, index - 1) * slides.clientWidth }));
    next.addEventListener("click", () => slides.scrollTo({ left: Math.min(images.length - 1, index + 1) * slides.clientWidth }));
    slides.addEventListener("scroll", sync, { passive: true });
    sync();
    controls.append(prev, position, next);
    gallery.append(controls);
  }
  return gallery;
}

function voiceComparison(proposal) {
  const prior = proposal.previous_versions?.at(-1);
  if (!prior) return null;
  const details = el("details", "", "voice-details");
  details.append(el("summary", "Compare versions"));
  const columns = el("div", "", "voice-comparison");
  const version = (label, entry) => {
    const column = el("section");
    column.append(el("h5", label));
    const images = voiceImages(entry);
    if (images) column.append(images);
    else if (entry.media_url) column.append(action("Open " + label.toLowerCase() + " media", entry.media_url, entry.title));
    if (entry.caption) column.append(el("p", entry.caption, "draft-text"));
    return column;
  };
  columns.append(version("Previous version", prior), version("New version", proposal));
  details.append(columns);
  if (proposal.previous_versions.length > 1) {
    const earlier = el("details", "", "voice-details");
    earlier.append(el("summary", "Earlier versions"), ...proposal.previous_versions.slice(0, -1).reverse()
      .map((entry, i) => version("Earlier version " + (i + 1), entry)));
    details.append(earlier);
  }
  return details;
}

function voiceDraft(id) {
  return (payload?.workspace?.voice || []).flatMap((entry) => [entry, ...(entry.previous_versions || [])])
    .find((entry) => entry.id === id);
}

function voiceReviewState(proposal, review, includePublication = true) {
  if (includePublication && voicePosted.has(proposal.id)) return "Posted · manually logged";
  if (proposal.approval_ready && review?.decision === "approved") return "Approved · not published";
  if (review?.decision === "changes_requested") return "Changes requested";
  if (proposal.format === "slot") return "Planning only";
  if (!proposal.approval_ready) return "Missing caption";
  return proposal.previous_versions?.length ? "New version ready" : "Awaiting Fahad’s approval";
}

function voiceProposal(proposal, expanded = false) {
  const slot = proposal.format === "slot";
  const item = el("article", "", "workspace-item voice-item");
  const review = voiceReviews.get(proposal.id);
  const images = proposal.images || (proposal.media_url && proposal.format === "image"
    ? [{ url: proposal.media_url, alt: proposal.media_alt || proposal.title }] : []);
  const type = { post: "Post", image: images.length > 1 ? "Image post · " + images.length + " images" : "Image post",
    reel: "Reel", slot: "Dated placeholder · No final copy" }[proposal.format];
  const identity = el("div", "", "voice-identity");
  if (images.length) {
    const thumb = el("img", "", "voice-thumb");
    thumb.src = images[0].url;
    thumb.alt = "";
    thumb.loading = "lazy";
    identity.append(thumb);
  }
  const title = el("div");
  const heading = el(focusedRole ? "h3" : "h4", proposal.title);
  heading.id = "voice-review-" + proposal.id;
  heading.tabIndex = -1;
  const approved = proposal.approval_ready && review?.decision === "approved";
  title.append(el("p", [type, proposal.revision && "Revision " + proposal.revision, proposal.date && shortDate(proposal.date)].filter(Boolean).join(" · "), "detail"), heading,
    el("p", voiceReviewState(proposal, review), "tag voice-state " + (approved ? "submitted" : "check")));
  identity.append(title);
  item.append(identity);
  const reviewLabel = slot ? "View planning notes"
    : images.length ? (images.length > 1 ? "Review images and caption" : "Review image and caption")
      : proposal.format === "reel" ? "Read the reel and proposed caption" : "Review draft";
  if (!focusedRole && expanded !== true) {
    const open = el("a", reviewLabel, "button voice-open");
    open.href = itemViewHash("voice-proposals", proposal.id);
    open.dataset.navAnchor = "voice-post-" + proposal.id;
    open.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      goTo("voice-proposals", {}, proposal.id, open);
    });
    item.append(open);
    return item;
  }
  if (proposal.caveat) item.append(el("p", proposal.caveat, "voice-caveat"));
  const details = el("details", "", "voice-details");
  rememberDisclosure(details, "voice:" + proposal.id, true);
  details.append(el("summary", reviewLabel));
  if (images.length) {
    details.append(voiceImages(proposal));
  } else if (proposal.media_url && proposal.format === "reel") {
    if (proposal.media_url.startsWith("/voice-media/")) {
      const video = el("video");
      if (proposal.poster_url) video.poster = proposal.poster_url;
      video.src = proposal.media_url;
      video.controls = true;
      video.playsInline = true;
      video.preload = "metadata";
      video.setAttribute("aria-label", proposal.title);
      const fallback = action("Open video file", proposal.media_url, proposal.title);
      fallback.hidden = true;
      video.addEventListener("error", () => { fallback.hidden = false; });
      item.append(video, fallback);
      if (proposal.media_alt) {
        const description = el("p", proposal.media_alt, "detail voice-visual-description");
        description.id = "reel-description-" + proposal.id;
        video.setAttribute("aria-describedby", description.id);
        item.append(description);
      }
    } else item.append(action("Open reel preview", proposal.media_url, proposal.title));
  }
  if (proposal.caption) details.append(slot
    ? el("p", proposal.caption, "draft-text")
    : workspaceCopy("Proposed caption", proposal.caption, "Copy caption"));
  else if (!slot) details.append(el("p", "This draft needs a caption before it can be approved.", "detail"));
  item.append(details);
  const comparison = voiceComparison(proposal);
  if (comparison) item.append(comparison);
  item.append(voiceReviewControls(proposal, review));
  return item;
}

function voiceReviewControls(proposal, review) {
  const controls = el("div", "", "voice-review-controls");
  const approve = el("button", review?.decision === "approved" ? "Approved" : "Approve", "button primary");
  approve.type = "button";
  approve.disabled = !proposal.approval_ready || historyEvents === null || review?.decision === "approved";
  const skip = el("button", "Skip", "button");
  skip.type = "button";
  skip.disabled = historyEvents === null;
  const posted = voicePosted.get(proposal.id);
  const postButton = el("button", posted ? "Posted on " + shortDate(posted.day) : "Mark posted", "button");
  postButton.type = "button";
  postButton.disabled = historyEvents === null || Boolean(posted) || review?.decision !== "approved";
  postButton.setAttribute("aria-label", "Save publication date for " + proposal.title);
  const postForm = el("form", "", "voice-posted-form");
  postForm.hidden = true;
  const dateLabel = el("label", "Date you posted on LinkedIn");
  const postedDate = el("input");
  postedDate.type = "date";
  postedDate.required = true;
  postedDate.value = posted?.day || uaeDay(new Date());
  postedDate.max = uaeDay(new Date());
  dateLabel.append(postedDate);
  const confirmPosted = el("button", "Save posted date", "button");
  confirmPosted.type = "submit";
  const postedError = el("p", "", "detail");
  postedError.setAttribute("role", "status");
  postForm.append(dateLabel, el("p", "This records what you published yourself. Nothing is published here.", "detail"), confirmPosted, postedError);
  postButton.addEventListener("click", () => { postForm.hidden = !postForm.hidden; if (!postForm.hidden) postedDate.focus(); });
  postForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!postedDate.validity.valid || !postedDate.value) return;
    confirmPosted.disabled = true;
    if (await saveEvent({ step: "voice_posted", draft_id: proposal.id, day: postedDate.value })) render();
    else { confirmPosted.disabled = false; postedError.textContent = "Could not save the date. Try again."; }
  });
  const key = "voice-change:" + proposal.id;
  const summary = el("button", "Request changes", "button");
  summary.type = "button";
  const form = el("form", "", "voice-feedback-form");
  form.id = "voice-form-" + proposal.id;
  summary.setAttribute("aria-controls", form.id);
  const showForm = (open) => {
    form.hidden = !open;
    summary.setAttribute("aria-expanded", String(open));
    disclosureState.set(key, open);
  };
  showForm(disclosureState.get(key) === true);
  summary.addEventListener("click", () => showForm(form.hidden));
  const held = voiceForms.get(proposal.id) || { change: [], how: [], note: "" };
  const rememberForm = () => voiceForms.set(proposal.id, held);
  const hasContent = () => held.change.length || held.how.length || held.note.trim() || held.voiceNote;
  const clearMissingContent = () => {
    if (hasContent() && held.error === "missing") {
      held.error = undefined;
      error.hidden = true;
      note.removeAttribute("aria-invalid");
    }
  };
  const chips = (legend, key, options) => {
    const group = el("fieldset", "", "voice-picks");
    group.append(el("legend", legend));
    for (const value of options) {
      const label = el("label", "", "voice-chip");
      const input = el("input");
      input.type = "checkbox";
      input.checked = held[key].includes(value);
      input.addEventListener("change", () => {
        held[key] = options.filter((option) => option === value ? input.checked : held[key].includes(option));
        clearMissingContent();
        rememberForm();
      });
      label.append(input, el("span", value));
      group.append(label);
    }
    return group;
  };
  const changes = chips("What to change", "change", ["Words", "Picture", "Reel", "Hook", "Length"]);
  const directions = chips("How", "how", ["Warmer", "More direct", "Shorter", "Fewer numbers", "Less text on the picture", "More visual", "Different opening"]);
  const label = el("label", "Anything else? (optional)", "voice-note-label");
  const note = el("textarea");
  note.maxLength = 600;
  note.rows = 3;
  note.placeholder = "For example: use fewer numbers on slide two.";
  note.value = held.note;
  note.addEventListener("input", () => { held.note = note.value; clearMissingContent(); rememberForm(); });
  label.append(note);
  const chatUrl = payload?.workspace?.voice_chat_url;
  if (chatUrl) {
    const chat = el("div", "", "voice-chat");
    const links = el("div", "", "quick-status");
    const copy = el("button", "Copy post reference", "button");
    copy.type = "button";
    const open = action("Open Chief of Staff chat", chatUrl, "Discuss this draft");
    const reference = el("input");
    reference.readOnly = true;
    reference.hidden = true;
    reference.setAttribute("aria-label", "Post reference");
    const postUrl = new URL(location.pathname + itemViewHash("voice-proposals", proposal.id), location.origin);
    reference.value = "Feedback on “" + proposal.title + "”: " + postUrl.href;
    const status = el("p", "", "detail");
    status.setAttribute("aria-live", "polite");
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(reference.value);
        status.textContent = "Post reference copied.";
      } catch {
        reference.hidden = false;
        reference.focus();
        reference.select();
        status.textContent = "Copy the selected reference.";
      }
    });
    links.append(copy, open);
    chat.append(el("strong", "Prefer to talk it through?"),
      el("p", "Paste the post reference into chat, then click the waveform icon to start a voice call.", "detail"),
      links, reference, status);
    form.append(chat);
  }
  const voiceDrop = el("label", "Attach an audio note", "voice-note-drop");
  const audioInput = el("input");
  audioInput.type = "file";
  audioInput.accept = "audio/*";
  const audioStatus = el("span", held.voiceNote ? "Voice note attached" : "Choose an audio note", "detail");
  audioInput.addEventListener("change", async () => {
    const file = audioInput.files?.[0];
    if (!file) return;
    if (file.size > 900000) {
      audioStatus.textContent = "Voice note is too large.";
      return;
    }
    const buffer = await file.arrayBuffer();
    let binary = "";
    for (const byte of new Uint8Array(buffer)) binary += String.fromCharCode(byte);
    held.voiceNote = { mime: file.type || "audio/webm", data: btoa(binary), name: file.name };
    audioStatus.textContent = "Voice note attached";
    clearMissingContent();
    rememberForm();
  });
  voiceDrop.append(audioInput, audioStatus);
  const relayEnabled = payload?.workspace?.voice_relay_enabled;
  const hint = el("p", relayEnabled
    ? "Saving queues your feedback for a private handoff. It doesn’t confirm delivery."
    : "Saving keeps your feedback in Workspace. Nothing is forwarded from here.", "detail");
  hint.id = "voice-handoff-" + proposal.id;
  note.setAttribute("aria-describedby", hint.id);
  const confirmation = el("div", "", "voice-review-result");
  confirmation.setAttribute("aria-live", "polite");
  const showRequest = (saved) => {
    confirmation.replaceChildren();
    if (saved?.decision !== "changes_requested") return;
    const forwarded = voiceForwarded.has(saved.request_id);
    const status = forwarded ? "Forwarded to Job Hunter for relay"
      : saved.request_id && relayEnabled ? "Saved · Awaiting private handoff" : "Saved · Not forwarded";
    const quote = [
      saved.change?.length ? "Change: " + saved.change.join(", ") : "",
      saved.how?.length ? "How: " + saved.how.join(", ") : "",
      saved.note ? "Note: " + saved.note : "",
    ].filter(Boolean).join("\n");
    confirmation.append(el("p", status, "detail"));
    if (!forwarded && !relayEnabled && chatUrl) {
      confirmation.append(el("p", "To share your feedback now, use Chief of Staff chat.", "detail"));
    }
    confirmation.append(el("blockquote", quote, "voice-review-note voice-caveat draft-text"));
    if (saved.voice_note?.data) {
      const audio = el("audio");
      audio.controls = true;
      audio.src = "data:" + saved.voice_note.mime + ";base64," + saved.voice_note.data;
      audio.setAttribute("aria-label", "Voice note for " + proposal.title);
      confirmation.append(audio);
    }
  };
  showRequest(review);
  const error = el("p", "", "inline-warning");
  error.id = "voice-error-" + proposal.id;
  error.setAttribute("role", "alert");
  note.setAttribute("aria-describedby", hint.id + " " + error.id);
  error.hidden = !held.error;
  if (held.error === "missing") note.setAttribute("aria-invalid", "true");
  error.textContent = held.error === "missing" ? "Pick a change or add a note." : "Could not save. Try again.";
  const saveRequest = el("button", "Save change request", "button primary");
  saveRequest.type = "submit";
  saveRequest.disabled = historyEvents === null;
  const save = async (values) => {
    if (saving) return;
    approve.disabled = skip.disabled = saveRequest.disabled = true;
    if (!await saveEvent({ step: "voice_review", draft_id: proposal.id, ...values })) {
      approve.disabled = !proposal.approval_ready || voiceReviews.get(proposal.id)?.decision === "approved";
      skip.disabled = saveRequest.disabled = false;
      error.textContent = "Could not save. Try again.";
      error.hidden = false;
      held.error = "save";
      rememberForm();
      return;
    }
    voiceForms.delete(proposal.id);
    note.value = "";
    showForm(false);
    const item = controls.closest(".voice-item");
    if (view === "voice") { render(); return; }
    if (!item?.isConnected || view !== "voice-proposals") return;
    if (values.decision === "skipped") {
      disclosureState.set("voice-skipped", true);
      byId("back-view").click();
      return;
    }
    const status = item.querySelector(".voice-state");
    status.textContent = voiceReviewState(proposal, voiceReviews.get(proposal.id));
    status.classList.toggle("submitted", values.decision === "approved");
    status.classList.toggle("check", values.decision !== "approved");
    showRequest(voiceReviews.get(proposal.id));
    approve.disabled = !proposal.approval_ready || values.decision === "approved";
    approve.textContent = values.decision === "approved" ? "Approved" : "Approve";
    postButton.disabled = historyEvents === null || values.decision !== "approved" || Boolean(voicePosted.get(proposal.id));
    skip.disabled = saveRequest.disabled = false;
    held.change = [];
    held.how = [];
    held.note = "";
    held.error = undefined;
    error.hidden = true;
    note.removeAttribute("aria-invalid");
    form.querySelectorAll('input[type="checkbox"]').forEach((input) => { input.checked = false; });
    summary.focus({ preventScroll: true });
  };
  approve.addEventListener("click", () => save({ decision: "approved" }));
  skip.addEventListener("click", () => save({ decision: "skipped" }));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (hasContent()) {
      save({ decision: "changes_requested", change: held.change, how: held.how, note: note.value.trim(), voice_note: held.voiceNote });
    }
    else if (held.error !== "save") {
      held.error = "missing";
      rememberForm();
      error.textContent = "Pick a change or add a note.";
      error.hidden = false;
      note.setAttribute("aria-invalid", "true");
      note.focus();
    }
  });
  form.append(changes, directions, label, voiceDrop, hint, error, saveRequest);
  if (proposal.approval_ready) controls.append(approve);
  const voiceNote = el("button", "Leave a voice note", "button");
  voiceNote.type = "button";
  voiceNote.addEventListener("click", () => {
    showForm(true);
    (form.querySelector(".voice-chat button") || audioInput).focus();
  });
  controls.append(summary, voiceNote, skip, postButton, postForm, form, confirmation);
  return controls;
}

function workspaceBlock(title, rows, empty, renderItem) {
  const block = el("section", "", "workspace-block");
  block.append(el("h3", title));
  if (rows?.length) block.append(...rows.map(renderItem));
  else block.append(el("p", rows ? empty : "Workspace content is unavailable. Try Refresh data.", "detail"));
  return block;
}

function workspaceCopy(label, value, copyLabel) {
  const block = el("div", "", "draft-field");
  const bar = el("div", "", "draft-head");
  const copy = el("button", copyLabel, "button");
  const text = el("p", value, "draft-text");
  copy.type = "button";
  const reviewOnly = /\[[^\]]*\]|(?:^|\n)[ \t]*(?:internal(?: note)?|reporting.line(?: status)?|note to (?:self|reviewer)|(?:do not|don't) (?:send|copy)|confirm before applying)\b/i.test(value);
  copy.addEventListener("click", () => copyField(value, copy, text, copyLabel));
  bar.append(el("span", label + (reviewOnly ? " · review before copying" : ""), "draft-field-title"));
  if (!reviewOnly) bar.append(copy);
  block.append(bar, text);
  return block;
}

function needsYouCount() {
  if (!payload?.roles) return 0;
  const needs = ownerNeeds();
  const dueResponses = (payload.application_responses?.roles || []).filter((item) => item.stage !== "Closed"
    && ["assessment_invited", "interview_invited", "action_needed"].includes(item.status)
    && Number.isFinite(Date.parse(item.deadline_at || item.deadline))
    && Date.parse(item.deadline_at || item.deadline) <= Date.now());
  return dueResponses.length + needs.people.length;
}

function updateNeedsCount() {
  const badge = byId("needs-count");
  if (!badge) return;
  const count = needsYouCount();
  badge.hidden = !count;
  badge.textContent = count === 1 ? "1 action due now" : count + " actions due now";
  badge.title = "Due messages, follow-ups, email switches and dated application deadlines. Unsent backlog and undated review drafts are excluded.";
  badge.setAttribute("aria-label", badge.textContent);
}

function render() {
  updateNeedsCount();
  byId("workspace-location").textContent = pageInfo[view]?.[0] || "Workspace";
  document.body.classList.toggle("contact-open", Boolean(focusedPerson));
  byId("result-count").classList.remove("email-contact-count");
  renderSignal.abort();
  renderSignal = new AbortController();
  const people = view === "people";
  const linkedin = view === "linkedin";
  const external = view === "external";
  const applied = view === "applied";
  const audit = view === "audit";
  const section = viewSection(view);
  const careers = section === "careers";
  const simple = view === "sprint" || view === "responses" || (!careers && !people);
  document.body.dataset.view = view;
  byId("view-menu").hidden = people || section === "home" || section === "design";
  byId("view-menu-title").textContent = { careers: "Career views", community: "Event views", voice: "Voice views" }[section] || "Views";
  const compactViews = byId("compact-views");
  if (!byId("view-menu").hidden && compactViews.dataset.section !== section) {
    compactViews.dataset.section = section;
    const views = careers ? careerViews : section === "community" ? Object.keys(communityViews) : voiceViews;
    const options = views.map((key) => [key, backLabels[key] || pageInfo[key][0]]);
    compactViews.replaceChildren(...options.map(([key, label]) => {
      const link = el("a", label, "view");
      link.href = "#" + key;
      link.dataset.view = key;
      bindViewLink(link);
      return link;
    }));
  }
  const selection = viewState[view];
  document.querySelectorAll("[data-view]").forEach((link) => {
    const current = link.dataset.section
      ? link.dataset.section === (section === "design" ? "home" : section) : link.dataset.view === view;
    if (current) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  const from = backDestination();
  const back = byId("back-view");
  back.hidden = !from;
  back.textContent = from ? "← Back to " + (backLabels[from] || pageInfo[from][0]) : "";
  byId("view-title").textContent = pageInfo[view][0];
  byId("view-description").textContent = pageInfo[view][1];
  byId("filters").hidden = simple || Boolean(focusedRole || focusedPerson);
  byId("clear-filters").hidden = Object.entries(defaultViewState[view]).every(([key, value]) => value === selection[key]);
  byId("notice").hidden = true;
  if (simple) {
    if (view === "home") renderHome();
    else if (view === "design-log") renderDesignLog();
    else if (view === "responses") renderResponses();
    else if (view !== "sprint") renderWorkspaceSection();
    else if (payload) renderSprint();
    return;
  }
  byId("query").placeholder = audit ? "Search company, role, step, or quote" : people ? "Search name, company, or role" : "Search role, company, or location";
  if (byId("query").value !== selection.query) byId("query").value = selection.query;
  byId("category-label").textContent = people || linkedin ? "Show" : "Route";
  byId("category").closest("label").hidden = external || audit;
  const peopleGroups = emailOutreachSnapshot?.contacts?.length
    ? { ...contactGroups, "Application contact": "Application contacts",
      "Job outreach": "Job outreach", "Planned outreach": "Planned email outreach" }
    : contactGroups;
  optionList(byId("category"), Object.entries(people ? peopleGroups : linkedin ? prepGroups : queues), selection.category);
  byId("status-filter").hidden = people || linkedin || audit || applied;
  byId("fit-filter").hidden = people || linkedin || audit || applied;
  if (!payload) return;
  if (audit) return renderAudit(selection);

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
      if (focusedPerson) return contact.url === focusedPerson;
      const group = selection.category;
      if (group === "inactive" ? !contact.inactive
        : contact.inactive && !(group === "active" && outreachDueNow(contactJourney(contact)))) return false;
      if (!["active", "inactive"].includes(group) && group !== contact.type) return false;
      return matches([contact.name, contact.company, contact.title, contact.type, ...contact.roles.map((role) => role.title)], selection.query);
    });
  } else {
    const candidates = external ? payload.roles.filter((r) => r.route === "external")
      : applied ? payload.roles.filter(isSubmitted).sort(submittedOrder)
      : payload.roles;
    const statuses = new Set(candidates.map(recordedStatus).filter(Boolean));
    const options = [["all", "Any status"], ["", "Not logged"], ...[...statuses].sort().map((s) => [s, statusName(s)])];
    if (external) options.splice(1, 0, ["open", "Not submitted"]);
    if (!options.some(([value]) => value === selection.status)) selection.status = "all";
    optionList(byId("status"), options, selection.status);
    byId("fit").value = selection.fit;
    rows = candidates.filter((r) =>
      (!focusedRole || r.id === focusedRole) &&
      (selection.category === "all" || r.route === selection.category ||
        (selection.category === "no_linkedin" && r.route === "check" && !r.linkedin_url && !isSubmitted(r) && !r.ineligible_reason)) &&
      (selection.status === "all" || recordedStatus(r) === selection.status || (selection.status === "open" && !isSubmitted(r) && !r.ineligible_reason)) &&
      (selection.fit === "all" || r.fit === selection.fit) &&
      matches([r.title, r.company, r.location, r.source], selection.query)
    );
  }
  const noun = people ? "contact" : "role";
  byId("result-count").textContent = rows.length + " " + noun + (rows.length === 1 ? "" : "s");
  if (people) {
    const leads = focusedPerson ? null : emailRecruiterLeads();
    const contacts = focusedPerson ? null : emailContactsPanel();
    const sections = [leads, contacts].filter((section) => section?.hasChildNodes());
    if (sections.length) {
      const emailCount = Number(contacts?.dataset.count || 0) + (leads?.querySelectorAll(".email-lead").length || 0);
      byId("result-count").classList.add("email-contact-count");
      byId("result-count").textContent = (rows.length ? rows.length + " LinkedIn · " : "") + emailCount +
        (emailCount === 1 ? " email contact" : " email contacts");
    }
    if (rows.length || !focusedPerson) return renderPeople(rows, sections);
  }
  if (!rows.length) {
    const message = !people && selection.category === "linkedin" && !payload.roles.some((r) => r.route === "linkedin")
      ? "No confirmed LinkedIn Easy Apply roles have been logged yet."
      : "Nothing matches. Try another search or filter.";
    byId("records").replaceChildren(el("p", message, "empty"));
    return;
  }
  if (applied) return renderApplied(rows);
  const table = el("table", "", "table");
  table.setAttribute("role", "table");
  table.setAttribute("aria-labelledby", "view-title");
  const headings = ["Role & company", "Application route", "Status", "Posted", "Fit", "Listing"];
  const header = table.createTHead().insertRow();
  for (const title of headings) {
    const th = el("th", title);
    th.scope = "col";
    header.append(th);
  }
  const body = table.createTBody();
  body.append(...rows.flatMap(roleRows));
  byId("records").replaceChildren(table);
}

async function refresh(manual = false) {
  if (refreshing) return;
  refreshing = true;
  byId("compact-refresh").disabled = true;
  if (isCommunityView() || view === "voice-proposals") refreshCommunity();
  if (view === "responses") refreshResponses();
  if (view === "people") {
    refreshEmailOutreach();
    refreshScreenshotUploads();
  }
  try {
    const version = progressVersion;
    const read = async (path) => {
      const response = await fetch(path, { cache: "no-store" });
      if (!response.ok) throw new Error("Tracker fetch failed");
      return response.json();
    };
    const [tracker, progress] = await Promise.allSettled([read("/api/tracker"), read("/api/progress")]);
    if (tracker.status !== "fulfilled") throw tracker.reason;
    const recovered = workspaceLoadError;
    workspaceLoadError = false;
    const next = tracker.value;
    const changed = !payload || payload.source_synced_at !== next.source_synced_at || Boolean(payload.stale) !== Boolean(next.stale);
    const progressChanged = progress.status === "fulfilled" && !saving && version === progressVersion &&
      (historyEvents === null || progress.value.length !== historyEvents.length);
    if (progressChanged) indexProgress(progress.value);
    payload = next;
    const time = dubaiTime.format(new Date(payload.source_synced_at));
    const freshness = payload.stale ? "Source update unavailable · showing the last good snapshot"
      : (manual && !changed ? "Up to date on this server · " : "Source snapshot · ") + time + " UAE";
    if (byId("compact-freshness").textContent !== freshness) byId("compact-freshness").textContent = freshness;
    if (changed || progressChanged || manual || recovered) {
      render();
      if (changed && view === "people" && focusedPerson && !document.activeElement?.closest("#records") &&
        new URLSearchParams(location.hash.split("?")[1]).get("focus") === "email") focusContactEmail();
    }
    flushProgressOutbox();
  } catch {
    workspaceLoadError = true;
    byId("compact-freshness").textContent = payload
      ? "Couldn’t refresh · showing the last good snapshot"
      : "Couldn’t load workspace data. Try Refresh data.";
    if (view === "home") renderHome();
  } finally {
    byId("compact-refresh").disabled = false;
    refreshing = false;
  }
}

function closeWorkspaceMenus() {
  for (const menu of document.querySelectorAll(".compact-bar details[open]")) menu.open = false;
}

function bindViewLink(link) {
  link.dataset.navAnchor = (link.dataset.section ? "section-" : "tab-") + link.dataset.view;
  link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    goTo(link.dataset.view, {}, "", link);
  });
}
document.querySelectorAll("[data-view]").forEach((link) => bindViewLink(link));
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
window.addEventListener("popstate", restoreView);
byId("records").addEventListener("toggle", (event) => {
  const details = event.target;
  if (!(details instanceof HTMLDetailsElement) || !details.open ||
      details.querySelector(":scope > .inline-back")) return;
  const summary = details.querySelector(":scope > summary");
  if (!summary) return;
  const parent = details.parentElement.closest("details")?.querySelector(":scope > summary");
  const itemLabel = (focusedRole || focusedPerson) && itemBackLabels[view];
  const label = parent?.textContent.trim() || itemLabel || backLabels[view] || pageInfo[view][0];
  const back = el("button", "← Back to " + label, "back-link inline-back");
  back.type = "button";
  back.addEventListener("click", () => {
    details.open = false;
    summary.focus();
  });
  details.append(back);
}, true);
byId("back-view").addEventListener("click", () => {
  const parent = backDestination();
  if (!parent) return;
  if (parent === backTo) history.back();
  else goTo(parent, {}, "", null, "", true);
});
byId("clear-filters").addEventListener("click", () => {
  Object.assign(viewState[view], defaultViewState[view]);
  rememberView();
  render();
  byId("query").focus();
});
document.querySelector(".skip").addEventListener("click", (event) => {
  event.preventDefault();
  viewHeading().focus({ preventScroll: true });
  byId("workspace").scrollIntoView({ block: "start" });
});
for (const id of ["query", "category", "status", "fit"]) {
  const input = byId(id);
  input.addEventListener(id === "query" ? "input" : "change", () => {
    viewState[view][id] = input.value;
    if (view === "people") emailContactLimit = 12;
    rememberView();
    render();
  });
}
byId("compact-refresh").addEventListener("click", () => refresh(true));
window.setInterval(() => {
  if (!document.hidden) refresh();
}, 60000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) refresh();
});
render();
refresh();
