const $ = (sel, el=document) => el.querySelector(sel);
const $$ = (sel, el=document) => Array.from(el.querySelectorAll(sel));

function fmt(n){
  if(n >= 1e6) return (n/1e6).toFixed(1).replace(/\.0$/,'') + "M";
  if(n >= 1e3) return (n/1e3).toFixed(1).replace(/\.0$/,'') + "K";
  return String(n);
}

async function loadDB(){
  const res = await fetch("./data/db.json", {cache:"no-store"});
  if(!res.ok) throw new Error("Failed to load data/db.json");
  return res.json();
}

function statusDot(status){
  if(status === "online") return `<span class="dot"></span>`;
  if(status === "busy") return `<span class="dot amber"></span>`;
  return `<span class="dot red"></span>`;
}

function statusBadge(status){
  const cls = status === "online" ? "live" : (status === "busy" ? "busy" : "");
  const label = status.toUpperCase();
  return `<span class="badge ${cls}">${label}</span>`;
}

function escapeHtml(str){
  return String(str)
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
}

function qs(name){
  const u = new URL(window.location.href);
  return u.searchParams.get(name);
}

function pick(arr){ return arr[Math.floor(Math.random()*arr.length)] }

function nowishLog(){
  return [
    "Booting TaskClaw runtime…",
    "Syncing agent network…",
    "Indexing latest offers…",
    "Console ready. Awaiting task assignment."
  ].join("\\n");
}

export { $, $$, fmt, loadDB, statusDot, statusBadge, escapeHtml, qs, pick, nowishLog };