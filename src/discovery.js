const API="https://api.themoviedb.org/3";
const IMAGE="https://image.tmdb.org/t/p/w500";
const LISTS=["popular","upcoming","now_playing","top_rated"];
const YEAR_LIST=[2024,2025,2026];
const langLabel={hi:"Hindi",bn:"Bangla",en:"English"};
const id=()=>crypto.randomUUID();
const clean=(v,n=4000)=>typeof v==="string"?v.trim().slice(0,n):"";
function category(lang){return langLabel[lang]||"International"}
async function tmdb(path,key){const u=new URL(API+path);u.searchParams.set("api_key",key);u.searchParams.set("language","en-US");u.searchParams.set("include_video_language","hi,en,null");const r=await fetch(u,{headers:{accept:"application/json"},signal:AbortSignal.timeout(12000)});if(!r.ok)throw new Error("TMDB API returned HTTP "+r.status);return r.json()}
function upsertMovie(db,m,detail,origin){const credits=detail.credits||{},cast=(credits.cast||[]).slice(0,12).map(x=>({name:clean(x.name,120),character:clean(x.character,120),profile:x.profile_path?IMAGE.replace("/w500","/w185")+x.profile_path:null}));const director=(credits.crew||[]).find(x=>x.job==="Director")?.name||null;const genres=(detail.genres||[]).map(x=>typeof x==="string"?x:x.name).filter(Boolean);const year=Number(String(m.release_date||detail.release_date||"").slice(0,4))||null;const title=clean(m.title||detail.title,200);const movieCategory=m.category==="Dual Audio"?"Dual Audio":category(lang);if(!title||!detail.id)return false;const fingerprint="tmdb:"+detail.id;const poster=m.poster_path||detail.poster_path;const backdrop=m.backdrop_path||detail.backdrop_path;const videoList=detail.videos?.results||[];const desiredVideoLang=movieCategory==="Dual Audio"?"hi":lang==="hi"?"hi":lang==="en"?"en":lang;const trailer=(videoList.find(v=>v.site==="YouTube"&&v.type==="Trailer"&&v.official&&v.iso_639_1===desiredVideoLang)||videoList.find(v=>v.site==="YouTube"&&v.type==="Trailer"&&v.iso_639_1===desiredVideoLang)||videoList.find(v=>v.site==="YouTube"&&v.type==="Trailer"&&v.official)||videoList.find(v=>v.site==="YouTube"&&v.type==="Trailer"))?.key;const imdbId=detail.external_ids?.imdb_id||null;const lang=detail.original_language||m.original_language||"";
return db.prepare(`INSERT INTO movies(id,title,release_year,category,poster_url,description,play_url,download_url,trailer_url,fingerprint,tmdb_id,imdb_id,original_language,cast_json,director,genres_json,release_date,popularity,vote_average,backdrop_url,source_provider,source_key,metadata_updated_at)
VALUES(?,?,?,?,?,?,NULL,NULL,?,?,?,?,?,?,?,?,?,?,?,?,?,?,CURRENT_TIMESTAMP)
ON CONFLICT(fingerprint) WHERE fingerprint IS NOT NULL DO UPDATE SET title=excluded.title,release_year=excluded.release_year,category=excluded.category,poster_url=excluded.poster_url,description=excluded.description,trailer_url=COALESCE(excluded.trailer_url,movies.trailer_url),tmdb_id=excluded.tmdb_id,imdb_id=COALESCE(excluded.imdb_id,movies.imdb_id),original_language=excluded.original_language,cast_json=CASE WHEN excluded.cast_json='[]' THEN movies.cast_json ELSE excluded.cast_json END,director=COALESCE(excluded.director,movies.director),genres_json=CASE WHEN excluded.genres_json='[]' THEN movies.genres_json ELSE excluded.genres_json END,release_date=excluded.release_date,popularity=excluded.popularity,vote_average=excluded.vote_average,backdrop_url=COALESCE(excluded.backdrop_url,movies.backdrop_url),source_provider=excluded.source_provider,metadata_updated_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP`)
.bind(id(),title,year,movieCategory,poster?IMAGE+poster:null,clean(detail.overview,5000),trailer?"https://www.youtube.com/watch?v="+trailer:null,fingerprint,String(detail.id),imdbId,lang,JSON.stringify(cast),director,JSON.stringify(genres),detail.release_date||m.release_date||null,Number(detail.popularity||m.popularity)||0,Number(detail.vote_average||m.vote_average)||0,backdrop?"https://image.tmdb.org/t/p/w1280"+backdrop:null ,"TMDB","tmdb");}
export async function enrichMovieQueue(env,limit=20){
 const key=env.TMDB_API_KEY;if(!key)return {done:0,skipped:true};
 const db=env.DB;const max=Math.max(1,Math.min(25,Number(limit)||20));
 const {results=[]}=await db.prepare("SELECT tmdb_id FROM movie_metadata_queue WHERE status='queued' ORDER BY priority,created_at LIMIT ?").bind(max).all();
 if(!results.length)return {done:0,remaining:0};
 const fetched=await Promise.all(results.map(async row=>{try{const detail=await tmdb("/movie/"+row.tmdb_id+"?append_to_response=credits,videos,external_ids",key);const existing=await db.prepare("SELECT category FROM movies WHERE tmdb_id=? LIMIT 1").bind(String(row.tmdb_id)).first();if(existing?.category==="Dual Audio")detail.category="Dual Audio";return {tmdb_id:row.tmdb_id,statement:upsertMovie(db,detail,detail,"detail"),ok:true}}catch{return {tmdb_id:row.tmdb_id,ok:false}}}));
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
 const groups={},candidates=new Map();
 for(const list of LISTS){const data=await tmdb("/movie/"+list,key);groups[list]=data.results||[];for(const m of groups[list])candidates.set(m.id,m)}
 for(const year of YEAR_LIST){const data=await tmdb("/discover/movie?sort_by=popularity.desc&primary_release_year="+year+"&include_adult=false",key);groups[String(year)]=data.results||[];for(const m of groups[String(year)])candidates.set(m.id,m)}
 const basicStatements=[...candidates.values()].map(m=>{const basic={...m,genres:(m.genre_ids||[]).map(x=>genreMap.get(x)).filter(Boolean)};return upsertMovie(db,basic,basic,"list")}).filter(Boolean);
 for(let i=0;i<basicStatements.length;i+=80)await db.batch(basicStatements.slice(i,i+80));
 const priorityIds=new Set();
 const take=(name,limit)=>{let n=0;for(const m of groups[name]||[]){if(priorityIds.has(m.id))continue;priorityIds.add(m.id);if(++n>=limit)break}};
 take("popular",5);take("upcoming",5);take("now_playing",4);take("top_rated",4);for(const year of YEAR_LIST)take(String(year),1);
 const queueStatements=[...candidates.values()].map(m=>db.prepare("INSERT INTO movie_metadata_queue(tmdb_id,priority,status,attempts) VALUES(?,?, 'queued',0) ON CONFLICT(tmdb_id) DO UPDATE SET priority=MIN(movie_metadata_queue.priority,excluded.priority),status='queued',attempts=0,last_error=NULL").bind(String(m.id),priorityIds.has(m.id)?0:1));
 for(let i=0;i<queueStatements.length;i+=80)await db.batch(queueStatements.slice(i,i+80));
 const stamp=new Date().toISOString();
 await db.prepare("INSERT INTO site_settings(key,value) VALUES('tmdb_last_sync_at',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(stamp).run();
 await db.prepare("INSERT INTO site_settings(key,value) VALUES('tmdb_last_sync_summary',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(JSON.stringify({synced:candidates.size,queued:candidates.size,at:stamp})).run();
 return {ok:true,synced:candidates.size,queued:candidates.size,total:candidates.size,at:stamp};
}
export async function handleMovieDiscovery(req,env,url){const db=env.DB;if(url.pathname==="/api/admin/discovery/status"&&req.method==="GET"){const last=await db.prepare("SELECT value FROM site_settings WHERE key='tmdb_last_sync_at'").first();const summary=await db.prepare("SELECT value FROM site_settings WHERE key='tmdb_last_sync_summary'").first();const queue=await db.prepare("SELECT COUNT(*) AS total FROM movie_metadata_queue WHERE status='queued'").first();return new Response(JSON.stringify({configured:!!env.TMDB_API_KEY,last_sync:last?.value||null,summary:summary?.value?JSON.parse(summary.value):null,queue_remaining:Number(queue?.total)||0,provider:"TMDB"}),{headers:{"content-type":"application/json","cache-control":"no-store"}})}
if(url.pathname==="/api/admin/discovery/sync"&&req.method==="POST"){if(!env.TMDB_API_KEY)return new Response(JSON.stringify({error:"TMDB_API_KEY secret is not configured in Cloudflare Worker."}),{status:503,headers:{"content-type":"application/json"}});try{const sync=await runMovieDiscovery(env,true);const enrichment=await enrichMovieQueue(env,20);return new Response(JSON.stringify({...sync,enriched:enrichment.done,queued_remaining:enrichment.remaining}),{headers:{"content-type":"application/json","cache-control":"no-store"}})}catch(e){return new Response(JSON.stringify({error:e.message||"Movie discovery failed"}),{status:502,headers:{"content-type":"application/json"}})}}return null}
