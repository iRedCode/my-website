// Система чата
class ChatSystem {
    constructor() {
        this.messages = [];
        this.currentUser = JSON.parse(localStorage.getItem('currentUser'));
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadSampleMessages();
        this.updateChatInterface();
    }

    setupEventListeners() {
        const chatInput = document.getElementById('chat-input');
        const sendButton = document.getElementById('send-message');

        if (chatInput && sendButton) {
            sendButton.addEventListener('click', () => {
                this.sendMessage();
            });

            chatInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.sendMessage();
                }
            });
        }
    }

    updateChatInterface() {
        const chatInput = document.getElementById('chat-input');
        const sendButton = document.getElementById('send-message');
        const chatNotice = document.querySelector('.chat-notice');

        if (this.currentUser) {
            // Пользователь авторизован
            if (chatInput) chatInput.disabled = false;
            if (sendButton) sendButton.disabled = false;
            if (chatNotice) chatNotice.style.display = 'none';
        } else {
            // Пользователь не авторизован
            if (chatInput) chatInput.disabled = true;
            if (sendButton) sendButton.disabled = true;
            if (chatNotice) chatNotice.style.display = 'block';
        }
    }

    loadSampleMessages() {
        // Загрузка примеров сообщений для демо
        this.messages = [
            {
                id: 1,
                userId: 1,
                username: 'admin',
                avatar: 'images/avatars/default.jpg',
                text: 'Добро пожаловать в чат сообщества MangaSite! 🎉',
                timestamp: new Date(Date.now() - 3600000).toISOString(),
                type: 'system'
            },
            {
                id: 2,
                userId: 2,
                username: 'manga_fan',
                avatar: 'images/avatars/default.jpg',
                text: 'Привет всем! Кто-нибудь читал последнюю главу Ван Пис?',
                timestamp: new Date(Date.now() - 1800000).toISOString(),
                type: 'user'
            },
            {
                id: 3,
                userId: 3,
                username: 'otaku_girl',
                avatar: 'images/avatars/default.jpg',
                text: 'Да, просто потрясающе! Не могу дождаться продолжения 😊',
                timestamp: new Date(Date.now() - 1200000).toISOString(),
                type: 'user'
            },
            {
                id: 4,
                userId: 1,
                username: 'admin',
                avatar: 'images/avatars/default.jpg',
                text: 'Напоминаю, что на этой неделе добавляем новые карточки из Наруто!',
                timestamp: new Date(Date.now() - 600000).toISOString(),
                type: 'user'
            }
        ];

        this.displayMessages();
    }

    displayMessages() {
        const container = document.getElementById('chat-messages');
        if (!container) return;

        container.innerHTML = this.messages.map(message => {
            const isOwn = this.currentUser && message.userId === this.currentUser.id;
            const messageClass = isOwn ? 'message-own' : 'message-other';
            const time = new Date(message.timestamp).toLocaleTimeString('ru-RU', {
                hour: '2-digit',
                minute: '2-digit'
            });

            if (message.type === 'system') {
                return `
                    <div class="chat-message system-message">
                        <div class="message-text" style="text-align: center; color: #7f8c8d; font-style: italic;">
                            ${message.text}
                        </div>
                    </div>
                `;
            }

            return `
                <div class="chat-message ${messageClass}">
                    <div class="message-header">
                        <span class="message-sender">${message.username}</span>
                        <span class="message-time">${time}</span>
                    </div>
                    <div class="message-text">${this.escapeHtml(message.text)}</div>
                </div>
            `;
        }).join('');

        // Прокручиваем вниз
        container.scrollTop = container.scrollHeight;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    async sendMessage() {
        if (!this.currentUser) {
            alert('Войдите в систему, чтобы отправлять сообщения');
            return;
        }

        const input = document.getElementById('chat-input');
        const messageText = input.value.trim();

        if (!messageText) return;

        // Создаем новое сообщение
        const newMessage = {
            id: this.messages.length + 1,
            userId: this.currentUser.id,
            username: this.currentUser.username,
            avatar: this.currentUser.avatar,
            text: messageText,
            timestamp: new Date().toISOString(),
            type: 'user'
        };

        // В реальном приложении здесь будет отправка на сервер
        this.messages.push(newMessage);
        this.displayMessages();

        // Очищаем input
        input.value = '';

        // В демо-режиме добавляем автоматический ответ
        setTimeout(() => {
            this.addAutoResponse(messageText);
        }, 1000 + Math.random() * 2000);
    }

    addAutoResponse(userMessage) {
        const responses = [
            "Интересно! Расскажи подробнее?",
            "Полностью согласен!",
            "А ты читал(а) эту мангу?",
            "Отличный выбор!",
            "Жду не дождусь продолжения!",
            "Как тебе арт в последней главе?",
            "Это один из моих любимых моментов!",
            "Хотел бы я иметь такую карточку в коллекции!"
        ];

        const randomResponse = responses[Math.floor(Math.random() * responses.length)];
        const randomUser = this.getRandomUser();

        const responseMessage = {
            id: this.messages.length + 1,
            userId: randomUser.id,
            username: randomUser.username,
            avatar: randomUser.avatar,
            text: randomResponse,
            timestamp: new Date().toISOString(),
            type: 'user'
        };

        this.messages.push(responseMessage);
        this.displayMessages();
    }

    getRandomUser() {
        const users = [
            { id: 2, username: 'manga_fan', avatar: 'images/avatars/default.jpg' },
            { id: 3, username: 'otaku_girl', avatar: 'images/avatars/default.jpg' }
        ];
        return users[Math.floor(Math.random() * users.length)];
    }
}

// Инициализация чата
const chatSystem = new ChatSystem();