// ProfileManager - ИСПРАВЛЕННАЯ ВЕРСИЯ
class ProfileManager {
    constructor() {
        this.currentUser = JSON.parse(localStorage.getItem('currentUser'));
        this.viewedUser = null;
        this.init();
    }

    async init() {
        const urlParams = new URLSearchParams(window.location.search);
        const viewedUserId = urlParams.get('user');

        if (viewedUserId && viewedUserId != this.currentUser?.id) {
            await this.loadOtherUserProfile(parseInt(viewedUserId));
        } else {
            await this.loadOwnProfile();
        }

        this.setupModal();
    }

    async loadOwnProfile() {
        if (!this.currentUser) {
            window.location.href = 'login.html';
            return;
        }
        this.viewedUser = this.currentUser;
        await this.loadProfileData();
    }

    async loadOtherUserProfile(userId) {
        try {
            const users = await DataStore.getUsers();
            const userData = users.find(u => u.id === userId);
            
            if (userData) {
                this.viewedUser = userData;
                this.displayProfile();
                await this.loadUserContent();
                this.updateProfileForViewing();
            } else {
                this.showError('Пользователь не найден');
            }
        } catch (error) {
            console.error('Ошибка загрузки профиля:', error);
            this.showError('Ошибка загрузки профиля');
        }
    }

    async loadProfileData() {
        this.displayProfile();
        await this.loadUserContent();
    }

    displayProfile() {
        const header = document.getElementById('profile-header');
        
        if (header) {
            header.innerHTML = `
                <div class="profile-cover" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
                    ${this.viewedUser.cover ? `<img src="${this.viewedUser.cover}" alt="Обложка профиля">` : ''}
                </div>
                <div class="profile-info">
                    <div class="profile-avatar">
                        <img src="${this.viewedUser.avatar || 'images/avatars/default.jpg'}" alt="${this.viewedUser.username}">
                    </div>
                    <h2>${this.viewedUser.username}</h2>
                    <div class="profile-role">
                        ${this.viewedUser.role === 'admin' ? '👑 Администратор' : '👤 Пользователь'}
                    </div>
                    <div class="profile-bio">
                        ${this.viewedUser.bio || 'Пользователь еще не добавил информацию о себе.'}
                    </div>
                    ${this.viewedUser.id === this.currentUser?.id ? 
                        `<button class="edit-profile-btn" onclick="editProfile()">✏️ Редактировать профиль</button>` : ''
                    }
                </div>
            `;
        }

        this.updateStats();
    }

    updateStats() {
        document.getElementById('read-manga-count').textContent = this.viewedUser.readManga?.length || 0;
        document.getElementById('bookmarks-count').textContent = this.viewedUser.bookmarks?.length || 0;
        document.getElementById('cards-count').textContent = this.viewedUser.cards?.length || 0;
        document.getElementById('join-date').textContent = Utils.formatDate(this.viewedUser.joined);
    }

    async loadUserContent() {
        await Promise.all([
            this.loadBookmarks(),
            this.loadReadManga(),
            this.loadUserCards()
        ]);
    }

    async loadBookmarks() {
        try {
            const manga = await DataStore.getManga();
            const bookmarkedManga = manga.filter(m => this.viewedUser.bookmarks?.includes(m.id));
            
            Components.renderGrid('bookmarks-grid', bookmarkedManga, Components.createMangaCard, {
                gridClass: 'manga-grid',
                emptyMessage: '📚 Нет закладок',
                emptyIcon: '📚'
            });
        } catch (error) {
            console.error('Ошибка загрузки закладок:', error);
        }
    }

    async loadReadManga() {
        try {
            const manga = await DataStore.getManga();
            const readManga = manga.filter(m => this.viewedUser.readManga?.includes(m.id));
            
            Components.renderGrid('read-manga-grid', readManga, Components.createMangaCard, {
                gridClass: 'manga-grid',
                emptyMessage: '📖 Нет прочитанной манги',
                emptyIcon: '📖'
            });
        } catch (error) {
            console.error('Ошибка загрузки прочитанной манги:', error);
        }
    }

    async loadUserCards() {
        try {
            const cards = await DataStore.getCards();
            const userCards = cards.filter(c => this.viewedUser.cards?.includes(c.id));
            
            // ИСПРАВЛЕННАЯ ВЕРСИЯ: создаем безопасный обработчик клика
            const createCardWithSafeClick = (card, options) => {
                const safeClickHandler = `(function() { 
                    if (window.cardsCollection) { 
                        cardsCollection.showCardModal(${card.id});
                    } else {
                        console.log('cardsCollection не доступен для карточки ${card.id}');
                    }
                })()`;
                
                return Components.createCollectibleCard(card, {
                    ...options,
                    onClick: safeClickHandler
                });
            };
            
            Components.renderGrid('user-cards-grid', userCards, createCardWithSafeClick, {
                gridClass: 'cards-grid',
                emptyMessage: '🃏 Нет карточек в коллекции',
                emptyIcon: '🃏',
                userData: this.viewedUser,
                showStatus: true
            });
        } catch (error) {
            console.error('Ошибка загрузки карточек:', error);
        }
    }

    setupModal() {
        const modal = document.getElementById('edit-profile-modal');
        const closeBtn = modal?.querySelector('.close');
        const form = document.getElementById('edit-profile-form');

        if (closeBtn) {
            closeBtn.onclick = () => modal.style.display = 'none';
        }

        if (form) {
            form.onsubmit = async (e) => {
                e.preventDefault();
                await this.saveProfileChanges();
            };
        }

        window.onclick = (event) => {
            if (event.target === modal) {
                modal.style.display = 'none';
            }
        };
    }

    async saveProfileChanges() {
        if (!this.currentUser) return;

        try {
            const users = await DataStore.getUsers();
            const userIndex = users.findIndex(u => u.id === this.currentUser.id);
            
            if (userIndex !== -1) {
                users[userIndex].bio = document.getElementById('edit-bio').value;
                await DataStore.saveUsers(users);
                
                this.currentUser = users[userIndex];
                this.viewedUser = this.currentUser;
                localStorage.setItem('currentUser', JSON.stringify(this.currentUser));
                
                this.displayProfile();
                document.getElementById('edit-profile-modal').style.display = 'none';
                alert('Изменения сохранены!');
            }
        } catch (error) {
            alert('Ошибка при сохранении изменений: ' + error.message);
        }
    }

    updateProfileForViewing() {
        document.title = `Профиль ${this.viewedUser.username} - MangaSite`;

        const profileInfo = document.querySelector('.profile-info');
        if (profileInfo && this.viewedUser.id !== this.currentUser?.id) {
            const note = document.createElement('div');
            note.className = 'viewing-note';
            note.innerHTML = '👀 Вы просматриваете профиль другого пользователя';
            profileInfo.appendChild(note);
        }
    }

    showError(message) {
        const mainContent = document.querySelector('.main-content');
        mainContent.innerHTML = Components.createEmptyState(message, '❌');
    }
}

// Глобальная функция для редактирования профиля
function editProfile() {
    const modal = document.getElementById('edit-profile-modal');
    if (modal) {
        document.getElementById('edit-bio').value = profileManager.viewedUser.bio || '';
        modal.style.display = 'block';
    }
}

// Инициализация профиля
const profileManager = new ProfileManager();