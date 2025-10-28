// Админ-панель с полноценным редактором изображений
class AdminPanel {
    constructor() {
        this.currentUser = JSON.parse(localStorage.getItem('currentUser'));
        this.cards = [];
        this.manga = [];
        this.users = [];
        this.cropper = {
            image: null,
            scale: 1,
            x: 0,
            y: 0,
            isDragging: false,
            startX: 0,
            startY: 0
        };
        this.init();
    }

    async init() {
        if (!this.currentUser || this.currentUser.role !== 'admin') {
            alert('Доступ запрещен. Требуются права администратора.');
            window.location.href = 'index.html';
            return;
        }

        await this.loadData();
        this.setupTabs();
        this.setupEventListeners();
        this.displayAdminCards();
        this.displayUsersList();
    }

    async loadData() {
        try {
            this.cards = await DataStore.getCards();
            this.manga = await DataStore.getManga();
            this.users = await DataStore.getUsers();
            this.populateMangaSelect();
        } catch (error) {
            console.error('Ошибка загрузки данных:', error);
        }
    }

    populateMangaSelect() {
        const select = document.getElementById('card-manga');
        const editSelect = document.getElementById('edit-card-manga');
        
        if (select) {
            select.innerHTML = '<option value="">Выберите мангу...</option>' +
                this.manga.map(m => `<option value="${m.title}">${m.title}</option>`).join('');
        }
        
        if (editSelect) {
            editSelect.innerHTML = '<option value="">Выберите мангу...</option>' +
                this.manga.map(m => `<option value="${m.title}">${m.title}</option>`).join('');
        }
    }

    setupTabs() {
        const tabButtons = document.querySelectorAll('.tab-button');
        const tabContents = document.querySelectorAll('.tab-content');

        tabButtons.forEach(button => {
            button.addEventListener('click', () => {
                const tabId = button.getAttribute('data-tab');
                
                tabButtons.forEach(btn => btn.classList.remove('active'));
                tabContents.forEach(content => content.classList.remove('active'));
                
                button.classList.add('active');
                document.getElementById(tabId).classList.add('active');
            });
        });
    }

    setupEventListeners() {
        // Создание карточки
        document.getElementById('create-card-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.createCard();
        });

        // Загрузка изображения для карточки
        document.getElementById('card-image')?.addEventListener('change', (e) => {
            this.handleImageUpload(e);
        });

        // Обрезка изображения
        document.getElementById('zoom-in')?.addEventListener('click', () => this.zoomImage(0.2));
        document.getElementById('zoom-out')?.addEventListener('click', () => this.zoomImage(-0.2));
        document.getElementById('crop-apply')?.addEventListener('click', () => this.applyCrop());
        document.getElementById('crop-cancel')?.addEventListener('click', () => this.cancelCrop());

        // Перетаскивание изображения
        this.setupDragEvents();

        // Модальное окно редактирования
        this.setupEditModal();

        // Создание манги
        document.getElementById('create-manga-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.createManga();
        });
    }

    setupDragEvents() {
        const cropArea = document.getElementById('crop-area');
        if (!cropArea) return;

        cropArea.addEventListener('mousedown', (e) => this.startDrag(e));
        cropArea.addEventListener('touchstart', (e) => this.startDrag(e.touches[0]));
        
        document.addEventListener('mousemove', (e) => this.drag(e));
        document.addEventListener('touchmove', (e) => this.drag(e.touches[0]));
        
        document.addEventListener('mouseup', () => this.stopDrag());
        document.addEventListener('touchend', () => this.stopDrag());
    }

    startDrag(e) {
        this.cropper.isDragging = true;
        this.cropper.startX = e.clientX - this.cropper.x;
        this.cropper.startY = e.clientY - this.cropper.y;
        document.getElementById('crop-area').style.cursor = 'grabbing';
    }

    drag(e) {
        if (!this.cropper.isDragging) return;
        
        e.preventDefault();
        this.cropper.x = e.clientX - this.cropper.startX;
        this.cropper.y = e.clientY - this.cropper.startY;
        this.updateCropperDisplay();
    }

    stopDrag() {
        this.cropper.isDragging = false;
        document.getElementById('crop-area').style.cursor = 'grab';
    }

    handleImageUpload(event) {
        const file = event.target.files[0];
        if (!file) return;

        // Проверяем тип файла
        if (!file.type.startsWith('image/')) {
            alert('Пожалуйста, выберите файл изображения');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            this.showImageCropper(e.target.result);
        };
        reader.readAsDataURL(file);
    }

    showImageCropper(imageSrc) {
        const cropper = document.getElementById('image-cropper');
        const cropImage = document.getElementById('crop-image');
        
        this.cropper.image = new Image();
        this.cropper.image.onload = () => {
            cropImage.src = imageSrc;
            this.resetCropper();
            cropper.style.display = 'block';
            
            // Прокручиваем к обрезчику
            cropper.scrollIntoView({ behavior: 'smooth' });
        };
        this.cropper.image.src = imageSrc;
    }

    resetCropper() {
        this.cropper.scale = 1;
        this.cropper.x = 0;
        this.cropper.y = 0;
        this.updateCropperDisplay();
    }

    updateCropperDisplay() {
        const cropImage = document.getElementById('crop-image');
        if (!cropImage) return;

        cropImage.style.transform = `scale(${this.cropper.scale}) translate(${this.cropper.x}px, ${this.cropper.y}px)`;
    }

    zoomImage(delta) {
        this.cropper.scale = Math.max(0.5, Math.min(5, this.cropper.scale + delta));
        this.updateCropperDisplay();
    }

    applyCrop() {
        if (!this.cropper.image) {
            alert('Сначала загрузите изображение');
            return;
        }

        // Создаем canvas для обрезки
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        // Размеры области обрезки
        const cropWidth = 200;
        const cropHeight = 280;
        
        canvas.width = cropWidth;
        canvas.height = cropHeight;

        // Вычисляем координаты для обрезки
        const scale = this.cropper.scale;
        const x = -this.cropper.x / scale;
        const y = -this.cropper.y / scale;
        const width = this.cropper.image.width / scale;
        const height = this.cropper.image.height / scale;

        // Рисуем обрезанное изображение
        ctx.drawImage(
            this.cropper.image,
            x, y, width, height, // source
            0, 0, cropWidth, cropHeight // destination
        );

        // Получаем обрезанное изображение как base64
        const croppedImageData = canvas.toDataURL('image/jpeg', 0.9);

        // Показываем превью
        const preview = document.getElementById('card-image-preview');
        preview.innerHTML = `<img src="${croppedImageData}" alt="Cropped Preview" style="max-width: 200px; border-radius: 5px;">`;
        
        // Сохраняем обрезанное изображение
        this.croppedImageData = croppedImageData;
        
        // Скрываем обрезчик
        document.getElementById('image-cropper').style.display = 'none';
        
        alert('Изображение обрезано! Теперь можно создать карточку.');
    }

    cancelCrop() {
        document.getElementById('image-cropper').style.display = 'none';
        document.getElementById('card-image').value = '';
        this.cropper.image = null;
        this.croppedImageData = null;
    }

    async createCard() {
        if (!this.croppedImageData) {
            alert('Пожалуйста, загрузите и обрежьте изображение');
            return;
        }

        const formData = {
            name: document.getElementById('card-name').value,
            manga: document.getElementById('card-manga').value,
            rarity: document.getElementById('card-rarity').value,
            id: document.getElementById('card-id').value,
            description: document.getElementById('card-description').value,
            image: this.croppedImageData
        };

        // Валидация
        if (!this.validateCard(formData)) {
            return;
        }

        try {
            // Проверяем уникальность ID
            if (this.cards.find(card => card.id == formData.id)) {
                alert('Карточка с таким ID уже существует!');
                return;
            }

            const newCard = {
                id: parseInt(formData.id),
                name: formData.name,
                manga: formData.manga,
                rarity: formData.rarity,
                image: formData.image,
                description: formData.description
            };

            this.cards.push(newCard);
            await DataStore.saveCards(this.cards);

            alert('Карточка успешно создана!');
            this.resetCardForm();
            this.displayAdminCards();
        } catch (error) {
            alert('Ошибка при создании карточки: ' + error.message);
        }
    }

    validateCard(data) {
        if (!data.name.trim()) {
            alert('Введите имя персонажа');
            return false;
        }
        if (!data.manga) {
            alert('Выберите мангу');
            return false;
        }
        if (!data.id.trim()) {
            alert('Введите ID карточки');
            return false;
        }
        return true;
    }

    resetCardForm() {
        document.getElementById('create-card-form').reset();
        document.getElementById('card-image-preview').innerHTML = '';
        document.getElementById('image-cropper').style.display = 'none';
        this.cropper.image = null;
        this.croppedImageData = null;
    }

    displayAdminCards() {
        const container = document.getElementById('admin-cards-grid');
        if (!container) return;

        container.innerHTML = this.cards.map(card => `
            <div class="admin-card card-rarity-${card.rarity}">
                <img src="${card.image}" alt="${card.name}" 
                     style="width: 100%; height: 150px; object-fit: cover; border-radius: 5px;">
                <div class="card-info">
                    <h4>${card.name}</h4>
                    <p>${card.manga}</p>
                    <div class="card-rarity ${card.rarity}">
                        ${this.getRarityText(card.rarity)}
                    </div>
                    <div class="admin-card-actions">
                        <button class="form-button" onclick="adminPanel.editCard(${card.id})">
                            Редактировать
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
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

    // ... остальные методы (setupEditModal, editCard, saveCardChanges, deleteCard, createManga, displayUsersList) остаются без изменений ...
    setupEditModal() {
        const modal = document.getElementById('edit-card-modal');
        const closeBtn = modal?.querySelector('.close');
        const form = document.getElementById('edit-card-form');

        if (closeBtn) {
            closeBtn.onclick = () => {
                modal.style.display = 'none';
            };
        }

        if (form) {
            form.onsubmit = async (e) => {
                e.preventDefault();
                await this.saveCardChanges();
            };
        }

        document.getElementById('delete-card').onclick = async () => {
            if (confirm('Вы уверены, что хотите удалить эту карточку?')) {
                await this.deleteCard();
            }
        };

        window.onclick = (event) => {
            if (event.target === modal) {
                modal.style.display = 'none';
            }
        };
    }

    editCard(cardId) {
        const card = this.cards.find(c => c.id === cardId);
        if (!card) return;

        document.getElementById('edit-card-id').value = card.id;
        document.getElementById('edit-card-name').value = card.name;
        document.getElementById('edit-card-manga').value = card.manga;
        document.getElementById('edit-card-rarity').value = card.rarity;
        document.getElementById('edit-card-description').value = card.description || '';

        document.getElementById('edit-card-modal').style.display = 'block';
    }

    async saveCardChanges() {
        const cardId = parseInt(document.getElementById('edit-card-id').value);
        const cardIndex = this.cards.findIndex(c => c.id === cardId);

        if (cardIndex === -1) return;

        this.cards[cardIndex] = {
            ...this.cards[cardIndex],
            name: document.getElementById('edit-card-name').value,
            manga: document.getElementById('edit-card-manga').value,
            rarity: document.getElementById('edit-card-rarity').value,
            description: document.getElementById('edit-card-description').value
        };

        try {
            await DataStore.saveCards(this.cards);
            this.displayAdminCards();
            document.getElementById('edit-card-modal').style.display = 'none';
            alert('Изменения сохранены!');
        } catch (error) {
            alert('Ошибка при сохранении изменений: ' + error.message);
        }
    }

    async deleteCard() {
        const cardId = parseInt(document.getElementById('edit-card-id').value);
        this.cards = this.cards.filter(c => c.id !== cardId);

        try {
            await DataStore.saveCards(this.cards);
            this.displayAdminCards();
            document.getElementById('edit-card-modal').style.display = 'none';
            alert('Карточка удалена!');
        } catch (error) {
            alert('Ошибка при удалении карточки: ' + error.message);
        }
    }

    async createManga() {
        const formData = {
            title: document.getElementById('manga-title').value,
            author: document.getElementById('manga-author').value,
            year: parseInt(document.getElementById('manga-year').value),
            chapters: parseInt(document.getElementById('manga-chapters').value),
            description: document.getElementById('manga-description-admin').value,
            tags: document.getElementById('manga-tags-input').value.split(',').map(tag => tag.trim()),
            cover: '' // В реальном приложении здесь будет загрузка обложки
        };

        // Валидация
        if (!this.validateManga(formData)) {
            return;
        }

        try {
            const newManga = {
                id: this.manga.length > 0 ? Math.max(...this.manga.map(m => m.id)) + 1 : 1,
                title: formData.title,
                author: formData.author,
                year: formData.year,
                chapters: formData.chapters,
                description: formData.description,
                tags: formData.tags,
                cover: 'images/manga/default.jpg',
                rating: 0
            };

            this.manga.push(newManga);
            await DataStore.saveManga(this.manga);

            alert('Манга успешно добавлена!');
            document.getElementById('create-manga-form').reset();
            this.populateMangaSelect();
        } catch (error) {
            alert('Ошибка при добавлении манги: ' + error.message);
        }
    }

    validateManga(data) {
        if (!data.title.trim()) {
            alert('Введите название манги');
            return false;
        }
        if (!data.author.trim()) {
            alert('Введите автора');
            return false;
        }
        if (!data.year || data.year < 1900 || data.year > new Date().getFullYear()) {
            alert('Введите корректный год');
            return false;
        }
        if (!data.chapters || data.chapters < 1) {
            alert('Введите количество глав');
            return false;
        }
        return true;
    }

    displayUsersList() {
        const container = document.getElementById('users-list');
        if (!container) return;

        container.innerHTML = this.users.map(user => `
            <div class="user-item">
                <img src="${user.avatar || 'images/avatars/default.jpg'}" alt="${user.username}" class="user-avatar">
                <div class="user-info">
                    <h4>${user.username}</h4>
                    <p>${user.email}</p>
                    <p>Зарегистрирован: ${Utils.formatDate(user.joined)}</p>
                </div>
                <div class="user-role role-${user.role}">
                    ${user.role === 'admin' ? '👑 Админ' : '👤 Пользователь'}
                </div>
            </div>
        `).join('');
    }
}

// Инициализация админ-панели
const adminPanel = new AdminPanel();