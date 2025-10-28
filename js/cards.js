// Управление коллекцией карточек - ОБНОВЛЕННАЯ ВЕРСИЯ
class CardsCollection {
    constructor() {
        this.cards = [];
        this.filteredCards = [];
        this.currentPage = 1;
        this.itemsPerPage = 12;
        this.filters = {
            manga: '',
            rarity: '',
            search: ''
        };
        this.userData = JSON.parse(localStorage.getItem('currentUser'));
        this.init();
    }

    async init() {
        await this.loadCards();
        await this.loadMangaList();
        this.setupEventListeners();
        this.applyFilters();
        this.updateStats();
    }

    async loadCards() {
        try {
            this.cards = await DataStore.getCards();
        } catch (error) {
            console.error('Ошибка загрузки карточек:', error);
            this.cards = [];
        }
    }

    async loadMangaList() {
        try {
            const manga = await DataStore.getManga();
            const mangaFilter = document.getElementById('manga-filter');
            
            if (mangaFilter) {
                mangaFilter.innerHTML = '<option value="">Все манги</option>' +
                    manga.map(m => `<option value="${m.title}">${m.title}</option>`).join('');
            }
        } catch (error) {
            console.error('Ошибка загрузки списка манги:', error);
        }
    }

    setupEventListeners() {
        // Фильтры
        document.getElementById('apply-card-filters')?.addEventListener('click', () => {
            this.updateFilters();
            this.applyFilters();
        });

        document.getElementById('reset-card-filters')?.addEventListener('click', () => {
            this.resetFilters();
            this.applyFilters();
        });

        // Поиск
        const searchInput = document.getElementById('card-search');
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce(() => {
                this.updateFilters();
                this.applyFilters();
            }, 300));
        }

        // Модальное окно
        this.setupCardModal();
    }

    updateFilters() {
        this.filters = {
            manga: document.getElementById('manga-filter')?.value || '',
            rarity: document.getElementById('rarity-filter')?.value || '',
            search: document.getElementById('card-search')?.value || ''
        };
    }

    resetFilters() {
        document.getElementById('manga-filter').value = '';
        document.getElementById('rarity-filter').value = '';
        document.getElementById('card-search').value = '';
        
        this.filters = {
            manga: '',
            rarity: '',
            search: ''
        };
    }

    applyFilters() {
        // Фильтрация
        this.filteredCards = this.cards.filter(card => {
            let matches = true;

            // Поиск по имени и манге
            if (this.filters.search) {
                const searchTerm = this.filters.search.toLowerCase();
                matches = matches && (
                    card.name.toLowerCase().includes(searchTerm) ||
                    card.manga.toLowerCase().includes(searchTerm)
                );
            }

            // Фильтр по манге
            if (this.filters.manga) {
                matches = matches && card.manga === this.filters.manga;
            }

            // Фильтр по редкости
            if (this.filters.rarity) {
                matches = matches && card.rarity === this.filters.rarity;
            }

            return matches;
        });

        // Отображение
        this.displayCards();
        this.updatePagination();
        this.updateStats();
    }

    displayCards() {
        const container = document.getElementById('cards-grid');
        if (!container) return;

        // Получаем карточки для текущей страницы
        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const endIndex = startIndex + this.itemsPerPage;
        const cardsToShow = this.filteredCards.slice(startIndex, endIndex);

        if (cardsToShow.length === 0) {
            container.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
                    <h3>Карточки не найдены</h3>
                    <p>Попробуйте изменить параметры поиска или фильтры</p>
                </div>
            `;
            return;
        }

        // Отображаем карточки с новым дизайном
        container.innerHTML = cardsToShow.map(card => {
            const rarityLetter = this.getRarityLetter(card.rarity);
            const isOwned = this.userData?.cards?.includes(card.id);
            
            return `
            <div class="card card-collectible card-rarity-${card.rarity}" 
                 onclick="cardsCollection.showCardModal(${card.id})">
                
                <!-- Буква редкости -->
                <div class="rarity-badge rarity-${card.rarity}">
                    ${rarityLetter}
                </div>
                
                <!-- Статус в коллекции -->
                <div class="${isOwned ? 'card-owned' : 'card-missing'}">
                    ${isOwned ? '✓' : '?'}
                </div>
                
                <!-- Изображение карточки -->
                <img src="${card.image}" alt="${card.name}" class="card-image">
                
                <!-- Информация поверх картинки -->
                <div class="card-overlay">
                    <div class="card-overlay-title">${card.name}</div>
                    <div class="card-overlay-subtitle">${card.manga}</div>
                </div>
                
                <!-- Описание (будет видно только в модальном окне или при наведении) -->
                <div class="card-content" style="display: none;">
                    <div class="card-description">${card.description || ''}</div>
                </div>
            </div>
            `;
        }).join('');
    }

    getRarityLetter(rarity) {
        const letterMap = {
            'common': 'N',      // Normal
            'rare': 'S',        // Special  
            'epic': 'R',        // Rare
            'legendary': 'X'    // Ultra Rare
        };
        return letterMap[rarity] || rarity.charAt(0).toUpperCase();
    }

    getRarityText(rarity) {
        const rarityMap = {
            'common': 'Обычная',
            'rare': 'Редкая',
            'epic': 'Эпическая',
            'legendary': 'Легендарная'
        };
        return rarityMap[rarity] || rarity;
    }

    // ... остальные методы без изменений ...
    updatePagination() {
        const pagination = document.getElementById('cards-pagination');
        if (!pagination) return;

        const totalPages = Math.ceil(this.filteredCards.length / this.itemsPerPage);
        
        if (totalPages <= 1) {
            pagination.innerHTML = '';
            return;
        }

        let paginationHTML = '';
        
        // Предыдущая страница
        if (this.currentPage > 1) {
            paginationHTML += `<button class="pagination-btn" onclick="cardsCollection.goToPage(${this.currentPage - 1})">← Назад</button>`;
        }

        // Номера страниц
        for (let i = 1; i <= totalPages; i++) {
            if (i === this.currentPage) {
                paginationHTML += `<span class="pagination-current">${i}</span>`;
            } else if (
                i === 1 || 
                i === totalPages || 
                Math.abs(i - this.currentPage) <= 2
            ) {
                paginationHTML += `<button class="pagination-btn" onclick="cardsCollection.goToPage(${i})">${i}</button>`;
            } else if (
                Math.abs(i - this.currentPage) === 3
            ) {
                paginationHTML += `<span class="pagination-ellipsis">...</span>`;
            }
        }

        // Следующая страница
        if (this.currentPage < totalPages) {
            paginationHTML += `<button class="pagination-btn" onclick="cardsCollection.goToPage(${this.currentPage + 1})">Вперед →</button>`;
        }

        pagination.innerHTML = paginationHTML;
    }

    updateStats() {
        const totalCards = this.cards.length;
        const userCards = this.userData?.cards?.length || 0;
        const uniqueCards = new Set(this.userData?.cards || []).size;

        document.getElementById('total-cards').textContent = totalCards;
        document.getElementById('user-cards').textContent = userCards;
        document.getElementById('unique-cards').textContent = uniqueCards;
    }

    goToPage(page) {
        this.currentPage = page;
        this.displayCards();
        window.scrollTo(0, 0);
    }

    setupCardModal() {
        const modal = document.getElementById('card-modal');
        const closeBtn = modal.querySelector('.close');

        closeBtn.onclick = () => {
            modal.style.display = 'none';
        };

        window.onclick = (event) => {
            if (event.target === modal) {
                modal.style.display = 'none';
            }
        };
    }

    showCardModal(cardId) {
        const card = this.cards.find(c => c.id === cardId);
        if (!card) return;

        const modal = document.getElementById('card-modal');
        const content = document.getElementById('card-modal-content');
        const rarityLetter = this.getRarityLetter(card.rarity);

        content.innerHTML = `
            <div class="card-modal-preview">
                <div class="card-modal-image-container">
                    <img src="${card.image}" alt="${card.name}" class="card-modal-image">
                    <div class="rarity-badge rarity-${card.rarity}" style="position: absolute; top: 15px; left: 15px;">
                        ${rarityLetter}
                    </div>
                </div>
                <div class="card-modal-info">
                    <h3>${card.name}</h3>
                    <p class="card-modal-manga">${card.manga}</p>
                    <div class="card-modal-rarity ${card.rarity}">
                        ${this.getRarityText(card.rarity)}
                    </div>
                    ${card.description ? `<p class="card-modal-description">${card.description}</p>` : ''}
                    <div class="card-modal-id">
                        <strong>ID:</strong> ${card.id}
                    </div>
                    <div class="card-modal-status">
                        ${this.userData?.cards?.includes(card.id) ? 
                            '<span class="status-owned">✓ В вашей коллекции</span>' : 
                            '<span class="status-missing">Не получена</span>'
                        }
                    </div>
                </div>
            </div>
        `;

        modal.style.display = 'block';
    }
}

// Стили для модального окна карточки
const cardsStyles = `
<style>
.card-modal-preview {
    text-align: center;
}

.card-modal-image-container {
    position: relative;
    display: inline-block;
    margin-bottom: 1rem;
}

.card-modal-image {
    max-width: 300px;
    max-height: 400px;
    border-radius: 15px;
    border: 4px solid #95a5a6;
}

.card-modal-info h3 {
    margin-bottom: 0.5rem;
    color: #2c3e50;
    font-size: 1.5rem;
}

.card-modal-manga {
    color: #7f8c8d;
    margin-bottom: 0.5rem;
    font-size: 1.1rem;
}

.card-modal-description {
    margin: 1rem 0;
    color: #666;
    line-height: 1.4;
    font-size: 0.95rem;
}

.card-modal-id {
    font-size: 0.8rem;
    color: #95a5a6;
    margin: 0.5rem 0;
}

.card-modal-status {
    margin-top: 1rem;
    padding: 0.5rem;
    border-radius: 5px;
    background: #f8f9fa;
}

.status-owned {
    color: #27ae60;
    font-weight: bold;
}

.status-missing {
    color: #e74c3c;
}

.collection-stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 1rem;
    margin-bottom: 2rem;
}

.stat-card {
    background: white;
    padding: 1.5rem;
    border-radius: 10px;
    text-align: center;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.stat-card h3 {
    margin-bottom: 0.5rem;
    color: #7f8c8d;
    font-size: 0.9rem;
}

.stat-card span {
    font-size: 2rem;
    font-weight: bold;
    color: #2c3e50;
}
</style>
`;

document.head.insertAdjacentHTML('beforeend', cardsStyles);

// Инициализация коллекции карточек
const cardsCollection = new CardsCollection();