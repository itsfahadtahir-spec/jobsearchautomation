import json
from pathlib import Path

from progress import Progress


CHOICES = {"", "keep", "maybe", "skip"}
TARGET_STATUSES = {"not_started", "sent", "no_reply", "replied"}
NIGHT_STATUSES = {"planning", "venue_booked", "luma_live", "done"}
VENUE_GROUPS = {"evening_nights_1_and_3": (1, 3), "ramadan_suhoor_night_2": (2,)}


class Community:
    def __init__(self, source, database):
        self.source = Path(source) if source else None
        self.history = Progress(database)

    def plan(self):
        if self.source is None:
            raise FileNotFoundError
        with self.source.open(encoding="utf-8") as file:
            raw = json.load(file)
        return {
            key: raw[key] for key in (
                "calendar_anchors_2027", "recommended_lineup", "ideas", "venues", "sponsors",
                "cohost_options", "other_city_benchmarks", "dubai_mapped_events",
            )
        } | {"series": raw["meta"]["series_label"],
             "budget_models": raw.get("budget_models", {}),
             "dubai_quadrant_points": raw.get("dubai_quadrant_points", [])}

    def snapshot(self, plan):
        votes, lineup, venues, targets, readiness, handoffs = {}, {}, {}, {}, {}, {}
        for event in self.history.read():
            step, value = event["step"], event["value"]
            if step == "vote":
                idea = event["idea"]
                votes[idea] = value
                if value != "keep":
                    lineup = {night: pick for night, pick in lineup.items() if pick != idea}
            elif step == "lineup":
                if value is None or votes.get(value) == "keep":
                    if value is not None:
                        lineup = {night: pick for night, pick in lineup.items() if pick != value}
                    lineup[event["night"]] = value
            elif step == "venue":
                venues[event["night"]] = value
            elif step == "target":
                targets[event["target"]] = value
            elif step == "readiness":
                readiness[event["night"]] = value
            elif step == "handoff":
                handoffs[f'{event["night"]}:{event["idea"]}:{event["slot"]}'] = value
        return {
            "plan": plan,
            "choices": {"votes": votes, "lineup": lineup, "venues": venues, "targets": targets,
                        "readiness": readiness, "handoffs": handoffs},
        }

    def update(self, plan, data):
        if not isinstance(data, dict):
            raise ValueError
        step, value = data.get("step"), data.get("value")
        event = {"step": step, "value": value}
        ideas = {idea["id"] for idea in plan["ideas"]}
        nights = {night["night"] for night in plan["recommended_lineup"]}
        if step == "vote":
            idea = data.get("idea")
            if type(idea) is not int or idea not in ideas or not isinstance(value, str) or value not in CHOICES:
                raise ValueError
            event["idea"] = idea
        elif step in ("lineup", "venue", "readiness"):
            night = data.get("night")
            if type(night) is not int or night not in nights:
                raise ValueError
            event["night"] = night
            if step == "lineup" and value is not None:
                if type(value) is not int or value not in ideas or self.snapshot(plan)["choices"]["votes"].get(value) != "keep":
                    raise ValueError
            if step == "venue" and value is not None:
                allowed = {venue["id"] for group, valid_nights in VENUE_GROUPS.items() if night in valid_nights
                           for venue in plan["venues"][group]}
                if not isinstance(value, str) or value not in allowed:
                    raise ValueError
            if step == "readiness" and (not isinstance(value, str) or value not in NIGHT_STATUSES):
                raise ValueError
        elif step == "target":
            target = data.get("target")
            names = {row["name"] for key in ("sponsors", "cohost_options") for row in plan[key]}
            if not isinstance(target, str) or target not in names or not isinstance(value, str) or value not in TARGET_STATUSES:
                raise ValueError
            event["target"] = target
        elif step == "handoff":
            night, slot = data.get("night"), data.get("slot")
            if type(night) is not int or night not in nights or type(slot) is not int or not 0 <= slot < 3 or type(value) is not bool:
                raise ValueError
            idea = self.snapshot(plan)["choices"]["lineup"].get(night)
            if idea is None:
                raise ValueError
            event.update(night=night, idea=idea, slot=slot)
        else:
            raise ValueError
        self.history.record(event)
        return self.snapshot(plan)
