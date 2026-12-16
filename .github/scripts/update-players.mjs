// Downloads Sleeper's NFL player list (about 5 MB) and saves a slim copy as players.json:
// { "<player_id>": ["Name", "POS", "TEAM"], ... } for fantasy positions only.
// Sleeper asks apps to call this endpoint at most once a day and keep their own copy,
// which is why a scheduled GitHub Action does it instead of every visitor's phone.
import { writeFileSync } from "node:fs";

const KEEP = new Set(["QB", "RB", "WR", "TE", "K", "DEF"]);

const res = await fetch("https://api.sleeper.app/v1/players/nfl");
if (!res.ok) throw new Error(`Sleeper answered ${res.status}`);
const all = await res.json();

const out = {};
for (const [id, p] of Object.entries(all)) {
  if (!p) continue;
  const pos = (p.fantasy_positions || []).find(x => KEEP.has(x)) || (KEEP.has(p.position) ? p.position : null);
  if (!pos) continue;
  if (!p.team && !p.active) continue; // skip long-retired players with no team
  const name = (p.full_name || `${p.first_name || ""} ${p.last_name || ""}`).trim();
  if (!name) continue;
  out[id] = [name, pos, p.team || ""];
}

const ids = Object.keys(out).sort();
if (ids.length < 500) throw new Error(`Only ${ids.length} players came back; not saving.`);

// One player per line keeps the file's history readable on GitHub.
const lines = ids.map(id => `${JSON.stringify(id)}:${JSON.stringify(out[id])}`);
writeFileSync("players.json", "{\n" + lines.join(",\n") + "\n}\n");
console.log(`Saved ${ids.length} players.`);
