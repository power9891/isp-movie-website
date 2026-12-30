const API="https://api.themoviedb.org/3";
const IMAGE="https://image.tmdb.org/t/p/w500";
const LISTS=["popular","upcoming","now_playing","top_rated"];
const FIRST_CATALOG_YEAR=1990;
const DISCOVERY_PAGES_PER_YEAR=2;
// Curated pre-1990 classics: search TMDB by title and release year so these
// landmark films remain discoverable even when they fall outside yearly pages.
const PRE_1990_CLASSICS=[
 ["Mother India",1957],["Pather Panchali",1955],["Aparajito",1956],["Mughal-e-Azam",1960],
 ["Guide",1965],["Anand",1971],["Sholay",1975],["Deewaar",1975],["Amar Akbar Anthony",1977],
 ["Don",1978],["Gol Maal",1979],["Umrao Jaan",1981],["Jaane Bhi Do Yaaro",1983],
 ["Saaransh",1984],["Maine Pyar Kiya",1989],["Casablanca",1942],["The Wizard of Oz",1939],
 ["It's a Wonderful Life",1946],["12 Angry Men",1957],["The Bridge on the River Kwai",1957],
 ["Psycho",1960],["The Sound of Music",1965],["2001: A Space Odyssey",1968],
 ["The Godfather",1972],["The Godfather Part II",1974],["Jaws",1975],["Rocky",1976],
 ["Star Wars",1977],["Alien",1979],["The Shining",1980],["E.T. the Extra-Terrestrial",1982],
 ["Blade Runner",1982],["Scarface",1983],["Back to the Future",1985],["Aliens",1986],
 ["The Princess Bride",1987],["Cinema Paradiso",1988],["Die Hard",1988],["My Neighbor Totoro",1988]
];
function discoveryYears(){const current=new Date().getUTCFullYear();return Array.from({length:Math.max(0,current-FIRST_CATALOG_YEAR+1)},(_,i)=>FIRST_CATALOG_YEAR+i)}
const langLabel={hi:"Hindi",bn:"Bangla",en:"English",ta:"Tamil",te:"Telugu",ml:"Malayalam",kn:"Kannada",pa:"Punjabi",ur:"Urdu",ko:"Korean",ja:"Japanese",zh:"Chinese",es:"Spanish",fr:"French"};
const id=()=>crypto.randomUUID();
const clean=(v,n=4000)=>typeof v==="string"?v.trim().slice(0,n):"";
function category(lang){return langLabel[lang]||"International"}
async function tmdb(path,key){const u=new URL(API+path);u.searchParams.set("api_key",key);u.searchParams.set("language","en-US");u.searchParams.set("include_video_language","hi,en,bn,ta,te,ml,kn,ko,ja,zh,es,fr,null");const r=await fetch(u,{headers:{accept:"application/json"},signal:AbortSignal.timeout(12000)});if(!r.ok)throw new Error("TMDB API returned HTTP "+r.status);return r.json()}
async function trailerTmdb(path,key){const u=new URL(API+path);u.searchParams.set("api_key",key);u.searchParams.set("language","en-US");u.searchParams.set("include_video_language","hi,en,bn,ta,te,ml,kn,ko,ja,zh,es,fr,null");const r=await fetch(u,{headers:{accept:"application/json"},signal:AbortSignal.timeout(8000)});if(!r.ok)throw new Error("TMDB API returned HTTP "+r.status);return r.json()}
function upsertMovie(db,m,detail,origin){const credits=detail.credits||{},cast=(credits.cast||[]).slice(0,12).map(x=>({name:clean(x.name,120),character:clean(x.character,120),profile:x.profile_path?IMAGE.replace("/w500","/w185")+x.profile_path:null}));const director=(credits.crew||[]).find(x=>x.job==="Director")?.name||null;const genres=(detail.genres||[]).map(x=>typeof x==="string"?x:x.name).filter(Boolean);const year=Number(String(m.release_date||detail.release_date||"").slice(0,4))||null;const title=clean(m.title||detail.title,200);const lang=detail.original_language||m.original_language||"";const movieCategory=m.category==="Dual Audio"?"Dual Audio":category(lang);if(!title||!detail.id)return false;const fingerprint="tmdb:"+detail.id;const poster=m.poster_path||detail.poster_path;const backdrop=m.backdrop_path||detail.backdrop_path;const videoList=detail.videos?.results||[];const desiredVideoLang=movieCategory==="Dual Audio"?"hi":lang==="hi"?"hi":lang==="en"?"en":lang;const trailer=(videoList.find(v=>v.site==="YouTube"&&v.type==="Trailer"&&v.official&&v.iso_639_1===desiredVideoLang)||videoList.find(v=>v.site==="YouTube"&&v.type==="Trailer"&&v.iso_639_1===desiredVideoLang)||videoList.find(v=>v.site==="YouTube"&&v.type==="Trailer"&&v.official)||videoList.find(v=>v.site==="YouTube"&&v.type==="Trailer"))?.key;const imdbId=detail.external_ids?.imdb_id||null;
return db.prepare(`INSERT INTO movies(id,title,release_year,category,poster_url,description,play_url,download_url,trailer_url,fingerprint,tmdb_id,imdb_id,original_language,cast_json,director,genres_json,release_date,popularity,vote_average,backdrop_url,source_provider,source_key,metadata_updated_at)
VALUES(?,?,?,?,?,?,NULL,NULL,?,?,?,?,?,?,?,?,?,?,?,?,?,?,CURRENT_TIMESTAMP)
ON CONFLICT(fingerprint) WHERE fingerprint IS NOT NULL DO UPDATE SET title=excluded.title,release_year=excluded.release_year,category=excluded.category,poster_url=excluded.poster_url,description=excluded.description,trailer_url=COALESCE(excluded.trailer_url,movies.trailer_url),tmdb_id=excluded.tmdb_id,imdb_id=COALESCE(excluded.imdb_id,movies.imdb_id),original_language=excluded.original_language,cast_json=CASE WHEN excluded.cast_json='[]' THEN movies.cast_json ELSE excluded.cast_json END,director=COALESCE(excluded.director,movies.director),genres_json=CASE WHEN excluded.genres_json='[]' THEN movies.genres_json ELSE excluded.genres_json END,release_date=excluded.release_date,popularity=excluded.popularity,vote_average=excluded.vote_average,backdrop_url=COALESCE(excluded.backdrop_url,movies.backdrop_url),source_provider=excluded.source_provider,metadata_updated_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP`)
.bind(id(),title,year,movieCategory,poster?IMAGE+poster:null,clean(detail.overview,5000),trailer?"https://www.youtube.com/watch?v="+trailer:null,fingerprint,String(detail.id),imdbId,lang,JSON.stringify(cast),director,JSON.stringify(genres),detail.release_date||m.release_date||null,Number(detail.popularity||m.popularity)||0,Number(detail.vote_average||m.vote_average)||0,backdrop?"https://image.tmdb.org/t/p/w1280"+backdrop:null ,"TMDB","tmdb");}
export async function enrichMovieQueue(env,limit=20){
 const key=env.TMDB_API_KEY;if(!key)return {done:0,skipped:true};
 const db=env.DB;const max=Math.max(1,Math.min(25,Number(limit)||20));
 const {results=[]}=await db.prepare("SELECT tmdb_id FROM movie_metadata_queue WHERE status='queued' ORDER BY priority,created_at LIMIT ?").bind(max).all();
 if(!results.length)return {done:0,remaining:0};
 const fetched=await Promise.all(results.map(async row=>{try{const detail=await tmdb("/movie/"+row.tmdb_id+"?append_to_response=credits,videos,external_ids",key);const blocked=await db.prepare("SELECT key FROM site_settings WHERE key=? LIMIT 1").bind("deleted_movie_tmdb:"+String(row.tmdb_id)).first();if(blocked)return {tmdb_id:row.tmdb_id,ok:true,deleted:true};const existing=await db.prepare("SELECT category FROM movies WHERE tmdb_id=? LIMIT 1").bind(String(row.tmdb_id)).first();if(existing?.category==="Dual Audio")detail.category="Dual Audio";return {tmdb_id:row.tmdb_id,statement:upsertMovie(db,detail,detail,"detail"),ok:true}}catch{return {tmdb_id:row.tmdb_id,ok:false}}}));
 const good=fetched.filter(x=>x.ok&&x.statement);if(good.length)await db.batch(good.map(x=>x.statement));
 const queueUpdates=fetched.map(x=>x.ok?db.prepare("DELETE FROM movie_metadata_queue WHERE tmdb_id=?").bind(x.tmdb_id):db.prepare("UPDATE movie_metadata_queue SET attempts=attempts+1,status=CASE WHEN attempts>=2 THEN 'failed' ELSE 'queued' END,last_error='TMDB detail request failed' WHERE tmdb_id=?").bind(x.tmdb_id));
 if(queueUpdates.length)await db.batch(queueUpdates);
 const remaining=await db.prepare("SELECT COUNT(*) AS total FROM movie_metadata_queue WHERE status='queued'").first();
 return {done:good.length,failed:fetched.length-good.length,remaining:Number(remaining?.total)||0};
}
export async function runMovieDiscovery(env,force=false){
 const key=env.TMDB_API_KEY;if(!key)return {ok:false,skipped:true,reason:"TMDB_API_KEY is not configured"};
 const db=env.DB;const last=await db.prepare("SELECT value FROM site_settings WHERE key='tmdb_last_sync_at'").first();
 if(!force&&last?.value&&Date.now()-Date.parse(last.value)<20*60*60*1000)return {ok:true,skipped:true,reason:"Already synced in the last 20 hours"};
 const genreData=await tmdb("/genre/movie/list",key),genreMap=new Map((genreData.genres||[]).map(g=>[g.id,g.name]));
 const years=discoveryYears();const groups={},candidates=new Map();
 for(const list of LISTS){const data=await tmdb("/movie/"+list,key);groups[list]=data.results||[];for(const m of groups[list])candidates.set(m.id,m)}
 for(const year of years){groups[String(year)]=[];for(let page=1;page<=DISCOVERY_PAGES_PER_YEAR;page++){const data=await tmdb("/discover/movie?sort_by=popularity.desc&primary_release_year="+year+"&vote_count.gte=50&vote_average.gte=6.5&include_adult=false&page="+page,key);for(const m of data.results||[]){groups[String(year)].push(m);candidates.set(m.id,m)}}}
 groups.classics=[];
 const classicResults=await Promise.all(PRE_1990_CLASSICS.map(async ([title,year])=>{try{const data=await tmdb("/search/movie?query="+encodeURIComponent(title)+"&year="+year,key);const exact=(data.results||[]).find(m=>Number(String(m.release_date||"").slice(0,4))===year&&(String(m.title||"").toLowerCase()===title.toLowerCase()||String(m.original_title||"").toLowerCase()===title.toLowerCase()));return exact||(data.results||[]).find(m=>Number(String(m.release_date||"").slice(0,4))===year)||null}catch{return null}}));
 for(const movie of classicResults){if(movie){groups.classics.push(movie);candidates.set(movie.id,movie)}}
 const allowedCandidates=[];for(const candidate of candidates.values()){const blocked=await db.prepare("SELECT key FROM site_settings WHERE key=? LIMIT 1").bind("deleted_movie_tmdb:"+String(candidate.id)).first();if(!blocked)allowedCandidates.push(candidate)}const basicStatements=allowedCandidates.map(m=>{const basic={...m,genres:(m.genre_ids||[]).map(x=>genreMap.get(x)).filter(Boolean)};return upsertMovie(db,basic,basic,"list")}).filter(Boolean);
 for(let i=0;i<basicStatements.length;i+=80)await db.batch(basicStatements.slice(i,i+80));
 const priorityIds=new Set();
 const take=(name,limit)=>{let n=0;for(const m of groups[name]||[]){if(priorityIds.has(m.id))continue;priorityIds.add(m.id);if(++n>=limit)break}};
 take("popular",5);take("upcoming",5);take("now_playing",4);take("top_rated",4);take("classics",PRE_1990_CLASSICS.length);for(const year of years)take(String(year),2);
 const queueStatements=[...candidates.values()].map(m=>db.prepare("INSERT INTO movie_metadata_queue(tmdb_id,priority,status,attempts) VALUES(?,?, 'queued',0) ON CONFLICT(tmdb_id) DO UPDATE SET priority=MIN(movie_metadata_queue.priority,excluded.priority),status='queued',attempts=0,last_error=NULL").bind(String(m.id),priorityIds.has(m.id)?0:1));
 for(let i=0;i<queueStatements.length;i+=80)await db.batch(queueStatements.slice(i,i+80));
 const stamp=new Date().toISOString();
 await db.prepare("INSERT INTO site_settings(key,value) VALUES('tmdb_last_sync_at',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(stamp).run();
 await db.prepare("INSERT INTO site_settings(key,value) VALUES('tmdb_last_sync_summary',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(JSON.stringify({synced:candidates.size,queued:candidates.size,at:stamp})).run();
 return {ok:true,synced:candidates.size,queued:candidates.size,total:candidates.size,years:{from:FIRST_CATALOG_YEAR,to:new Date().getUTCFullYear()},historical_pages_per_year:DISCOVERY_PAGES_PER_YEAR,pre_1990_classics_found:groups.classics.length,at:stamp};
}


const TRAILER_BACKFILL_QUEUE="cinextrx_trailer_backfill_queue";
const TRAILER_BACKFILL_STATUS="cinextrx_trailer_backfill_status";
function trailerNorm(value){return String(value||"").normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim().replace(/\s+/g," ")}
async function readSetting(db,key){const row=await db.prepare("SELECT value FROM site_settings WHERE key=?").bind(key).first();return row?.value||null}
async function writeSetting(db,key,value){await db.prepare("INSERT INTO site_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(key,value).run()}
function matchMovieResult(results,movie){
 const target=trailerNorm(movie.title);if(!target)return null;
 const matches=(results||[]).filter(x=>trailerNorm(x.title)===target||trailerNorm(x.original_title)===target);
 if(!matches.length)return null;
 const year=Number(movie.release_year)||null;
 matches.sort((a,b)=>{
  if(!year)return Number(b.popularity||0)-Number(a.popularity||0);
  const ay=Number(String(a.release_date||"").slice(0,4))||9999,by=Number(String(b.release_date||"").slice(0,4))||9999;
  return Math.abs(ay-year)-Math.abs(by-year)||Number(b.popularity||0)-Number(a.popularity||0);
 });
 if(year){const candidateYear=Number(String(matches[0].release_date||"").slice(0,4));if(candidateYear&&Math.abs(candidateYear-year)>1)return null}
 return matches[0];
}
function selectTrailer(detail,movie){
 const videos=(detail.videos?.results||[]).filter(v=>v.site==="YouTube"&&v.type==="Trailer"&&v.key);
 if(!videos.length)return null;
 const category=String(movie.category||"").toLowerCase(),lang=String(movie.original_language||"").toLowerCase();
 const wanted=category.includes("bangla")||category.includes("bengali")?"bn":category.includes("hindi")||category.includes("dual")?"hi":category.includes("english")?"en":lang;
 videos.sort((a,b)=>{
  const score=v=>(v.official?20:0)+(v.iso_639_1===wanted?10:0)+(v.iso_639_1==="en"?2:0);
  return score(b)-score(a);
 });
 return videos[0]?.key||null;
}
async function youtubeTrailerIsPublic(key){
 try{const u="https://www.youtube.com/oembed?format=json&url="+encodeURIComponent("https://www.youtube.com/watch?v="+key);const r=await fetch(u,{headers:{accept:"application/json"},signal:AbortSignal.timeout(5000)});return r.ok}catch{return false}
}
async function findPublicTrailer(movie,key){
 const searchPath="/search/movie?query="+encodeURIComponent(movie.title)+(movie.release_year?"&year="+encodeURIComponent(movie.release_year):"");
 const search=await trailerTmdb(searchPath,key),match=matchMovieResult(search.results,movie);if(!match)return null;
 const detail=await trailerTmdb("/movie/"+match.id+"?append_to_response=videos",key);
 const videos=(detail.videos?.results||[]).filter(v=>v.site==="YouTube"&&v.type==="Trailer"&&v.key);
 const selected=selectTrailer(detail,movie);const ordered=selected?[...videos.filter(v=>v.key===selected),...videos.filter(v=>v.key!==selected)]:videos;
 for(const video of ordered.slice(0,4))if(await youtubeTrailerIsPublic(video.key))return "https://www.youtube.com/watch?v="+video.key;
 return null;
}
async function trailerBackfillStatus(db){
 const raw=await readSetting(db,TRAILER_BACKFILL_STATUS);let status={total:0,processed:0,updated:0,not_found:0,failed:0,completed:true};
 try{if(raw)status={...status,...JSON.parse(raw)}}catch{}
 const queueRaw=await readSetting(db,TRAILER_BACKFILL_QUEUE);let remaining=0;try{remaining=Array.isArray(JSON.parse(queueRaw||"[]"))?JSON.parse(queueRaw||"[]").length:0}catch{}
 return {...status,remaining,completed:remaining===0};
}
async function startTrailerBackfill(env){
 if(!env.TMDB_API_KEY)throw new Error("TMDB_API_KEY Secret সেট করা নেই।");
 const db=env.DB,existing=await trailerBackfillStatus(db);
 if(existing.remaining>0)return existing;
 const {results=[]}=await db.prepare("SELECT id FROM movies ORDER BY title").all();
 const ids=results.map(x=>x.id);
 const status={total:ids.length,processed:0,updated:0,not_found:0,failed:0,started_at:new Date().toISOString(),completed:ids.length===0};
 await db.batch([
  db.prepare("INSERT INTO site_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(TRAILER_BACKFILL_QUEUE,JSON.stringify(ids)),
  db.prepare("INSERT INTO site_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(TRAILER_BACKFILL_STATUS,JSON.stringify(status))
 ]);
 return {...status,remaining:ids.length};
}
async function runTrailerBackfill(env,limit=5){
 if(!env.TMDB_API_KEY)throw new Error("TMDB_API_KEY Secret সেট করা নেই।");
 const db=env.DB,raw=await readSetting(db,TRAILER_BACKFILL_QUEUE);let queue=[];
 try{queue=JSON.parse(raw||"[]")}catch{}
 const status=await trailerBackfillStatus(db);
 if(!queue.length)return status;
 const batch=queue.slice(0,Math.max(1,Math.min(5,Number(limit)||5))),outcomes=await Promise.all(batch.map(async movieId=>{
  try{
   const movie=await db.prepare("SELECT id,title,release_year,category,original_language FROM movies WHERE id=?").bind(movieId).first();
   if(!movie)return "not_found";
   const trailer=await findPublicTrailer(movie,env.TMDB_API_KEY);
   if(!trailer)return "not_found";
   // Deliberately update only trailer_url. Do not touch updated_at, source links,
   // Play/Download URLs, showcase ranking fields, or site settings.
   await db.prepare("UPDATE movies SET trailer_url=? WHERE id=?").bind(trailer,movieId).run();
   return "updated";
  }catch{return "failed"}
 }));
 const next=queue.slice(batch.length),nextStatus={...status,processed:Number(status.processed||0)+batch.length,updated:Number(status.updated||0)+outcomes.filter(x=>x==="updated").length,not_found:Number(status.not_found||0)+outcomes.filter(x=>x==="not_found").length,failed:Number(status.failed||0)+outcomes.filter(x=>x==="failed").length,completed:next.length===0,finished_at:next.length===0?new Date().toISOString():null};
 await db.batch([
  db.prepare("UPDATE site_settings SET value=? WHERE key=?").bind(JSON.stringify(next),TRAILER_BACKFILL_QUEUE),
  db.prepare("INSERT INTO site_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(TRAILER_BACKFILL_STATUS,JSON.stringify(nextStatus))
 ]);
 return {...nextStatus,remaining:next.length};
}

export async function handleMovieDiscovery(req,env,url){const db=env.DB;
if(url.pathname==="/api/admin/trailers/backfill/status"&&req.method==="GET")return new Response(JSON.stringify({configured:!!env.TMDB_API_KEY,...await trailerBackfillStatus(db)}),{headers:{"content-type":"application/json","cache-control":"no-store"}});
if(url.pathname==="/api/admin/trailers/backfill/start"&&req.method==="POST"){try{return new Response(JSON.stringify(await startTrailerBackfill(env)),{headers:{"content-type":"application/json","cache-control":"no-store"}})}catch(e){return new Response(JSON.stringify({error:e.message||"Trailer backfill could not start"}),{status:503,headers:{"content-type":"application/json"}})}}
if(url.pathname==="/api/admin/trailers/backfill/run"&&req.method==="POST"){try{return new Response(JSON.stringify(await runTrailerBackfill(env,5)),{headers:{"content-type":"application/json","cache-control":"no-store"}})}catch(e){return new Response(JSON.stringify({error:e.message||"Trailer backfill failed"}),{status:503,headers:{"content-type":"application/json"}})}}
if(url.pathname==="/api/admin/discovery/status"&&req.method==="GET"){const last=await db.prepare("SELECT value FROM site_settings WHERE key='tmdb_last_sync_at'").first();const summary=await db.prepare("SELECT value FROM site_settings WHERE key='tmdb_last_sync_summary'").first();const queue=await db.prepare("SELECT COUNT(*) AS total FROM movie_metadata_queue WHERE status='queued'").first();return new Response(JSON.stringify({configured:!!env.TMDB_API_KEY,last_sync:last?.value||null,summary:summary?.value?JSON.parse(summary.value):null,queue_remaining:Number(queue?.total)||0,provider:"TMDB"}),{headers:{"content-type":"application/json","cache-control":"no-store"}})}
if(url.pathname==="/api/admin/discovery/sync"&&req.method==="POST"){if(!env.TMDB_API_KEY)return new Response(JSON.stringify({error:"TMDB_API_KEY secret is not configured in Cloudflare Worker."}),{status:503,headers:{"content-type":"application/json"}});try{const sync=await runMovieDiscovery(env,true);const enrichment=await enrichMovieQueue(env,20);return new Response(JSON.stringify({...sync,enriched:enrichment.done,queued_remaining:enrichment.remaining}),{headers:{"content-type":"application/json","cache-control":"no-store"}})}catch(e){return new Response(JSON.stringify({error:e.message||"Movie discovery failed"}),{status:502,headers:{"content-type":"application/json"}})}}return null}
