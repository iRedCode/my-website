// Читалка манги
class MangaReader {
    constructor() {
        this.currentManga = null;
        this.currentChapter = 1;
        this.currentPage = 1;
        this.totalPages = 1;
        this.chapters = [];
        this.userData = JSON.parse(localStorage.getItem('currentUser'));
        this.init();
    }

    async init() {
        const urlParams = new URLSearchParams(window.location.search);
        const mangaId = parseInt(urlParams.get('id'));

        if (!mangaId) {
            this.showError('Манга не найдена');
            return;
        }

        await this.loadManga(mangaId);
        this.setupEventListeners();
        this.loadChapter(this.currentChapter);
    }

    async loadManga(mangaId) {
        try {
            const allManga = await DataStore.getManga();
            this.currentManga = allManga.find(m => m.id === mangaId);

            if (!this.currentManga) {
                this.showError('Манга не найдена');
                return;
            }

            this.displayMangaInfo();
            this.generateChapters();
            this.updateBookmarkButton();
        } catch (error) {
            console.error('Ошибка загрузки манги:', error);
            this.showError('Ошибка загрузки манги');
        }
    }

    displayMangaInfo() {
        // Заголовок
        const header = document.getElementById('manga-header');
        header.innerHTML = `
            <div class="manga-cover">
                <img src="${this.currentManga.cover}" alt="${this.currentManga.title}">
            </div>
            <div class="manga-info">
                <h1>${this.currentManga.title}</h1>
                <p>${this.currentManga.description}</p>
            </div>
        `;

        // Информация
        document.getElementById('manga-description').textContent = this.currentManga.description;
        document.getElementById('manga-author').textContent = this.currentManga.author;
        document.getElementById('manga-year').textContent = this.currentManga.year;
        document.getElementById('manga-chapters').textContent = this.currentManga.chapters;
        document.getElementById('manga-rating').textContent = this.currentManga.rating + '/5';
        document.getElementById('manga-tags').innerHTML = this.currentManga.tags
            .map(tag => `<span class="card-tag">${tag}</span>`)
            .join('');
    }

    generateChapters() {
        const chapterSelect = document.getElementById('chapter-select');
        this.chapters = Array.from({length: Math.min(this.currentManga.chapters, 50)}, (_, i) => i + 1);
        
        chapterSelect.innerHTML = '<option value="">Выберите главу...</option>' +
            this.chapters.map(ch => 
                `<option value="${ch}">Глава ${ch}</option>`
            ).join('');
    }

    async loadChapter(chapterNumber) {
        this.currentChapter = chapterNumber;
        this.currentPage = 1;
        
        // В реальном приложении здесь будет загрузка страниц с сервера
        // Для демо генерируем случайное количество страниц
        this.totalPages = Math.floor(Math.random() * 10) + 10;
        
        this.displayPages();
        this.updateControls();
        this.updateChapterSelect();

        // Сохраняем прогресс чтения
        await this.saveReadingProgress();
    }

    displayPages() {
        const pagesContainer = document.getElementById('manga-pages');
        
        // Очищаем контейнер
        pagesContainer.innerHTML = '';
        
        // Для демо создаем placeholder страницы
        const pageHTML = `
            <div class="manga-page">
                <div class="page-placeholder">
                    <h3>${this.currentManga.title}</h3>
                    <p>Глава ${this.currentChapter} - Страница ${this.currentPage}</p>
                    <p><small>В реальном приложении здесь будет изображение страницы манги</small></p>
                </div>
            </div>
        `;
        
        pagesContainer.innerHTML = pageHTML;
    }

    updateControls() {
        document.getElementById('page-indicator').textContent = 
            `Страница ${this.currentPage} из ${this.totalPages}`;
        document.getElementById('fs-page-indicator').textContent = 
            `Страница ${this.currentPage} из ${this.totalPages}`;

        // Кнопки навигации
        document.getElementById('prev-page').disabled = this.currentPage <= 1;
        document.getElementById('next-page').disabled = this.currentPage >= this.totalPages;
        document.getElementById('fs-prev-page').disabled = this.currentPage <= 1;
        document.getElementById('fs-next-page').disabled = this.currentPage >= this.totalPages;

        // Кнопки глав
        document.getElementById('prev-chapter').disabled = this.currentChapter <= 1;
        document.getElementById('next-chapter').disabled = this.currentChapter >= this.chapters.length;
    }

    updateChapterSelect() {
        document.getElementById('chapter-select').value = this.currentChapter;
    }

    setupEventListeners() {
        // Навигация по страницам
        document.getElementById('prev-page').addEventListener('click', () => this.previousPage());
        document.getElementById('next-page').addEventListener('click', () => this.nextPage());
        document.getElementById('fs-prev-page').addEventListener('click', () => this.previousPage());
        document.getElementById('fs-next-page').addEventListener('click', () => this.nextPage());

        // Навигация по главам
        document.getElementById('prev-chapter').addEventListener('click', () => this.previousChapter());
        document.getElementById('next-chapter').addEventListener('click', () => this.nextChapter());
        document.getElementById('chapter-select').addEventListener('change', (e) => {
            if (e.target.value) {
                this.loadChapter(parseInt(e.target.value));
            }
        });

        // Закладки
        document.getElementById('bookmark-btn').addEventListener('click', () => this.toggleBookmark());
        document.getElementById('mark-read').addEventListener('click', () => this.markAsRead());

        // Полноэкранный режим
        document.getElementById('fullscreen-btn').addEventListener('click', () => this.openFullscreen());
        document.getElementById('close-fullscreen').addEventListener('click', () => this.closeFullscreen());

        // Горячие клавиши
        document.addEventListener('keydown', (e) => this.handleKeyPress(e));
    }

    previousPage() {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.displayPages();
            this.updateControls();
        }
    }

    nextPage() {
        if (this.currentPage < this.totalPages) {
            this.currentPage++;
            this.displayPages();
            this.updateControls();
            
            // Если это последняя страница главы, предлагаем следующую главу
            if (this.currentPage === this.totalPages && this.currentChapter < this.chapters.length) {
                setTimeout(() => {
                    if (confirm('Перейти к следующей главе?')) {
                        this.nextChapter();
                    }
                }, 500);
            }
        }
    }

    previousChapter() {
        if (this.currentChapter > 1) {
            this.loadChapter(this.currentChapter - 1);
        }
    }

    nextChapter() {
        if (this.currentChapter < this.chapters.length) {
            this.loadChapter(this.currentChapter + 1);
        }
    }

    async toggleBookmark() {
        if (!this.userData) {
            alert('Войдите в систему, чтобы использовать закладки');
            return;
        }

        try {
            const users = await DataStore.getUsers();
            const userIndex = users.findIndex(u => u.id === this.userData.id);
            
            if (userIndex !== -1) {
                const user = users[userIndex];
                const bookmarkIndex = user.bookmarks.indexOf(this.currentManga.id);
                
                if (bookmarkIndex === -1) {
                    // Добавляем в закладки
                    user.bookmarks.push(this.currentManga.id);
                    await DataStore.saveUsers(users);
                    this.updateBookmarkButton(true);
                    alert('Манга добавлена в закладки!');
                } else {
                    // Убираем из закладок
                    user.bookmarks.splice(bookmarkIndex, 1);
                    await DataStore.saveUsers(users);
                    this.updateBookmarkButton(false);
                    alert('Манга удалена из закладок!');
                }
                
                // Обновляем данные пользователя
                this.userData = user;
                localStorage.setItem('currentUser', JSON.stringify(user));
            }
        } catch (error) {
            alert('Ошибка при обновлении закладок: ' + error.message);
        }
    }

    updateBookmarkButton(isBookmarked = null) {
        const button = document.getElementById('bookmark-btn');
        if (!button) return;

        if (isBookmarked === null) {
            // Определяем текущее состояние
            isBookmarked = this.userData?.bookmarks?.includes(this.currentManga.id);
        }

        if (isBookmarked) {
            button.textContent = 'Убрать из закладок';
            button.classList.add('form-button-danger');
        } else {
            button.textContent = 'Добавить в закладки';
            button.classList.remove('form-button-danger');
        }
    }

    async markAsRead() {
        if (!this.userData) {
            alert('Войдите в систему, чтобы отмечать прочитанное');
            return;
        }

        try {
            const users = await DataStore.getUsers();
            const userIndex = users.findIndex(u => u.id === this.userData.id);
            
            if (userIndex !== -1) {
                const user = users[userIndex];
                
                if (!user.readManga.includes(this.currentManga.id)) {
                    user.readManga.push(this.currentManga.id);
                    await DataStore.saveUsers(users);
                    
                    // Обновляем данные пользователя
                    this.userData = user;
                    localStorage.setItem('currentUser', JSON.stringify(user));
                    
                    alert('Манга отмечена как прочитанная!');
                } else {
                    alert('Эта манга уже отмечена как прочитанная');
                }
            }
        } catch (error) {
            alert('Ошибка при обновлении списка прочитанного: ' + error.message);
        }
    }

    async saveReadingProgress() {
        if (!this.userData) return;

        // В реальном приложении здесь будет сохранение прогресса на сервер
        console.log('Сохранение прогресса:', {
            mangaId: this.currentManga.id,
            chapter: this.currentChapter,
            page: this.currentPage,
            userId: this.userData.id
        });
    }

    openFullscreen() {
        const modal = document.getElementById('fullscreen-modal');
        const content = document.getElementById('fullscreen-content');
        
        // Копируем текущую страницу в полноэкранный режим
        content.innerHTML = document.getElementById('manga-pages').innerHTML;
        
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
    }

    closeFullscreen() {
        const modal = document.getElementById('fullscreen-modal');
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }

    handleKeyPress(e) {
        if (e.key === 'ArrowLeft') {
            this.previousPage();
        } else if (e.key === 'ArrowRight') {
            this.nextPage();
        } else if (e.key === 'Escape') {
            this.closeFullscreen();
        } else if (e.key === 'F11') {
            e.preventDefault();
            this.openFullscreen();
        }
    }

    showError(message) {
        const mainContent = document.querySelector('.main-content');
        mainContent.innerHTML = `
            <div style="text-align: center; padding: 3rem;">
                <h2>Ошибка</h2>
                <p>${message}</p>
                <a href="manga.html" class="form-button">Вернуться к каталогу</a>
            </div>
        `;
    }
}

// Дополнительные стили для читалки
const readerStyles = `
<style>
.manga-reader-header {
    display: grid;
    grid-template-columns: 200px 1fr;
    gap: 2rem;
    margin-bottom: 2rem;
    background: white;
    padding: 2rem;
    border-radius: 10px;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.manga-cover img {
    width: 100%;
    border-radius: 10px;
    box-shadow: 0 4px 8px rgba(0,0,0,0.2);
}

.manga-info h1 {
    margin-bottom: 1rem;
    color: #2c3e50;
}

.reader-controls {
    background: white;
    padding: 1rem;
    border-radius: 10px;
    margin-bottom: 2rem;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.control-group {
    display: flex;
    gap: 1rem;
    align-items: center;
    flex-wrap: wrap;
    margin-bottom: 1rem;
}

.control-group:last-child {
    margin-bottom: 0;
}

.manga-pages {
    background: white;
    padding: 2rem;
    border-radius: 10px;
    margin-bottom: 2rem;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    min-height: 500px;
    display: flex;
    justify-content: center;
    align-items: center;
}

.manga-page {
    max-width: 100%;
    text-align: center;
}

.page-placeholder {
    padding: 3rem;
    background: #f8f9fa;
    border: 2px dashed #dee2e6;
    border-radius: 10px;
    color: #6c757d;
}

.bottom-controls {
    margin-top: 2rem;
}

.manga-info-section {
    background: white;
    padding: 2rem;
    border-radius: 10px;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.manga-details {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 1rem;
    margin-top: 1rem;
}

.detail-item {
    padding: 0.5rem 0;
    border-bottom: 1px solid #ecf0f1;
}

/* Полноэкранный режим */
.fullscreen-controls {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    background: rgba(0,0,0,0.8);
    padding: 1rem;
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 1rem;
    z-index: 1001;
    color: white;
}

.fullscreen-content {
    margin-top: 60px;
    height: calc(100vh - 60px);
    display: flex;
    justify-content: center;
    align-items: center;
    background: black;
}

.fullscreen-content .manga-page {
    max-height: 100%;
    max-width: 100%;
}

.fullscreen-content img {
    max-height: 100%;
    max-width: 100%;
    object-fit: contain;
}

@media (max-width: 768px) {
    .manga-reader-header {
        grid-template-columns: 1fr;
        text-align: center;
    }
    
    .control-group {
        justify-content: center;
    }
    
    .manga-details {
        grid-template-columns: 1fr;
    }
}
</style>
`;

document.head.insertAdjacentHTML('beforeend', readerStyles);

// Инициализация читалки
const mangaReader = new MangaReader();