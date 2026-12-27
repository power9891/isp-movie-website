const grid = document.querySelector("#movies");
const count = document.querySelector("#count");
const search = document.querySelector("#search");
let movies = [];

function render(items) {
  count.textContent = `${items.length}টি মুভি`;
  if (!items.length) {
    grid.innerHTML = '<p class="muted">এখনো কোনো মুভি যোগ করা হয়নি।</p>';
    return;
  }
  grid.innerHTML = items.map(m => `
    <article class="movie">
      <div class="poster">${m.poster_url ? `<img src="${escapeAttr(m.poster_url)}" alt="">` : "POSTER"}</div>
      <div class="movie-info">
        <h3>${escapeHtml(m.title)}</h3>
        <small>${escapeHtml([m.release_year, m.category].filter(Boolean).join(" · "))}</small>
        <div class="actions">
          ${m.play_url ? `<a href="${escapeAttr(m.play_url)}" target="_blank" rel="noopener">Play</a>` : ""}
          ${m.download_url ? `<a class="secondary" href="${escapeAttr(m.download_url)}">Download</a>` : ""}
        </div>
      </div>
    </article>`).join("");
}
function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function escapeAttr(s=""){return escapeHtml(s);}
async function start(){
  try {
    const [movieRes, tvRes] = await Promise.all([fetch("/api/movies"), fetch("/api/settings/live-tv")]);
    if (movieRes.ok) movies = (await movieRes.json()).movies || [];
    if (tvRes.ok) { const tv = await tvRes.json(); document.querySelector("#liveTv").href = tv.url; }
    render(movies);
  } catch {
    grid.innerHTML = '<p class="muted">সার্ভার থেকে মুভি তালিকা পাওয়া যায়নি। সেটআপ সম্পন্ন হলে এখানে মুভি দেখা যাবে।</p>';
    count.textContent = "সংযোগ হয়নি";
  }
}
search.addEventListener("input", () => {
  const q = search.value.trim().toLowerCase();
  render(movies.filter(m => String(m.title).toLowerCase().includes(q)));
});
start();
