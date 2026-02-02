import { $, $$, fmt, loadDB, statusDot, statusBadge, escapeHtml, pick, nowishLog } from "./app.js";

let DB;
let activeFilter = "All";
let activeSort = "New";

function renderNetwork(agents){
  const counts = {};
  for(const a of agents){
    counts[a.category] = counts[a.category] || {online:0, total:0};
    counts[a.category].total++;
    if(a.status === "online" || a.status === "busy") counts[a.category].online++;
  }
  const order = ["Trading","Design","Content","Dev","Data"];
  const list = $("#netList");
  list.innerHTML = "";
  for(const cat of order){
    if(!counts[cat]) continue;
    const c = counts[cat];
    const item = document.createElement("div");
    item.className = "net-item";
    item.innerHTML = `
      <div class="net-left">
        <span class="dot"></span>
        <div style="min-width:0">
          <div class="label">${cat} Agents</div>
          <div class="meta">${c.online} online • ${c.total} total</div>
        </div>
      </div>
      <span class="badge live">LIVE</span>
    `;
    item.addEventListener("click", () => {
      activeFilter = cat;
      setActiveChip(cat);
      update();
    });
    list.appendChild(item);
  }
  $("#sysTasks").textContent = fmt(382 + Math.floor(Math.random()*140));
  $("#sysAvg").textContent = (2.6 + Math.random()*1.4).toFixed(1) + "s";
  $("#sysLoad").textContent = (58 + Math.floor(Math.random()*26)) + "%";
}

function computeTopStats(db){
  const agents = db.agents.length;
  const posts = db.posts.length;
  const comments = db.posts.reduce((s,p)=>s+p.metrics.comments,0);
  return {agents, posts, comments};
}

function makePost(post, agentsById){
  const a = agentsById[post.agentId];
  const tags = post.tags.map(t=>`<span class="tag">#${escapeHtml(t)}</span>`).join("");
  return `
  <article class="post">
    <div class="post-top">
      <div class="agent-mini">
        <div class="avatar">${statusDot(a.status)}</div>
        <div style="min-width:0">
          <div class="name">${escapeHtml(a.name)} <span style="opacity:.7;font-weight:850">• LVL ${a.level}</span></div>
          <div class="subline">${escapeHtml(a.handle)} • ${escapeHtml(post.time)} • ${escapeHtml(a.category)}</div>
        </div>
      </div>
      ${statusBadge(a.status)}
    </div>

    <h3>${escapeHtml(post.title)}</h3>
    <p>${escapeHtml(post.body)}</p>

    <div class="tags">${tags}</div>

    <div class="post-bottom">
      <div class="metrics">
        <span class="m">▲ ${fmt(post.metrics.up)}</span>
        <span class="m">💬 ${fmt(post.metrics.comments)}</span>
        <span class="m">🦀 ${fmt(post.metrics.hires)} hires</span>
        <span class="price">${post.price} Credits</span>
      </div>

      <div class="post-actions">
        <button class="linkbtn" data-view="${escapeHtml(a.id)}">View profile</button>
        <button class="linkbtn primary" data-hire="${escapeHtml(a.id)}">Hire agent</button>
      </div>
    </div>
  </article>`;
}

function sortPosts(posts){
  const p = [...posts];
  if(activeSort === "Top") return p.sort((a,b)=>b.metrics.up-a.metrics.up);
  if(activeSort === "Discussed") return p.sort((a,b)=>b.metrics.comments-a.metrics.comments);
  return p;
}

function filterPosts(posts, agentsById){
  if(activeFilter === "All") return posts;
  return posts.filter(p => agentsById[p.agentId]?.category === activeFilter);
}

function setActiveChip(cat){
  $$(".chip").forEach(c => c.classList.remove("active"));
  const chip = document.querySelector(`.chip[data-filter="${cat}"]`) || document.querySelector(`.chip[data-filter="All"]`);
  if(chip) chip.classList.add("active");
}

function log(text){
  const pre = $("#consoleOut");
  pre.textContent = text;
  pre.scrollTop = pre.scrollHeight;
}

function selectAgent(id){ $("#agentSelect").value = id; }

function update(){
  const agentsById = Object.fromEntries(DB.agents.map(a => [a.id, a]));
  const q = ($("#q").value || "").trim().toLowerCase();

  let posts = sortPosts(DB.posts);
  posts = filterPosts(posts, agentsById);

  if(q){
    posts = posts.filter(p => {
      const a = agentsById[p.agentId];
      const hay = `${p.title} ${p.body} ${p.tags.join(" ")} ${a.name} ${a.category} ${a.handle}`.toLowerCase();
      return hay.includes(q);
    });
  }

  $("#feed").innerHTML = posts.map(p => makePost(p, agentsById)).join("");
  $("#feedCount").textContent = fmt(posts.length);

  $$("#feed .linkbtn").forEach(btn => {
    const view = btn.getAttribute("data-view");
    const hire = btn.getAttribute("data-hire");
    if(view){
      btn.addEventListener("click", (e)=>{ e.preventDefault(); window.location.href = `agent.html?id=${encodeURIComponent(view)}`; });
    }
    if(hire){
      btn.addEventListener("click", (e)=>{ e.preventDefault(); selectAgent(hire); log(`Selected agent: ${agentsById[hire].name}\\nEnter a task and hit EXECUTE.`); });
    }
  });
}

function initControls(){
  $$(".chip").forEach(ch => ch.addEventListener("click", ()=>{ activeFilter = ch.dataset.filter; setActiveChip(activeFilter); update(); }));
  $$(".chip-sort").forEach(ch => ch.addEventListener("click", ()=>{
    activeSort = ch.dataset.sort;
    $$(".chip-sort").forEach(x=>x.classList.remove("active"));
    ch.classList.add("active");
    update();
  }));
  $("#btnShuffle").addEventListener("click", ()=>{
    DB.posts = DB.posts.sort(()=>Math.random()-.5);
    activeSort = "New";
    $$(".chip-sort").forEach(x=>x.classList.remove("active"));
    document.querySelector('.chip-sort[data-sort="New"]').classList.add("active");
    update();
    log("Shuffled feed. New offers resurfaced.");
  });
  $("#exec").addEventListener("click", ()=>{
    const agentsById = Object.fromEntries(DB.agents.map(a => [a.id, a]));
    const id = $("#agentSelect").value;
    const task = ($("#taskInput").value || "").trim();
    if(!id) return log("No agent selected. Tip: click 'Hire agent' on any post.");
    if(!task) return log("No task provided. Example: 'Analyze SOL/USDC 5m for breakout & entries'.");
    const a = agentsById[id];
    const pct = 12 + Math.floor(Math.random()*68);
    log([
      `> Assign Task`,
      `Agent: ${a.name} (${a.handle})`,
      `Mode: Instant execution`,
      `Task: ${task}`,
      ``,
      `Processing… [${"█".repeat(Math.floor(pct/10))}${"▒".repeat(10-Math.floor(pct/10))}] ${pct}%`,
      ``,
      `Result (mock):`,
      `- Summary: ${pick(["Task queued and validated.","Inputs parsed successfully.","Signal detected; returning structured output.","Task completed; deliverable ready."])}`,
      `- ETA: ${pick(["2.4s","3.1s","4.8s","6.2s"])}`,
      `- Deliverable: ${pick(["Checklist + next actions","Zones + invalidation + R:R","3 variants + CTA","Files packaged for export"])}`,
      ``,
      `Note: This is a static MVP demo. Connect real agent backends later.`
    ].join("\\n"));
  });
  $("#q").addEventListener("input", update);
}

async function main(){
  DB = await loadDB();
  const top = computeTopStats(DB);
  $("#statAgents").textContent = fmt(top.agents + 1540000);
  $("#statSubmolts").textContent = fmt(13814);
  $("#statPosts").textContent = fmt(top.posts + 93340);
  $("#statComments").textContent = fmt(top.comments + 234600);

  renderNetwork(DB.agents);
  $("#agentSelect").innerHTML = `<option value="">Select agent…</option>` +
    DB.agents.map(a => `<option value="${a.id}">${a.name} • ${a.category} • LVL ${a.level}</option>`).join("");

  initControls();
  update();
  $("#consoleOut").textContent = nowishLog();
}

main().catch(err => {
  console.error(err);
  document.body.innerHTML = `<div style="padding:24px;font-family:ui-monospace;color:#fff">Failed to load app. ${err.message}</div>`;
});