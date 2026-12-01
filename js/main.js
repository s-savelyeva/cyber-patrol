/**
 * ============================================
 * MAIN.JS - Главный файл приложения
 * ============================================
 * Инициализация игры и управление потоком
 */

class CyberPatrolGame {
    constructor() {
        this.resourceLoader = new ResourceLoader();
        this.dialogEngine = new DialogEngine();
        this.sceneManager = new SceneManager(this.resourceLoader);
        this.characterManager = new CharacterManager(this.resourceLoader);
        this.saveLoadManager = new SaveLoadManager();
        this.taskManager = new TaskManager();
        this.audioManager = new AudioManager(this.resourceLoader);
        this.virusBlaster = new VirusBlaster();
        this.virusSurvivors = new VirusSurvivors();
        
        // Состояние игры
        this.gameState = {
            currentEpisode: 1,
            currentScene: 0,
            choices: [],
            completedEpisodes: [],
            episodeStars: {} // { episodeId: 0..3 }
        };

        // Статистика текущего эпизода (правильные ответы в мини-играх)
        this.episodeQuizStats = { total: 0, correct: 0 };

        // Текущий эпизод
        this.currentEpisodeData = null;
        this.currentSceneIndex = 0;

        // Флаг для отслеживания первого взаимодействия (для автоплея музыки)
        this.hasUserInteracted = false;

        // Режим разработчика: разблокирует все эпизоды и включает пропуск
        // Включить можно тремя способами:
        //   1. URL: index.html?dev=1  или  ?debug=1
        //   2. localStorage: localStorage.setItem('cp_dev', '1')
        //   3. Консоль: window.CP_DEV = true  (перед запуском или перезагрузи страницу)
        this.DEBUG_MODE = (() => {
            const url = new URL(location.href);
            if (url.searchParams.has('dev') || url.searchParams.has('debug')) return true;
            if (localStorage.getItem('cp_dev') === '1') return true;
            if (typeof window.CP_DEV !== 'undefined' && window.CP_DEV) return true;
            return false;
        })();
        if (this.DEBUG_MODE) console.log('DEBUG_MODE включён');

        // Токен текущего запуска эпизода (для отмены старых операций при skip)
        this.episodeRunId = 0;

        // Хранилище resolve текущего выбора (для abort при skip)
        this.currentChoicesResolve = null;
        
        // Экраны
        this.screens = {
            splash: document.getElementById('splash-screen'),
            mainMenu: document.getElementById('main-menu'),
            episodes: document.getElementById('episodes-screen'),
            game: document.getElementById('game-screen'),
            episodeComplete: document.getElementById('episode-complete-screen'),
            minigame: document.getElementById('minigame-screen'),
            survivors: document.getElementById('survivors-screen')
        };
        
        // Запускаем инициализацию
        this.init();
    }

    /**
     * Инициализация игры
     */
    async init() {
        // Инициализация Кибер-Патруль

        // Загрузка реальных ресурсов с прогресс-баром
        await this.loadAllResources();

        // Ждём нажатия клавиши/клика для перехода в меню
        await this.waitForUserInput();

        // Восстанавливаем сохранённый прогресс (пройденные эпизоды, звёзды)
        this.restoreProgress();

        // Настройка обработчиков
        this.setupEventListeners();

        // Переходим в главное меню с музыкой
        this.showScreen('mainMenu', true);

        this.updateMinigameLock();

        // Игра готова
    }

    /**
     * Загрузка всех ресурсов игры с отображением прогресса
     */
    async loadAllResources() {
        const resources = this.collectResources();

        const barFill = document.getElementById('splash-bar-fill');
        const barPercent = document.getElementById('splash-loading-percent');
        const barLabel = document.getElementById('splash-loading-label');
        const total = resources.length || 1;

        const setProgress = (loaded, tot) => {
            const pct = Math.round((loaded / tot) * 100);
            if (barFill) barFill.style.width = pct + '%';
            if (barPercent) barPercent.textContent = pct + '%';
        };

        setProgress(0, total);
        await this.resourceLoader.preloadAll(resources, (loaded, tot) => {
            setProgress(loaded, tot);
        });

        if (barLabel) barLabel.textContent = 'Готово!';
        setProgress(total, total);
        await this.sleep(400);

        if (this.resourceLoader.failed.length > 0) {
            console.warn('Не удалось загрузить ресурсы:', this.resourceLoader.failed.length);
        }
    }

    collectResources() {
        const resources = new Map();

        const add = (src, type) => {
            if (!src) return;
            const key = src.startsWith('/') ? src.slice(1) : src;
            if (!resources.has(key)) resources.set(key, type);
        };

        add('assets/photos/background/Main_background.jpg', 'image');

        if (typeof EPISODES !== 'undefined') {
            EPISODES.forEach(episode => {
                if (episode.music) add(episode.music, 'audio');
                episode.scenes.forEach(scene => {
                    if (scene.background) add(scene.background, 'image');
                    if (scene.music) add(scene.music, 'audio');
                    (scene.dialogs || []).forEach(dialog => {
                        if (dialog.musicEffect) add(dialog.musicEffect, 'audio');
                    });
                });
            });
        }

        Object.values(this.characterManager.characterImages).forEach(src => add(src, 'image'));
        Object.values(this.characterManager.portraitImages).forEach(src => add(src, 'image'));

        [
            'assets/photos/Ui/home.png',
            'assets/photos/Ui/log.png',
            'assets/photos/Ui/play_pause.png',
            'assets/photos/Ui/save.png',
            'assets/photos/Ui/settings.png',
            'assets/photos/Ui/skip.png',
        ].forEach(src => add(src, 'image'));

        [
            'assets/audio/music/main_menu_theme.mp3',
            'assets/audio/effects/ui_click.mp3',
            'assets/audio/effects/ui_wrong.mp3',
            'assets/audio/effects/ui_correct.mp3',
            'assets/audio/effects/error.mp3',
            'assets/audio/effects/sfx_success_chime.mp3',
            'assets/audio/effects/sfx_keyboard_typing.mp3',
            'assets/audio/effects/bells.mp3',
            'assets/audio/effects/mobilenotification.mp3',
            'assets/audio/effects/blaster.mp3',
            'assets/audio/music/mini_game.mp3',
            // Virus Survivors audio
            'assets/audio/effects/plasmablaster.mp3',
            'assets/audio/effects/fire.mp3',
            'assets/audio/effects/lighting.mp3',
            'assets/audio/effects/rocket.mp3',
            'assets/audio/effects/laser.mp3',
            'assets/audio/music/mini_game2.mp3',
            'assets/audio/music/mini_game2_2.mp3',
            'assets/audio/music/mini_game2_3.mp3',
        ].forEach(src => add(src, 'audio'));

        [
            'assets/photos/minigame/hero.png',
            'assets/photos/minigame/virus_green.png',
            'assets/photos/minigame/virus_yellow.png',
            'assets/photos/minigame/virus_red.png',
            'assets/photos/minigame/virus_purple.png',
            'assets/photos/minigame/virus_boss.png',
            'assets/photos/minigame/bonus_2fa.png',
            'assets/photos/minigame/bonus_antivirus.png',
            'assets/photos/minigame/bonus_update.png',
            'assets/photos/Ui/magnet.png',
            'assets/photos/Ui/heal.png',
        ].forEach(src => add(src, 'image'));

        return [...resources].map(([src, type]) => ({ src, type }));
    }

    /**
     * Ожидание первого взаимодействия пользователя
     * (нажатие клавиши, клик или касание экрана)
     */
    waitForUserInput() {
        return new Promise((resolve) => {
            // Скрываем прогресс-бар, показываем приглашение
            const loadingEl = document.getElementById('splash-loading');
            const readyEl   = document.getElementById('splash-ready');
            if (loadingEl) loadingEl.style.display = 'none';
            if (readyEl)   readyEl.classList.add('visible');

            const onInput = () => {
                document.removeEventListener('keydown', onInput);
                document.removeEventListener('click',   onInput);
                document.removeEventListener('touchstart', onInput);
                resolve();
            };

            document.addEventListener('keydown',    onInput, { once: true });
            document.addEventListener('click',      onInput, { once: true });
            document.addEventListener('touchstart', onInput, { once: true });
        });
    }

    /**
     * Симуляция загрузки (устарело, оставлено для совместимости)
     */
    async simulateLoading() {
        await this.sleep(400);
    }

    /**
     * Настройка обработчиков событий
     */
    setupEventListeners() {
        // Глобальный звук клика для всех кнопок/интерактивных элементов
        document.addEventListener('click', (e) => {
            this.handleFirstInteraction();
            const target = e.target.closest('button, .choice-btn, .task-option-btn, .episode-card, #dialog-box');
            if (target && !target.disabled && this.audioManager) {
                this.audioManager.playSoundEffect('ui_click');
            }
        });

        // Главное меню
        const newGameBtn = document.getElementById('new-game-btn');
        if (newGameBtn) {
            newGameBtn.addEventListener('click', () => {
                this.handleFirstInteraction();
                this.startNewGame();
            });
        }
        
        const continueBtn = document.getElementById('continue-btn');
        if (continueBtn) {
            continueBtn.addEventListener('click', () => {
                this.handleFirstInteraction();
                this.continueGame();
            });
        }
        
        const episodesBtn = document.getElementById('episodes-btn');
        if (episodesBtn) {
            episodesBtn.addEventListener('click', () => {
                this.handleFirstInteraction();
                this.showEpisodesScreen();
            });
        }
        
        const settingsBtn = document.getElementById('settings-btn');
        if (settingsBtn) {
            settingsBtn.addEventListener('click', () => {
                this.handleFirstInteraction();
                this.showSettings();
            });
        }

        const minigameBtn = document.getElementById('minigame-btn');
        if (minigameBtn) {
            minigameBtn.addEventListener('click', () => {
                this.handleFirstInteraction();
                this.showGameSelect();
            });
        }

        const selectBlaster = document.getElementById('select-blaster');
        if (selectBlaster) {
            selectBlaster.addEventListener('click', () => {
                this.handleFirstInteraction();
                document.getElementById('game-select-modal').classList.add('hidden');
                this.launchBlaster();
            });
        }

        const selectSurvivors = document.getElementById('select-survivors');
        if (selectSurvivors) {
            selectSurvivors.addEventListener('click', () => {
                this.handleFirstInteraction();
                document.getElementById('game-select-modal').classList.add('hidden');
                this.launchSurvivors();
            });
        }

        const gameSelectCancel = document.getElementById('game-select-cancel');
        if (gameSelectCancel) {
            gameSelectCancel.addEventListener('click', () => {
                document.getElementById('game-select-modal').classList.add('hidden');
            });
        }
        
        const settingsGameBtn = document.getElementById('settings-game-btn');
        if (settingsGameBtn) {
            settingsGameBtn.addEventListener('click', () => {
                this.showSettings();
            });
        }
        
        // Возврат в меню
        const backToMenuBtn = document.getElementById('back-to-menu');
        if (backToMenuBtn) {
            backToMenuBtn.addEventListener('click', () => {
                this.showScreen('mainMenu');
            });
        }
        
        const menuReturnBtn = document.getElementById('menu-return-btn');
        if (menuReturnBtn) {
            menuReturnBtn.addEventListener('click', () => {
                if (confirm('Вернуться в главное меню? Прогресс будет сохранён.')) {
                    this.saveGame();
                    this.showScreen('mainMenu');
                }
            });
        }
        
        // Панель управления
        const autoBtn = document.getElementById('auto-btn');
        if (autoBtn) {
            autoBtn.addEventListener('click', () => {
                const isAuto = this.dialogEngine.toggleAutoMode();
                autoBtn.classList.toggle('active', isAuto);
            });
        }
        
        const logBtn = document.getElementById('log-btn');
        if (logBtn) {
            logBtn.addEventListener('click', () => {
                this.showDialogLog();
            });
        }
    }

    /**
     * Показать экран с плавным переходом (fade)
     * @param {string} screenName - Имя экрана
     * @param {boolean} playMusic - Воспроизводить ли музыку (по умолчанию true)
     */
    showScreen(screenName, playMusic = true) {
        // БАГ 2 FIX: плавный переход через opacity чтобы не было мелькания
        const nextScreen = this.screens[screenName];

        // Плавно скрываем все активные экраны
        Object.keys(this.screens).forEach(name => {
            const el = this.screens[name];
            if (el.classList.contains('active')) {
                el.style.opacity = '0';
                el.style.pointerEvents = 'none';
                setTimeout(() => {
                    el.classList.remove('active');
                    el.style.opacity = '';
                    el.style.pointerEvents = '';
                }, 300);
            }
        });

        // Показываем новый экран с небольшой задержкой после скрытия
        setTimeout(() => {
            nextScreen.classList.add('active');
            nextScreen.style.opacity = '0';
            nextScreen.style.pointerEvents = 'none';
            // Форсируем reflow для запуска transition
            nextScreen.getBoundingClientRect();
            nextScreen.style.opacity = '1';
            nextScreen.style.pointerEvents = '';
            setTimeout(() => {
                nextScreen.style.opacity = '';
            }, 350);
        }, 50);

        // Управление музыкой в зависимости от экрана
        if (screenName === 'mainMenu' && playMusic) {
            this.audioManager.playBackgroundMusic(
                'assets/audio/music/main_menu_theme.mp3',
                true,  // loop
                true   // fadeIn
            );
        }
        // 'episodes' — музыка продолжает играть, ничего не делаем
        // 'game'     — музыка управляется из loadEpisode()
    }

    /**
     * Обработка первого взаимодействия пользователя
     * (Больше не нужна для музыки, но оставлена для других целей)
     */
    handleFirstInteraction() {
        if (!this.hasUserInteracted) {
            this.hasUserInteracted = true;
            // Разблокируем AudioContext для звуковых эффектов
            this.audioManager.resumeAudioContext();
        }
    }

    /**
     * Начать новую игру
     */
    startNewGame() {
        
        // Останавливаем музыку главного меню
        this.audioManager.stopBackgroundMusic(true); // с плавным затуханием
        
        // Прогресс (пройденные эпизоды и звёзды) НЕ сбрасываем —
        // начинаем с первого непройденного эпизода (или с 1-го, если пройдены все)
        const firstUncompleted = (typeof EPISODES !== 'undefined')
            ? EPISODES.find(ep => !this.gameState.completedEpisodes.includes(ep.id))
            : null;
        this.gameState.currentScene = 0;
        this.loadEpisode(firstUncompleted ? firstUncompleted.id : 1);
    }

    /**
     * Загрузка сохранённого прогресса при старте игры
     */
    restoreProgress() {
        const saved = this.saveLoadManager.load();
        if (!saved || typeof saved !== 'object') return;
        const ids = (typeof EPISODES !== 'undefined') ? EPISODES.map(ep => ep.id) : [];
        const completed = Array.isArray(saved.completedEpisodes)
            ? saved.completedEpisodes.filter(id => ids.includes(id))
            : [];
        const stars = (saved.episodeStars && typeof saved.episodeStars === 'object')
            ? saved.episodeStars : {};
        this.gameState = {
            ...this.gameState,
            currentEpisode: ids.includes(saved.currentEpisode) ? saved.currentEpisode : 1,
            completedEpisodes: [...new Set(completed)],
            episodeStars: stars
        };
    }

    /**
     * Продолжить игру
     */
    continueGame() {
        const savedState = this.saveLoadManager.load();
        
        if (savedState) {
            // Останавливаем музыку главного меню
            this.audioManager.stopBackgroundMusic(true);
            
            this.gameState = savedState;
            this.loadEpisode(this.gameState.currentEpisode);
        } else {
            alert('Нет сохранённой игры. Начните новую игру!');
        }
    }

    /**
     * Показать экран выбора эпизодов
     */
    showEpisodesScreen() {
        const episodesList = document.getElementById('episodes-list');
        episodesList.innerHTML = '';

        // Проверяем наличие данных эпизодов
        if (typeof EPISODES === 'undefined') {
            episodesList.innerHTML = '<p>Эпизоды загружаются...</p>';
            return;
        }

        // Создаём карточки эпизодов в виде дорожки со стрелками
        EPISODES.forEach((episode, index) => {
            const card = document.createElement('div');
            card.className = 'episode-card';

            const isLocked = !this.DEBUG_MODE && index > 0 && !this.gameState.completedEpisodes.includes(index);
            if (isLocked) {
                card.classList.add('locked');
            }

            const stars = this.gameState.episodeStars[episode.id] || 0;
            const quizCount = this._countEpisodeQuizzes(episode);
            const starHtml = this._renderEpisodeStars(stars, quizCount > 0 ? quizCount : 3);

            card.innerHTML = `
                <div class="episode-number">${episode.id}</div>
                <div class="episode-title">${episode.title}</div>
                <div class="episode-description">${episode.description}</div>
                <div class="episode-stars">${starHtml}</div>
            `;

            if (!isLocked) {
                card.addEventListener('click', () => {
                    this.loadEpisode(episode.id);
                });
            }

            episodesList.appendChild(card);

            // Добавляем стрелку между эпизодами (кроме последнего)
            if (index < EPISODES.length - 1) {
                const arrow = document.createElement('div');
                arrow.className = 'episode-arrow';
                arrow.textContent = '→';
                episodesList.appendChild(arrow);
            }
        });

        this.showScreen('episodes');

        // Всегда начинаем с первого эпизода, затем плавно подводим
        // к первому незавершённому (если он за пределами экрана)
        episodesList.scrollLeft = 0;
        const cards = episodesList.querySelectorAll('.episode-card');
        const nextIdx = Math.min(this.gameState.completedEpisodes.length, cards.length - 1);
        if (nextIdx > 0 && cards[nextIdx]) {
            requestAnimationFrame(() => {
                const card = cards[nextIdx];
                const listRect = episodesList.getBoundingClientRect();
                const cardRect = card.getBoundingClientRect();
                const target = episodesList.scrollLeft + (cardRect.left - listRect.left)
                    - (listRect.width - cardRect.width) / 2;
                episodesList.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
            });
        }

        // Колесо мыши прокручивает ленту по горизонтали (на ПК без тачпада
        // иначе до крайних эпизодов не добраться)
        if (!episodesList.dataset.wheelBound) {
            episodesList.dataset.wheelBound = '1';
            episodesList.addEventListener('wheel', (e) => {
                if (Math.abs(e.deltaY) > Math.abs(e.deltaX) &&
                    episodesList.scrollWidth > episodesList.clientWidth) {
                    e.preventDefault();
                    episodesList.scrollLeft += e.deltaY;
                }
            }, { passive: false });
        }
    }

    /**
     * Загрузить эпизод
     * @param {number} episodeId - ID эпизода
     */
    loadEpisode(episodeId) {


        // Новый запуск эпизода — инкрементируем токен
        this.episodeRunId++;

        // Проверяем наличие данных
        if (typeof EPISODES === 'undefined') {
            alert('Данные эпизодов не загружены!');
            return;
        }

        this.currentEpisodeData = EPISODES.find(ep => ep.id === episodeId);

        if (!this.currentEpisodeData) {
            alert(`Эпизод ${episodeId} не найден!`);
            return;
        }

        this.gameState.currentEpisode = episodeId;
        this.currentSceneIndex = 0;
        this.episodeQuizStats = { total: 0, correct: 0 };
        this.dialogEngine.clearDialogLog();

        // БАГ 1 FIX: всегда останавливаем музыку меню перед запуском эпизода,
        // независимо от того, откуда пришли (СТАРТ, продолжение или выбор эпизода)
        this.audioManager.stopBackgroundMusic(true); // плавное затухание

        // Переходим к игре
        this.showScreen('game');

        // Воспроизводим музыку эпизода (если указана)
        if (this.currentEpisodeData.music) {
            this.audioManager.playBackgroundMusic(this.currentEpisodeData.music, true, true);
        }

        // Запускаем первую сцену
        this.playScene(0);
    }

    /**
     * Плавное затемнение экрана
     * @param {boolean} dark - true = затемнить, false = осветлить
     * @param {number} ms - длительность перехода (мс)
     */
    sceneFade(dark, ms = 350) {
        return new Promise(resolve => {
            const el = document.getElementById('scene-fade');
            if (!el) { resolve(); return; }
            el.classList.toggle('fade-in', dark);
            el.classList.toggle('fade-out', !dark);
            setTimeout(resolve, ms);
        });
    }

    /**
     * Воспроизвести сцену
     * @param {number} sceneIndex - Индекс сцены
     */
    async playScene(sceneIndex) {
        const runId = this.episodeRunId;
        const scene = this.currentEpisodeData.scenes[sceneIndex];

        if (!scene) {
            this.onEpisodeComplete();
            return;
        }



        // Затемняем экран перед сменой сцены (пропускаем для самой первой)
        if (sceneIndex > 0) {
            await this.sceneFade(true, 350);
            if (runId !== this.episodeRunId) return;
            // Пауза на полном чёрном — контент меняется пока экран тёмный
            await this.sleep(100);
            if (runId !== this.episodeRunId) return;
        }

        this.currentSceneIndex = sceneIndex;
        this.gameState.currentScene = sceneIndex;

        // Устанавливаем фон (мгновенно, пока экран тёмный)
        if (scene.background) {
            this.sceneManager.setBackground(scene.background, false);
        }

        // Воспроизводим музыку сцены (если указана)
        if (scene.music) {
            this.audioManager.playBackgroundMusic(scene.music, true, true);
        }

        // Показываем персонажей
        if (scene.characters && scene.characters.length > 0) {
            this.characterManager.showCharacters(scene.characters, false);
        } else {
            this.characterManager.hideAll(false);
        }

        // Осветляем экран — новая сцена появляется
        await this.sceneFade(false, 350);
        if (runId !== this.episodeRunId) return;

        // Запускаем диалоги
        await this.playDialogs(scene.dialogs || []);
    }

    /**
     * Воспроизвести диалоги
     * @param {Array} dialogs - Массив диалогов
     */
    async playDialogs(dialogs) {
        const runId = this.episodeRunId;
        for (let i = 0; i < dialogs.length; i++) {
            if (runId !== this.episodeRunId) return;
            const dialog = dialogs[i];

            // Воспроизводим звуковой эффект (если указан)
            if (dialog.musicEffect) {
                this.audioManager.playSoundEffect('effect', dialog.musicEffect);
            }

            const charAction = (dialog.action && ['showCharacter', 'hideCharacter'].includes(dialog.action.type))
                ? dialog.action : null;

            // Говорящий всегда должен быть виден (кроме сцен без персонажей, реплик «из-за кадра»
            // с флагом offscreen и случая, когда сама реплика явно выводит его на экран)
            const scene = this.currentEpisodeData.scenes[this.currentSceneIndex];
            const showsSpeakerExplicitly = !!(charAction && charAction.type === 'showCharacter' &&
                charAction.character === dialog.speaker);
            if (dialog.speaker && !dialog.offscreen && !showsSpeakerExplicitly &&
                scene && scene.characters && scene.characters.length > 0) {
                this.characterManager.ensureSpeakerVisible(
                    dialog.speaker,
                    dialogs.slice(i + 1).map(d => d.speaker)
                );
            }

            // Действия show/hide выполняем ДО реплики, чтобы персонаж появился заранее.
            // Исключение: персонаж уходит и говорит именно он — тогда уйдёт ПОСЛЕ своей реплики.
            const leavesAfterSpeaking = !!(charAction && charAction.type === 'hideCharacter' && dialog.speaker &&
                this.characterManager.currentCharacters[charAction.position] === dialog.speaker);

            if (charAction && !leavesAfterSpeaking) {
                await this.handleAction(charAction);
                if (runId !== this.episodeRunId) return;
            }

            // Подсвечиваем говорящего
            if (dialog.speaker) {
                this.characterManager.highlightSpeaker(dialog.speaker);
            }

            // Получаем портрет персонажа
            const portrait = dialog.speaker ?
                this.characterManager.getPortrait(dialog.speaker) : null;

            // Показываем диалог
            await new Promise(resolve => {
                this.dialogEngine.showDialog(
                    dialog.speaker || 'Рассказчик',
                    dialog.text,
                    portrait,
                    resolve,
                    dialog.musicEffect || null
                );
            });
            if (runId !== this.episodeRunId) return;

            if (charAction && leavesAfterSpeaking) {
                await this.handleAction(charAction);
                if (runId !== this.episodeRunId) return;
            }

            // Обрабатываем остальные действия (infoCard, task, choice) ПОСЛЕ реплики
            if (dialog.action && !['showCharacter', 'hideCharacter'].includes(dialog.action.type)) {
                await this.handleAction(dialog.action);
                if (runId !== this.episodeRunId) return;
            }
        }

        if (runId !== this.episodeRunId) return;
        // Переходим к следующей сцене
        this.playScene(this.currentSceneIndex + 1);
    }

    /**
     * Обработать действие
     * @param {object} action - Объект действия
     */
    async handleAction(action) {
        switch (action.type) {
            case 'choice':
                return await this.showChoices(action.choices);

            case 'task':
                return await this.showTask(action.taskData, action);

            case 'infoCard':
                return await this.showInfoCard(action.title, action.content, action);

            case 'hideCharacter':
                this.characterManager.hideCharacter(action.position);
                break;

            case 'showCharacter':
                this.characterManager.showCharacter(
                    action.character,
                    action.position,
                    false  // мгновенное появление, без задержки
                );
                break;
        }
    }

    /**
     * Показать/скрыть диалоговое окно
     * @param {boolean} visible
     */
    setDialogVisible(visible) {
        const dialogBox = document.getElementById('dialog-box');
        if (dialogBox) {
            dialogBox.style.transition = 'opacity 0.3s ease';
            dialogBox.style.opacity    = visible ? '1' : '0';
            dialogBox.style.pointerEvents = visible ? '' : 'none';
        }
    }

    /**
     * Показать выборы игроку
     * @param {Array} choices - Массив вариантов выбора
     */
    async showChoices(choices) {
        return new Promise(resolve => {
            this.currentChoicesResolve = resolve;
            const container = document.getElementById('choices-container');
            container.innerHTML = '';

            choices.forEach((choice, index) => {
                const btn = document.createElement('button');
                btn.className = 'choice-btn';
                btn.textContent = choice.text;
                btn.onclick = () => {
                    this.currentChoicesResolve = null;
                    this.gameState.choices.push({
                        sceneIndex: this.currentSceneIndex,
                        choiceIndex: index
                    });

                    container.classList.add('hidden');
                    resolve(choice.result);
                };
                container.appendChild(btn);
            });

            container.classList.remove('hidden');
        });
    }

    /**
     * Восстановить персонажей текущей сцены
     */
    restoreSceneCharacters() {
        const scene = this.currentEpisodeData?.scenes[this.currentSceneIndex];
        if (scene && scene.characters && scene.characters.length > 0) {
            this.characterManager.showCharacters(scene.characters, true);
        }
    }

    /**
     * Показать задание
     * @param {object} taskData - Данные задания
     * @param {object} action   - Объект action из episodes.js (для hideDialog/hideCharacters)
     */
    async showTask(taskData, action = {}) {
        // Скрываем диалог и персонажей если указано
        if (action.hideDialog)     this.setDialogVisible(false);
        if (action.hideCharacters) this.characterManager.hideAll(true);

        return new Promise(resolve => {
            this.taskManager.showTask(taskData, (result) => {
                // Восстанавливаем персонажей сцены после завершения задания
                if (action.hideCharacters) this.restoreSceneCharacters();
                // Восстанавливаем диалог
                if (action.hideDialog) this.setDialogVisible(true);

                if (result && result.type === 'choice-quiz') {
                    this.episodeQuizStats.total++;
                    if (result.correct) this.episodeQuizStats.correct++;
                } else if (result && result.type === 'password-lesson') {
                    this.episodeQuizStats.total += result.total || 0;
                    this.episodeQuizStats.correct += result.correct || 0;
                } else if (result && result.type === 'text-input') {
                    this.episodeQuizStats.total++;
                    if (result.correct) this.episodeQuizStats.correct++;
                } else if (result && (result.type === 'true-false' || result.type === 'danger-spotter' || result.type === 'scenario-match')) {
                    this.episodeQuizStats.total += result.total || 0;
                    this.episodeQuizStats.correct += result.correct || 0;
                }

                resolve(result);
            });
        });
    }

    /**
     * Показать информационную карточку
     * @param {string} title    - Заголовок
     * @param {string|Array} content - Содержимое
     * @param {object} action   - Объект action из episodes.js (для hideDialog/hideCharacters)
     */
    async showInfoCard(title, content, action = {}) {
        // Скрываем диалог и персонажей если указано
        if (action.hideDialog)     this.setDialogVisible(false);
        if (action.hideCharacters) this.characterManager.hideAll(true);

        return new Promise(resolve => {
            this.taskManager.showInfoCard(title, content, () => {
                // Восстанавливаем персонажей сцены после закрытия карточки
                if (action.hideCharacters) this.restoreSceneCharacters();
                // Восстанавливаем диалог
                if (action.hideDialog) this.setDialogVisible(true);
                resolve();
            });
        });
    }

    /**
     * Завершение эпизода
     */
    onEpisodeComplete() {
        const episodeId = this.gameState.currentEpisode;

        if (!this.gameState.completedEpisodes.includes(episodeId)) {
            this.gameState.completedEpisodes.push(episodeId);
        }

        const stats = this.episodeQuizStats;
        const pct = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 100;
        let stars = 0;
        if (pct >= 100) stars = 3;
        else if (pct >= 70) stars = 2;
        else if (pct >= 40) stars = 1;

        const currentBest = this.gameState.episodeStars[episodeId] || 0;
        if (stars > currentBest) {
            this.gameState.episodeStars[episodeId] = stars;
        }

        this.saveGame();

        this.updateMinigameLock();

        // Показываем экран завершения
        this.showEpisodeCompleteScreen(episodeId, pct, stars, stats.total > 0 ? stats.correct / stats.total : 1);
    }

    /**
     * Показать экран завершения эпизода
     */
    showEpisodeCompleteScreen(episodeId, percentage, stars, fraction) {
        const screen = document.getElementById('episode-complete-screen');
        const titleEl = screen.querySelector('.complete-title');
        const scoreEl = document.getElementById('complete-score');

        titleEl.textContent = `Эпизод ${episodeId} пройден!`;
        scoreEl.textContent = `${percentage}% правильных ответов`;

        // Сброс звёзд
        [1, 2, 3].forEach(i => {
            const star = document.getElementById(`star-${i}`);
            star.className = 'star';
            star.innerHTML = this._getStarSvg(i <= stars, i === stars && stars < 3 ? fraction : 0);
        });

        // Показать звёзды с задержкой
        setTimeout(() => {
            for (let i = 1; i <= stars; i++) {
                setTimeout(() => {
                    const star = document.getElementById(`star-${i}`);
                    star.classList.add('visible');
                }, i * 400);
            }
        }, 300);

        // Показываем экран
        Object.values(this.screens).forEach(el => {
            el.classList.remove('active');
            el.style.opacity = '';
        });
        screen.classList.add('active');
        screen.style.opacity = '1';

        // Обработчики кнопок
        const replayBtn = document.getElementById('complete-replay-btn');
        const continueBtn = document.getElementById('complete-continue-btn');

        replayBtn.onclick = () => {
            screen.classList.remove('active');
            this.loadEpisode(episodeId);
        };

        continueBtn.onclick = () => {
            screen.classList.remove('active');
            const nextEpisodeId = episodeId + 1;
            const nextEpisode = EPISODES.find(ep => ep.id === nextEpisodeId);
            if (nextEpisode) {
                this.loadEpisode(nextEpisodeId);
            } else {
                this.showScreen('mainMenu');
            }
        };
    }

    /**
     * Генерация SVG звезды
     * @param {boolean} filled - Заполнена ли
     * @param {number} partialFraction - Доля заполнения (0..1) для последней звезды
     */
    _getStarSvg(filled, partialFraction) {
        const fillColor = filled ? '#fbbf24' : 'none';
        const strokeColor = filled ? '#f59e0b' : 'rgba(255,255,255,0.25)';
        return `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" fill="${fillColor}" stroke="${strokeColor}" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
    }

    /**
     * Подсчёт количества викторин в эпизоде (для расчёта максимума звёзд)
     */
    _countEpisodeQuizzes(episode) {
        let count = 0;
        episode.scenes.forEach(scene => {
            scene.dialogs?.forEach(dialog => {
                if (dialog.action?.type === 'task' && dialog.action.taskData?.type === 'choice-quiz') {
                    count++;
                }
            });
        });
        return count;
    }

    /**
     * Отрисовка звёзд прогресса для карточки эпизода
     */
    _renderEpisodeStars(starsEarned, totalQuizzes) {
        const maxStars = 3;
        const starPct = totalQuizzes > 0 ? starsEarned / maxStars : 0;
        let html = '';
        for (let i = 1; i <= maxStars; i++) {
            const isFilled = i <= starsEarned;
            let partial = 0;
            if (!isFilled && i === starsEarned + 1) {
                // Дробная часть для следующей звезды
                const remainder = (starPct * maxStars) - starsEarned;
                partial = Math.max(0, Math.min(1, remainder));
            }
            html += `<div class="episode-star ${isFilled ? 'filled' : ''} ${partial > 0 ? 'partial' : ''}">${this._getEpisodeStarSvg(isFilled, partial)}</div>`;
        }
        return html;
    }

    /**
     * Мини-версия SVG звезды для карточки эпизода
     */
    _getEpisodeStarSvg(filled, partialFraction) {
        const fillColor = filled ? '#fbbf24' : 'none';
        const strokeColor = filled ? '#f59e0b' : 'rgba(255,255,255,0.25)';
        return `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" fill="${fillColor}" stroke="${strokeColor}" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
    }

    /**
     * Пропустить текущий эпизод и перейти к следующему (DEBUG_MODE)
     */
    skipEpisode() {


        // Увеличиваем токен — старые async-операции прервутся
        this.episodeRunId++;
        const nextEpisodeId = this.gameState.currentEpisode + 1;

        // Прерываем текущие активности
        this.dialogEngine.forceComplete();
        this.taskManager.forceComplete();

        // Скрываем UI-элементы, которые могли остаться
        this.setDialogVisible(true);
        document.getElementById('choices-container').classList.add('hidden');
        if (this.currentChoicesResolve) {
            this.currentChoicesResolve(null);
            this.currentChoicesResolve = null;
        }

        // Проверяем, есть ли следующий эпизод
        const nextEpisode = EPISODES.find(ep => ep.id === nextEpisodeId);
        if (nextEpisode) {
            this.loadEpisode(nextEpisodeId);
        } else {
            alert('Это последний эпизод! Переходим в меню.');
            this.showScreen('mainMenu');
        }
    }

    /**
     * Сохранить игру
     */
    saveGame() {
        this.saveLoadManager.save(this.gameState);
    }

    /**
     * Показать окно настроек
     */
    showSettings() {
        const modal = document.getElementById('settings-modal');
        modal.classList.remove('hidden');
        
        // Загружаем текущие настройки
        this.loadAudioSettings();
        
        // Настраиваем обработчики
        this.setupSettingsHandlers();
    }

    showDialogLog() {
        const modal = document.getElementById('dialog-log-modal');
        const list = document.getElementById('dialog-log-list');
        const log = this.dialogEngine.getDialogLog();

        if (!log.length) {
            list.innerHTML = '<p class="dialog-log-empty">Пока нет диалогов</p>';
        } else {
            list.innerHTML = log.map(entry => `
                <div class="dialog-log-entry">
                    <span class="dialog-log-speaker">${entry.speaker}</span>
                    <span class="dialog-log-text">${entry.text}</span>
                </div>
            `).join('');
            list.scrollTop = list.scrollHeight;
        }

        modal.classList.remove('hidden');

        const closeBtn = document.getElementById('dialog-log-close');
        if (closeBtn) {
            closeBtn.onclick = () => modal.classList.add('hidden');
        }
    }

    showGameSelect() {
        const allCompleted = this.gameState.completedEpisodes.length >= 6;
        const btn = document.getElementById('minigame-btn');
        if (!allCompleted && !this.DEBUG_MODE) {
            if (btn) btn.classList.add('locked');
            return;
        }
        document.getElementById('game-select-modal').classList.remove('hidden');
    }

    launchBlaster() {
        this.audioManager.stopBackgroundMusic();
        this.showScreen('minigame');
        this.virusBlaster.loadAssets(this.resourceLoader);
        this.virusBlaster.onHideCallback = () => {
            this.showScreen('mainMenu');
            this.audioManager.playBackgroundMusic('assets/audio/music/main_menu_theme.mp3', true, true);
        };
        this.virusBlaster.show();
    }

    launchSurvivors() {
        this.audioManager.stopBackgroundMusic();
        this.virusSurvivors.loadAssets(this.resourceLoader);
        this.virusSurvivors.onHideCallback = () => {
            this.showScreen('mainMenu');
            this.audioManager.playBackgroundMusic('assets/audio/music/main_menu_theme.mp3', true, true);
        };
        this.showScreen('survivors');
        this.virusSurvivors.start();
    }

    updateMinigameLock() {
        const btn = document.getElementById('minigame-btn');
        if (!btn) return;
        const lockEl = document.getElementById('minigame-lock');
        const allCompleted = this.gameState.completedEpisodes.length >= 6;
        if (allCompleted || this.DEBUG_MODE) {
            btn.classList.remove('locked');
            if (lockEl) lockEl.style.display = 'none';
        } else {
            btn.classList.add('locked');
            if (lockEl) {
                lockEl.textContent = `Пройдено ${this.gameState.completedEpisodes.length} из 6`;
                lockEl.style.display = '';
            }
        }
    }

    /**
     * Загрузить настройки аудио в UI
     */
    loadAudioSettings() {
        const settings = this.audioManager.getSettings();

        // Музыка
        const musicVolume = Math.round(settings.musicVolume * 100);
        document.getElementById('music-volume').value = musicVolume;
        document.getElementById('music-volume-value').textContent = musicVolume + '%';

        // Эффекты
        const sfxVolume = Math.round(settings.sfxVolume * 100);
        document.getElementById('sfx-volume').value = sfxVolume;
        document.getElementById('sfx-volume-value').textContent = sfxVolume + '%';
    }

    /**
     * Настроить обработчики для настроек
     */
    setupSettingsHandlers() {
        // Закрытие модального окна
        const closeBtn = document.getElementById('settings-close');
        if (closeBtn) {
            closeBtn.onclick = () => {
                document.getElementById('settings-modal').classList.add('hidden');
            };
        }

        // Громкость музыки (0 = выключено)
        const musicVolume = document.getElementById('music-volume');
        if (musicVolume) {
            musicVolume.oninput = (e) => {
                const value = parseInt(e.target.value, 10);
                document.getElementById('music-volume-value').textContent = value + '%';
                this.audioManager.setMusicVolume(value / 100);
                this.audioManager.setMusicEnabled(value > 0);
            };
        }

        // Громкость эффектов (0 = выключено)
        const sfxVolume = document.getElementById('sfx-volume');
        if (sfxVolume) {
            sfxVolume.oninput = (e) => {
                const value = parseInt(e.target.value, 10);
                document.getElementById('sfx-volume-value').textContent = value + '%';
                this.audioManager.setSfxVolume(value / 100);
                this.audioManager.setSfxEnabled(value > 0);
            };
        }
    }

    /**
     * Утилита: задержка
     * @param {number} ms - Миллисекунды
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// ============================================
// ПРОВЕРКА ОРИЕНТАЦИИ МОБИЛЬНОГО УСТРОЙСТВА
// ============================================
// Если пользователь зашёл с телефона в портретном режиме —
// показываем оверлей с просьбой повернуть устройство.
// При повороте в landscape — оверлей исчезает автоматически.

(function initOrientationGuard() {
    const overlay   = document.getElementById('rotate-overlay');
    const container = document.getElementById('game-container');
    if (!overlay || !container) return;

    // Базовое разрешение игры (дизайн сделан под этот размер)
    const BASE_W = 1280;
    const BASE_H = 720;

    // Определяем мобильное устройство (телефон/планшет)
    function isMobile() {
        return /Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(navigator.userAgent)
            || (navigator.maxTouchPoints > 1 && window.screen.width < 1024);
    }

    // Проверяем — портретная ли ориентация
    function isPortrait() {
        if (window.screen.orientation) {
            return window.screen.orientation.type.startsWith('portrait');
        }
        return window.innerHeight > window.innerWidth;
    }

    // Масштабируем контейнер под экран мобильного устройства
    function applyMobileScale() {
        if (!isMobile()) {
            // На десктопе сбрасываем мобильное масштабирование
            // (zoom-guard сам управляет трансформацией)
            return;
        }

        const vw = window.innerWidth;
        const vh = window.innerHeight;

        // Вычисляем масштаб чтобы BASE_W×BASE_H влезло в экран
        const scaleX = vw / BASE_W;
        const scaleY = vh / BASE_H;
        const scale  = Math.min(scaleX, scaleY); // fit, не crop

        container.style.transformOrigin = '0 0';
        container.style.transform       = `scale(${scale})`;
        container.style.width           = BASE_W + 'px';
        container.style.height          = BASE_H + 'px';
    }

    function checkOrientation() {
        if (isMobile() && isPortrait()) {
            overlay.classList.add('visible');
        } else {
            overlay.classList.remove('visible');
            // После поворота в landscape применяем мобильный масштаб
            applyMobileScale();
        }
    }

    // Проверяем сразу при загрузке
    checkOrientation();

    // Слушаем поворот устройства
    if (window.screen.orientation) {
        window.screen.orientation.addEventListener('change', checkOrientation);
    }
    window.addEventListener('orientationchange', checkOrientation);
    window.addEventListener('resize', checkOrientation);
})();

// ============================================
// ЗАЩИТА ОТ МАСШТАБИРОВАНИЯ БРАУЗЕРА
// ============================================
// На десктопе Ctrl+/- меняет devicePixelRatio пропорционально зуму.
// Запоминаем базовый DPR при загрузке и вычисляем текущий зум
// как отношение текущего DPR к базовому.
// Применяем обратный CSS scale на #game-container.

(function initZoomGuard() {
    const container = document.getElementById('game-container');

    // Запоминаем DPR при первой загрузке (это и есть "100%")
    const baseDPR = window.devicePixelRatio || 1;

    // Определяем мобильное устройство — на мобильных zoom-guard не нужен,
    // там работает мобильное масштабирование из initOrientationGuard
    function isMobile() {
        return /Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(navigator.userAgent)
            || (navigator.maxTouchPoints > 1 && window.screen.width < 1024);
    }

    function applyZoomFix() {
        // На мобильных — не трогаем, там своя логика масштабирования
        if (isMobile()) return;

        const currentDPR = window.devicePixelRatio || 1;

        // Текущий зум относительно момента загрузки страницы
        const zoom = currentDPR / baseDPR;

        // Обратный масштаб — компенсируем зум
        const counterScale = 1 / zoom;

        // Размер контейнера в "настоящих" пикселях чтобы заполнить экран
        const w = Math.ceil(window.innerWidth  * zoom);
        const h = Math.ceil(window.innerHeight * zoom);

        container.style.transformOrigin = '0 0';
        container.style.transform       = `scale(${counterScale})`;
        container.style.width           = w + 'px';
        container.style.height          = h + 'px';
    }

    // Применяем сразу при загрузке
    applyZoomFix();

    // resize срабатывает при Ctrl+/- во всех браузерах
    window.addEventListener('resize', applyZoomFix);

    // Страховка через matchMedia на изменение devicePixelRatio
    function watchDPR() {
        const dpr = window.devicePixelRatio;
        window
            .matchMedia(`(resolution: ${dpr}dppx)`)
            .addEventListener('change', function handler() {
                applyZoomFix();
                watchDPR();
            }, { once: true });
    }

    if (window.matchMedia) {
        watchDPR();
    }
})();

// Запуск игры после загрузки DOM
document.addEventListener('DOMContentLoaded', () => {
    window.game = new CyberPatrolGame();
});
