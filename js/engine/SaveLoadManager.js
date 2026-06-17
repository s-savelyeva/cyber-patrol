/**
 * ============================================
 * SAVE/LOAD MANAGER - Менеджер сохранений
 * ============================================
 * Управляет сохранением и загрузкой прогресса игры
 */

class SaveLoadManager {
    constructor() {
        this.storageKey = 'cyberPatrol_save';
        this.autoSaveKey = 'cyberPatrol_autosave';
    }

    /**
     * Сохранить текущий прогресс
     * @param {object} gameState - Состояние игры
     * @param {number} slotId - Номер слота (опционально)
     * @returns {boolean} Успешность сохранения
     */
    save(gameState, slotId = null) {
        try {
            const saveData = {
                timestamp: new Date().toISOString(),
                gameState: gameState,
                version: '1.0.0'
            };

            const key = slotId !== null 
                ? `${this.storageKey}_slot${slotId}` 
                : this.storageKey;

            localStorage.setItem(key, JSON.stringify(saveData));
            return true;
        } catch (error) {
            console.error('Ошибка при сохранении:', error);
            return false;
        }
    }

    /**
     * Загрузить прогресс
     * @param {number} slotId - Номер слота (опционально)
     * @returns {object|null} Состояние игры или null
     */
    load(slotId = null) {
        try {
            const key = slotId !== null 
                ? `${this.storageKey}_slot${slotId}` 
                : this.storageKey;

            const saveDataString = localStorage.getItem(key);
            if (!saveDataString) return null;

            const saveData = JSON.parse(saveDataString);
            return saveData.gameState;
        } catch (error) {
            console.error('Ошибка при загрузке:', error);
            return null;
        }
    }

    /**
     * Автосохранение
     * @param {object} gameState - Состояние игры
     */
    autoSave(gameState) {
        try {
            const saveData = {
                timestamp: new Date().toISOString(),
                gameState: gameState,
                version: '1.0.0'
            };

            localStorage.setItem(this.autoSaveKey, JSON.stringify(saveData));
        } catch (error) {
            console.error('Ошибка автосохранения:', error);
        }
    }

    /**
     * Загрузить автосохранение
     * @returns {object|null} Состояние игры или null
     */
    loadAutoSave() {
        try {
            const saveDataString = localStorage.getItem(this.autoSaveKey);
            if (!saveDataString) return null;
            return JSON.parse(saveDataString).gameState;
        } catch (error) {
            console.error('Ошибка при загрузке автосохранения:', error);
            return null;
        }
    }

    /**
     * Проверить наличие сохранения
     * @param {number} slotId - Номер слота (опционально)
     * @returns {boolean} Есть ли сохранение
     */
    hasSave(slotId = null) {
        const key = slotId !== null 
            ? `${this.storageKey}_slot${slotId}` 
            : this.storageKey;
        
        return localStorage.getItem(key) !== null;
    }

    /**
     * Получить информацию о сохранении
     * @param {number} slotId - Номер слота (опционально)
     * @returns {object|null} Информация о сохранении
     */
    getSaveInfo(slotId = null) {
        try {
            const key = slotId !== null 
                ? `${this.storageKey}_slot${slotId}` 
                : this.storageKey;

            const saveDataString = localStorage.getItem(key);
            
            if (!saveDataString) {
                return null;
            }

            const saveData = JSON.parse(saveDataString);
            return {
                timestamp: saveData.timestamp,
                episode: saveData.gameState.currentEpisode || 1,
                scene: saveData.gameState.currentScene || 1
            };
        } catch (error) {
            console.error('Ошибка получения информации:', error);
            return null;
        }
    }

    /**
     * Удалить сохранение
     * @param {number} slotId - Номер слота
     */
    deleteSave(slotId) {
        const key = `${this.storageKey}_slot${slotId}`;
        localStorage.removeItem(key);
    }

    /**
     * Получить все сохранения
     * @returns {Array} Список сохранений
     */
    getAllSaves() {
        const saves = [];
        
        for (let i = 0; i < 10; i++) {
            const info = this.getSaveInfo(i);
            if (info) {
                saves.push({ slotId: i, ...info });
            }
        }
        
        return saves;
    }

    /**
     * Очистить все сохранения
     */
    clearAll() {
        const keys = Object.keys(localStorage).filter(key => 
            key.startsWith(this.storageKey)
        );
        
        keys.forEach(key => localStorage.removeItem(key));
    }
}
