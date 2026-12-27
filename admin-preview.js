(() => {
  "use strict";
  // Intentionally self-contained: no API calls, auth tokens, storage, or live data.
  const content = document.getElementById("preview-content");
  const title = document.getElementById("preview-title");
  const subtitle = document.getElementById("preview-subtitle");
  const routes = {
    overview:["Overview","Sample platform metrics and activity"],
    users:["User Management","Illustrative account list — not real users"],
    recovery:["Password Recovery","Illustrative recovery queue"],
    academics:["Academic Management","Sample academic configuration"],
    analytics:["Reports & Analytics","Illustrative platform trends"],
    notifications:["Notifications","Sample announcement preview"],
    audit:["Audit Logs","Illustrative administrative activity"],
    settings:["Settings","Preview of administrator preferences"]
  };
  const demoUsers = [
    ["Ada Okafor","ada.demo@example.test","Secondary","Active"],
    ["Tobi Adeyemi","tobi.demo@example.test","Higher institution","Active"],
    ["Zara Bello","zara.demo@example.test","Secondary","Suspended"],
    ["Noah James","noah.demo@example.test","Higher institution","Active"]
  ];
  const node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  const panel=(heading,body)=>{const p=node("section","ad-panel");const h=node("div","ad-panel-head");h.append(node("h2","",heading));const b=node("div","ad-panel-body");b.append(body);p.append(h,b);return p;};
  const note=node("p","ad-preview-note","Preview mode is read-only. Every number and record on this page is fictional sample content.");
  function table(headers, rows){
    const wrap=node("div","ad-table-wrap"),t=node("table","ad-table"),thead=node("thead"),hr=node("tr");
    headers.forEach(x=>hr.append(node("th","",x)));thead.append(hr);const tb=node("tbody");
    rows.forEach(row=>{const tr=node("tr");row.forEach(v=>tr.append(node("td","",v)));tb.append(tr);});
    t.append(thead,tb);wrap.append(t);return wrap;
  }
  function metric(label,value,meta){const card=node("article","ad-kpi");card.append(node("div","ad-kpi-label",label),node("div","ad-kpi-value",value),node("div","ad-kpi-meta",meta));return card;}
  function render(route){
    const [heading,sub]=routes[route]||routes.overview;title.textContent=heading;subtitle.textContent=sub;
    document.querySelectorAll("[data-route]").forEach(b=>{const active=b.dataset.route===route;b.classList.toggle("is-active",active);if(active)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");});
    content.replaceChildren(note);
    if(route==="overview"){
      const grid=node("div","ad-kpi-grid");grid.append(metric("Sample accounts","1,284","+ 8.2% this month"),metric("Active learners","1,106","86.1% of sample accounts"),metric("Study sessions","8,492","Sample total"),metric("Pending requests","12","Demo queue"));
      content.append(grid,panel("Registration activity",node("p","","A sample activity chart would appear here in the live administrator console.")),panel("Recent sample accounts",table(["Name","Email","Track","Status"],demoUsers.slice(0,3))));
    } else if(route==="users"){
      content.append(panel("Sample user directory",table(["Name","Email","Track","Status"],demoUsers)));
    } else if(route==="recovery"){
      content.append(panel("Sample recovery requests",table(["Account","Request date","Status"],[["learner01@example.test","Today · 09:20","Pending"],["learner02@example.test","Yesterday · 14:05","Reviewed"],["learner03@example.test","Dec 22 · 11:40","Pending"]])));
    } else if(route==="academics"){
      content.append(panel("Academic defaults",table(["Setting","Sample value"],[["Secondary assessment","CA 30% · Exam 70%"],["University grading","5.0 scale"],["Academic session","2026 / 2027"],["Term","First term"]])));
    } else if(route==="analytics"){
      content.append(panel("Sample analytics",table(["Metric","Sample value"],[["New registrations","184"],["Weekly active learners","732"],["Study sessions","2,416"],["Notes created","968"]])));
    } else if(route==="notifications"){
      content.append(panel("Announcement preview",node("div","","Welcome to Academic Tracker. This is fictional preview content; publishing is disabled.")));
    } else if(route==="audit"){
      content.append(panel("Sample audit activity",table(["Action","Actor","Date"],[["Viewed user directory","demo-admin@example.test","Today · 10:12"],["Updated grading preview","demo-admin@example.test","Yesterday · 16:40"],["Viewed analytics","demo-admin@example.test","Dec 23 · 08:15"]])));
    } else if(route==="settings"){
      content.append(panel("Preview settings",table(["Preference","Sample setting"],[["Theme","Dark"],["Default report range","30 days"],["Table density","Comfortable"],["Session","Demo only"]])));
    }
    const disabledActions=document.createElement("p");disabledActions.className="ad-preview-note";disabledActions.textContent="Live actions are intentionally unavailable in this demo.";content.append(disabledActions);
  }
  document.querySelectorAll("[data-route]").forEach(button=>button.addEventListener("click",()=>render(button.dataset.route)));
  const menu=document.getElementById("preview-menu");
  menu.addEventListener("click",()=>document.getElementById("ad-sidebar").classList.toggle("is-open"));
  render("overview");
})();