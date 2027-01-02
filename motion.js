(() => {
  "use strict";
  const root=document.documentElement;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  root.classList.add("motion-system-ready");
  const pageReady=document.readyState==="complete"?Promise.resolve():new Promise(resolve=>window.addEventListener("load",resolve,{once:true}));
  pageReady.then(()=>document.fonts?.ready).catch(()=>undefined).then(()=>root.classList.add("motion-entrances-ready"));

  const targets=".st-feature-card,.st-photo-card,.st-step,.st-demo-card,.st-preview-card,.st-achievement-progress,.card,.dashboard-snapshot-card,.dashboard-streak-card,.uni-stat,.uni-course-row";
  document.querySelectorAll(targets).forEach(card=>{
    if(reduced.matches||!matchMedia("(hover:hover) and (pointer:fine)").matches)return;
    card.addEventListener("pointermove",event=>{
      const rect=card.getBoundingClientRect();
      const x=(event.clientX-rect.left)/rect.width-.5;
      const y=(event.clientY-rect.top)/rect.height-.5;
      card.style.setProperty("--motion-rx",`${-y*2.5}deg`);
      card.style.setProperty("--motion-ry",`${x*2.5}deg`);
      card.style.transform=`perspective(900px) rotateX(${-y*2.5}deg) rotateY(${x*2.5}deg) translateY(-2px)`;
    },{passive:true});
    card.addEventListener("pointerleave",()=>{card.style.removeProperty("--motion-rx");card.style.removeProperty("--motion-ry");card.style.removeProperty("transform")});
  });

  if(location.pathname.split("/").pop()==="dashboard.html") document.querySelector(".app-shell .main")?.classList.add("at-motion-dashboard");

  let candidate=null;
  const remember=button=>{if(button instanceof HTMLElement&&button.matches("button,input[type=submit]")&&!button.matches("#at-nav-menu-toggle,.st-menu-toggle,.at-nav-icon-button,.at-app-sidebar-group-toggle,[role=tab]"))candidate={button,time:performance.now(),disabled:button.disabled,count:0}};
  document.addEventListener("click",event=>remember(event.target.closest("button,input[type=submit]")),true);
  document.addEventListener("submit",event=>remember(event.submitter||event.target.querySelector("button[type=submit],input[type=submit]")),true);
  const nativeFetch=window.fetch.bind(window);
  window.fetch=(...args)=>{
    const active=candidate&&performance.now()-candidate.time<2200?candidate:null;
    if(active){active.count++;active.button.setAttribute("aria-busy","true");active.button.disabled=true}
    candidate=null;
    return nativeFetch(...args).then(response=>{
      if(active&&!response.ok)active.button.dataset.motionResult="error";
      return response;
    },error=>{if(active)active.button.dataset.motionResult="error";throw error}).finally(()=>{
      if(!active)return;
      active.count--;
      if(active.count<=0){active.button.removeAttribute("aria-busy");active.button.disabled=active.disabled;setTimeout(()=>delete active.button.dataset.motionResult,900)}
    });
  };
})();
