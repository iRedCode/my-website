// Управление сообществом пользователей
class UsersCommunity {
    constructor() {
        this.users = [];
        this.filteredUsers = [];
        this.currentUser = JSON.parse(localStorage.getItem('currentUser'));
        this.init();
    }

    async init() {
        await this.loadUsers();
        this.displayUsersGrid();
        this.setupEventListeners();
        this.updateOnlineUsers();
    }

    async loadUsers() {
        try {
            this.users = await DataStore.getUsers();
            // Убираем пароли из данных пользователей
            this.users = this.users.map(user => {
                const { password, ...userWithoutPassword } = user;
                return userWithoutPassword;
            });
            this.filteredUsers = [...this.users];
        } catch (error) {
            console.error('Ошибка загрузки пользователей:', error);
            this.users = [];
            this.filteredUsers = [];
        }
    }

    displayUsersGrid() {
        const container = document.getElementById('users-grid');
        if (!container) return;

        container.innerHTML = this.filteredUsers.map(user => `
            <div class="user-card" onclick="usersCommunity.viewUserProfile(${user.id})">
                <img src="${user.avatar}" alt="${user.username}" class="user-card-avatar">
                <h4>${user.username}</h4>
                <p>${user.role === 'admin' ? '👑 Администратор' : '👤 Пользователь'}</p>
                <p><small>На сайте с ${Utils.formatDate(user.joined)}</small></p>
                <div class="user-stats">
                    <div class="user-stat">
                        <span>${user.readManga?.length || 0}</span>
                        Манги
                    </div>
                    <div class="user-stat">
                        <span>${user.cards?.length || 0}</span>
                        Карточек
                    </div>
                </div>
            </div>
        `).join('');
    }

    setupEventListeners() {
        // Поиск пользователей
        const searchInput = document.getElementById('user-search');
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce(() => {
                this.searchUsers(searchInput.value);
            }, 300));
        }
    }

    searchUsers(query) {
        const resultsContainer = document.getElementById('search-results');
        if (!resultsContainer) return;

        if (!query.trim()) {
            resultsContainer.innerHTML = '';
            this.filteredUsers = [...this.users];
            this.displayUsersGrid();
            return;
        }

        const searchTerm = query.toLowerCase();
        const filtered = this.users.filter(user => 
            user.username.toLowerCase().includes(searchTerm) ||
            user.email.toLowerCase().includes(searchTerm)
        );

        // Показываем результаты поиска
        resultsContainer.innerHTML = filtered.map(user => `
            <div class="online-user" onclick="usersCommunity.viewUserProfile(${user.id})">
                <img src="${user.avatar}" alt="${user.username}" class="online-avatar">
                <span>${user.username}</span>
                <div class="online-status"></div>
            </div>
        `).join('');

        // Обновляем основную сетку
        this.filteredUsers = filtered;
        this.displayUsersGrid();
    }

    updateOnlineUsers() {
        const onlineContainer = document.getElementById('online-users');
        if (!onlineContainer) return;

        // В реальном приложении здесь будет запрос к серверу
        // Для демо показываем случайных пользователей как онлайн
        const onlineUsers = this.getRandomUsers(5);
        
        onlineContainer.innerHTML = onlineUsers.map(user => `
            <div class="online-user" onclick="usersCommunity.viewUserProfile(${user.id})">
                <img src="${user.avatar}" alt="${user.username}" class="online-avatar">
                <span>${user.username}</span>
                <div class="online-status"></div>
            </div>
        `).join('');
    }

    getRandomUsers(count) {
        const shuffled = [...this.users].sort(() => 0.5 - Math.random());
        return shuffled.slice(0, count);
    }

    viewUserProfile(userId) {
        window.location.href = `profile.html?user=${userId}`;
    }
}

// Инициализация сообщества
const usersCommunity = new UsersCommunity();