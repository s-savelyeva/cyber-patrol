/**
 * ============================================
 * AUDIO MANAGER - Менеджер звуков и музыки
 * ============================================
 * Управляет фоновой музыкой и звуковыми эффектами
 */

class AudioManager {
    constructor(resourceLoader) {
        this.resourceLoader = resourceLoader;
        this.bgMusic = null;
        this.soundEffects = {};
        this.musicVolume = 0.5;
        this.sfxVolume = 0.7;
        this.isMusicEnabled = true;
        this.isSfxEnabled = true;

        this.currentMusicTrack = null;
        this._fadeInterval = null;

        this.audioContext = null;
        this.initAudioContext();
        this.loadSettings();
        this.loadDefaultEffects();
    }

    initAudioContext() {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.audioContext = new AudioContext();
        } catch (e) {
            // Web Audio API не поддерживается
        }
    }

    resumeAudioContext() {
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume().catch(() => {});
        }
    }

    loadDefaultEffects() {
        this.loadSoundEffects({
            ui_click: 'assets/audio/effects/ui_click.mp3',
            ui_wrong: 'assets/audio/effects/ui_wrong.mp3',
            ui_correct: 'assets/audio/effects/ui_correct.mp3',
            error: 'assets/audio/effects/error.mp3',
            sfx_success_chime: 'assets/audio/effects/sfx_success_chime.mp3',
            sfx_keyboard_typing: 'assets/audio/effects/sfx_keyboard_typing.mp3'
        });
    }

    playBackgroundMusic(musicPath, loop = true, fadeIn = false) {
        if (!this.isMusicEnabled || !musicPath) return;

        if (this.currentMusicTrack === musicPath && this.bgMusic && !this.bgMusic.paused) return;

        // Жёсткая остановка старого трека — очищаем fade и тут же убиваем старый Audio
        this._clearFade();
        if (this.bgMusic) {
            try {
                this.bgMusic.pause();
                this.bgMusic.currentTime = 0;
            } catch (e) { /* ignore */ }
            this.bgMusic = null;
            this.currentMusicTrack = null;
        }
        this.bgMusic = new Audio(this.resourceLoader.getUrl(musicPath));
        this.bgMusic.volume = fadeIn ? 0 : this.musicVolume;
        this.bgMusic.loop = loop;
        this.currentMusicTrack = musicPath;

        this.bgMusic.play().then(() => {
            if (fadeIn) {
                this.fadeInMusic(1000);
            }
        }).catch(() => {});
    }

    stopBackgroundMusic(fadeOut = false) {
        if (!this.bgMusic) return;

        if (fadeOut) {
            this.fadeOutMusic(1000);
        } else {
            this._clearFade();
            this.bgMusic.pause();
            this.bgMusic.currentTime = 0;
            this.bgMusic = null;
            this.currentMusicTrack = null;
        }
    }

    pauseBackgroundMusic() {
        if (this.bgMusic) {
            this.bgMusic.pause();
        }
    }

    resumeBackgroundMusic() {
        if (this.bgMusic && this.isMusicEnabled) {
            this.bgMusic.play().catch(error => {
                console.warn('Не удалось возобновить музыку:', error);
            });
        }
    }

    playSoundEffect(soundName, soundPath = null) {
        if (!this.isSfxEnabled) return;

        if (!soundPath && this.soundEffects[soundName]) {
            soundPath = this.soundEffects[soundName];
        }

        if (!soundPath) {
            console.warn(`[SFX] Звук "${soundName}" не найден`);
            return;
        }

        const sound = new Audio(this.resourceLoader.getUrl(soundPath));
        sound.volume = this.sfxVolume;
        sound.play().catch(() => {});
    }

    loadSoundEffects(sounds) {
        this.soundEffects = { ...this.soundEffects, ...sounds };
    }

    setMusicVolume(volume) {
        this.musicVolume = Math.max(0, Math.min(1, volume));
        if (this.bgMusic) {
            this.bgMusic.volume = this.musicVolume;
        }
        this.saveSettings();
    }

    setSfxVolume(volume) {
        this.sfxVolume = Math.max(0, Math.min(1, volume));
        this.saveSettings();
    }

    setMusicEnabled(enabled) {
        this.isMusicEnabled = enabled;
        if (!enabled) {
            this.pauseBackgroundMusic();
        } else {
            this.resumeBackgroundMusic();
        }
        this.saveSettings();
    }

    setSfxEnabled(enabled) {
        this.isSfxEnabled = enabled;
        this.saveSettings();
    }

    _clearFade() {
        if (this._fadeInterval) {
            clearInterval(this._fadeInterval);
            this._fadeInterval = null;
        }
    }

    fadeOutMusic(duration = 1000) {
        if (!this.bgMusic) return;

        const oldMusic = this.bgMusic; // захватываем ссылку на старый трек
        const startVolume = oldMusic.volume;
        const step = startVolume / (duration / 50);

        this._clearFade();
        this._fadeInterval = setInterval(() => {
            if (!oldMusic || oldMusic !== this.bgMusic) {
                // трек уже сменился — выходим
                clearInterval(this._fadeInterval);
                this._fadeInterval = null;
                return;
            }

            if (oldMusic.volume > step) {
                oldMusic.volume -= step;
            } else {
                oldMusic.volume = 0;
                oldMusic.pause();
                oldMusic.currentTime = 0;
                if (this.bgMusic === oldMusic) {
                    this.bgMusic = null;
                    this.currentMusicTrack = null;
                }
                clearInterval(this._fadeInterval);
                this._fadeInterval = null;
            }
        }, 50);
    }

    fadeInMusic(duration = 1000) {
        if (!this.bgMusic) return;

        const currentMusic = this.bgMusic;
        const targetVolume = this.musicVolume;
        const step = targetVolume / (duration / 50);

        this._clearFade();
        this._fadeInterval = setInterval(() => {
            if (!this.bgMusic || this.bgMusic !== currentMusic) {
                clearInterval(this._fadeInterval);
                this._fadeInterval = null;
                return;
            }

            if (this.bgMusic.volume < targetVolume - step) {
                this.bgMusic.volume += step;
            } else {
                this.bgMusic.volume = targetVolume;
                clearInterval(this._fadeInterval);
                this._fadeInterval = null;
            }
        }, 50);
    }

    getSettings() {
        return {
            musicVolume: this.musicVolume,
            sfxVolume: this.sfxVolume,
            isMusicEnabled: this.isMusicEnabled,
            isSfxEnabled: this.isSfxEnabled
        };
    }

    applySettings(settings) {
        if (settings.musicVolume !== undefined) {
            this.setMusicVolume(settings.musicVolume);
        }
        if (settings.sfxVolume !== undefined) {
            this.setSfxVolume(settings.sfxVolume);
        }
        if (settings.isMusicEnabled !== undefined) {
            this.setMusicEnabled(settings.isMusicEnabled);
        }
        if (settings.isSfxEnabled !== undefined) {
            this.setSfxEnabled(settings.isSfxEnabled);
        }
    }

    loadSettings() {
        try {
            const settings = localStorage.getItem('cyberPatrol_audioSettings_v2');
            if (settings) {
                const parsed = JSON.parse(settings);
                this.musicVolume = parsed.musicVolume ?? 0.5;
                this.sfxVolume = parsed.sfxVolume ?? 0.7;
                this.isMusicEnabled = parsed.isMusicEnabled ?? true;
                this.isSfxEnabled = parsed.isSfxEnabled ?? true;
            }
        } catch (e) {
            console.warn('Не удалось загрузить настройки аудио:', e);
        }
    }

    saveSettings() {
        try {
            const settings = {
                musicVolume: this.musicVolume,
                sfxVolume: this.sfxVolume,
                isMusicEnabled: this.isMusicEnabled,
                isSfxEnabled: this.isSfxEnabled
            };
            localStorage.setItem('cyberPatrol_audioSettings_v2', JSON.stringify(settings));
        } catch (e) {
            console.warn('Не удалось сохранить настройки аудио:', e);
        }
    }
}
