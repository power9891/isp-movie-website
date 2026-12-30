const $=s=>document.querySelector(s),loginBox=$("#loginBox"),settingsBox=$("#settingsBox"),loginMessage=$("#loginMessage"),saveMessage=$("#saveMessage");async function api(path,opt={}){const r=await fetch(path,{...opt,headers:{"content-type":"application/json",...(opt.headers||{})}});let d={};try{d=await r.json()}catch{}if(!r.ok)throw Error(d.error||"Request failed");return d}function fill(s){const f=$("#settingsForm");for(const[k,v]of Object.entries(s)){const el=f.elements.namedItem(k);if(el)el.value=v??""}}async function show(){fill(await api("/api/admin/settings"));loginBox.hidden=true;settingsBox.hidden=false;await loadThemes()}$("#togglePassword")?.addEventListener("click",()=>{const p=$("#password"),b=$("#togglePassword"),visible=p.type==="password";p.type=visible?"text":"password";b.textContent=visible?"🙈":"👁";b.setAttribute("aria-label",visible?"পাসওয়ার্ড লুকান":"পাসওয়ার্ড দেখান");b.title=visible?"পাসওয়ার্ড লুকান":"পাসওয়ার্ড দেখান"});$("#loginForm").addEventListener("submit",async e=>{e.preventDefault();const btn=$("#loginButton"),password=$("#password").value;loginMessage.textContent="সার্ভারের সঙ্গে সংযোগ করা হচ্ছে…";btn.disabled=true;btn.textContent="Connecting…";try{await api("/api/admin/login",{method:"POST",body:JSON.stringify({password})});loginMessage.textContent="পাসওয়ার্ড সঠিক। ড্যাশবোর্ড লোড হচ্ছে…";$("#password").value="";await show();loginMessage.textContent="লগইন সফল হয়েছে।"}catch(x){loginMessage.textContent="লগইন হয়নি: "+(x.message||"সার্ভারের সঙ্গে সংযোগ করা যায়নি।");}finally{btn.disabled=false;btn.textContent="Login"}});$("#settingsForm").addEventListener("submit",async e=>{e.preventDefault();saveMessage.textContent="সেভ হচ্ছে…";const settings=Object.fromEntries(new FormData(e.currentTarget).entries());try{const d=await api("/api/admin/settings",{method:"POST",body:JSON.stringify({settings})});fill(d.settings);saveMessage.textContent="সফলভাবে সেভ হয়েছে। ওয়েবসাইট রিফ্রেশ করে দেখুন।"}catch(x){saveMessage.textContent=x.message}});$("#logout").addEventListener("click",async()=>{try{await api("/api/admin/logout",{method:"POST"})}finally{settingsBox.hidden=true;loginBox.hidden=false}});(async()=>{try{await api("/api/admin/session");await show()}catch{loginBox.hidden=false}})();
async function loadThemes(){const gallery=$("#themeGallery");if(!gallery)return;try{const data=await api("/api/admin/themes");gallery.innerHTML=data.themes.map(t=>`<article class="themeCard"><span class="activeTag">${t.id===data.active_theme?"✓ Active":"Installed"}</span><h3>${t.name}</h3><p>${t.description}</p><button type="button" data-theme="${t.id}" ${t.id===data.active_theme?"disabled":""}>${t.id===data.active_theme?"চালু আছে":"Activate Theme"}</button></article>`).join("");gallery.querySelectorAll("button[data-theme]").forEach(btn=>btn.addEventListener("click",async()=>{const msg=$("#themeMessage");btn.disabled=true;msg.textContent="থিম চালু হচ্ছে…";try{await api("/api/admin/themes/activate",{method:"POST",body:JSON.stringify({theme_id:btn.dataset.theme})});msg.textContent="থিম সফলভাবে চালু হয়েছে। ওয়েবসাইট রিফ্রেশ করে দেখুন।";await loadThemes()}catch(e){msg.textContent=e.message;btn.disabled=false}}))}catch(e){gallery.innerHTML="<p>থিম লোড করা যায়নি: "+String(e.message)+"</p>"}}

const movieForm=$("#movieForm"),movieList=$("#movieList"),movieMessage=$("#movieMessage");
function movieEsc(v=""){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
async function loadMovies(){if(!movieList)return;movieList.innerHTML="<p>মুভি তালিকা লোড হচ্ছে…</p>";try{const d=await api("/api/admin/movies");const items=d.movies||[];movieList._items=items;if(!items.length){movieList.innerHTML="<p>এখনো কোনো মুভি যোগ করা হয়নি।</p>";renderAdminDailyReport();return}movieList.innerHTML=items.map(m=>'<article class="adminMovie" data-id="'+movieEsc(m.id)+'"><div><strong>'+movieEsc(m.title)+'</strong><small>'+movieEsc([m.release_year,m.category].filter(Boolean).join(" · "))+'</small><small class="urlPreview">'+movieEsc(m.play_url||"Play URL দেওয়া হয়নি")+'</small></div><div class="movieButtons"><button type="button" data-edit="'+movieEsc(m.id)+'" class="secondary">Edit</button><button type="button" data-delete="'+movieEsc(m.id)+'" class="danger">Delete</button></div></article>').join("");renderAdminDailyReport()}catch(e){movieList.innerHTML="<p>"+movieEsc(e.message)+"</p>"}}
function resetMovieForm(){movieForm.reset();movieForm.elements.namedItem("id").value="";$("#saveMovie").textContent="মুভি যোগ করুন";$("#cancelMovieEdit").hidden=true}
movieForm?.addEventListener("submit",async e=>{e.preventDefault();movieMessage.textContent="সেভ হচ্ছে…";const d=Object.fromEntries(new FormData(movieForm).entries());const id=d.id;delete d.id;try{await api(id?"/api/admin/movies/"+encodeURIComponent(id):"/api/admin/movies",{method:id?"PUT":"POST",body:JSON.stringify(d)});movieMessage.textContent=id?"মুভির তথ্য আপডেট হয়েছে।":"মুভি যোগ হয়েছে।";resetMovieForm();await loadMovies()}catch(x){movieMessage.textContent=x.message}});
$("#cancelMovieEdit")?.addEventListener("click",resetMovieForm);
$("#refreshMovies")?.addEventListener("click",loadMovies);
movieList?.addEventListener("click",async e=>{const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");if(edit){const m=(movieList._items||[]).find(x=>x.id===edit.dataset.edit);if(!m)return;for(const[k,v]of Object.entries(m)){const el=movieForm.elements.namedItem(k);if(el)el.value=v??""}$("#saveMovie").textContent="পরিবর্তন সেভ করুন";$("#cancelMovieEdit").hidden=false;movieMessage.textContent="এখন তথ্য পরিবর্তন করে সেভ করুন।";movieForm.scrollIntoView({behavior:"smooth",block:"start"})}if(del){if(!confirm("এই মুভিটি তালিকা থেকে মুছে ফেলবেন?"))return;try{await api("/api/admin/movies/"+encodeURIComponent(del.dataset.delete),{method:"DELETE"});movieMessage.textContent="মুভি মুছে ফেলা হয়েছে।";await loadMovies()}catch(x){movieMessage.textContent=x.message}}});


const originalShow=show;show=async()=>{await originalShow();await refreshDiscoveryStatus()};

const discoveryStatus=$("#discoveryStatus"),syncDiscovery=$("#syncDiscovery");
async function refreshDiscoveryStatus(){
 if(!discoveryStatus)return;
 try{
  const d=await api("/api/admin/discovery/status"),p=d.progress;
  if(!d.configured){discoveryStatus.textContent="TMDB API Key সেট করা হয়নি। Cloudflare Worker Secret TMDB_API_KEY যোগ করতে হবে।";return}
  if(p){
   const pct=p.total_years?Math.min(100,Math.round((Number(p.completed_years||0)/Number(p.total_years))*100)):0;
   const state=p.status==="complete"?"সম্পন্ন": "চলমান";
   discoveryStatus.textContent="ক্যাটালগ "+state+" · বছর "+Number(p.completed_years||0)+"/"+Number(p.total_years||0)+" ("+pct+"%) · সর্বশেষ ব্যাচ: "+(p.current_year||p.next_year||"—")+" · এই ব্যাচে "+Number(p.last_batch_found||0)+"টি · মোট পাওয়া "+Number(p.found_total||0)+" · TMDB পোস্ট "+Number(d.tmdb_movies||0)+" · বিস্তারিত বাকি "+Number(d.queue_remaining||0)+" · শেষ কাজ: "+(p.last_batch_at?new Date(p.last_batch_at).toLocaleString():"এখনো শুরু হয়নি");
  }else if(d.summary){discoveryStatus.textContent="TMDB সংযুক্ত · শেষ Sync: "+new Date(d.last_sync).toLocaleString()+" · মুভি "+Number(d.tmdb_movies||d.summary.synced||0)+" · বিস্তারিত বাকি "+d.queue_remaining+" · ক্যাটালগ ব্যাচ শুরু হয়নি।"}
  else discoveryStatus.textContent="TMDB সংযুক্ত · ক্যাটালগ এখনো শুরু হয়নি। Sync চাপুন।";
  if(d.upcoming_sync){const u=d.upcoming_sync;discoveryStatus.textContent+=" · Upcoming Sync: "+new Date(u.checked_at).toLocaleString()+" · পাওয়া "+Number(u.found||0)+" · যোগ/আপডেট "+Number(u.imported||0)+(u.errors?.length?" · Feed error "+u.errors.length:" · Feed OK")}
 }catch(e){discoveryStatus.textContent="Discovery status পাওয়া যায়নি: "+e.message}
}
syncDiscovery?.addEventListener("click",async()=>{
 syncDiscovery.disabled=true;discoveryStatus.textContent="TMDB থেকে মুভির তথ্য সংগ্রহ হচ্ছে…";
 try{const d=await api("/api/admin/discovery/sync",{method:"POST",body:"{}"});discoveryStatus.textContent="Sync সম্পন্ন · মোট "+d.total+" · বিস্তারিত সম্পন্ন "+d.enriched+" · বিস্তারিত বাকি "+d.queued_remaining;await loadMovies()}
 catch(e){discoveryStatus.textContent=e.message}
 finally{syncDiscovery.disabled=false;await refreshDiscoveryStatus()}
});
refreshDiscoveryStatus();
setInterval(refreshDiscoveryStatus,30000);

const trailerBackfillStatus=$("#trailerBackfillStatus");
function dhakaDateKey(value){if(!value)return "";const raw=String(value);const parsed=new Date(/(?:Z|[+-][0-9]{2}:?[0-9]{2})$/i.test(raw)?raw:raw.replace(" ","T")+"Z");if(Number.isNaN(parsed.getTime()))return "";return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Dhaka",year:"numeric",month:"2-digit",day:"2-digit"}).format(parsed)}
function renderAdminDailyReport(trailerState){const countEl=$("#adminTodayCount"),listEl=$("#adminTodayMovies"),trailerEl=$("#adminTrailerSummary");if(!countEl||!listEl)return;const all=movieList?._items||[],today=dhakaDateKey(new Date().toISOString()),todayItems=all.filter(m=>dhakaDateKey(m.created_at)===today).sort((a,b)=>String(b.created_at||"").localeCompare(String(a.created_at||"")));countEl.textContent="আজকের পোস্ট: "+todayItems.length+"টি · মোট পোস্ট: "+all.length+"টি";listEl.innerHTML=todayItems.length?todayItems.slice(0,30).map((m,i)=>'<div class="adminTodayMovie"><span>'+String(i+1)+'. '+movieEsc(m.title||"Untitled")+'</span><small>'+movieEsc([m.release_year,m.category].filter(Boolean).join(" · "))+'</small></div>').join("")+(todayItems.length>30?'<p class="hint">আরও '+(todayItems.length-30)+'টি মুভি আজ যোগ হয়েছে।</p>':""):"<p>আজ এখনো কোনো নতুন পোস্ট নেই।</p>";if(trailerEl&&trailerState)trailerEl.textContent="ট্রেলার: পরীক্ষা "+Number(trailerState.processed||0)+" · নতুন/বিকল্প "+Number(trailerState.updated||0)+" · ঠিক আছে "+Number(trailerState.valid||0)+" · পাওয়া যায়নি "+Number(trailerState.not_found||0)+" · ত্রুটি "+Number(trailerState.failed||0)+" · বাকি "+Number(trailerState.remaining||0)}
$("#refreshAdminReport")?.addEventListener("click",async()=>{await loadMovies();await refreshTrailerBackfillStatus()});
function showTrailerBackfillStatus(d){
 if(!trailerBackfillStatus)return;
 if(!d.configured){trailerBackfillStatus.textContent="TMDB API Key পাওয়া যায়নি। Cloudflare Worker Secret TMDB_API_KEY পরীক্ষা করুন।";return}
 trailerBackfillStatus.textContent="মোট "+Number(d.total||0)+" · পরীক্ষা হয়েছে "+Number(d.processed||0)+" · নতুন/বিকল্প Trailer "+Number(d.updated||0)+" · ঠিক আছে "+Number(d.valid||0)+" · পাওয়া যায়নি "+Number(d.not_found||0)+" · ত্রুটি "+Number(d.failed||0)+" · বাকি "+Number(d.remaining||0)+(d.completed?" · এই ব্যাচ সম্পন্ন":" · স্বয়ংক্রিয় পরীক্ষা চলবে");
}
async function refreshTrailerBackfillStatus(){if(!trailerBackfillStatus)return;try{const state=await api("/api/admin/trailers/backfill/status");showTrailerBackfillStatus(state);renderAdminDailyReport(state)}catch(e){trailerBackfillStatus.textContent="Trailer status পাওয়া যায়নি: "+e.message}}
refreshTrailerBackfillStatus();
setInterval(refreshTrailerBackfillStatus,30000);



// Quick Video Link: attach a video URL without opening the full movie editor.
(function(){
 const manager=document.querySelector(".movieManager");if(!manager)return;
 const box=document.createElement("section");box.className="quickVideoManager";
 box.style.cssText="margin:18px 0;padding:18px;border:1px solid #71313b;border-radius:14px;background:#171114";
 box.innerHTML='<h3 style="margin:0 0 6px">Quick Video Link</h3><p style="margin:0 0 14px;color:#aaa">মুভির বিস্তারিত Edit না করেই শুধু ভিডিও লিংক যুক্ত করুন। Enter চাপলেই Play ও Download দুটোতেই সেভ হবে।</p><label>মুভির নাম লিখে খুঁজুন<input id="quickVideoSearch" type="search" placeholder="মুভির নাম লিখুন…" style="width:100%;margin-top:6px"></label><label style="display:block;margin-top:10px">মুভি নির্বাচন করুন<select id="quickVideoMovie" style="width:100%;margin-top:6px"><option value="">মুভি নির্বাচন করুন</option></select></label><label style="display:block;margin-top:12px">Video URL<input id="quickVideoUrl" type="url" placeholder="http://172.16.50.14/path/movie.mp4" style="width:100%;margin-top:6px" autocomplete="url"></label><p id="quickVideoMessage" class="message" role="status"></p><button type="button" id="quickVideoSave">Save Video Link</button>';
 manager.parentNode.insertBefore(box,manager);
 const select=box.querySelector("#quickVideoMovie"),search=box.querySelector("#quickVideoSearch"),url=box.querySelector("#quickVideoUrl"),msg=box.querySelector("#quickVideoMessage"),save=box.querySelector("#quickVideoSave");
 function populate(){
  const items=(movieList?._items||[]).filter(m=>!String(m.play_url||"").trim()&&String(m.title||"").toLowerCase().includes(search.value.trim().toLowerCase())),chosen=select.value;
  select.innerHTML='<option value="">মুভি নির্বাচন করুন</option>'+items.map(m=>'<option value="'+movieEsc(m.id)+'">'+movieEsc(m.title)+(m.release_year?' ('+movieEsc(m.release_year)+')':'')+'</option>').join("");
  if(items.some(m=>m.id===chosen))select.value=chosen;
 }
 const oldLoadMovies=loadMovies;
 loadMovies=async function(){await oldLoadMovies();populate()};
 async function saveLink(){
  const id=select.value,value=url.value.trim(),m=(movieList?._items||[]).find(x=>x.id===id);
  if(!m){msg.textContent="আগে একটি মুভি নির্বাচন করুন।";select.focus();return}
  if(!value){msg.textContent="ভিডিও URL দিন।";url.focus();return}
  try{const parsed=new URL(value);if(!["http:","https:"].includes(parsed.protocol))throw Error("শুধু http বা https লিংক দেওয়া যাবে।")}catch(e){msg.textContent=e.message||"সঠিক Video URL দিন।";url.focus();return}
  save.disabled=true;msg.textContent="লিংক সেভ হচ্ছে…";
  try{
   await api("/api/admin/movies/"+encodeURIComponent(id),{method:"PUT",body:JSON.stringify({title:m.title,release_year:m.release_year??"",category:m.category??"",poster_url:m.poster_url??"",description:m.description??"",source_key:m.source_key??"",video_url:value})});
   msg.textContent="সফল! Play ও Download লিংক সেভ হয়েছে। মুভিটি Quick Video Link তালিকা থেকে সরানো হয়েছে।";url.value="";await loadMovies();populate();select.value="";
  }catch(e){msg.textContent="সেভ হয়নি: "+e.message}
  finally{save.disabled=false}
 }
 search.addEventListener("input",populate);
 save.addEventListener("click",saveLink);
 url.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();saveLink()}});
 populate();
})();

const movieRequestList=$("#movieRequestList"),movieRequestMessage=$("#movieRequestMessage");
async function loadMovieRequests(){if(!movieRequestList)return;movieRequestList.innerHTML="<p>লোড হচ্ছে…</p>";try{const d=await api("/api/admin/movie-requests");const items=d.requests||[];movieRequestList._items=items;if(!items.length){movieRequestList.innerHTML="<p>এখনো কোনো রিকোয়েস্ট আসেনি।</p>";return}movieRequestList.innerHTML=items.map(r=>'<article class="adminMovie requestCard"><div><strong>'+movieEsc(r.movie_title)+' ('+movieEsc(r.release_year||"Year N/A")+')</strong><small>কাস্টমার: '+movieEsc(r.customer_name)+' · '+movieEsc(r.mobile_number)+' · ID: '+movieEsc(r.user_id)+'</small><small>Director: '+movieEsc(r.director||"—")+' · Cast: '+movieEsc(r.cast_names||"—")+' · Language: '+movieEsc(r.language||"—")+'</small><small>'+movieEsc(r.notes||"")+'</small><small>Email: '+movieEsc(r.email_status)+(r.email_error?' · '+movieEsc(r.email_error):"")+' · Submitted: '+movieEsc(r.created_at)+'</small></div><div class="movieButtons"><select data-request-status="'+movieEsc(r.id)+'"><option value="pending" '+(r.status==="pending"?"selected":"")+'>Pending</option><option value="approved" '+(r.status==="approved"?"selected":"")+'>Approved</option><option value="rejected" '+(r.status==="rejected"?"selected":"")+'>Rejected</option><option value="completed" '+(r.status==="completed"?"selected":"")+'>Completed</option></select></div></article>').join("")}catch(e){movieRequestList.innerHTML="<p>"+movieEsc(e.message)+"</p>"}}
$("#refreshMovieRequests")?.addEventListener("click",loadMovieRequests);
movieRequestList?.addEventListener("change",async e=>{const el=e.target.closest("[data-request-status]");if(!el)return;try{await api("/api/admin/movie-requests/"+encodeURIComponent(el.dataset.requestStatus),{method:"PATCH",body:JSON.stringify({status:el.value})});movieRequestMessage.textContent="রিকোয়েস্টের অবস্থা আপডেট হয়েছে।"}catch(x){movieRequestMessage.textContent=x.message}});
const priorShowForRequests=show;show=async()=>{await priorShowForRequests();await loadMovies();await loadMovieRequests();await refreshTrailerBackfillStatus()};
