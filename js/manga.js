// Управление каталогом манги - УПРОЩЕННАЯ ВЕРСИЯ
class MangaCatalog {
    constructor() {
        this.manga = [];
        this.filteredManga = [];
        this.currentPage = 1;
        this.itemsPerPage = 12;
        this.filters = { genre: '', sort: 'title', search: '' };
        this.init();
    }

    async init() {
        await this.loadManga();
        this.setupEventListeners();
        this.applyFilters();
    }

    async loadManga() {
        try {
            this.manga = await DataStore.getManga();
        } catch (error) {
            console.error('Ошибка загрузки манги:', error);
            this.manga = [];
        }
    }

    setupEventListeners() {
        // Фильтры
        document.getElementById('apply-filters')?.addEventListener('click', () => {
            this.updateFilters();
            this.applyFilters();
        });

        document.getElementById('reset-filters')?.addEventListener('click', () => {
            this.resetFilters();
            this.applyFilters();
        });

        // Поиск и сортировка
        Utils.setupDebouncedInput('search-input', () => {
            this.updateFilters();
            this.applyFilters();
        });

        document.getElementById('sort-filter')?.addEventListener('change', () => {
            this.updateFilters();
            this.applyFilters();
        });
    }

    updateFilters() {
        this.filters = {
            genre: document.getElementById('genre-filter')?.value || '',
            sort: document.getElementById('sort-filter')?.value || 'title',
            search: document.getElementById('search-input')?.value || ''
        };
    }

    resetFilters() {
        document.getElementById('genre-filter').value = '';
        document.getElementById('sort-filter').value = 'title';
        document.getElementById('search-input').value = '';
        this.filters = { genre: '', sort: 'title', search: '' };
    }

    applyFilters() {
        // Фильтрация
        this.filteredManga = this.manga.filter(manga => {
            let matches = true;

            if (this.filters.search) {
                const searchTerm = this.filters.search.toLowerCase();
                matches = matches && (
                    manga.title.toLowerCase().includes(searchTerm) ||
                    manga.description.toLowerCase().includes(searchTerm) ||
                    manga.author.toLowerCase().includes(searchTerm)
                );
            }

            if (this.filters.genre) {
                matches = matches && manga.tags.includes(this.filters.genre);
            }

            return matches;
        });

        // Сортировка
        this.sortManga();

        // Отображение
        this.displayResults();
        this.updatePagination();
    }

    sortManga() {
        const sortField = this.filters.sort;
        
        this.filteredManga.sort((a, b) => {
            switch (sortField) {
                case 'rating': return b.rating - a.rating;
                case 'year': return b.year - a.year;
                case 'chapters': return b.chapters - a.chapters;
                case 'title':
                default: return a.title.localeCompare(b.title);
            }
        });
    }

    displayResults() {
        const resultsCount = document.getElementById('results-count');
        if (resultsCount) {
            resultsCount.textContent = `Найдено манги: ${this.filteredManga.length}`;
        }

        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const endIndex = startIndex + this.itemsPerPage;
        const mangaToShow = this.filteredManga.slice(startIndex, endIndex);

        Components.renderGrid('manga-grid', mangaToShow, Components.createMangaCard, {
            gridClass: 'manga-grid',
            emptyMessage: 'Манга не найдена. Попробуйте изменить параметры поиска или фильтры.',
            emptyIcon: '🔍'
        });
    }

    updatePagination() {
        const pagination = document.getElementById('pagination');
        if (!pagination) return;

        const totalPages = Math.ceil(this.filteredManga.length / this.itemsPerPage);
        
        if (totalPages <= 1) {
            pagination.innerHTML = '';
            return;
        }

        let paginationHTML = '';
        
        if (this.currentPage > 1) {
            paginationHTML += `<button class="pagination-btn" onclick="mangaCatalog.goToPage(${this.currentPage - 1})">← Назад</button>`;
        }

        for (let i = 1; i <= totalPages; i++) {
            if (i === this.currentPage) {
                paginationHTML += `<span class="pagination-current">${i}</span>`;
            } else if (i === 1 || i === totalPages || Math.abs(i - this.currentPage) <= 2) {
                paginationHTML += `<button class="pagination-btn" onclick="mangaCatalog.goToPage(${i})">${i}</button>`;
            } else if (Math.abs(i - this.currentPage) === 3) {
                paginationHTML += `<span class="pagination-ellipsis">...</span>`;
            }
        }

        if (this.currentPage < totalPages) {
            paginationHTML += `<button class="pagination-btn" onclick="mangaCatalog.goToPage(${this.currentPage + 1})">Вперед →</button>`;
        }

        pagination.innerHTML = paginationHTML;
    }

    goToPage(page) {
        this.currentPage = page;
        this.displayResults();
        window.scrollTo(0, 0);
    }
}

// Инициализация каталога манги
const mangaCatalog = new MangaCatalog();