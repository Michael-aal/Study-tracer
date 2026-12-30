(() => {
"use strict";
const API_BASE=(window.AT_API_BASE||"https://academic-tracker-0b2q.onrender.com").replace(/\/$/,"");
const token=localStorage.getItem("academic-tracker-token");
if(!token){window.location.replace("login.html");return;}
const $=id=>document.getElementById(id);
const params=new URLSearchParams(window.location.search);
const video={
 id:(params.get("id")||"").trim(),
 title:(params.get("title")||"Educational lesson").slice(0,300),
 channelTitle:(params.get("channel")||"Educational video").slice(0,180),
 description:(params.get("description")||"").slice(0,5000),
 thumbnail:(params.get("thumbnail")||"").slice(0,1000)
};
const query=[params.get("subject"),params.get("query"),params.get("level")].filter(Boolean).join(" ").trim()||video.title;
let saved=false;
function setStatus(message,isError=false){$("watch-status").textContent=message;$("watch-status").style.color=isError?"var(--st-error)":"var(--st-muted)";}
async function dataRequest(path,options={}){
 const response=await fetch(API_BASE+path,{...options,headers:{"Content-Type":"application/json",Authorization:"Bearer "+token,...(options.headers||{})}});
 const data=await response.json().catch(()=>({}));
 if(response.status===401){localStorage.removeItem("academic-tracker-token");localStorage.removeItem("academic-tracker-user");window.location.replace("login.html");throw new Error("Your session expired. Please sign in again.");}
 if(!response.ok)throw new Error(data.error||"The account service could not complete this request.");
 return data;
}
function videoUrl(item){
 const next=new URLSearchParams({id:item.id,title:item.title||"Educational lesson",channel:item.channelTitle||"Educational video",description:item.description||"",thumbnail:item.thumbnail||"",query:params.get("query")||"",subject:params.get("subject")||"",level:params.get("level")||""});
 return "educational-video-watch.html?"+next.toString();
}
function renderRecommendations(items){
 const list=$("watch-recommendations");list.replaceChildren();
 const related=items.filter(item=>item&&item.id&&item.id!==video.id).slice(0,12);
 related.forEach(item=>{
  const button=document.createElement("button");button.type="button";button.className="ev-watch-recommendation";button.addEventListener("click",()=>window.location.assign(videoUrl(item)));
  const img=document.createElement("img");img.src=item.thumbnail||"https://img.youtube.com/vi/"+encodeURIComponent(item.id)+"/hqdefault.jpg";img.alt="";img.loading="lazy";
  const copy=document.createElement("span");copy.className="ev-watch-recommendation-copy";
  const title=document.createElement("strong");title.textContent=item.title||"Educational lesson";
  const channel=document.createElement("span");channel.textContent=item.channelTitle||"Educational video";
  copy.append(title,channel);button.append(img,copy);list.append(button);
 });
 $("watch-recommendations-empty").hidden=related.length>0;
 $("watch-recommendation-status").textContent=related.length?related.length+" related lessons":"No recommendations available";
}
async function loadRecommendations(){
 try{
  const response=await fetch(API_BASE+"/api/videos/search?q="+encodeURIComponent(query),{headers:{Authorization:"Bearer "+token}});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.error||"Could not load related lessons.");
  renderRecommendations(Array.isArray(data.items)?data.items:[]);
 }catch(error){
  $("watch-recommendation-status").textContent="Recommendations unavailable";
  $("watch-recommendations-empty").hidden=false;
  $("watch-recommendations-empty").textContent=error.message||"Could not load related lessons.";
 }
}
async function recordHistory(){
 const entry={...video,watchedAt:Date.now()};
 try{await dataRequest("/api/user-data/video-history/"+encodeURIComponent(video.id),{method:"PUT",body:JSON.stringify({data:entry})});}
 catch(error){console.warn("Could not save lesson watch history",error);setStatus("Video is playing. Watch history could not sync.",true);}
}
async function checkSaved(){
 try{
  const data=await dataRequest("/api/user-data/video-library");
  const records=Array.isArray(data.records)?data.records:[];
  saved=records.some(record=>record.recordId===video.id);
  updateSaveButton();
 }catch(error){setStatus("Video is ready. Library status could not be checked.",true);}
}
function updateSaveButton(){
 $("watch-save").innerHTML=saved?'<span data-icon="check" aria-hidden="true"></span> Saved to library':'<span data-icon="add" aria-hidden="true"></span> Save to library';
 $("watch-save").classList.toggle("is-saved",saved);
 $("watch-save").setAttribute("aria-pressed",saved?"true":"false");
}
async function saveCurrentVideo(){
 if(saved){setStatus("This lesson is already in your library.");return;}
 const button=$("watch-save");button.disabled=true;button.textContent="Saving…";
 try{
  await dataRequest("/api/user-data/video-library/"+encodeURIComponent(video.id),{method:"PUT",body:JSON.stringify({data:{...video,savedAt:Date.now()}})});
  saved=true;updateSaveButton();setStatus("Saved to My Video Library.");
 }catch(error){setStatus(error.message||"Could not save this lesson.",true);}
 finally{button.disabled=false;}
}
if(!/^[A-Za-z0-9_-]{6,20}$/.test(video.id)){
 $("watch-title").textContent="This lesson link is invalid";
 $("watch-channel").textContent="Return to the lesson library and choose a video.";
 $("watch-recommendation-status").textContent="No lesson selected";
 $("watch-recommendations-empty").hidden=false;
 $("watch-recommendations-empty").textContent="Choose a lesson from Educational Videos to start watching.";
 $("watch-save").disabled=true;
 return;
}
document.title=video.title+" · Academic Tracker";
$("watch-title").textContent=video.title;
$("watch-channel").textContent=video.channelTitle;
$("watch-description").textContent=video.description||"No description was provided by the publisher.";
$("watch-original").href="https://www.youtube.com/watch?v="+encodeURIComponent(video.id);
$("watch-player").src="https://www.youtube-nocookie.com/embed/"+encodeURIComponent(video.id)+"?autoplay=1&rel=0&modestbranding=1&playsinline=1";
$("watch-save").addEventListener("click",saveCurrentVideo);
recordHistory();
checkSaved();
loadRecommendations();
})();