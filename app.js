/**
 * Barbara Zarate - Main JavaScript Application
 * Handles: dynamic statistics, Chart.js integrations, Strava feed, gallery filters, and lightbox.
 */

document.addEventListener('DOMContentLoaded', () => {
    // Estado da Aplicação
    let appData = {
        stats: {},
        activities: [],
        gallery: [],
        filteredActivities: [],
        visibleActivitiesCount: 5,
        currentGalleryFilter: 'all',
        chartInstance: null
    };

    // Elementos do DOM
    const navLinks = document.querySelectorAll('.nav-link');
    const menuToggle = document.getElementById('menu-toggle');
    const mobileMenu = document.getElementById('mobile-menu');
    const mobileLinks = document.querySelectorAll('.mobile-link');
    
    const searchInput = document.getElementById('search-input');
    const filterButtons = document.querySelectorAll('.filter-btn');
    const activitiesFeed = document.getElementById('activities-feed');
    const loadMoreBtn = document.getElementById('load-more-btn');
    
    const galleryGrid = document.getElementById('gallery-grid');
    const galleryTabs = document.querySelectorAll('.galeria-tab');
    
    // Lightbox
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const lightboxCaption = document.getElementById('lightbox-caption');
    const lightboxClose = document.getElementById('lightbox-close');
    const lightboxPrev = document.getElementById('lightbox-prev');
    const lightboxNext = document.getElementById('lightbox-next');
    let activeGalleryImages = [];
    let currentImageIndex = -1;

    // --- 1. CONTROLE DE MENU MOBILE E SCROLL ---
    
    // Toggle Menu Mobile
    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            menuToggle.classList.toggle('active');
            mobileMenu.classList.toggle('active');
        });
    }

    // Fechar menu ao clicar em links mobile
    mobileLinks.forEach(link => {
        link.addEventListener('click', () => {
            menuToggle.classList.remove('active');
            mobileMenu.classList.remove('active');
        });
    });

    // Destacar link ativo da navegação ao rolar
    window.addEventListener('scroll', () => {
        let scrollPosition = window.scrollY + 100;
        
        document.querySelectorAll('section').forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.offsetHeight;
            const sectionId = section.getAttribute('id');
            
            if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight) {
                navLinks.forEach(link => {
                    link.classList.remove('active');
                    if (link.getAttribute('href') === `#${sectionId}`) {
                        link.classList.add('active');
                    }
                });
            }
        });
    });

    // --- 2. CARREGAR DADOS DO PROJETO ---
    async function loadData() {
        try {
            const response = await fetch('activities.json');
            if (!response.ok) throw new Error('Não foi possível carregar os dados das atividades.');
            
            const data = await response.json();
            appData.stats = data.stats;
            appData.activities = data.activities;
            appData.gallery = data.gallery;
            appData.filteredActivities = [...data.activities];
            
            // Inicializar a aplicação
            updateStatsDashboard(data.stats);
            renderActivitiesFeed();
            renderGallery();
            initCharts();
            setupChartTabs();
            
        } catch (error) {
            console.error('Erro ao inicializar dados:', error);
            activitiesFeed.innerHTML = `
                <div class="feed-loader" style="color: var(--primary);">
                    <i class="fa-solid fa-triangle-exclamation"></i>
                    Erro ao carregar os dados. Por favor, recarregue a página.
                </div>
            `;
        }
    }

    // --- 3. ATUALIZAR ESTATÍSTICAS DO PAINEL ---
    function updateStatsDashboard(stats) {
        // Função utilitária para formatar números
        const formatNumber = (num) => num.toLocaleString('pt-BR');
        
        document.getElementById('stat-total-distance').innerText = `${formatNumber(stats.total_distance_km)} km`;
        document.getElementById('stat-total-time').innerText = `${stats.total_time_hours}h`;
        document.getElementById('stat-total-elevation').innerText = `${formatNumber(stats.total_elevation_gain)} m`;
        document.getElementById('stat-total-calories').innerText = `${formatNumber(stats.total_calories)} kcal`;
        document.getElementById('stat-avg-hr').innerText = `${stats.avg_run_hr} bpm`;
        document.getElementById('stat-total-count').innerText = stats.total_activities;
        document.getElementById('stat-run-count').innerText = stats.run_count;
        document.getElementById('stat-cycle-count').innerText = stats.cycle_count;
    }

    // --- 4. FEED DE ATIVIDADES ---
    function formatTime(seconds) {
        const hrs = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        
        if (hrs > 0) {
            return `${hrs}h ${mins}m`;
        }
        return `${mins}m ${secs}s`;
    }

    function renderActivitiesFeed() {
        const activitiesToShow = appData.filteredActivities.slice(0, appData.visibleActivitiesCount);
        
        if (activitiesToShow.length === 0) {
            activitiesFeed.innerHTML = `
                <div class="feed-loader">
                    <i class="fa-solid fa-magnifying-glass"></i>
                    Nenhuma atividade encontrada com os filtros atuais.
                </div>
            `;
            loadMoreBtn.style.display = 'none';
            return;
        }

        let feedHtml = '';
        
        activitiesToShow.forEach(activity => {
            const isRun = ['corrida', 'run'].includes(activity.type.toLowerCase());
            const isRide = ['pedalada', 'ride', 'ciclismo'].includes(activity.type.toLowerCase());
            
            const sportIcon = isRun ? 'fa-person-running' : (isRide ? 'fa-bicycle' : 'fa-dumbbell');
            const sportBadgeClass = isRun ? 'corrida' : 'pedalada';
            const sportName = isRun ? 'Corrida' : (isRide ? 'Pedalada' : activity.type);
            
            // Gerar HTML de fotos anexadas se existirem
            let mediaHtml = '';
            if (activity.media && activity.media.length > 0) {
                mediaHtml = '<div class="activity-media-container">';
                activity.media.forEach(mediaPath => {
                    mediaHtml += `
                        <div class="activity-media-item" data-src="${mediaPath}" data-title="${activity.name}">
                            <img src="${mediaPath}" alt="Foto da atividade ${activity.name}">
                            <div class="activity-media-overlay">
                                <i class="fa-solid fa-expand"></i>
                            </div>
                        </div>
                    `;
                });
                mediaHtml += '</div>';
            }

            // Descrição da atividade se houver
            const descHtml = activity.description ? `<p class="activity-desc">"${activity.description}"</p>` : '';
            
            // Frequência cardíaca se houver
            const hrHtml = activity.avg_hr ? `
                <div class="activity-metric-col">
                    <span class="act-metric-label">FC Média</span>
                    <span class="act-metric-val">${activity.avg_hr} bpm</span>
                </div>
            ` : '';

            // Pace ou velocidade
            const paceLabel = isRun ? 'Ritmo Médio' : 'Velocidade Média';

            feedHtml += `
                <div class="activity-card">
                    <div class="activity-card-header">
                        <div class="activity-profile">
                            <div class="avatar-wrapper">
                                <img src="media/destaques/f61bb2cb-3db1-4e04-a4ae-0e6925a6eb93.jpg" alt="Barbara Zarate" class="avatar-img">
                                <div class="sport-icon-badge ${sportBadgeClass}">
                                    <i class="fa-solid ${sportIcon}"></i>
                                </div>
                            </div>
                            <div class="activity-meta">
                                <span class="athlete-name">Barbara Zarate</span>
                                <span class="activity-date">${activity.formatted_date}</span>
                            </div>
                        </div>
                        <div class="activity-badge">
                            <i class="fa-brands fa-strava"></i> Strava
                        </div>
                    </div>
                    
                    <h3 class="activity-title">${activity.name || (sportName + ' Matinal')}</h3>
                    ${descHtml}
                    
                    <div class="activity-metrics-grid">
                        <div class="activity-metric-col">
                            <span class="act-metric-label">Distância</span>
                            <span class="act-metric-val">${activity.distance.toFixed(2)} km</span>
                        </div>
                        <div class="activity-metric-col">
                            <span class="act-metric-label">Tempo Ativo</span>
                            <span class="act-metric-val">${formatTime(activity.moving_time)}</span>
                        </div>
                        <div class="activity-metric-col">
                            <span class="act-metric-label">${paceLabel}</span>
                            <span class="act-metric-val">${activity.pace_str || '---'}</span>
                        </div>
                        <div class="activity-metric-col">
                            <span class="act-metric-label">Ganho Elev.</span>
                            <span class="act-metric-val">${activity.elevation_gain} m</span>
                        </div>
                        ${hrHtml}
                    </div>
                    
                    ${mediaHtml}
                </div>
            `;
        });
        
        activitiesFeed.innerHTML = feedHtml;
        
        // Exibir ou ocultar botão "Carregar Mais"
        if (appData.filteredActivities.length > appData.visibleActivitiesCount) {
            loadMoreBtn.style.display = 'inline-block';
        } else {
            loadMoreBtn.style.display = 'none';
        }

        // Registrar eventos de clique para fotos do feed (abrir no Lightbox)
        document.querySelectorAll('.activity-media-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const src = item.getAttribute('data-src');
                const title = item.getAttribute('data-title');
                
                // Definir lista temporária para o Lightbox contendo apenas a imagem clicada
                activeGalleryImages = [{ path: src, title: title }];
                currentImageIndex = 0;
                openLightbox(src, title);
            });
        });
    }

    // Evento do botão Carregar Mais
    if (loadMoreBtn) {
        loadMoreBtn.addEventListener('click', () => {
            appData.visibleActivitiesCount += 5;
            renderActivitiesFeed();
        });
    }

    // --- 5. FILTROS E PESQUISA DE ATIVIDADES ---
    function filterActivities() {
        const query = searchInput.value.toLowerCase().trim();
        const activeFilterBtn = document.querySelector('.filter-btn.active');
        const typeFilter = activeFilterBtn ? activeFilterBtn.getAttribute('data-filter') : 'all';
        
        appData.filteredActivities = appData.activities.filter(activity => {
            const isRun = ['corrida', 'run'].includes(activity.type.toLowerCase());
            const isRide = ['pedalada', 'ride', 'ciclismo'].includes(activity.type.toLowerCase());
            
            // Filtro de Tipo
            let matchesType = true;
            if (typeFilter === 'corrida') matchesType = isRun;
            else if (typeFilter === 'pedalada') matchesType = isRide;
            else if (typeFilter === 'midia') matchesType = activity.media && activity.media.length > 0;
            
            // Filtro de Busca por Texto
            let matchesQuery = true;
            if (query) {
                const nameMatch = activity.name && activity.name.toLowerCase().includes(query);
                const descMatch = activity.description && activity.description.toLowerCase().includes(query);
                const dateMatch = activity.formatted_date && activity.formatted_date.includes(query);
                matchesQuery = nameMatch || descMatch || dateMatch;
            }
            
            return matchesType && matchesQuery;
        });
        
        // Resetar paginação
        appData.visibleActivitiesCount = 5;
        renderActivitiesFeed();
    }

    // Evento de Digitação na Busca
    if (searchInput) {
        searchInput.addEventListener('input', filterActivities);
    }

    // Evento de Clique nos Botões de Filtro
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            filterActivities();
        });
    });

    // --- 6. GALERIA DE FOTOS ---
    function renderGallery() {
        if (!galleryGrid) return;
        
        let filteredPhotos = appData.gallery;
        if (appData.currentGalleryFilter !== 'all') {
            filteredPhotos = appData.gallery.filter(p => p.category === appData.currentGalleryFilter);
        }

        // Registrar imagens ativas no momento para navegação no Lightbox
        activeGalleryImages = [...filteredPhotos];

        let galleryHtml = '';
        
        filteredPhotos.forEach((photo, index) => {
            // Criar layout irregular dinâmico (estilo Masonry) baseado no index
            let layoutClass = '';
            if (index % 7 === 1 || index % 7 === 5) {
                layoutClass = 'vertical';
            } else if (index % 7 === 3) {
                layoutClass = 'horizontal';
            }

            galleryHtml += `
                <div class="gallery-item ${layoutClass}" data-index="${index}">
                    <img src="${photo.path}" alt="${photo.title}">
                    <div class="gallery-item-info">
                        <div>
                            <span class="gallery-item-category">${photo.category === 'destaque' ? 'Destaque' : 'Treino'}</span>
                            <h4 class="gallery-item-title">${photo.title}</h4>
                        </div>
                        <i class="fa-solid fa-expand gallery-icon-zoom"></i>
                    </div>
                </div>
            `;
        });

        galleryGrid.innerHTML = galleryHtml;

        // Adicionar eventos de clique para abrir Lightbox nas fotos da galeria
        document.querySelectorAll('.gallery-item').forEach(item => {
            item.addEventListener('click', () => {
                const index = parseInt(item.getAttribute('data-index'), 10);
                currentImageIndex = index;
                const photo = activeGalleryImages[index];
                openLightbox(photo.path, photo.title);
            });
        });
    }

    // Filtros de Categoria da Galeria
    galleryTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            galleryTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            appData.currentGalleryFilter = tab.getAttribute('data-gallery-filter');
            renderGallery();
        });
    });

    // --- 7. LIGHTBOX (VISUALIZADOR DE IMAGENS) ---
    function openLightbox(src, title) {
        lightboxImg.src = src;
        lightboxCaption.innerText = title || '';
        lightbox.classList.add('active');
        lightbox.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden'; // Bloquear scroll do fundo

        // Ocultar/Exibir botões de navegação se houver apenas uma imagem
        if (activeGalleryImages.length <= 1) {
            lightboxPrev.style.display = 'none';
            lightboxNext.style.display = 'none';
        } else {
            lightboxPrev.style.display = 'flex';
            lightboxNext.style.display = 'flex';
        }
    }

    function closeLightbox() {
        lightbox.classList.remove('active');
        lightbox.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = ''; // Restaurar scroll
        lightboxImg.src = '';
    }

    function navigateLightbox(direction) {
        if (activeGalleryImages.length <= 1) return;
        
        currentImageIndex += direction;
        
        // Loop infinito na galeria
        if (currentImageIndex < 0) {
            currentImageIndex = activeGalleryImages.length - 1;
        } else if (currentImageIndex >= activeGalleryImages.length) {
            currentImageIndex = 0;
        }
        
        const nextPhoto = activeGalleryImages[currentImageIndex];
        lightboxImg.src = nextPhoto.path;
        lightboxCaption.innerText = nextPhoto.title || '';
    }

    // Eventos do Lightbox
    if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
    if (lightboxPrev) lightboxPrev.addEventListener('click', () => navigateLightbox(-1));
    if (lightboxNext) lightboxNext.addEventListener('click', () => navigateLightbox(1));
    
    // Fechar ao clicar fora da imagem
    if (lightbox) {
        lightbox.addEventListener('click', (e) => {
            if (e.target === lightbox || e.target === document.querySelector('.lightbox-content-wrapper')) {
                closeLightbox();
            }
        });
    }

    // Atalhos de Teclado
    document.addEventListener('keydown', (e) => {
        if (!lightbox.classList.contains('active')) return;
        
        if (e.key === 'Escape') closeLightbox();
        else if (e.key === 'ArrowLeft') navigateLightbox(-1);
        else if (e.key === 'ArrowRight') navigateLightbox(1);
    });


    // --- 8. GRÁFICOS (CHART.JS) ---
    
    // Agrupar atividades por Mês-Ano
    function getMonthlyData() {
        const monthly = {};
        
        // Processar do mais antigo ao mais recente para o gráfico
        const chronologicalActivities = [...appData.activities].reverse();
        
        chronologicalActivities.forEach(act => {
            if (!act.iso_date) return;
            const dateObj = new Date(act.iso_date);
            const monthLabel = dateObj.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' });
            
            if (!monthly[monthLabel]) {
                monthly[monthLabel] = { corrida: 0, pedalada: 0 };
            }
            
            const isRun = ['corrida', 'run'].includes(act.type.toLowerCase());
            const isRide = ['pedalada', 'ride', 'ciclismo'].includes(act.type.toLowerCase());
            
            if (isRun) {
                monthly[monthLabel].corrida += act.distance;
            } else if (isRide) {
                monthly[monthLabel].pedalada += act.distance;
            }
        });

        // Pegar os últimos 6 meses com dados
        const labels = Object.keys(monthly).slice(-6);
        const corridaDist = labels.map(l => round(monthly[l].corrida, 1));
        const pedaladaDist = labels.map(l => round(monthly[l].pedalada, 1));

        return { labels, corridaDist, pedaladaDist };
    }

    // Obter dados de Pace
    function getPaceEvolutionData() {
        // Apenas corridas que tenham pace calculado
        const runs = appData.activities
            .filter(act => ['corrida', 'run'].includes(act.type.toLowerCase()) && act.pace_seconds > 0)
            .reverse() // Do mais antigo ao mais recente
            .slice(-20); // Últimas 20 corridas

        const labels = runs.map((r, i) => r.formatted_date.split(' ')[0]); // Apenas a data
        const paceSeconds = runs.map(r => r.pace_seconds);
        const distances = runs.map(r => r.distance);

        return { labels, paceSeconds, distances };
    }

    // Obter Zonas de Frequência Cardíaca
    function getHeartRateZonesData() {
        const runsWithHr = appData.activities.filter(act => ['corrida', 'run'].includes(act.type.toLowerCase()) && act.avg_hr);
        
        // Zonas de Esforço Cardíaco
        const zones = {
            'Z1 (Recuperação <130)': 0,
            'Z2 (Aeróbico 130-150)': 0,
            'Z3 (Limiar 150-170)': 0,
            'Z4 (Anaeróbico 170-185)': 0,
            'Z5 (Esforço Máx. >185)': 0
        };

        runsWithHr.forEach(act => {
            const hr = act.avg_hr;
            if (hr < 130) zones['Z1 (Recuperação <130)']++;
            else if (hr >= 130 && hr < 150) zones['Z2 (Aeróbico 130-150)']++;
            else if (hr >= 150 && hr < 170) zones['Z3 (Limiar 150-170)']++;
            else if (hr >= 170 && hr < 185) zones['Z4 (Anaeróbico 170-185)']++;
            else if (hr >= 185) zones['Z5 (Esforço Máx. >185)']++;
        });

        return {
            labels: Object.keys(zones),
            values: Object.values(zones)
        };
    }

    // Divisão por Esporte (Doughnut)
    function getSportsSplitData() {
        const runDist = appData.activities.filter(act => ['corrida', 'run'].includes(act.type.toLowerCase())).reduce((acc, act) => acc + act.distance, 0);
        const cycleDist = appData.activities.filter(act => ['pedalada', 'ride', 'ciclismo'].includes(act.type.toLowerCase())).reduce((acc, act) => acc + act.distance, 0);
        
        return {
            labels: ['Corrida', 'Ciclismo'],
            values: [round(runDist, 1), round(cycleDist, 1)]
        };
    }

    function round(value, decimals) {
        return Number(Math.round(value + 'e' + decimals) + 'e-' + decimals);
    }

    // Configurações Gerais para os Gráficos de Modo Escuro
    const chartDefaults = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                labels: {
                    color: '#b5b3c5',
                    font: { family: 'Plus Jakarta Sans', size: 12 }
                }
            },
            tooltip: {
                backgroundColor: 'rgba(8, 7, 16, 0.95)',
                titleColor: '#fff',
                bodyColor: '#b5b3c5',
                borderColor: 'rgba(255, 255, 255, 0.08)',
                borderWidth: 1,
                padding: 12,
                titleFont: { family: 'Outfit', size: 13, weight: 'bold' },
                bodyFont: { family: 'Plus Jakarta Sans', size: 12 }
            }
        },
        scales: {
            x: {
                grid: { color: 'rgba(255, 255, 255, 0.03)' },
                ticks: { color: '#6e6b82', font: { family: 'Plus Jakarta Sans', size: 11 } }
            },
            y: {
                grid: { color: 'rgba(255, 255, 255, 0.03)' },
                ticks: { color: '#6e6b82', font: { family: 'Plus Jakarta Sans', size: 11 } }
            }
        }
    };

    function initCharts() {
        renderVolumeChart();
    }

    function renderVolumeChart() {
        const ctx = document.getElementById('evolutionChart').getContext('2d');
        const data = getMonthlyData();
        
        if (appData.chartInstance) appData.chartInstance.destroy();

        appData.chartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: data.labels,
                datasets: [
                    {
                        label: 'Corrida (km)',
                        data: data.corridaDist,
                        backgroundColor: '#ff3366',
                        borderRadius: 6,
                        borderWidth: 0
                    },
                    {
                        label: 'Ciclismo (km)',
                        data: data.pedaladaDist,
                        backgroundColor: '#ff9f43',
                        borderRadius: 6,
                        borderWidth: 0
                    }
                ]
            },
            options: {
                ...chartDefaults,
                plugins: {
                    ...chartDefaults.plugins,
                    tooltip: {
                        ...chartDefaults.plugins.tooltip,
                        callbacks: {
                            label: function(context) {
                                return `Distância: ${context.raw} km`;
                            }
                        }
                    }
                },
                scales: {
                    ...chartDefaults.scales,
                    y: {
                        ...chartDefaults.scales.y,
                        title: { display: true, text: 'Quilômetros', color: '#b5b3c5' }
                    }
                }
            }
        });
    }

    function renderPaceChart() {
        const ctx = document.getElementById('evolutionChart').getContext('2d');
        const data = getPaceEvolutionData();
        
        if (appData.chartInstance) appData.chartInstance.destroy();

        // Calcular limites do eixo Y invertido
        const minPace = Math.min(...data.paceSeconds);
        const maxPace = Math.max(...data.paceSeconds);
        const padding = 15; // 15 segundos de folga nas bordas do gráfico

        appData.chartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.labels,
                datasets: [{
                    label: 'Ritmo Médio (Pace)',
                    data: data.paceSeconds,
                    borderColor: '#ff3366',
                    backgroundColor: 'rgba(255, 51, 102, 0.08)',
                    fill: true,
                    tension: 0.35,
                    borderWidth: 3,
                    pointBackgroundColor: '#ff3366',
                    pointBorderColor: '#fff',
                    pointHoverRadius: 7,
                    pointRadius: 4
                }]
            },
            options: {
                ...chartDefaults,
                plugins: {
                    ...chartDefaults.plugins,
                    tooltip: {
                        ...chartDefaults.plugins.tooltip,
                        callbacks: {
                            label: function(context) {
                                const totalSecs = context.raw;
                                const m = Math.floor(totalSecs / 60);
                                const s = totalSecs % 60;
                                return `Pace: ${m}:${s.toString().padStart(2, '0')} /km (Dist: ${data.distances[context.dataIndex]} km)`;
                            }
                        }
                    }
                },
                scales: {
                    x: chartDefaults.scales.x,
                    y: {
                        ...chartDefaults.scales.y,
                        // Inverter o eixo Y para que o ritmo mais baixo (mais rápido) fique no topo
                        reverse: true,
                        min: Math.max(0, minPace - padding),
                        max: maxPace + padding,
                        ticks: {
                            color: '#6e6b82',
                            callback: function(value) {
                                const m = Math.floor(value / 60);
                                const s = value % 60;
                                return `${m}:${s.toString().padStart(2, '0')}`;
                            }
                        },
                        title: { display: true, text: 'Minutos por Quilômetro', color: '#b5b3c5' }
                    }
                }
            }
        });
    }

    function renderHeartRateChart() {
        const ctx = document.getElementById('evolutionChart').getContext('2d');
        const data = getHeartRateZonesData();
        
        if (appData.chartInstance) appData.chartInstance.destroy();

        appData.chartInstance = new Chart(ctx, {
            type: 'polarArea',
            data: {
                labels: data.labels,
                datasets: [{
                    data: data.values,
                    backgroundColor: [
                        'rgba(16, 172, 132, 0.55)', // Verde
                        'rgba(9, 132, 227, 0.55)',  // Azul
                        'rgba(255, 159, 67, 0.55)', // Laranja
                        'rgba(255, 51, 102, 0.55)', // Vermelho suave
                        'rgba(138, 43, 226, 0.55)'  // Roxo forte
                    ],
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            color: '#b5b3c5',
                            font: { family: 'Plus Jakarta Sans', size: 11 }
                        }
                    },
                    tooltip: chartDefaults.plugins.tooltip
                },
                scales: {
                    r: {
                        grid: { color: 'rgba(255, 255, 255, 0.05)' },
                        angleLines: { color: 'rgba(255, 255, 255, 0.05)' },
                        ticks: {
                            backdropColor: 'transparent',
                            color: '#6e6b82'
                        }
                    }
                }
            }
        });
    }

    function renderSportsSplitChart() {
        const ctx = document.getElementById('evolutionChart').getContext('2d');
        const data = getSportsSplitData();
        
        if (appData.chartInstance) appData.chartInstance.destroy();

        appData.chartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: data.labels,
                datasets: [{
                    data: data.values,
                    backgroundColor: ['#ff3366', '#ff9f43'],
                    borderColor: 'rgba(8, 7, 16, 0.8)',
                    borderWidth: 3,
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: '#b5b3c5',
                            font: { family: 'Plus Jakarta Sans', size: 12 }
                        }
                    },
                    tooltip: {
                        ...chartDefaults.plugins.tooltip,
                        callbacks: {
                            label: function(context) {
                                return `Distância Acumulada: ${context.raw} km`;
                            }
                        }
                    }
                },
                cutout: '70%'
            }
        });
    }

    // Gerenciador de cliques nas Abas do Gráfico
    const chartTabs = document.querySelectorAll('.chart-tab');
    function setupChartTabs() {
        chartTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                chartTabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                
                const chartType = tab.getAttribute('data-chart');
                if (chartType === 'volume') renderVolumeChart();
                else if (chartType === 'pace') renderPaceChart();
                else if (chartType === 'hr') renderHeartRateChart();
                else if (chartType === 'sports') renderSportsSplitChart();
            });
        });
    }

    // Inicialização da Página
    loadData();
});
