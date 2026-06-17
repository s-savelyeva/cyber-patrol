/**
 * ============================================
 * SCENE MANAGER - Менеджер сцен
 * ============================================
 * Управляет фонами, переходами между сценами.
 * Использует два слоя (back/front) для кроссфейда —
 * фон НИКОГДА не уходит в полную прозрачность,
 * поэтому не просвечивают нижележащие экраны.
 */

class SceneManager {
    constructor(resourceLoader) {
        this.resourceLoader = resourceLoader;
        this.container = document.getElementById('scene-background');
        this.currentBackground = null;

        // Создаём два слоя внутри #scene-background
        this._buildLayers();
        this.activeLayer = 0; // индекс текущего видимого слоя (0 или 1)
    }

    /**
     * Создать два слоя для кроссфейда
     */
    _buildLayers() {
        // Убираем старый inline-стиль если есть
        this.container.style.backgroundImage = 'none';
        this.container.style.background = 'none';

        this.layers = [0, 1].map(() => {
            const el = document.createElement('div');
            el.style.cssText = `
                position: absolute;
                inset: 0;
                width: 100%;
                height: 100%;
                background-size: cover;
                background-position: center;
                background-repeat: no-repeat;
                transition: opacity 0.5s ease;
                opacity: 0;
            `;
            this.container.appendChild(el);
            return el;
        });
    }

    /**
     * Установить фон сцены
     * @param {string} backgroundPath - Путь к изображению фона
     * @param {boolean} transition - Использовать плавный кроссфейд
     */
    setBackground(backgroundPath, transition = true) {
        if (backgroundPath === this.currentBackground) return;

        const nextIndex = this.activeLayer === 0 ? 1 : 0;
        const nextLayer = this.layers[nextIndex];
        const currLayer = this.layers[this.activeLayer];

        // Готовим следующий слой (пока невидим)
        const bgUrl = this.resourceLoader.getUrl(backgroundPath);
        nextLayer.style.backgroundImage = `url('${bgUrl}')`;
        nextLayer.style.transition = transition ? 'opacity 0.5s ease' : 'none';

        // Форсируем reflow чтобы transition сработал
        nextLayer.getBoundingClientRect();

        // Показываем новый слой
        nextLayer.style.opacity = '1';

        if (transition && this.currentBackground) {
            // Скрываем старый слой после завершения перехода
            setTimeout(() => {
                currLayer.style.opacity = '0';
            }, 500);
        } else {
            // Мгновенная смена — сразу скрываем старый
            currLayer.style.opacity = '0';
        }

        this.activeLayer = nextIndex;
        this.currentBackground = backgroundPath;
    }

    /**
     * Затемнить сцену (оба слоя)
     */
    fadeOut(duration = 500) {
        return new Promise((resolve) => {
            this.layers.forEach(l => {
                l.style.transition = `opacity ${duration}ms ease`;
                l.style.opacity = '0';
            });
            setTimeout(resolve, duration);
        });
    }

    /**
     * Осветлить сцену (активный слой)
     */
    fadeIn(duration = 500) {
        return new Promise((resolve) => {
            const layer = this.layers[this.activeLayer];
            layer.style.transition = `opacity ${duration}ms ease`;
            layer.style.opacity = '1';
            setTimeout(resolve, duration);
        });
    }

    /**
     * Очистить сцену
     */
    clear() {
        this.layers.forEach(l => {
            l.style.opacity = '0';
            l.style.backgroundImage = 'none';
        });
        this.currentBackground = null;
    }

    /**
     * Применить эффект к фону
     * @param {string} effect - CSS фильтр
     */
    applyEffect(effect) {
        this.layers.forEach(l => l.style.filter = effect);
    }

    /**
     * Убрать все эффекты
     */
    clearEffects() {
        this.layers.forEach(l => l.style.filter = 'none');
    }
}
