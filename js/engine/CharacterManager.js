/**
 * ============================================
 * CHARACTER MANAGER - Менеджер персонажей
 * ============================================
 * Управляет отображением и анимацией персонажей
 */

class CharacterManager {
    constructor(resourceLoader) {
        this.resourceLoader = resourceLoader;
        this.characters = {
            left: document.getElementById('char-left'),
            center: document.getElementById('char-center'),
            right: document.getElementById('char-right')
        };
        
        // Маппинг имен персонажей на их изображения
        this.characterImages = {
            'Дима': 'assets/photos/characters/character_dima.png',
            'Маша': 'assets/photos/characters/character_masha.png',
            'Сигнал': 'assets/photos/characters/character_signal.png',
            'Глюк': 'assets/photos/characters/character_gluk.png',
            'Призрак': 'assets/photos/characters/character_gluk.png',
            'Мама': 'assets/photos/characters/character_mama.png',
            'Учитель': 'assets/photos/characters/character_teacher.png',
            'Петя': 'assets/photos/characters/character_petya.png'
        };

        // Маппинг имен на портреты для диалогов
        // Относительные пути — ResourceLoader.getUrl() конвертирует
        // в абсолютные file:// URL при открытии index.html напрямую
        this.portraitImages = {
            'Дима': 'assets/photos/characters/portrait_dima.png',
            'Сигнал': 'assets/photos/characters/portrait_signal.png',
            'Глюк': 'assets/photos/characters/portrait_gluk.png',
            'Призрак': 'assets/photos/characters/portrait_gluk.png',
            'Маша': 'assets/photos/characters/portrait_masha.png',
            'Мама': 'assets/photos/characters/portrait_mama.png',
            'Учитель': 'assets/photos/characters/portrait_teacher.png',
            'Петя': 'assets/photos/characters/portrait_petya.png'
        };

        this.currentCharacters = {
            left: null,
            center: null,
            right: null
        };

        // Когда персонаж говорил в последний раз (для выбора, кого убрать с экрана)
        this.lastSpoken = {};
        this._speakTick = 0;
        // Отложенные «стирания» картинки после анимации скрытия
        this._hideTimers = {};
    }

    /**
     * Показать персонажей на сцене с автоматическим позиционированием
     * @param {Array} characters - Массив объектов персонажей [{name: 'Дима', position: 'center'}]
     * @param {boolean} animate - Использовать анимацию появления
     */
    showCharacters(characters, animate = true) {
        // Новая сцена — история реплик начинается заново
        this.lastSpoken = {};
        this._speakTick = 0;

        // Сначала скрываем всех БЕЗ анимации (мгновенно)
        this.hideAll(false);
        
        if (!characters || characters.length === 0) return;
        
        // Если 1 персонаж - ставим по центру
        if (characters.length === 1) {
            const char = characters[0];
            const position = char.position || 'center';
            this.showCharacter(char.name, position, animate);
        }
        // Если 2 персонажа - один слева от центра, другой справа
        else if (characters.length === 2) {
            this.showCharacter(characters[0].name, 'left', animate);
            this.showCharacter(characters[1].name, 'right', animate);
        }
        // Если 3 или больше - используем указанные позиции
        else {
            characters.forEach(char => {
                const position = char.position || 'center';
                this.showCharacter(char.name, position, animate);
            });
        }
    }
    
    /**
     * Показать персонажа на сцене
     * @param {string} characterName - Имя персонажа
     * @param {string} position - Позиция (left, center, right)
     * @param {boolean} animate - Использовать анимацию появления
     */
    showCharacter(characterName, position = 'center', animate = true) {
        const characterElement = this.characters[position];
        const imagePath = this.characterImages[characterName];

        if (!characterElement) {
            console.error(`Элемент для позиции "${position}" не найден!`);
            return;
        }

        if (!imagePath) {
            console.error(`Изображение для персонажа "${characterName}" не найдено!`);
            return;
        }

        // Один персонаж не может стоять на экране дважды: если он уже где-то есть — убираем оттуда
        Object.keys(this.currentCharacters).forEach(pos => {
            if (pos !== position && this.currentCharacters[pos] === characterName) {
                this.hideCharacter(pos, false);
            }
        });

        // Если персонаж только что скрывался с анимацией — отменяем стирание картинки,
        // иначе оно сработает уже после нового появления
        if (this._hideTimers[position]) {
            clearTimeout(this._hideTimers[position]);
            this._hideTimers[position] = null;
        }

        // Устанавливаем изображение
        const imgUrl = this.resourceLoader.getUrl(imagePath);
        characterElement.style.backgroundImage = `url('${imgUrl}')`;

        if (animate) {
            // Анимация появления
            setTimeout(() => {
                characterElement.classList.add('active');
            }, 100);
        } else {
            characterElement.classList.add('active');
        }

        this.currentCharacters[position] = characterName;
    }
    
    /**
     * Получить портрет персонажа для диалогового окна
     * @param {string} characterName - Имя персонажа
     * @returns {string} Путь к портрету
     */
    getPortrait(characterName) {
        const raw = this.portraitImages[characterName] || this.characterImages[characterName];
        return this.resourceLoader.getUrl(raw);
    }

    /**
     * Скрыть персонажа
     * @param {string} position - Позиция персонажа
     * @param {boolean} animate - Использовать анимацию исчезновения
     */
    hideCharacter(position, animate = true) {
        const characterElement = this.characters[position];

        if (!characterElement) {
            return;
        }

        if (this._hideTimers[position]) {
            clearTimeout(this._hideTimers[position]);
            this._hideTimers[position] = null;
        }

        if (animate) {
            characterElement.classList.remove('active');
            this._hideTimers[position] = setTimeout(() => {
                characterElement.style.backgroundImage = 'none';
                this._hideTimers[position] = null;
            }, 500);
        } else {
            characterElement.classList.remove('active');
            characterElement.style.backgroundImage = 'none';
        }

        this.currentCharacters[position] = null;
    }

    /**
     * Скрыть всех персонажей
     * @param {boolean} animate - Использовать анимацию исчезновения
     */
    hideAll(animate = true) {
        Object.keys(this.characters).forEach(position => {
            this.hideCharacter(position, animate);
        });
    }

    /**
     * Подсветить говорящего персонажа
     * @param {string} characterName - Имя говорящего
     */
    highlightSpeaker(characterName) {
        this.lastSpoken[characterName] = ++this._speakTick;

        // Убираем подсветку со всех
        Object.values(this.characters).forEach(char => {
            char.classList.remove('speaking');
        });

        // Находим позицию персонажа и подсвечиваем
        Object.entries(this.currentCharacters).forEach(([position, name]) => {
            if (name === characterName) {
                this.characters[position].classList.add('speaking');
            }
        });
    }

    /**
     * Убедиться, что говорящий виден на экране.
     * Если его нет — он появляется на свободном месте. Если мест нет, уходит тот,
     * кто в ближайших репликах не понадобится (а при равенстве — говоривший давно).
     * @param {string} name - Имя говорящего
     * @param {string[]} upcomingSpeakers - Говорящие в следующих репликах сцены
     * @returns {boolean} true, если персонаж был добавлен
     */
    ensureSpeakerVisible(name, upcomingSpeakers = []) {
        if (!name || !this.characterImages[name]) return false;           // рассказчик и т.п.
        if (Object.values(this.currentCharacters).includes(name)) return false;

        let position = ['center', 'right', 'left'].find(pos => !this.currentCharacters[pos]);

        if (!position) {
            const nextUse = (who) => {
                const i = upcomingSpeakers.indexOf(who);
                return i === -1 ? Infinity : i;
            };
            // Главного героя с экрана не убираем, пока есть кто-то ещё
            const all = ['left', 'center', 'right'];
            const others = all.filter(pos => this.currentCharacters[pos] !== 'Дима');
            const positions = others.length ? others : all;
            position = positions.sort((a, b) => {
                const A = this.currentCharacters[a], B = this.currentCharacters[b];
                const byUse = nextUse(B) - nextUse(A);               // дальше всех до следующей реплики — первым
                if (byUse !== 0 && !Number.isNaN(byUse)) return byUse;
                return (this.lastSpoken[A] || 0) - (this.lastSpoken[B] || 0);
            })[0];
            this.hideCharacter(position, false);
        }

        this.showCharacter(name, position, true);
        return true;
    }

    /**
     * Убрать подсветку со всех персонажей
     */
    clearHighlight() {
        Object.values(this.characters).forEach(char => {
            char.classList.remove('speaking');
        });
    }

    /**
     * Переместить персонажа на другую позицию
     * @param {string} fromPosition - Текущая позиция
     * @param {string} toPosition - Новая позиция
     */
    moveCharacter(fromPosition, toPosition) {
        const characterName = this.currentCharacters[fromPosition];
        
        if (characterName) {
            this.hideCharacter(fromPosition, false);
            this.showCharacter(characterName, toPosition, true);
        }
    }

    /**
     * Добавить новое изображение персонажа
     * @param {string} characterName - Имя персонажа
     * @param {string} imagePath - Путь к изображению
     */
    addCharacterImage(characterName, imagePath) {
        this.characterImages[characterName] = imagePath;
    }
}
