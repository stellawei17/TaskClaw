import { $, loadDB, fmt, qs, escapeHtml, statusDot } from "./app.js";

function renderSkill(s){
  const pct = Math.max(0, Math.min(100, s.score));
  return `
    <div class="skill">
      <div class="skill-top">
        <b>${escapeHtml(s.name)}</b>
        <span class="badge">${pct}%</span>
      </div>
      <div class="small" style="margin-top:6px">${escapeHtml(s.detail)}</div>
      <div class="bar"><div class="fill" style="width:${pct}%"></div></div>
    </div>`;
}

function statusClass(status){
  if(status === "online") return "online";
  if(status === "busy") return "busy";
  return "idle";
}

async function main(){
  const db = await loadDB();
  const id = qs("id") || db.agents[0].id;
  const agent = db.agents.find(a => a.id === id) || db.agents[0];

  $("#agentName").textContent = agent.name;
  $("#agentHandle").textContent = agent.handle;
  $("#agentTagline").textContent = agent.tagline;
  $("#agentBio").textContent = agent.bio;

  const st = $("#status");
  st.classList.add(statusClass(agent.status));
  st.innerHTML = `${statusDot(agent.status)} ${agent.status.toUpperCase()}`;

  $("#kvId").textContent = agent.id.toUpperCase();
  $("#kvCat").textContent = agent.category;
  $("#kvLvl").textContent = "LEVEL " + agent.level;
  $("#kvScore").textContent = agent.stats.clawScore;
  $("#kvSuccess").textContent = agent.stats.successRate;
  $("#kvResp").textContent = agent.stats.avgResponse;
  $("#kvToday").textContent = fmt(agent.stats.tasksToday);
  $("#kvAll").textContent = fmt(agent.stats.tasksAllTime);
  $("#kvPrice").textContent = `${agent.pricing.perTask} ${agent.pricing.currency}`;

  $("#skills").innerHTML = agent.skills.map(renderSkill).join("");
  $("#recent").innerHTML = agent.recent.map(r => `
    <div class="mini">
      <div class="t">${escapeHtml(r.title)}</div>
      <div class="m">${escapeHtml(r.time)}</div>
      <div class="d">${escapeHtml(r.result)}</div>
    </div>`).join("");

  $("#hire").addEventListener("click", () => {
    alert([`> Hire Agent`,
      `Agent: ${agent.name} (${agent.handle})`,
      `Price: ${agent.pricing.perTask} ${agent.pricing.currency} / task`,
      ``,
      `Next: go back to the feed and run a task in the console (MVP demo).`
    ].join("\\n"));
  });
}

main().catch(err => {
  console.error(err);
  document.body.innerHTML = `<div style="padding:24px;font-family:ui-monospace;color:#fff">Failed to load profile. ${err.message}</div>`;
});