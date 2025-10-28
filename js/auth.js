// Система аутентификации
class AuthSystem {
    constructor() {
        this.initEventListeners();
    }

    initEventListeners() {
        // Регистрация
        const registerForm = document.getElementById('register-form');
        if (registerForm) {
            registerForm.addEventListener('submit', (e) => this.handleRegister(e));
            this.setupFileUpload('avatar-upload', 'avatar', 'avatar-preview');
            this.setupFileUpload('cover-upload', 'cover', 'cover-preview');
        }

        // Вход
        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        }
    }

    setupFileUpload(uploadId, inputId, previewId) {
        const uploadElement = document.getElementById(uploadId);
        const inputElement = document.getElementById(inputId);
        const previewElement = document.getElementById(previewId);

        if (uploadElement && inputElement) {
            uploadElement.addEventListener('click', () => inputElement.click());
            inputElement.addEventListener('change', (e) => this.handleFileSelect(e, previewId));
        }
    }

    handleFileSelect(event, previewId) {
        const file = event.target.files[0];
        const previewElement = document.getElementById(previewId);
        
        if (file && previewElement) {
            const reader = new FileReader();
            reader.onload = (e) => {
                previewElement.innerHTML = `<img src="${e.target.result}" style="max-width: 200px; margin-top: 1rem; border-radius: 5px;">`;
                previewElement.style.display = 'block';
            };
            reader.readAsDataURL(file);
        }
    }

    async handleRegister(e) {
        e.preventDefault();
        console.log('Начало регистрации...');
        
        const formData = {
            username: document.getElementById('username').value,
            email: document.getElementById('email').value,
            password: document.getElementById('password').value,
            confirmPassword: document.getElementById('confirm-password').value,
            bio: document.getElementById('bio').value
        };

        console.log('Данные формы:', formData);

        // Валидация
        if (!this.validateRegistration(formData)) {
            return;
        }

        try {
            await this.registerUser(formData);
            alert('Регистрация успешна! Теперь вы можете войти.');
            window.location.href = 'login.html';
        } catch (error) {
            console.error('Ошибка регистрации:', error);
            alert('Ошибка регистрации: ' + error.message);
        }
    }

    validateRegistration(data) {
        console.log('Валидация данных...', data);
        
        if (data.password !== data.confirmPassword) {
            alert('Пароли не совпадают!');
            return false;
        }

        if (data.password.length < 6) {
            alert('Пароль должен содержать минимум 6 символов');
            return false;
        }

        if (!Utils.validateEmail(data.email)) {
            alert('Введите корректный email');
            return false;
        }

        console.log('Валидация пройдена');
        return true;
    }

    async registerUser(userData) {
        console.log('Начало регистрации пользователя...');
        const users = await DataStore.getUsers();
        console.log('Загружены пользователи:', users);
        
        // Проверка на существующего пользователя
        const existingUser = users.find(u => u.email === userData.email || u.username === userData.username);
        if (existingUser) {
            console.log('Найден существующий пользователь:', existingUser);
            throw new Error('Пользователь с таким email или именем уже существует');
        }

        // Создание нового пользователя
        const newUser = {
            id: users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1,
            username: userData.username,
            email: userData.email,
            password: userData.password,
            role: 'user',
            avatar: '',
            cover: '',
            bio: userData.bio || '',
            joined: new Date().toISOString().split('T')[0],
            bookmarks: [],
            readManga: [],
            cards: []
        };

        console.log('Новый пользователь:', newUser);

        users.push(newUser);
        const result = await DataStore.saveUsers(users);
        console.log('Результат сохранения:', result);
        
        return newUser;
    }

    async handleLogin(e) {
        e.preventDefault();
        console.log('Начало входа...');
        
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        console.log('Вход с:', { email, password });

        try {
            const user = await this.authenticateUser(email, password);
            console.log('Пользователь найден:', user);
            this.setCurrentUser(user);
            alert('Вход выполнен успешно!');
            window.location.href = 'index.html';
        } catch (error) {
            console.error('Ошибка входа:', error);
            alert('Ошибка входа: ' + error.message);
        }
    }

    async authenticateUser(email, password) {
        console.log('Аутентификация...');
        const users = await DataStore.getUsers();
        console.log('Все пользователи из хранилища:', users);
        
        const user = users.find(u => {
            console.log('Проверка пользователя:', u.email, u.password);
            return u.email === email && u.password === password;
        });
        
        if (!user) {
            console.log('Пользователь не найден');
            throw new Error('Неверный email или пароль');
        }

        console.log('Пользователь аутентифицирован:', user);
        return user;
    }

    setCurrentUser(user) {
        console.log('Сохранение пользователя в localStorage...');
        // Убираем пароль из данных в localStorage
        const { password, ...userWithoutPassword } = user;
        localStorage.setItem('currentUser', JSON.stringify(userWithoutPassword));
        console.log('Пользователь сохранен:', userWithoutPassword);
    }
}

// Инициализация системы аутентификации
const authSystem = new AuthSystem();