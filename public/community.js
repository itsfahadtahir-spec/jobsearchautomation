"use strict";

let communitySnapshot = null;
let communityLoading = false;
let communityError = "";
let communitySaving = false;
let checkedCommunity = false;
const communityViews = {
  community: "Season pass", "community-lineup": "Lineup", "community-logistics": "Venues & partners",
  "community-research": "Research",
};
const venueGroups = {
  evening_nights_1_and_3: ["Nights 1 & 3 · Evening", [1, 3]],
  ramadan_suhoor_night_2: ["Night 2 · Suhoor", [2]],
};
const nightStatuses = { planning: "Planning", venue_booked: "Venue booked", luma_live: "Luma live", done: "Done" };
const fullDate = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" });

function isCommunityView() {
  return Object.hasOwn(communityViews, view);
}

async function refreshCommunity() {
  if (communityLoading || communitySaving) return;
  const previousSnapshot = communitySnapshot;
  const previousError = communityError;
  const firstLoad = !checkedCommunity;
  communityLoading = true;
  try {
    const response = await fetch("/api/community-planning", { cache: "no-store" });
    if (response.status === 404) {
      communitySnapshot = null;
      communityError = "Finance Nights planning is not enabled here.";
    } else {
      if (!response.ok) throw new Error();
      const next = await response.json();
      if (JSON.stringify(next) !== JSON.stringify(previousSnapshot)) communitySnapshot = next;
      communityError = "";
    }
  } catch {
    communityError = "Couldn’t refresh planning. Try Refresh data.";
  } finally {
    checkedCommunity = true;
    communityLoading = false;
    if ((isCommunityView() || view === "voice") &&
        (firstLoad || communitySnapshot !== previousSnapshot || communityError !== previousError)) render();
  }
}

async function saveCommunity(change, control) {
  if (communitySaving) {
    render();
    return;
  }
  communitySaving = true;
  const key = control.dataset.communityControl;
  control.disabled = true;
  showWriteError("");
  try {
    const response = await fetch("/api/community-planning", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(change),
    });
    if (!response.ok) throw new Error();
    communitySnapshot = await response.json();
    byId("feedback").textContent = "Planning choice saved.";
  } catch {
    showWriteError("Couldn’t save that planning choice. Try again.");
  } finally {
    communitySaving = false;
    if (isCommunityView() || view === "voice") {
      render();
      if (key) {
        const next = document.querySelector(`[data-community-control="${CSS.escape(key)}"]`);
        (next?.hidden ? next.parentElement.querySelector("button:not([hidden])") : next)?.focus({ preventScroll: true });
      }
    }
  }
}

function privateLink(label, url, title) {
  try {
    const target = new URL(url);
    if (target.protocol === "https:" && !target.username && !target.password &&
        !(/(^|\.)claude\.ai$/.test(target.hostname))) return action(label, target.href, title);
  } catch {}
  return document.createDocumentFragment();
}

function communitySelect(title, options, value, key, onChange) {
  const label = el("label", title, "community-field");
  const select = el("select");
  select.dataset.communityControl = key;
  optionList(select, options, value);
  select.addEventListener("change", () => onChange(select.value, select));
  label.append(select);
  return label;
}

function communityFilter(title, options, field) {
  return communitySelect(title, options, viewState[view][field], field, (value) => {
    viewState[view][field] = value;
    rememberView();
    render();
    document.querySelector(`[data-community-control="${field}"]`)?.focus({ preventScroll: true });
  });
}

function communityCard(title, subtitle, level = "h4") {
  const card = el("article", "", "community-card");
  if (subtitle) card.append(el("p", subtitle, "detail"));
  card.append(el(level, title));
  return card;
}

function financeNights() {
  const { plan, choices } = communitySnapshot;
  const wrapper = el("div", "", "finance-nights");
  const tabs = el("nav", "", "community-tabs");
  tabs.setAttribute("aria-label", "Finance Nights views");
  for (const [target, name] of Object.entries(communityViews)) {
    const link = el("a", name, "view");
    link.href = "#" + target;
    link.dataset.navAnchor = target;
    if (view === target) link.setAttribute("aria-current", "page");
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      goTo(target, {}, "", link);
    });
    tabs.append(link);
  }
  const contents = {
    community: seasonPass, "community-lineup": lineupBoard, "community-logistics": logistics, "community-research": cityResearch,
  };
  wrapper.append(el("p", "Finance Nights · " + plan.series + " · Private planning", "community-kicker"), tabs);
  if (communityError) wrapper.append(el("p", communityError, "notice"));
  wrapper.append(contents[view](plan, choices));
  return wrapper;
}

function seasonPass(plan, choices) {
  const section = el("section", "", "community-section");
  section.append(el("h3", "Season pass"),
    el("p", "Three proposed dates. Only your saved choices appear as assigned.", "detail"));
  const list = el("div", "", "night-list");
  const venues = Object.values(plan.venues).flat();
  for (const night of plan.recommended_lineup) {
    const { night: number, date, recommended_idea_id: recommended, runner_up_idea_id: alternate } = night;
    const pick = plan.ideas.find((idea) => idea.id === choices.lineup[number]);
    const suggestion = plan.ideas.find((idea) => idea.id === recommended);
    const other = plan.ideas.find((idea) => idea.id === alternate);
    const venue = venues.find((item) => item.id === choices.venues[number]);
    const timing = { 1: "Before Ramadan", 2: "Suhoor after taraweeh", 3: "After Eid" };
    const card = communityCard(pick?.title || "No idea assigned", "Night " + number + " · " + timing[number]);
    const start = el("time", fullDate.format(new Date(date)));
    start.dateTime = date;
    const dateLine = el("p", "", "night-date");
    dateLine.append(start, document.createTextNode(" · " + night.time));
    card.append(dateLine);
    if (pick) card.append(el("p", "~" + pick.room_size + " seats", "status"));
    card.append(el("p", "Suggested: " + suggestion.title, "detail"));
    if (other) card.append(el("p", "Alternative: " + other.title, "detail"));
    card.append(communitySelect("Status", Object.entries(nightStatuses), choices.readiness[number] || "planning",
      "status-" + number, (value, control) => saveCommunity({ step: "readiness", night: number, value }, control)));
    card.append(el("p", venue ? "Venue pick: " + venue.name + " · " + venue.rough_cost_aed : "Venue not picked", "detail"));
    const suggestedVenues = night.recommended_venues.map((id) => venues.find((item) => item.id === id)?.name).filter(Boolean);
    const partners = el("details", "", "community-detail");
    rememberDisclosure(partners, "night-logistics:" + number);
    partners.append(el("summary", "Venue & partner shortlist"),
      el("p", "Suggested venues: " + suggestedVenues.join(" · "), "detail"),
      el("p", "Sponsor and co-host options are in Venues & partners.", "detail"));
    card.append(partners);
    const luma = el("details", "", "community-detail");
    rememberDisclosure(luma, "luma:" + number);
    luma.append(el("summary", "Luma page"), el("p", "Registration recommendation: require approval.", "detail"));
    const copy = night.luma_copy;
    if (copy?.title && copy?.description) {
      const questions = Array.isArray(copy.questions) && copy.questions.length
        ? "\n\nRegistration questions:\n" + copy.questions.join("\n") : "";
      luma.append(workspaceCopy("Reviewed Luma copy", copy.title + "\n\n" + copy.description + questions, "Copy Luma page"));
    } else luma.append(el("p", "No reviewed guest-facing copy has been supplied.", "detail"));
    card.append(luma);
    const handoff = el("details", "", "community-detail");
    rememberDisclosure(handoff, "night-handoff:" + number);
    handoff.append(el("summary", "LinkedIn handoff"));
    if (pick) {
      handoff.append(el("p", "Mark slots when ready for LinkedIn Voice to review. Nothing publishes.", "detail"));
      night.linkedin_post_triggers.forEach((trigger, slot) => {
        const label = el("label", trigger, "handoff-check");
        const input = el("input");
        input.type = "checkbox";
        input.checked = Boolean(choices.handoffs[`${number}:${pick.id}:${slot}`]);
        input.dataset.communityControl = "handoff-" + number + "-" + slot;
        input.addEventListener("change", () => saveCommunity({ step: "handoff", night: number, slot, value: input.checked }, input));
        label.prepend(input);
        handoff.append(label);
      });
    } else handoff.append(el("p", "Assign an idea to this night to prepare its post handoff.", "detail"));
    const voiceLink = el("a", "Open LinkedIn Voice", "action");
    voiceLink.href = "#voice";
    voiceLink.dataset.navAnchor = "night-voice-" + number;
    voiceLink.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      goTo("voice", {}, "", voiceLink);
    });
    handoff.append(voiceLink);
    card.append(handoff);
    list.append(card);
  }
  const calendar = el("section", "", "community-calendar");
  const dates = el("ol");
  for (const item of plan.calendar_anchors_2027) {
    const at = el("time", dayLabel.format(new Date(item.date)));
    at.dateTime = item.date;
    const line = el("li");
    line.append(at, el("span", item.label));
    dates.append(line);
  }
  calendar.append(el("h3", "January–April 2027"), dates);
  section.append(list, calendar);
  return section;
}

function voiceHandoff() {
  if (!communitySnapshot) return null;
  const { plan, choices } = communitySnapshot;
  const chosen = plan.recommended_lineup.filter((night) => choices.lineup[night.night]);
  return workspaceBlock("Community content handoff", chosen, "No event ideas assigned yet.", (night) => {
    const idea = plan.ideas.find((entry) => entry.id === choices.lineup[night.night]);
    const item = el("article", "", "workspace-item");
    item.append(el("h4", "Night " + night.night + " · " + idea.title), el("p", fullDate.format(new Date(night.date)), "detail"));
    const slots = el("ul");
    night.linkedin_post_triggers.forEach((trigger, slot) =>
      slots.append(el("li", (choices.handoffs[`${night.night}:${idea.id}:${slot}`] ? "Ready for review: " : "Planning: ") + trigger)));
    item.append(slots);
    return item;
  });
}

function lineupBoard(plan, choices) {
  const board = el("section", "", "community-section");
  board.append(el("h3", "Choose the lineup"),
    el("p", "Recommendations are suggestions, not saved decisions. Keep an idea to assign it to a night.", "detail"),
    effortChart(plan.ideas, choices.votes));
  const list = el("div", "", "community-cards");
  const sources = [...plan.other_city_benchmarks, ...plan.dubai_mapped_events];
  for (const idea of plan.ideas) {
    const vote = choices.votes[idea.id] || "";
    const card = communityCard("#" + idea.id + " " + idea.title, "~" + idea.room_size + " seats · " + idea.effort + " effort");
    const title = card.querySelector("h4");
    title.id = "event-idea-" + idea.id;
    title.tabIndex = -1;
    card.append(el("p", idea.summary));
    const rationale = el("details", "", "community-detail");
    rememberDisclosure(rationale, "idea-rationale:" + idea.id);
    rationale.append(el("summary", "Community Host suggests: " + idea.verdict), el("p", idea.rationale));
    if (idea.recommended_slot) rationale.append(el("p", idea.recommended_slot, "detail"));
    for (const reference of idea.inspired_by) {
      const source = sources.find((item) => item.title.toLowerCase() === reference.toLowerCase());
      rationale.append(source ? privateLink(reference, source.url, idea.title) : el("p", reference, "detail"));
    }
    card.append(rationale);
    const votes = el("div", "", "idea-votes");
    votes.setAttribute("role", "group");
    votes.setAttribute("aria-label", "Your vote for " + idea.title);
    for (const option of ["keep", "maybe", "skip"]) {
      const voteButton = el("button", option[0].toUpperCase() + option.slice(1), "button");
      voteButton.type = "button";
      voteButton.dataset.communityControl = "vote-" + idea.id + "-" + option;
      voteButton.setAttribute("aria-pressed", String(vote === option));
      voteButton.addEventListener("click", () => {
        if (vote === "keep" && option !== "keep" && Object.values(choices.lineup).includes(idea.id) &&
            !window.confirm("Change this vote and remove the idea from its night?")) return;
        if (vote === option && option === "keep" && Object.values(choices.lineup).includes(idea.id) &&
            !window.confirm("Clear this vote and remove the idea from its night?")) return;
        saveCommunity({ step: "vote", idea: idea.id, value: vote === option ? "" : option }, voteButton);
      });
      votes.append(voteButton);
    }
    card.append(votes);
    if (vote === "keep") {
      const currentNight = Object.keys(choices.lineup).find((number) => choices.lineup[number] === idea.id) || "";
      card.append(communitySelect("Assign to night", [["", "Not assigned"], ...plan.recommended_lineup.map(({ night }) => {
        const otherIdea = plan.ideas.find((item) => item.id === choices.lineup[night] && item.id !== idea.id);
        return [String(night), "Night " + night + (otherIdea ? " · " + otherIdea.title : "")];
      })], currentNight, "assign-" + idea.id, (next, control) => {
        if (next && choices.lineup[next] && choices.lineup[next] !== idea.id &&
            !window.confirm("Replace the idea currently assigned to Night " + next + "?")) {
          control.value = currentNight;
          return;
        }
        saveCommunity({ step: "lineup", night: Number(next || currentNight), value: next ? idea.id : null }, control);
      }));
    }
    list.append(card);
  }
  board.append(list);
  return board;
}

function effortChart(ideas, votes) {
  const container = el("details", "", "community-detail effort-chart");
  rememberDisclosure(container, "effort-chart");
  container.append(el("summary", "Effort vs. room size chart"), el("p", "Open an idea from the chart or the list below.", "detail"));
  const svg = (tag, attrs, value = "") => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, attribute] of Object.entries(attrs)) node.setAttribute(key, attribute);
    if (value) node.textContent = value;
    return node;
  };
  const graph = svg("svg", { viewBox: "0 0 450 205", role: "group", "aria-label": "Target seats by estimated effort" });
  for (const count of [0, 10, 20, 30, 40, 50]) {
    const y = 172 - count * 3;
    graph.append(svg("line", { x1: 45, x2: 440, y1: y, y2: y }),
      svg("text", { x: 38, y, "text-anchor": "end", "dominant-baseline": "middle" }, String(count)));
  }
  const x = { Low: 110, Medium: 240, High: 370 };
  for (const [effort, at] of Object.entries(x)) graph.append(svg("text", { x: at, y: 194, "text-anchor": "middle" }, effort));
  const lastSeatByEffort = {};
  const focusIdea = (id) => byId("event-idea-" + id)?.focus();
  for (const idea of [...ideas].sort((first, second) => first.room_size - second.room_size)) {
    const y = 172 - idea.room_size * 3;
    const previous = lastSeatByEffort[idea.effort];
    const offset = previous && idea.room_size - previous.size < 7 && !previous.offset ? 24 : 0;
    lastSeatByEffort[idea.effort] = { size: idea.room_size, offset };
    const cx = x[idea.effort] + offset;
    const point = svg("a", { href: "#community-lineup", class: "chart-point " + (votes[idea.id] || ""),
      "aria-label": idea.title + ", " + idea.room_size + " seats, " + idea.effort + " effort" });
    point.append(svg("circle", { cx, cy: y, r: 9 }),
      svg("text", { x: cx, y, "text-anchor": "middle", "dominant-baseline": "middle" }, String(idea.id)));
    point.addEventListener("click", (event) => {
      event.preventDefault();
      focusIdea(idea.id);
    });
    graph.append(point);
  }
  const jump = el("form", "", "chart-jump");
  const label = el("label", "Jump to an idea", "community-field");
  const select = el("select");
  optionList(select, [["", "Choose an idea"], ...ideas.map((idea) => [String(idea.id), idea.id + ". " + idea.title])], "");
  select.required = true;
  label.append(select);
  const go = el("button", "Go to idea", "button");
  go.type = "submit";
  jump.append(label, go);
  jump.addEventListener("submit", (event) => {
    event.preventDefault();
    focusIdea(select.value);
  });
  container.append(graph, jump);
  return container;
}

function logistics(plan, choices) {
  const section = el("section", "", "community-section");
  const group = viewState[view].venues;
  const budget = el("div", "", "workspace-block");
  budget.append(el("h3", "Three-night budget"),
    communityFilter("Scenario", [["lean", "Lean"], ["cosponsored", "Co-sponsored"]], "budget"),
    el("p", viewState[view].budget === "lean"
      ? "Estimated AED 7,400–8,700 for the series. Ticket revenue could offset costs."
      : "Target AED 0 out of pocket if funded. Estimate: two sponsors at AED 2,500–3,500 per sponsor, per night.", "detail"),
    el("p", "Planning estimates only. No bookings or funding confirmed.", "detail"));
  section.append(budget, el("h3", "Venues"), communityFilter("Night format",
    Object.entries(venueGroups).map(([key, [label]]) => [key, label]), "venues"));
  const venues = el("div", "", "community-cards venue-cards");
  for (const venue of plan.venues[group]) {
    const card = communityCard(venue.name, venue.area + " · " + venue.capacity);
    card.append(el("p", venue.rough_cost_aed), el("p", venue.best_for, "detail"), privateLink("Venue source", venue.url, venue.name));
    const picks = el("div", "", "venue-picks");
    for (const number of venueGroups[group][1]) {
      const picked = choices.venues[number] === venue.id;
      const button = el("button", (picked ? "Picked · " : "Pick · ") + "Night " + number, "button");
      button.type = "button";
      button.setAttribute("aria-pressed", String(picked));
      button.setAttribute("aria-label", (picked ? "Unpick" : "Pick") + " " + venue.name + " for Night " + number);
      button.dataset.communityControl = venue.id + "-" + number;
      button.addEventListener("click", () => saveCommunity({ step: "venue", night: number, value: picked ? null : venue.id }, button));
      picks.append(button);
    }
    card.append(picks);
    venues.append(card);
  }
  section.append(venues, el("p", "Partner contact is manual. Only reviewed drafts appear here.", "detail"));
  for (const [title, partners] of [["Sponsor targets", plan.sponsors], ["Co-host options", plan.cohost_options]]) {
    section.append(el("h3", title));
    const list = el("div", "", "community-cards");
    for (const partner of partners) {
      const card = communityCard(partner.name, partner.best_nights.map((number) => "Night " + number).join(" · "));
      const chips = statusChips(partner.name, (value, control) => saveCommunity({ step: "target", target: partner.name, value }, control));
      for (const button of chips.buttons) button.dataset.communityControl = "target-" + partner.name + "-" + button.dataset.status;
      chips.sync(choices.targets[partner.name] || "not_started");
      card.append(el("p", partner.category || partner.role_split), privateLink("Reference", partner.url, partner.name), chips.group);
      if (partner.outreach_draft) {
        const draft = el("details", "", "community-detail");
        draft.append(el("summary", "Outreach draft"),
          workspaceCopy("Reviewed draft", partner.outreach_draft, "Copy draft"));
        card.append(draft);
      }
      list.append(card);
    }
    section.append(list);
  }
  return section;
}

function cityResearch(plan) {
  const section = el("section", "", "community-section");
  const { category, city } = viewState[view];
  const benchmarks = plan.other_city_benchmarks;
  const counters = new Map();
  for (const entry of benchmarks) counters.set(entry.category, (counters.get(entry.category) || 0) + 1);
  const categories = [["", "All formats (" + benchmarks.length + ")"], ...[...counters].map(([label, count]) => [label, label + " (" + count + ")"])];
  const cities = [["", "All cities"], ...[...new Set(benchmarks.map((entry) => entry.city))].sort().map((label) => [label, label])];
  const filters = el("div", "", "research-filters");
  filters.append(communityFilter("Format", categories, "category"), communityFilter("City", cities, "city"));
  const inspiration = el("details", "", "community-detail workspace-block");
  rememberDisclosure(inspiration, "research:benchmark", true);
  inspiration.append(el("summary", "Other-city benchmarks · " + benchmarks.length), filters);
  const rows = benchmarks.filter((entry) => (!category || entry.category === category) && (!city || entry.city === city));
  const gallery = el("div", "", "community-cards");
  for (const entry of rows) {
    const card = communityCard(entry.title, entry.city + " · " + entry.category);
    card.append(el("p", entry.hosts, "detail"), el("p", entry.copy_this, "research-insight"),
      privateLink("Open on Luma", entry.url, entry.title));
    gallery.append(card);
  }
  inspiration.append(el("p", rows.length + " matching " + (rows.length === 1 ? "event" : "events"), "detail"), gallery);
  const dubai = el("section", "", "workspace-block");
  dubai.append(el("h3", "Dubai market map · " + plan.dubai_mapped_events.length),
    el("p", "Qualitative read from the Community Host’s research, not a measured market survey.", "detail"));
  const matrix = el("div", "", "market-map");
  for (const [label, hint, highlight] of [
    ["Senior-only · Sit & listen", "MENA CFO Conference, MECA CFO Summit"],
    ["Senior-only · More interactive", "FP&A Board, AI CFO Office dinners"],
    ["Open · Sit & listen", "ACCA and IFA talks, Dubai FinTech Summit"],
    ["Open · Hands-on", "Finance Nights: proposed focus", true],
  ]) {
    const tile = el("div", "", highlight ? "research-insight" : "");
    tile.append(el("strong", label), el("p", hint, "detail"));
    matrix.append(tile);
  }
  dubai.append(matrix,
    el("p", "Avoid repeating the earlier e-invoicing readiness evening: keep any new session focused on what happened after go-live.", "research-insight"));
  for (const tier of new Set(plan.dubai_mapped_events.map((entry) => entry.tier))) {
    const matching = plan.dubai_mapped_events.filter((entry) => entry.tier === tier);
    const panel = el("details", "", "community-detail");
    rememberDisclosure(panel, "research:" + tier);
    panel.append(el("summary", tier + " (" + matching.length + ")"));
    const list = el("ul", "", "dubai-events");
    for (const event of matching) {
      const item = el("li");
      item.append(el("strong", event.title), el("p", event.details, "detail"), privateLink("Source", event.url, event.title));
      list.append(item);
    }
    panel.append(list);
    dubai.append(panel);
  }
  section.append(dubai, inspiration);
  return section;
}
