// ==========================================
// CONFIGURATION - MUST UPDATE API KEY HERE
// ==========================================
// NOTE: You must register at https://www.themoviedb.org/documentation/api
// to get your free API key. Replace the string below with your actual key.
const ACCESS_TOKEN = "eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiI1YzhhNjEzNTM5NjQxYjYwMDE4MmVmOTlkNzFiNTY5OCIsIm5iZiI6MTc3NDY3NDMzOS4xODQsInN1YiI6IjY5Yzc2MWEzYmI3ZTRlNWExMWUzYmFjOSIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.sQxKPa5af6uXL6wfSZGF0MLIkR9l-lA7BG-a-DjZkro";
const BASE_URL = "https://api.themoviedb.org/3";
const IMG_BASE_URL = "https://image.tmdb.org/t/p/w500";

// ==========================================
// STATE MANAGEMENT
// ==========================================
let currentPage = 1;
let userProfile = getUserProfile() || { country: 'IN', sort: 'popularity.desc', library: [] };
let currentCountry = userProfile.country || 'IN';
let currentSort = userProfile.sort || 'popularity.desc';
let currentEndpoint = `/discover/movie?with_origin_country=${currentCountry}&sort_by=${currentSort}`; // default
let currentQuery = ""; // for search
let currentLanguage = "all";
let isFetching = false;
let myLibrary = userProfile.library || [];

// ==========================================
// DOM ELEMENTS
// ==========================================
const grid = document.getElementById("trending-grid");
const searchInput = document.getElementById("search-input");
const sectionTitle = document.getElementById("section-text");
const sectionIcon = document.getElementById("section-icon");
const sectionDesc = document.getElementById("section-desc");
const loadingSpinner = document.getElementById("loading-spinner");

// Nav Links
const navHome = document.getElementById("nav-home");
const navMovies = document.getElementById("nav-movies");
const navTv = document.getElementById("nav-tv");
const navMyList = document.getElementById("nav-mylist");

// ==========================================
// INITIALIZATION
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
    handleNavbarScroll();
    
    // Only setup full grid logic if we are on the main discover pages
    if(grid) {
        setupEventListeners();
        setupInfiniteScroll();
        // Initial fetch
        fetchMovies(currentEndpoint);
    }
});

// ==========================================
// API FETCHING LOGIC
// ==========================================
async function fetchMovies(endpoint, resetGrid = true) {
    if (isFetching) return;

    isFetching = true;
    loadingSpinner.classList.remove('hidden');

    try {
        let url = `${BASE_URL}${endpoint}`;
        url += url.includes('?') ? `&page=${currentPage}` : `?page=${currentPage}`;
        
        if (currentQuery) {
            url += `&query=${encodeURIComponent(currentQuery)}`;
        }

        const options = {
            method: 'GET',
            headers: {
                accept: 'application/json',
                Authorization: `Bearer ${ACCESS_TOKEN}`
            }
        };

        const response = await fetch(url, options);
        const data = await response.json();

        if (resetGrid) {
            grid.innerHTML = "";
            grid.className = "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6 gap-y-10"; // Restore default grid classes
            // Update Hero Section on fresh fetch
            if (data.results && data.results.length > 0) {
                updateHeroSection(data.results[0]);
            }
        }

        if (data.results && data.results.length > 0) {
            renderMovies(data.results);
        } else if (resetGrid) {
            grid.innerHTML = `<div class="col-span-full text-center text-slate-500 py-10">No results found.</div>`;
        }

    } catch (error) {
        console.error("Error fetching data:", error);
    } finally {
        isFetching = false;
        loadingSpinner.classList.add('hidden');
    }
}

// ==========================================
// HERO LOGIC
// ==========================================
function updateHeroSection(movie) {
    const heroImg = document.getElementById("hero-img");
    const heroTitle = document.getElementById("hero-title");
    const heroDesc = document.getElementById("hero-desc");
    const heroRating = document.getElementById("hero-rating");
    const heroYear = document.getElementById("hero-year");
    const heroBadge = document.getElementById("hero-badge");
    const heroTrailerBtn = document.getElementById("hero-trailer-btn");
    const heroMylistBtn = document.getElementById("hero-mylist-btn");
    
    // Only execute if we have a hero section to update
    if(!heroImg || !movie) return;

    const title = movie.title || movie.name;
    const backdrop = movie.backdrop_path ? `https://image.tmdb.org/t/p/original${movie.backdrop_path}` : `${IMG_BASE_URL}${movie.poster_path}`;
    const rating = movie.vote_average ? movie.vote_average.toFixed(1) : "N/A";
    const year = (movie.release_date || movie.first_air_date || "").substring(0, 4);
    const mediaType = movie.media_type === 'tv' ? 'TV Show' : 'Movie';

    heroImg.src = backdrop;
    heroTitle.textContent = title;
    heroDesc.textContent = movie.overview || "No description available.";
    heroRating.textContent = rating;
    heroYear.textContent = `${year} • ${mediaType}`;
    
    // If the actual TV/Movie ID is clicked from the hero
    heroTitle.onclick = () => window.location.href = `details.html?id=${movie.id}&type=${movie.media_type || 'movie'}`;
    heroTitle.classList.add("cursor-pointer", "hover:opacity-80", "transition-opacity");
    
    heroTrailerBtn.href = `https://www.youtube.com/results?search_query=${encodeURIComponent(title + ' official trailer')}`;
    heroTrailerBtn.onclick = (e) => {
        e.preventDefault();
        window.open(heroTrailerBtn.href, '_blank');
    };
    
    const isTrending = currentEndpoint.includes('trending') || currentEndpoint.includes('with_origin_country');
    
    heroBadge.className = isTrending 
        ? "bg-brand text-white px-3 py-1 rounded-full shadow-lg shadow-brand/30 z-10"
        : "bg-orange-500 text-white px-3 py-1 rounded-full shadow-lg shadow-orange-500/30 z-10";
    heroBadge.textContent = isTrending ? "Trending #1" : "Featured Spotlight";
    
    // Hero My List Button
    const updateMyListBtnState = () => {
        const savedItem = myLibrary.find(i => String(i.id) === String(movie.id));
        if (savedItem && savedItem.status === 'watched') {
            heroMylistBtn.innerHTML = `<i class="ph-fill text-green-400 ph-check-circle"></i> Watched`;
        } else if (savedItem && savedItem.status === 'want_to_watch') {
            heroMylistBtn.innerHTML = `<i class="ph-fill text-blue-400 ph-bookmark"></i> In Watchlist`;
        } else {
            heroMylistBtn.innerHTML = `<i class="ph ph-plus"></i> Watchlist`;
        }
    };
    
    updateMyListBtnState();
    heroMylistBtn.onclick = (e) => {
        e.preventDefault();
        const index = myLibrary.findIndex(item => String(item.id) === String(movie.id));
        if (index === -1) {
            myLibrary.push({ 
                id: movie.id, title, image: movie.poster_path ? `${IMG_BASE_URL}${movie.poster_path}` : '', 
                year, media_type: movie.media_type || 'movie', vote_average: parseFloat(rating), poster_path: movie.poster_path,
                status: 'want_to_watch', user_rating: 0 
            });
        } else {
            const s = myLibrary[index].status;
            if (s === 'want_to_watch') myLibrary[index].status = 'watched';
            else myLibrary.splice(index, 1);
        }
        updateUserProfile({ library: myLibrary });
        updateMyListBtnState();
        if(currentEndpoint === 'mylist') renderMyList();
    };
}

// ==========================================
// RENDERING LOGIC
// ==========================================
function renderMovies(movies, targetElement = grid) {
    movies.forEach((movie, index) => {
        // Handle Edge Cases for TMDB Data
        // Some items are TV shows (name), some are movies (title)
        const title = movie.title || movie.name;
        // Skip items without posters
        if (!movie.poster_path) return;

        const imageUrl = `${IMG_BASE_URL}${movie.poster_path}`;
        const rating = movie.vote_average ? movie.vote_average.toFixed(1) : "N/A";
        const year = (movie.release_date || movie.first_air_date || "N/A").substring(0, 4);
        const mediaType = movie.media_type === 'tv' ? 'TV Show' : 'Movie';

        // Check if item is in My Library
        const savedItem = myLibrary.find(i => String(i.id) === String(movie.id));
        let badgeHtml = '';
        if (savedItem && savedItem.status === 'watched') {
            badgeHtml = `<button onclick="toggleMyList(event, ${movie.id}, '${title.replace(/'/g, "\\'")}', '${imageUrl}', '${year}', '${rating}', '${movie.media_type || 'movie'}')" class="group/btn absolute top-3 left-3 bg-slate-900/80 hover:bg-slate-800 backdrop-blur-md w-8 h-8 rounded-full flex items-center justify-center shadow-md z-20 transition-colors border border-green-500/50">
                        <i class="ph-fill ph-check-circle text-lg text-green-400"></i>
                    </button>`;
        } else if (savedItem && savedItem.status === 'want_to_watch') {
            badgeHtml = `<button onclick="toggleMyList(event, ${movie.id}, '${title.replace(/'/g, "\\'")}', '${imageUrl}', '${year}', '${rating}', '${movie.media_type || 'movie'}')" class="group/btn absolute top-3 left-3 bg-slate-900/80 hover:bg-slate-800 backdrop-blur-md w-8 h-8 rounded-full flex items-center justify-center shadow-md z-20 transition-colors border border-blue-500/50">
                        <i class="ph-fill ph-bookmark text-lg text-blue-400"></i>
                    </button>`;
        } else {
            badgeHtml = `<button onclick="toggleMyList(event, ${movie.id}, '${title.replace(/'/g, "\\'")}', '${imageUrl}', '${year}', '${rating}', '${movie.media_type || 'movie'}')" class="group/btn absolute top-3 left-3 bg-slate-900/80 hover:bg-slate-800 backdrop-blur-md w-8 h-8 rounded-full flex items-center justify-center shadow-md z-20 transition-colors border border-white/10">
                        <i class="ph ph-plus text-lg text-white group-hover/btn:text-brand transition-colors"></i>
                    </button>`;
        }

        const delay = (index % 20) * 50; // Stagger animation

        let starsHtml = '';
        if(savedItem && savedItem.status === 'watched' && savedItem.user_rating > 0) {
            starsHtml = `<div class="absolute top-14 left-3 bg-slate-900/80 backdrop-blur-md px-2 py-1 rounded-md text-[10px] font-bold text-yellow-500 flex items-center gap-1 shadow-md z-20 pointer-events-none border border-yellow-500/30">
                <i class="ph-fill ph-star"></i> ${savedItem.user_rating}/5
            </div>`;
        }

        const cardHTML = `
            <article class="group relative animate-fade-in-up" style="animation-delay: ${delay}ms; opacity: 0; animation-fill-mode: forwards;">
                <div class="relative w-full aspect-[2/3] rounded-xl overflow-hidden shadow-lg shadow-black/50 poster-glow transition-transform duration-500 group-hover:-translate-y-2 group-hover:scale-[1.02]">
                    
                    <!-- Link to Details Page -->
                    <a href="details.html?id=${movie.id}&type=${movie.media_type || 'movie'}" class="absolute inset-0 z-10"></a>

                    <!-- Image -->
                    <img src="${imageUrl}" alt="${title}" loading="lazy" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 bg-slate-800">
                    
                    <!-- Glassmorphism Overlay (shows on hover) -->
                    <div class="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                    
                    <!-- Top Right Badge (Global Rating) -->
                    <div class="absolute top-3 right-3 bg-slate-900/80 backdrop-blur-md px-2 py-1 rounded-md text-xs font-bold text-slate-300 border border-white/10 flex items-center gap-1 shadow-md z-20 pointer-events-none">
                        <i class="ph-fill ph-star text-yellow-500"></i> ${rating}
                    </div>

                    <!-- Top Left Save Button -->
                    ${badgeHtml}
                    ${starsHtml}
                    
                </div>
                
                <!-- Card Info -->
                <div class="mt-3 px-1">
                    <h4 class="font-bold text-lg text-slate-100 truncate group-hover:text-brand transition-colors cursor-pointer" onclick="window.location.href='details.html?id=${movie.id}&type=${movie.media_type || 'movie'}'">${title}</h4>
                    <div class="flex items-center justify-between text-xs text-slate-400 mt-1">
                        <span>${year}</span>
                        <span class="w-1 h-1 rounded-full bg-slate-600"></span>
                        <span>${mediaType}</span>
                    </div>
                </div>
            </article>
        `;

        targetElement.insertAdjacentHTML('beforeend', cardHTML);
    });
}

// ==========================================
// MY LIBRARY LOGIC (LocalStorage)
// ==========================================
window.toggleMyList = function (event, id, title, image, year, rating, type) {
    event.stopPropagation();

    const index = myLibrary.findIndex(item => String(item.id) === String(id));
    let newStatus = 'want_to_watch';

    if (index === -1) {
        myLibrary.push({ id: Number(id), title, image, year, rating, media_type: type, vote_average: parseFloat(rating), poster_path: image.replace(IMG_BASE_URL, ''), status: 'want_to_watch', user_rating: 0 });
    } else {
        const s = myLibrary[index].status;
        if (s === 'want_to_watch') {
            myLibrary[index].status = 'watched';
            newStatus = 'watched';
        } else {
            myLibrary.splice(index, 1);
            newStatus = null;
        }
    }

    updateUserProfile({ library: myLibrary });

    if (currentEndpoint === 'mylist') {
        renderMyList();
    } else {
        const btn = event.currentTarget;
        if (newStatus === 'watched') {
            btn.className = "group/btn absolute top-3 left-3 bg-slate-900/80 hover:bg-slate-800 backdrop-blur-md w-8 h-8 rounded-full flex items-center justify-center shadow-md z-20 transition-colors border border-green-500/50";
            btn.innerHTML = `<i class="ph-fill ph-check-circle text-lg text-green-400"></i>`;
        } else if (newStatus === 'want_to_watch') {
            btn.className = "group/btn absolute top-3 left-3 bg-slate-900/80 hover:bg-slate-800 backdrop-blur-md w-8 h-8 rounded-full flex items-center justify-center shadow-md z-20 transition-colors border border-blue-500/50";
            btn.innerHTML = `<i class="ph-fill ph-bookmark text-lg text-blue-400"></i>`;
        } else {
            btn.className = "group/btn absolute top-3 left-3 bg-slate-900/80 hover:bg-slate-800 backdrop-blur-md w-8 h-8 rounded-full flex items-center justify-center shadow-md z-20 transition-colors border border-white/10";
            btn.innerHTML = `<i class="ph ph-plus text-lg text-white group-hover/btn:text-brand transition-colors"></i>`;
        }
    }
};

function renderMyList() {
    grid.innerHTML = "";
    
    // Switch to flex to build categorized sections, renderMovies adds cols inside
    grid.className = "flex flex-col gap-12"; 
    
    if (myLibrary.length === 0) {
        grid.innerHTML = `
            <div class="col-span-full max-w-md mx-auto text-center py-20">
                <i class="ph ph-bookmark-simple text-5xl text-slate-600 mb-4"></i>
                <h3 class="text-xl font-medium text-slate-400">Your library is empty</h3>
                <p class="text-slate-500 text-sm mt-2">Save titles from the trending page to build your collection.</p>
            </div>
        `;
        return;
    }

    const wantToWatch = myLibrary.filter(i => i.status === 'want_to_watch');
    const watched = myLibrary.filter(i => i.status === 'watched');

    let html = '';
    
    if(wantToWatch.length > 0) {
        html += `<div class="space-y-4">
            <h3 class="text-2xl font-bold flex items-center gap-2 border-b border-white/10 pb-3"><i class="ph-fill ph-bookmark text-blue-400"></i> Want to Watch</h3>
            <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6 gap-y-10" id="want-grid"></div>
        </div>`;
    }

    if(watched.length > 0) {
        html += `<div class="space-y-4">
            <h3 class="text-2xl font-bold flex items-center gap-2 border-b border-white/10 pb-3"><i class="ph-fill ph-check-circle text-green-400"></i> Watched Titles</h3>
            <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6 gap-y-10" id="watched-grid"></div>
        </div>`;
    }

    grid.innerHTML = html;

    if(wantToWatch.length > 0) renderMovies(wantToWatch, document.getElementById('want-grid'));
    if(watched.length > 0) renderMovies(watched, document.getElementById('watched-grid'));
}

// ==========================================
// EVENT LISTENERS & NAVIGATION
// ==========================================
function setupEventListeners() {

    // Navigation Clicks
    navHome.addEventListener('click', (e) => {
        e.preventDefault();
        updateUIState("Trending Content", "The most-watched titles for your region", "ph-fire");
        currentEndpoint = `/discover/movie?with_origin_country=${currentCountry}&sort_by=${currentSort}`;
        currentQuery = "";
        currentPage = 1;
        
        // Reset Genre Pill to All
        const allPill = document.querySelector('.genre-pill[data-genre="all"]');
        if(allPill) allPill.click(); 
        else fetchMovies(currentEndpoint, true);
    });

    navMovies.addEventListener('click', (e) => {
        e.preventDefault();
        updateUIState("Popular Movies", "Blockbusters from your region", "ph-film-strip");
        currentEndpoint = `/movie/popular?region=${currentCountry}`;
        currentQuery = "";
        currentPage = 1;
        fetchMovies(currentEndpoint, true);
        
        // Deselect genre pills
        document.querySelectorAll('.genre-pill').forEach(p => {
             p.classList.remove('bg-brand', 'text-white');
             p.classList.add('bg-slate-800', 'text-slate-300');
        });
    });

    navTv.addEventListener('click', (e) => {
        e.preventDefault();
        updateUIState("Popular TV Shows", "Binge-worthy television series", "ph-television");
        currentEndpoint = `/discover/tv?with_origin_country=${currentCountry}&sort_by=${currentSort}`;
        currentQuery = "";
        currentPage = 1;
        fetchMovies(currentEndpoint, true);
        
        // Deselect genre pills
        document.querySelectorAll('.genre-pill').forEach(p => {
             p.classList.remove('bg-brand', 'text-white');
             p.classList.add('bg-slate-800', 'text-slate-300');
        });
    });

    navMyList.addEventListener('click', (e) => {
        e.preventDefault();
        updateUIState("My List", "Your personal collection", "ph-heart");
        currentEndpoint = 'mylist';
        currentQuery = "";
        renderMyList();
    });

    // Surprise Me Button
    const navSurprise = document.getElementById('nav-surprise');
    if (navSurprise) {
        navSurprise.addEventListener('click', async (e) => {
            e.preventDefault();
            navSurprise.innerHTML = `<i class="ph ph-spinner-gap animate-spin"></i> Loading`;
            try {
                // Fetch a random page of popular movies
                const randomPage = Math.floor(Math.random() * 20) + 1;
                const url = `${BASE_URL}/discover/movie?with_origin_country=${currentCountry}&sort_by=popularity.desc&page=${randomPage}`;
                const options = { method: 'GET', headers: { accept: 'application/json', Authorization: `Bearer ${ACCESS_TOKEN}` } };
                const response = await fetch(url, options);
                const data = await response.json();
                if(data.results && data.results.length > 0) {
                    const randomMovie = data.results[Math.floor(Math.random() * data.results.length)];
                    window.location.href = `details.html?id=${randomMovie.id}&type=${randomMovie.media_type || 'movie'}`;
                }
            } catch (err) {
                console.error(err);
                navSurprise.innerHTML = `<i class="ph-fill ph-magic-wand"></i> Surprise Me`;
            }
        });
    }

    // Sort Selector
    const sortSelect = document.getElementById('sort-select');
    if(sortSelect) {
        sortSelect.value = currentSort;
        sortSelect.addEventListener('change', (e) => {
            currentSort = e.target.value;
            updateUserProfile({ sort: currentSort });
            
            if(currentEndpoint.includes('/discover')) {
                // Replacing sort_by directly
                currentEndpoint = currentEndpoint.replace(/sort_by=[^&]*/, `sort_by=${currentSort}`);
                currentPage = 1;
                fetchMovies(currentEndpoint, true);
            }
        });
    }

    const countrySelect = document.getElementById('country-select');
    if (countrySelect) {
        countrySelect.value = currentCountry; // set initial from localstorage
        countrySelect.addEventListener('change', (e) => {
            currentCountry = e.target.value;
            updateUserProfile({ country: currentCountry });

            // Show/Hide Indian Regional Filters
            const regionalContainer = document.getElementById('regional-filters-container');
            if(regionalContainer) {
                if(currentCountry === 'IN') regionalContainer.classList.remove('hidden');
                else regionalContainer.classList.add('hidden');
            }

            // Reset language on country switch
            currentLanguage = 'all';
            document.querySelectorAll('.region-pill').forEach(p => {
                p.classList.remove('bg-brand', 'text-white');
                p.classList.add('bg-slate-800', 'text-slate-300');
            });
            const allPill = document.querySelector('.region-pill[data-lang="all"]');
            if(allPill) {
                allPill.classList.remove('bg-slate-800', 'text-slate-300');
                allPill.classList.add('bg-brand', 'text-white');
            }
            
            // Re-trigger the active filter based on currentEndpoint
            if(currentEndpoint.includes('/discover/movie') || currentEndpoint.includes('/discover/tv')) {
                const genreMatch = currentEndpoint.match(/with_genres=(\d+)/);
                const basePath = currentEndpoint.includes('/discover/tv') ? '/discover/tv' : '/discover/movie';
                if(genreMatch) {
                    currentEndpoint = `${basePath}?with_genres=${genreMatch[1]}&with_origin_country=${currentCountry}&sort_by=${currentSort}`;
                } else {
                    currentEndpoint = `${basePath}?with_origin_country=${currentCountry}&sort_by=${currentSort}`;
                }
            } else if (currentEndpoint.includes('/movie/popular')) {
                currentEndpoint = `/movie/popular?region=${currentCountry}`;
            }
            
            currentPage = 1;
            fetchMovies(currentEndpoint, true);
            
            // Update section text to include country
            const countryText = countrySelect.options[countrySelect.selectedIndex].text;
            document.getElementById("section-desc").textContent = `Showing results for ${countryText}`;
        });
    }

    // Genre Filters
    const genrePills = document.querySelectorAll('.genre-pill');
    if (genrePills.length > 0) {
        genrePills.forEach(pill => {
            pill.addEventListener('click', (e) => {
                const genreId = e.target.getAttribute('data-genre');
                
                // UI Update
                genrePills.forEach(p => {
                    p.classList.remove('bg-brand', 'text-white');
                    p.classList.add('bg-slate-800', 'text-slate-300');
                });
                e.target.classList.remove('bg-slate-800', 'text-slate-300');
                e.target.classList.add('bg-brand', 'text-white');

                if (genreId === 'all') {
                    updateUIState("Trending Content", "Explore top trending entertainment", "ph-fire");
                    currentEndpoint = `/discover/movie?with_origin_country=${currentCountry}&sort_by=${currentSort}`;
                    if (currentLanguage !== 'all' && currentCountry === 'IN') currentEndpoint += `&with_original_language=${currentLanguage}`;
                    currentQuery = "";
                    currentPage = 1;
                    fetchMovies(currentEndpoint, true);
                } else {
                    updateUIState(e.target.textContent + " Movies", "Explore specific genres", "ph-popcorn");
                    currentEndpoint = `/discover/movie?with_genres=${genreId}&with_origin_country=${currentCountry}&sort_by=${currentSort}`;
                    if (currentLanguage !== 'all' && currentCountry === 'IN') currentEndpoint += `&with_original_language=${currentLanguage}`;
                    currentQuery = "";
                    currentPage = 1;
                    fetchMovies(currentEndpoint, true);
                }
            });
        });
    }

    // Regional Filters
    const dbRegionalContainer = document.getElementById('regional-filters-container');
    if(dbRegionalContainer && currentCountry === 'IN') {
        dbRegionalContainer.classList.remove('hidden');
    }
    
    const regionPills = document.querySelectorAll('.region-pill');
    if (regionPills.length > 0) {
        regionPills.forEach(pill => {
            pill.addEventListener('click', (e) => {
                const langId = e.target.getAttribute('data-lang');
                currentLanguage = langId;
                
                // UI Update
                regionPills.forEach(p => {
                    p.classList.remove('bg-brand', 'text-white');
                    p.classList.add('bg-slate-800', 'text-slate-300');
                });
                e.target.classList.remove('bg-slate-800', 'text-slate-300');
                e.target.classList.add('bg-brand', 'text-white');

                let basePath = currentEndpoint.includes('/tv') ? '/discover/tv' : '/discover/movie';
                const genreMatch = currentEndpoint.match(/with_genres=(\d+)/);
                
                let newEndpoint = `${basePath}?with_origin_country=${currentCountry}&sort_by=${currentSort}`;
                if(genreMatch) newEndpoint += `&with_genres=${genreMatch[1]}`;
                if(langId !== 'all') newEndpoint += `&with_original_language=${langId}`;
                
                updateUIState(e.target.textContent, "Regional Indian Cinema", "ph-film-strip");
                currentEndpoint = newEndpoint;
                currentQuery = "";
                currentPage = 1;
                fetchMovies(currentEndpoint, true);
            });
        });
    }

    // Search Bar with Debounce
    let debounceTimer;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        const query = e.target.value.trim();

        debounceTimer = setTimeout(() => {
            if (query.length > 0) {
                updateUIState(`Search: "${query}"`, "Results across movies and TV shows", "ph-magnifying-glass");
                currentEndpoint = `/search/multi`;
                currentQuery = query;
                currentPage = 1;
                fetchMovies(currentEndpoint, true);
            } else if (query.length === 0 && currentQuery !== "") {
                // If search is cleared, go back to trending
                navHome.click();
            }
        }, 500); // 500ms delay
    });
}

function updateUIState(title, desc, iconClass) {
    sectionTitle.textContent = title;
    sectionDesc.textContent = desc;
    sectionIcon.className = `ph-fill ${iconClass} text-brand`;

    // Reset active nav states
    [navHome, navMovies, navTv, navMyList].forEach(el => {
        el.classList.remove('text-white');
        el.classList.add('text-slate-400');
    });
}

// ==========================================
// INFINITE SCROLL
// ==========================================
function setupInfiniteScroll() {
    const observer = new IntersectionObserver((entries) => {
        // If the loading spinner becomes visible at the bottom of the screen
        if (entries[0].isIntersecting && !isFetching) {
            if (currentEndpoint !== 'mylist') {
                currentPage++;
                fetchMovies(currentEndpoint, false); // append, don't reset grid
            }
        }
    }, { threshold: 1.0 });

    observer.observe(loadingSpinner);
}

// Navbar scroll styling
function handleNavbarScroll() {
    const navbar = document.getElementById('navbar');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.classList.add('bg-slate-950/90', 'shadow-lg', 'border-brand/20');
            navbar.classList.remove('bg-slate-900/60', 'border-white/10');
        } else {
            navbar.classList.remove('bg-slate-950/90', 'shadow-lg', 'border-brand/20');
            navbar.classList.add('bg-slate-900/60', 'border-white/10');
        }
    });
}
