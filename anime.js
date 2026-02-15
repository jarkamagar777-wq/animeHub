document.addEventListener('DOMContentLoaded', () => {
	// Elements (will be assigned on DOMContentLoaded)
	let gridEl;
	let searchInput;
	let navTabs;
	let heroPlay;
    
	// UI wiring will be set up in init() after DOM is ready
	async function init() {
		// assign elements after DOM is ready
		gridEl = document.getElementById('animegrid');
		searchInput = document.querySelector('.search-input');
		navTabs = document.querySelectorAll('.nav-tab');
		heroPlay = document.querySelector('.play-btn');

		// wire UI events
		if (navTabs && navTabs.length) {
			navTabs.forEach(tab => tab.addEventListener('click', e => {
				e.preventDefault();
				navTabs.forEach(t => t.classList.remove('active'));
				tab.classList.add('active');
				activeFilter = tab.textContent.trim();
				renderGrid();
			}));
		}

		if (searchInput) searchInput.addEventListener('input', () => renderGrid());
		if (heroPlay) heroPlay.addEventListener('click', () => { if (allData[0]) openTrailer(allData[0]); });

		loadWatchlist();
		// fetch first 2 pages to have enough posters
		await fetchTop(1);
		await fetchTop(2);
		renderGrid();
		renderWatchListUI();
	}

	init();
});
const card = `<div class="anime-card">
                    <div class="anime-poster" style="background-image: url();"></div>
                    <div class="anime-info">
                        <div class="anime-title">Bleach</div>
                        <div class="anime-rating"><i class="fas fa-star"> 4.9</i></div>
                        <div class="anime-genre">Shinigami</div>

                    </div>
                 </div>`

async function loadAnime() {
	try {
		const response = await fetch("https://api.jikan.moe/v4/top/anime");
		if (!response.ok) throw new Error(`API error: ${response.status}`);
		const data = await response.json();
		console.log('loadAnime: received', Array.isArray(data.data) ? data.data.length : 0);

		const grid = document.getElementById('animegrid');
		if (!grid) return;
		grid.innerHTML = '';

		// create cards using DOM methods and preload images to catch load errors
		(data.data || []).forEach((anime) => {
			const genre = (anime.genres || []).map(g => g.name).join(', ');

			const card = document.createElement('div');
			card.className = 'anime-card';

			const poster = document.createElement('div');
			poster.className = 'anime-poster';
			poster.style.backgroundSize = 'cover';
			poster.style.backgroundPosition = 'center';
			poster.style.minHeight = '140px';

			// preload image so the browser reports load errors (avoids broken background images)
			const imgUrl = (anime.images && anime.images.jpg && (anime.images.jpg.image_url || '')) || '';
			if (imgUrl) {
				const tester = new Image();
				// optional crossOrigin if the server allows it
				try { tester.crossOrigin = 'anonymous'; } catch (e) {}
				tester.onload = () => { poster.style.backgroundImage = `url('${imgUrl}')`; };
				tester.onerror = () => { poster.style.backgroundImage = `url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="225"><rect width="100%" height="100%" fill="%230f0f23"/><text x="50%" y="50%" fill="%23aaa" font-size="18" dominant-baseline="middle" text-anchor="middle">No image</text></svg>')`; };
				tester.src = imgUrl;
			} else {
				poster.style.backgroundImage = `url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="225"><rect width="100%" height="100%" fill="%230f0f23"/><text x="50%" y="50%" fill="%23aaa" font-size="18" dominant-baseline="middle" text-anchor="middle">No image</text></svg>')`;
			}

			const info = document.createElement('div');
			info.className = 'anime-info';

			const title = document.createElement('div');
			title.className = 'anime-title';
			title.textContent = anime.title || 'Untitled';

			const rating = document.createElement('div');
			rating.className = 'anime-rating';
			rating.innerHTML = `<i class="fas fa-star"></i> ${anime.score || 'N/A'}`;

			const genreEl = document.createElement('div');
			genreEl.className = 'anime-genre';
			genreEl.textContent = genre;

			info.appendChild(title);
			info.appendChild(rating);
			info.appendChild(genreEl);

			card.appendChild(poster);
			card.appendChild(info);
			grid.appendChild(card);

			// click handler for each card
			card.addEventListener('click', function () {
				alert(`opening ${anime.title || 'unknown'}...`);
			});
		});

	} catch (err) {
		console.error('loadAnime error', err);
		// if API/image fetching fails, the appended clean module will attempt to load as well
	}
}

loadAnime();

/* ====================================================================
   AnimeHub Clean Append (non-destructive)
   - New, self-contained code appended below.
   - Does NOT modify existing globals or functions; uses its own namespace.
   - Provides a robust renderer as a fallback without altering previous code.
   ==================================================================== */

(function AnimeHub_Clean(){
	'use strict';

	const API_TOP = 'https://api.jikan.moe/v4/top/anime';
	const PLACEHOLDER = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="225"><rect width="100%" height="100%" fill="%230f0f23"/><text x="50%" y="50%" fill="%23aaa" font-size="18" dominant-baseline="middle" text-anchor="middle">No image</text></svg>';

	// Private state (doesn't touch globals used elsewhere)
	const S = {
		items: [],
		page: 1,
		filterType: 'Movie', // Movie or TV
		genre: null,
		query: '' ,
		watchlist: new Set()
	};

	const LS_KEY = 'animehub_clean_watch_v1';

	// DOM refs
	let refs = {};

	function qs(sel, root=document){ return root.querySelector(sel); }
	function qsa(sel, root=document){ return Array.from(root.querySelectorAll(sel)); }

	function loadLS(){ try{ const r = localStorage.getItem(LS_KEY); if(r) S.watchlist = new Set(JSON.parse(r)); }catch(e){S.watchlist=new Set();} }
	function saveLS(){ try{ localStorage.setItem(LS_KEY, JSON.stringify(Array.from(S.watchlist))); }catch(e){} }

	async function fetchPage(p){
		try{
			const r = await fetch(API_TOP + '?page=' + p);
			if(!r.ok) throw new Error('fetch failed');
			const j = await r.json();
			if(Array.isArray(j.data)) S.items = S.items.concat(j.data);
		}catch(e){ console.warn('AnimeHub_Clean fetch error', e); }
	}

	function ensureRefs(){
		refs.grid = refs.grid || qs('#animegrid');
		refs.search = refs.search || qs('.search-input');
		refs.nav = refs.nav || qsa('.nav-tab');
		refs.sidebarItems = refs.sidebarItems || qsa('.sidebar-item');
	}

	function clearGrid(){ if(refs.grid) refs.grid.innerHTML = ''; }

	function createCard(item){
		const card = document.createElement('div'); card.className='anime-card';
		const poster = document.createElement('div'); poster.className='anime-poster';
		const img = item.images && item.images.jpg && (item.images.jpg.large_image_url || item.images.jpg.image_url) || PLACEHOLDER;
		poster.style.backgroundImage = `url('${img}')`;
		poster.style.backgroundSize='cover'; poster.style.backgroundPosition='center'; poster.style.minHeight='140px';

		const info = document.createElement('div'); info.className='anime-info';
		const title = document.createElement('div'); title.className='anime-title'; title.textContent = item.title;
		const rating = document.createElement('div'); rating.className='anime-rating'; rating.innerHTML = `<i class="fas fa-star"></i> ${item.score||'N/A'}`;
		const genre = document.createElement('div'); genre.className='anime-genre'; genre.textContent = (item.genres||[]).map(g=>g.name).join(', ');

		const actions = document.createElement('div'); actions.style.marginTop='8px';
		const play = document.createElement('button'); play.className='btn btn-primary'; play.textContent='Play';
		play.addEventListener('click', ()=> openModal(item));
		const wl = document.createElement('button'); wl.className='btn btn-secondary'; wl.textContent = S.watchlist.has(item.mal_id)?'In Watchlist':'Add';
		wl.addEventListener('click', ()=>{ if(S.watchlist.has(item.mal_id)){ S.watchlist.delete(item.mal_id); wl.textContent='Add'; } else { S.watchlist.add(item.mal_id); wl.textContent='In Watchlist'; } saveLS(); renderWatchlist(); });
		actions.appendChild(play); actions.appendChild(wl);

		info.appendChild(title); info.appendChild(rating); info.appendChild(genre); info.appendChild(actions);
		card.appendChild(poster); card.appendChild(info);
		return card;
	}

	function matches(item){
		if(!item) return false;
		if(S.filterType && item.type && item.type.toLowerCase() !== S.filterType.toLowerCase()) return false;
		if(S.genre){ const list=(item.genres||[]).map(g=>g.name.toLowerCase()); if(!list.includes(S.genre.toLowerCase())) return false; }
		if(S.query){ if(!item.title.toLowerCase().includes(S.query.toLowerCase())) return false; }
		return true;
	}

	function render(){
		ensureRefs(); if(!refs.grid) return; clearGrid();
		const out = S.items.filter(matches);
		if(out.length===0){ const e=document.createElement('div'); e.textContent='No results'; e.style.color='#ccc'; refs.grid.appendChild(e); return; }
		out.forEach(i=> refs.grid.appendChild(createCard(i)) );
	}

	// simple modal
	let modal=null;
	function openModal(item){ closeModal(); modal=document.createElement('div'); Object.assign(modal.style,{position:'fixed',inset:0,background:'rgba(0,0,0,.8)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:9999}); const box=document.createElement('div'); Object.assign(box.style,{width:'90%',maxWidth:'800px',background:'#0f0f23',padding:'1rem',color:'#fff',borderRadius:'8px'}); const h=document.createElement('h2'); h.textContent=item.title; const p=document.createElement('p'); p.textContent=item.synopsis||'No description'; box.appendChild(h); box.appendChild(p); const close=document.createElement('button'); close.className='btn btn-secondary'; close.textContent='Close'; close.addEventListener('click', closeModal); box.appendChild(close); modal.appendChild(box); document.body.appendChild(modal); modal.addEventListener('click',(e)=>{ if(e.target===modal) closeModal(); }); document.addEventListener('keydown', onKey);
	}
	function closeModal(){ if(modal){ modal.remove(); modal=null; document.removeEventListener('keydown', onKey); } }
	function onKey(e){ if(e.key==='Escape') closeModal(); }

	function renderWatchlist(){ const sec = qsa('.sidebar-section').find(s=> (/watch list/i).test((s.querySelector('.sidebar-title')||{}).textContent||'')); if(!sec) return; let container=sec.querySelector('.vh_clean_watch'); if(!container){ container=document.createElement('div'); container.className='vh_clean_watch'; sec.appendChild(container);} container.innerHTML=''; if(S.watchlist.size===0){ container.textContent='No items'; container.style.color='#aaa'; return;} Array.from(S.watchlist).forEach(id=>{ const item=S.items.find(x=>x.mal_id===id); const el=document.createElement('div'); el.className='popular-item'; const p=document.createElement('div'); p.className='popular-poster'; p.style.backgroundImage = item && item.images && item.images.jpg && item.images.jpg.image_url ? `url('${item.images.jpg.image_url}')` : `url('${PLACEHOLDER}')`; const info=document.createElement('div'); info.className='popular-info'; const h4=document.createElement('h4'); h4.textContent=item?item.title:'Unknown'; const pp=document.createElement('p'); pp.textContent=item? (item.episodes?item.episodes+' eps':'') : ''; info.appendChild(h4); info.appendChild(pp); el.appendChild(p); el.appendChild(info); container.appendChild(el); }); }

	// wire sidebar items to set filters
	function wireSidebar(){ refs.sidebarItems.forEach(it=>{ const txt=(it.textContent||'').toLowerCase(); if(txt.includes('home')){ it.addEventListener('click', (e)=>{ e.preventDefault(); S.genre=null; S.filterType='Movie'; S.query=''; if(refs.search) refs.search.value=''; render(); }); } if(txt.includes('genre')){ it.addEventListener('click',(e)=>{ e.preventDefault(); // toggle genre list inside sidebar
			createGenreList(); }); } if(txt.includes('movies')){ it.addEventListener('click',(e)=>{ e.preventDefault(); S.filterType='Movie'; S.genre=null; render(); }); } if(txt.includes('recent')){ it.addEventListener('click',(e)=>{ e.preventDefault(); S.filterType='TV'; S.genre=null; render(); }); } }); }

	function createGenreList(){ const side = qs('.side-bar') || qs('.sidebar'); if(!side) return; let panel = side.querySelector('.vh_genre'); if(panel){ panel.remove(); return;} panel=document.createElement('div'); panel.className='vh_genre'; panel.style.marginTop='12px'; const counts={}; S.items.forEach(it=> (it.genres||[]).forEach(g=>{ const n=(g.name||'').trim(); if(n) counts[n]=(counts[n]||0)+1;})); const names=Object.keys(counts).sort((a,b)=>counts[b]-counts[a]).slice(0,30); names.forEach(n=>{ const b=document.createElement('button'); b.className='btn'; b.textContent=`${n} (${counts[n]})`; b.style.display='block'; b.style.width='100%'; b.style.marginBottom='6px'; b.addEventListener('click', ()=>{ S.genre=n; render(); }); panel.appendChild(b); }); side.appendChild(panel); }

	// header tabs and search
	function wireHeader(){ refs.nav.forEach(t=> t.addEventListener('click',(e)=>{ e.preventDefault(); const txt=(t.textContent||'').toLowerCase(); S.filterType = txt.includes('movie')? 'Movie':'TV'; render(); })); if(refs.search) refs.search.addEventListener('input',(e)=>{ S.query = e.target.value || ''; render(); }); }

	// bootstrap
	async function bootstrap(){ ensureRefs(); loadLS(); if(S.items.length===0){ await fetchPage(1); await fetchPage(2); } render(); renderWatchlist(); wireHeader(); wireSidebar(); }

	if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', bootstrap); else bootstrap();

	// expose for debugging
	window.AnimeHubClean = { state:S, refs, reload: async ()=>{ S.items=[]; await fetchPage(1); render(); } };

})();

/* ====================================================================
   AnimeHub Enhancer (appended)
   - Adds: Refresh (trending) feature, more movie resources, detailed poster modal,
	 and Load More behavior for Movies.
   - Non-destructive: only appends new behavior.
   ==================================================================== */

(function AnimeHubEnhancer(){
	'use strict';

	const API_TOP = 'https://api.jikan.moe/v4/top/anime';

	// utility
	const $ = (s, r=document) => r.querySelector(s);
	const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));

	// fetch multiple top pages and return deduped array
	async function fetchTopPages(pages = [1,2,3]){
		const results = [];
		for(const p of pages){
			try{
				const res = await fetch(`${API_TOP}?page=${p}`);
				if(!res.ok) continue;
				const j = await res.json();
				if(Array.isArray(j.data)) results.push(...j.data);
			}catch(e){ console.warn('fetchTopPages error', e); }
		}
		// dedupe by mal_id
		const map = new Map();
		for(const it of results) if(it && it.mal_id) map.set(it.mal_id, it);
		return Array.from(map.values());
	}

	// create a trending card (with data-mal-id) and returns element
	function createTrendingCard(item){
		const card = document.createElement('div'); card.className = 'anime-card trending-card';
		card.dataset.malId = item.mal_id;

		const poster = document.createElement('div'); poster.className = 'anime-poster';
		const img = item.images && item.images.jpg && (item.images.jpg.large_image_url || item.images.jpg.image_url) || '';
		poster.style.backgroundImage = img ? `url('${img}')` : '';
		poster.style.backgroundSize = 'cover'; poster.style.backgroundPosition = 'center'; poster.style.minHeight = '160px';
		poster.title = item.title || '';

		const info = document.createElement('div'); info.className = 'anime-info';
		const title = document.createElement('div'); title.className = 'anime-title'; title.textContent = item.title;
		const meta = document.createElement('div'); meta.className = 'anime-meta'; meta.textContent = `${item.type || ''} • ${item.episodes? item.episodes+' eps' : ''}`;
		const rating = document.createElement('div'); rating.className = 'anime-rating'; rating.innerHTML = `<i class="fas fa-star"></i> ${item.score || 'N/A'}`;

		info.appendChild(title); info.appendChild(meta); info.appendChild(rating);
		card.appendChild(poster); card.appendChild(info);

		// poster click -> show details
		poster.addEventListener('click', (e) => {
			e.stopPropagation();
			showDetailsModal(item);
		});

		// card click also opens details
		card.addEventListener('click', () => showDetailsModal(item));

		return card;
	}

	// Render trending into main grid (replacing current contents)
	function renderTrending(items){
		const grid = $('#animegrid');
		if(!grid) return;
		grid.innerHTML = '';
		// sort by score desc to show trending
		const sorted = items.slice().sort((a,b) => (b.score||0) - (a.score||0));
		sorted.forEach(it => grid.appendChild(createTrendingCard(it)));
	}

	// Detailed modal for poster
	let detailsModal = null;
	function showDetailsModal(item){
		if(detailsModal) detailsModal.remove();
		detailsModal = document.createElement('div');
		Object.assign(detailsModal.style, { position:'fixed', inset:0, background:'rgba(0,0,0,0.75)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:10001 });
		const box = document.createElement('div'); Object.assign(box.style, { width:'90%', maxWidth:'900px', background:'#0f0f23', color:'#fff', padding:'1rem', borderRadius:'8px', overflow:'auto', maxHeight:'90vh' });
		const h = document.createElement('h2'); h.textContent = item.title || 'Untitled';
		const meta = document.createElement('div'); meta.style.opacity = 0.9; meta.style.marginBottom = '0.5rem'; meta.textContent = `${item.type || ''} • ${item.episodes?item.episodes+' eps':''} • Rank: ${item.rank || 'N/A'}`;
		const img = document.createElement('div'); img.style.backgroundImage = item.images && item.images.jpg && item.images.jpg.large_image_url ? `url('${item.images.jpg.large_image_url}')` : ''; img.style.backgroundSize='cover'; img.style.backgroundPosition='center'; img.style.height='300px'; img.style.borderRadius='6px'; img.style.marginBottom='0.6rem';
		const p = document.createElement('p'); p.textContent = item.synopsis || 'No synopsis available.';
		const genres = document.createElement('div'); genres.style.marginTop='0.6rem'; genres.textContent = 'Genres: ' + ((item.genres||[]).map(g=>g.name).join(', ') || 'N/A');

		// trailer iframe if available
		let trailerEl = null;
		const trailerId = item.trailer && (item.trailer.youtube_id || (item.trailer.url && (()=>{ try{ return new URL(item.trailer.url).searchParams.get('v'); }catch(e){return null;} })()));
		if(trailerId){ trailerEl = document.createElement('iframe'); trailerEl.width='100%'; trailerEl.height='480'; trailerEl.src = `https://www.youtube.com/embed/${trailerId}`; trailerEl.allow='autoplay; encrypted-media; picture-in-picture'; trailerEl.style.border='none'; trailerEl.style.marginTop='0.6rem'; }

		const closeBtn = document.createElement('button'); closeBtn.className='btn btn-secondary'; closeBtn.textContent='Close'; closeBtn.style.marginTop='0.6rem'; closeBtn.addEventListener('click', ()=> detailsModal.remove());

		box.appendChild(h); box.appendChild(meta); box.appendChild(img); if(trailerEl) box.appendChild(trailerEl); box.appendChild(p); box.appendChild(genres); box.appendChild(closeBtn);
		detailsModal.appendChild(box); document.body.appendChild(detailsModal);
		detailsModal.addEventListener('click', (e)=>{ if(e.target === detailsModal) detailsModal.remove(); });
	}

	// Create and insert Refresh button near search bar
	function insertRefreshButton(){
		const searchBar = $('.search-bar');
		if(!searchBar) return;
		if($('.vh-refresh', searchBar)) return; // already inserted
		const btn = document.createElement('button'); btn.className='btn vh-refresh'; btn.textContent='Refresh Trending'; btn.style.marginLeft='8px';
		btn.addEventListener('click', async ()=>{
			btn.disabled = true; btn.textContent = 'Refreshing...';
			const items = await fetchTopPages([1,2,3]);
			renderTrending(items);
			btn.disabled = false; btn.textContent = 'Refresh Trending';
		});
		searchBar.appendChild(btn);
	}

	// Add Load more for Movies in sidebar: attaches to .sidebar-item whose text includes 'Movies'
	function attachLoadMoreMovies(){
		const movieItem = $$('.sidebar-item').find(it => (it.textContent||'').toLowerCase().includes('movies'));
		if(!movieItem) return;
		if($('.vh-load-more-movies')) return;
		const btn = document.createElement('button'); btn.className = 'btn vh-load-more-movies'; btn.textContent='Load More Movies'; btn.style.display='block'; btn.style.marginTop='8px';
		btn.addEventListener('click', async ()=>{
			btn.disabled = true; btn.textContent='Loading...';
			const pages = [1,2,3,4];
			const items = await fetchTopPages(pages);
			// filter movies
			const movies = items.filter(i => (i.type||'').toLowerCase() === 'movie');
			renderTrending(movies.slice(0, 50));
			btn.disabled = false; btn.textContent='Load More Movies';
		});
		movieItem.appendChild(btn);
	}

	// bootstrap enhancer
	async function init(){
		insertRefreshButton();
		attachLoadMoreMovies();
		// initial trending
		const items = await fetchTopPages([1,2]);
		renderTrending(items.slice(0, 36));
	}

	if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

	// expose for debugging
	window.AnimeHubEnhancer = { fetchTopPages, renderTrending, showDetailsModal };

})();
