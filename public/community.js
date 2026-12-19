"use strict";

let communitySnapshot = null;
let communityLoading = false;
let communityError = "";
let communitySaving = false;
let checkedCommunity = false;
const communityViews = {
  community: "Community", "community-season": "Season pass", "community-lineup": "Lineup & ideas", "community-logistics": "Venues & partners",
  "community-research": "City & Dubai research",
};
const venueGroups = {
  evening_nights_1_and_3: ["Nights 1 & 3 · Evening", [1, 3]],
  ramadan_suhoor_night_2: ["Night 2 · Suhoor", [2]],
};
const nightStatuses = { planning: "Planning", venue_booked: "Venue booked", luma_live: "Luma live", done: "Done" };
const fullDate = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" });
const aed = new Intl.NumberFormat("en-AE", { style: "currency", currency: "AED", maximumFractionDigits: 0 });

function isCommunityView(target = view) {
  return Object.hasOwn(communityViews, target);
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
    if ((isCommunityView() || view === "voice-proposals") &&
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
    if (isCommunityView() || view === "voice-proposals") {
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
  const contents = {
    "community-season": seasonPass, "community-lineup": lineupBoard, "community-logistics": logistics, "community-research": cityResearch,
  };
  wrapper.append(el("p", "Finance Nights · " + plan.series + " · Private planning", "community-kicker"));
  if (communityError) wrapper.append(el("p", communityError, "notice"));
  wrapper.append(contents[view](plan, choices));
  return wrapper;
}

function seasonPass(plan, choices) {
  const section = el("section", "", "community-section");
  const hero = el("header", "", "season-hero");
  hero.append(el("p", "Dubai · January–April 2027", "season-eyebrow"),
    el("h3", "Finance Nights season pass"),
    el("p", "Three proposed nights. Pick your lineup, compare venues and prepare the first events."));
  section.append(hero);
  const list = el("div", "", "night-list");
  const venues = Object.values(plan.venues).flat();
  for (const night of plan.recommended_lineup) {
    const { night: number, date, recommended_idea_id: recommended, runner_up_idea_id: alternate } = night;
    const pick = plan.ideas.find((idea) => idea.id === choices.lineup[number]);
    const suggestion = plan.ideas.find((idea) => idea.id === recommended);
    const other = plan.ideas.find((idea) => idea.id === alternate);
    const venue = venues.find((item) => item.id === choices.venues[number]);
    const card = el("article", "", "community-card night-card");
    const start = el("time", dayLabel.format(new Date(date)), "night-ticket-date");
    start.dateTime = date;
    const dateLine = el("div", "", "night-date");
    dateLine.append(start, el("span", "Night " + number + " · " + night.time));
    card.append(dateLine, el("p", night.subtitle, "detail"), el("h4", pick?.title || "No idea assigned"));
    if (pick) card.append(el("p", "~" + pick.room_size + " seats", "status"));
    if (suggestion && pick?.id !== recommended) card.append(el("p", "Suggested: " + suggestion.title, "detail"));
    if (other) card.append(el("p", "Alternative: " + other.title, "detail"));
    card.append(nightReadiness(plan, choices, night, pick, venue));
    card.append(communitySelect("Event status", Object.entries(nightStatuses), choices.readiness[number] || "planning",
      "status-" + number, (value, control) => saveCommunity({ step: "readiness", night: number, value }, control)));
    card.append(el("p", venue ? "Venue pick: " + venue.name + " · " + venue.rough_cost_aed : "Venue not picked", "detail"));
    const suggestedVenues = night.recommended_venues.map((id) => venues.find((item) => item.id === id)?.name).filter(Boolean);
    const partners = el("details", "", "community-detail");
    rememberDisclosure(partners, "night-logistics:" + number);
    partners.append(el("summary", "Venue & partner shortlist"),
      el("p", "Suggested venues: " + suggestedVenues.join(" · "), "detail"),
      el("p", "Sponsor and co-host options are in Venues & partners.", "detail"));
    card.append(partners);
    const luma = el("details", "", "community-detail luma-preview");
    rememberDisclosure(luma, "luma:" + number);
    luma.append(el("summary", "Preview Luma draft"), el("p", "Registration recommendation: require approval.", "detail"));
    const copy = night.luma_copy;
    if (copy?.title && copy?.description) {
      const questions = Array.isArray(copy.questions) && copy.questions.length
        ? "\n\nRegistration questions:\n" + copy.questions.join("\n") : "";
      const body = copy.title + "\n" + fullDate.format(new Date(date)) + " · " + night.time +
        "\n\n" + copy.description + questions;
      const draft = workspaceCopy("Draft for review", body, "Copy Luma page");
      const button = draft.querySelector("button");
      if (button) card.append(button);
      if (pick?.id !== recommended) luma.append(el("p", "This draft is for the suggested idea. Check it against your final lineup.", "detail"));
      luma.append(draft);
    } else luma.append(el("p", "No Luma draft supplied.", "detail"));
    card.append(luma);
    const handoff = el("details", "", "community-detail");
    rememberDisclosure(handoff, "night-handoff:" + number);
    const summary = el("summary", "LinkedIn handoff");
    summary.id = "night-handoff-" + number;
    handoff.append(summary);
    if (viewState["community-season"].handoff === String(number)) handoff.open = true;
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
    voiceLink.href = "#voice-proposals";
    voiceLink.dataset.navAnchor = "night-voice-" + number;
    voiceLink.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      goTo("voice-proposals", {}, "", voiceLink);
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

function nightPlanningSteps(plan, choices, night, idea, venue) {
  const replied = (partners) => partners.some((person) => person.best_nights.includes(night.night)
    && choices.targets[person.name] === "replied");
  const sponsor = replied(plan.sponsors);
  const cohost = replied(plan.cohost_options);
  const hasLuma = Boolean(night.luma_copy?.title && night.luma_copy?.description);
  return [
    ["Idea", idea ? "Assigned" : "Not assigned", Boolean(idea), "community-lineup"],
    ["Venue", venue ? "Picked" : "Not picked", Boolean(venue), "community-logistics"],
    ["Sponsor", sponsor ? "Reply logged" : "No reply logged", sponsor, "community-logistics"],
    ["Co-host", cohost ? "Reply logged" : "No reply logged", cohost, "community-logistics"],
    ["Luma", hasLuma ? "Draft ready" : "No draft", hasLuma, "community-season"],
  ];
}

function nightReadiness(plan, choices, night, idea, venue) {
  const steps = nightPlanningSteps(plan, choices, night, idea, venue);
  const count = steps.filter((step) => step[2]).length;
  const readiness = el("div", "", "night-readiness");
  const meter = el("progress");
  meter.max = steps.length;
  meter.value = count;
  meter.setAttribute("aria-label", "Night " + night.night + " planning readiness");
  const checklist = el("dl", "", "readiness-list");
  for (const [label, value, ready] of steps) {
    const row = el("div", "", ready ? "ready" : "");
    row.append(el("dt", label), el("dd", value));
    checklist.append(row);
  }
  readiness.append(el("strong", count + " of " + steps.length + " planning steps"), meter, checklist);
  return readiness;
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
    el("p", "Keep an idea to assign it to a night. Suggestions don’t change your lineup.", "detail"));
  const assigned = el("ol", "", "lineup-nights");
  for (const { night } of plan.recommended_lineup) {
    const item = el("li");
    const idea = plan.ideas.find((entry) => entry.id === choices.lineup[night]);
    item.append(el("span", "Night " + night, "detail"), el("strong", idea?.title || "Not assigned"));
    assigned.append(item);
  }
  board.append(assigned, effortChart(plan.ideas, choices.votes));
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
      if (currentNight) {
        const night = plan.recommended_lineup.find(({ night }) => String(night) === currentNight);
        const ready = night.linkedin_post_triggers.filter((_, slot) => choices.handoffs[`${currentNight}:${idea.id}:${slot}`]).length;
        const link = el("a", "Assign to Voice", "button");
        link.href = "#community-season?handoff=" + currentNight;
        link.dataset.navAnchor = "lineup-handoff-" + idea.id;
        link.setAttribute("aria-label", "Assign to Voice: " + idea.title);
        link.addEventListener("click", (event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          goTo("community-season", { handoff: currentNight }, "", link);
          byId("night-handoff-" + currentNight)?.focus();
        });
        card.append(el("p", ready ? ready + " ready for review" : "Voice handoff: Planning", "detail"), link);
      }
    }
    list.append(card);
  }
  board.append(list);
  return board;
}

function communitySVG(tag, attrs, value = "") {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, attribute] of Object.entries(attrs)) node.setAttribute(key, attribute);
  if (value) node.textContent = value;
  return node;
}

function effortChart(ideas, votes) {
  const container = el("details", "", "community-detail effort-chart");
  rememberDisclosure(container, "effort-chart", true);
  container.append(el("summary", "Effort vs. room size"), el("p", "Target seats · select a point to open its idea.", "detail"));
  const svg = communitySVG;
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
      "aria-label": idea.title + ", " + idea.room_size + " seats, " + idea.effort + " effort, " + (votes[idea.id] || "not voted") });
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

function seasonBudget(models) {
  const panel = el("section", "", "workspace-block season-budget");
  const options = [["lean", "Lean", models.lean_self_funded], ["cosponsored", "Co-sponsored", models.co_sponsored]]
    .filter(([, , model]) => model);
  panel.append(el("h3", "Three-night budget"));
  if (!options.length) {
    panel.append(el("p", "No funding estimates supplied.", "detail"));
    return panel;
  }
  const scenario = options.find(([key]) => key === viewState[view].budget) || options[0];
  const toggle = el("div", "", "funding-toggle");
  toggle.setAttribute("role", "group");
  toggle.setAttribute("aria-label", "Funding scenario");
  for (const [key, label] of options) {
    const button = el("button", label, "button");
    button.type = "button";
    button.dataset.communityControl = "funding-" + key;
    button.setAttribute("aria-pressed", String(key === scenario[0]));
    button.addEventListener("click", () => {
      if (key === scenario[0]) return;
      viewState[view].budget = key;
      rememberView();
      render();
      document.querySelector(`[data-community-control="funding-${key}"]`)?.focus({ preventScroll: true });
    });
    toggle.append(button);
  }
  const [, , budget] = scenario;
  const totals = el("dl", "", "funding-totals");
  for (const [label, total] of [
    ["Night 1", budget.night_1_aed], ["Night 2", budget.night_2_aed], ["Night 3", budget.night_3_aed],
    ["Series total", budget.total_aed], ["Estimated out of pocket*", budget.out_of_pocket_with_tickets_aed],
  ]) {
    const item = el("div");
    item.append(el("dt", label), el("dd", aed.format(total)));
    totals.append(item);
  }
  panel.append(toggle, totals, el("p", budget.note), el("p",
    "*Assumes the ticket or sponsorship revenue described above. No funding or bookings confirmed.", "detail"));
  return panel;
}

function logistics(plan, choices) {
  const section = el("section", "", "community-section");
  const group = viewState[view].venues;
  section.append(seasonBudget(plan.budget_models), el("h3", "Venues"), communityFilter("Night format",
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
  section.append(venues, el("p", "Review drafts before contacting partners yourself. A reply is not a commitment.", "detail"));
  for (const [title, partners] of [["Sponsor targets", plan.sponsors], ["Co-host options", plan.cohost_options]]) {
    const group = el("details", "", "community-detail workspace-block");
    rememberDisclosure(group, "partners:" + title);
    group.append(el("summary", title + " (" + partners.length + ")"));
    const list = el("div", "", "community-cards");
    for (const partner of partners) {
      const card = communityCard(partner.name, partner.best_nights.map((number) => "Night " + number).join(" · "));
      const chips = statusChips(partner.name, (value, control) => saveCommunity({ step: "target", target: partner.name, value }, control));
      for (const button of chips.buttons) button.dataset.communityControl = "target-" + partner.name + "-" + button.dataset.status;
      chips.sync(choices.targets[partner.name] || "not_started");
      card.append(el("p", partner.category || partner.role_split), privateLink("Reference", partner.url, partner.name), chips.group);
      if (partner.outreach_draft) {
        const draft = el("details", "", "community-detail");
        rememberDisclosure(draft, "partner-draft:" + partner.name);
        draft.append(el("summary", "Outreach draft"),
          workspaceCopy("Draft for review", partner.outreach_draft, "Copy draft"));
        card.append(draft);
      }
      list.append(card);
    }
    group.append(list);
    section.append(group);
  }
  return section;
}

function dubaiQuadrants(points) {
  const wrapper = el("div", "", "dubai-quadrants");
  const svg = communitySVG;
  const size = 236;
  const origin = 42;
  const bottom = 252;
  const center = size / 2;
  const map = svg("svg", { viewBox: "0 0 320 295", "aria-hidden": "true" });
  map.append(svg("rect", { x: origin, y: bottom - size, width: size, height: size, class: "market-grid" }),
    svg("rect", { x: origin + center, y: bottom - size, width: center, height: center, class: "market-target-zone" }),
    svg("path", { d: `M${origin + center} ${bottom - size}v${size} M${origin} ${bottom - center}h${size}`, class: "market-grid" }),
    svg("text", { x: origin, y: 272 }, "Listening"),
    svg("text", { x: origin + size, y: 272, "text-anchor": "end" }, "Hands-on"),
    svg("text", { x: -130, y: 20, transform: "rotate(-90)", "text-anchor": "middle" }, "Invite-only  →  Open"));
  const legend = el("ol", "", "dubai-legend");
  for (const [index, entry] of points.entries()) {
    const x = origin + entry.hands_on / 100 * size;
    const y = bottom - entry.openness / 100 * size;
    const target = entry.kind === "target";
    const marker = svg("g", { class: target ? "market-target" : "market-point" });
    marker.append(svg("circle", { cx: x, cy: y, r: target ? 12 : 9.5 }),
      svg("text", { x, y, "text-anchor": "middle", "dominant-baseline": "central" }, String(index + 1)));
    map.append(marker);
    const item = el("li", entry.name, target ? "research-insight" : "");
    const format = entry.hands_on >= 50 ? "Hands-on" : "Listening";
    item.append(el("span", (entry.openness >= 50 ? "Open" : "Invite-only") + " · " + format, "detail"));
    legend.append(item);
  }
  wrapper.append(map, legend);
  return wrapper;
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
  rememberDisclosure(inspiration, "research:benchmark");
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
  dubai.append(plan.dubai_quadrant_points.length ? dubaiQuadrants(plan.dubai_quadrant_points) : matrix,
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
