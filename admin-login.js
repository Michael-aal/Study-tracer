(() => {
  "use strict";
  // Keep this allowlist local to the sign-in page; do not depend on a global roles variable.
  const ADMIN_ROLES = new Set(["ADMIN", "DEVELOPER", "DEV"]);
  const API_BASE = (window.AT_API_BASE || (["localhost","127.0.0.1"].includes(location.hostname) ? location.origin : "https://academic-tracker-0b2q.onrender.com")).replace(/\/$/,"");
  const form=document.getElementById("admin-login-form");
  const email=document.getElementById("admin-email");
  const password=document.getElementById("admin-password");
  const error=document.getElementById("form-error");
  const submit=document.getElementById("submit-button");
  const toggle=document.getElementById("toggle-password");
  toggle.addEventListener("click",()=>{const show=password.type==="password";password.type=show?"text":"password";toggle.textContent=show?"Hide":"Show";toggle.setAttribute("aria-pressed",String(show));toggle.setAttribute("aria-label",show?"Hide password":"Show password");});
  // Always require a fresh Render-credential check on this sign-in screen.
  form.addEventListener("submit",async event=>{
    event.preventDefault();error.textContent="";
    const emailValue=email.value.trim().toLowerCase(),passwordValue=password.value;
    if(!emailValue||!passwordValue){error.textContent="Enter your administrator email and password.";return;}
    submit.disabled=true;submit.querySelector("span").textContent="Verifying administrator…";
    try{
      const response=await fetch(API_BASE+"/api/auth/admin/login",{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({email:emailValue,password:passwordValue}),cache:"no-store"});
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(data.error||"Administrator sign-in failed. Please try again.");
      const role=String(data.user?.role||"").toUpperCase();
      if(!data.token||!data.user||!ADMIN_ROLES.has(role))throw new Error("The server did not return a valid administrator session.");
      localStorage.setItem("academic-tracker-token",data.token);
      localStorage.setItem("academic-tracker-user",JSON.stringify(data.user));
      password.value="";
      location.replace("admin-dashboard.html");
    }catch(err){error.textContent=err instanceof TypeError?"Could not reach the Academic Tracker API. Check your connection.":err.message;}
    finally{submit.disabled=false;submit.querySelector("span").textContent="Sign in to Admin Console";}
  });
})();