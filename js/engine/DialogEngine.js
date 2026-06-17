/**
 * ============================================
 * DIALOG ENGINE - Движок диалогов
 * ============================================
 * Отвечает за отображение диалогов с эффектом печати
 */

class DialogEngine {
    constructor() {
        this.dialogBox = document.getElementById('dialog-box');
        this.speakerName = document.getElementById('speaker-name');
        this.dialogText = document.getElementById('dialog-text');
        this.continueIndicator = document.querySelector('.continue-indicator');
        
        this.isTyping = false;
        this.currentText = '';
        this.typingSpeed = 50;
        this.canContinue = false;
        this.onCompleteCallback = null;
        this.currentTypingInterval = null;
        this.currentTypingTimeout = null;
        this.skipLocked = false;
        this.cooldownMs = 400;

        this.autoMode = false;
        this.autoDelayMs = 2000;
        this.autoTimeout = null;

        this.dialogLog = [];

        this.setupEventListeners();
    }

    /**
     * Настройка обработчиков событий
     */
    setupEventListeners() {
        const handleInput = () => {
            if (this.skipLocked) return;
            if (this.isTyping) {
                this.skipTyping();
            } else if (this.canContinue) {
                this.continue();
            }
        };

        this.dialogBox.addEventListener('click', handleInput);

        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' || e.code === 'Enter') {
                e.preventDefault();
                handleInput();
            }
        });
    }

    /**
     * Показать диалог с эффектом печати
     * @param {string} speaker - Имя говорящего
     * @param {string} text - Текст диалога
     * @param {string} portraitPath - Путь к портрету персонажа (опционально)
     * @param {function} onComplete - Callback после завершения
     * @param {string} musicEffect - Путь к звуковому эффекту (опционально)
     */
    showDialog(speaker, text, portraitPath = null, onComplete = null, musicEffect = null) {
        // Прерываем предыдущую анимацию печати, если она ещё идёт
        if (this.currentTypingInterval) {
            clearInterval(this.currentTypingInterval);
            this.currentTypingInterval = null;
        }
        if (this.currentTypingTimeout) {
            clearTimeout(this.currentTypingTimeout);
            this.currentTypingTimeout = null;
        }

        this.speakerName.textContent = speaker;
        this.currentText = text;
        this.onCompleteCallback = onComplete;
        this.canContinue = false;
        this.continueIndicator.style.display = 'none';

        this.dialogLog.push({ speaker, text });

        this.skipLocked = true;
        setTimeout(() => { this.skipLocked = false; }, this.cooldownMs);

        // Режим рассказчика: убираем портрет и выравниваем текст по центру
        if (!portraitPath) {
            this.dialogBox.classList.add('no-portrait');
        } else {
            this.dialogBox.classList.remove('no-portrait');
            this.dialogBox.style.setProperty('--character-portrait', `url('${portraitPath}')`);
        }

        // Воспроизводим звуковой эффект диалога
        if (musicEffect && window.game && window.game.audioManager) {
            window.game.audioManager.playSoundEffect('dialog', musicEffect);
        }

        // Эффект печати
        this.typeText(text);
    }

    /**
     * Эффект печатной машинки
     * @param {string} text - Текст для печати
     */
    typeText(text) {
        this.isTyping = true;
        this.dialogText.textContent = '';
        // Плавное появление новой реплики
        this.dialogText.classList.remove('dialog-visible');
        this.dialogText.classList.add('dialog-fading');

        let index = 0;

        const startTyping = () => {
            this.dialogText.classList.remove('dialog-fading');
            this.dialogText.classList.add('dialog-visible');

            const typeInterval = setInterval(() => {
                if (index < text.length) {
                    this.dialogText.textContent += text[index];
                    index++;
                } else {
                    clearInterval(typeInterval);
                    this.isTyping = false;
                    this.onTypingComplete();
                }
            }, this.typingSpeed);
            this.currentTypingInterval = typeInterval;
        };

        // Небольшая пауза перед началом печати для плавного перехода
        this.currentTypingTimeout = setTimeout(startTyping, 120);
    }

    /**
     * Пропустить эффект печати
     */
    skipTyping() {
        if (this.currentTypingInterval) {
            clearInterval(this.currentTypingInterval);
            this.currentTypingInterval = null;
        }
        if (this.currentTypingTimeout) {
            clearTimeout(this.currentTypingTimeout);
            this.currentTypingTimeout = null;
        }
        this.dialogText.textContent = this.currentText;
        this.isTyping = false;
        this.onTypingComplete();
    }

    /**
     * Действия после завершения печати
     */
    onTypingComplete() {
        this.canContinue = true;
        this.continueIndicator.style.display = 'block';

        if (this.autoMode) {
            this.autoTimeout = setTimeout(() => {
                if (this.canContinue && this.autoMode) {
                    this.continue();
                }
            }, this.autoDelayMs);
        }
    }

    /**
     * Продолжить к следующему диалогу
     */
    continue() {
        this.canContinue = false;
        this.continueIndicator.style.display = 'none';
        this.skipLocked = true;
        if (this.autoTimeout) { clearTimeout(this.autoTimeout); this.autoTimeout = null; }

        if (this.onCompleteCallback) {
            this.onCompleteCallback();
        }
    }

    /**
     * Скрыть диалоговое окно
     */
    hide() {
        this.dialogBox.style.display = 'none';
    }

    /**
     * Показать диалоговое окно
     */
    show() {
        this.dialogBox.style.display = 'block';
    }

    /**
     * Изменить скорость печати
     * @param {number} speed - Скорость в миллисекундах
     */
    setTypingSpeed(speed) {
        this.typingSpeed = speed;
    }

    /**
     * Принудительно завершить текущий диалог.
     * Используется при пропуске эпизода.
     */
    forceComplete() {
        if (this.currentTypingInterval) {
            clearInterval(this.currentTypingInterval);
            this.currentTypingInterval = null;
        }
        if (this.currentTypingTimeout) {
            clearTimeout(this.currentTypingTimeout);
            this.currentTypingTimeout = null;
        }
        if (this.autoTimeout) {
            clearTimeout(this.autoTimeout);
            this.autoTimeout = null;
        }
        this.isTyping = false;
        this.canContinue = false;
        this.continueIndicator.style.display = 'none';
        const cb = this.onCompleteCallback;
        this.onCompleteCallback = null;
        if (cb) cb();
    }

    toggleAutoMode() {
        this.autoMode = !this.autoMode;
        if (this.autoMode && this.canContinue) {
            this.autoTimeout = setTimeout(() => {
                if (this.canContinue && this.autoMode) {
                    this.continue();
                }
            }, this.autoDelayMs);
        }
        if (!this.autoMode && this.autoTimeout) {
            clearTimeout(this.autoTimeout);
            this.autoTimeout = null;
        }
        return this.autoMode;
    }

    getDialogLog() {
        return this.dialogLog;
    }

    clearDialogLog() {
        this.dialogLog = [];
    }
}
