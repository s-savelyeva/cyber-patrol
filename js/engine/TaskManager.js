/**
 * ============================================
 * TASK MANAGER - Менеджер интерактивных заданий
 * ============================================
 * Три типа мини-игр для эпизода о паролях:
 *   1. password-lesson  — правила + таймер + сортировка + взломщик
 *   2. choice-quiz      — викторина с выбором ответа
 *   3. text-input       — текстовый ввод
 */

class TaskManager {
    constructor() {
        this.taskContainer = document.getElementById('interactive-task');
        this.taskContent   = document.getElementById('task-content');
        this.infoCard      = document.getElementById('info-card');
        this.infoCardTitle = document.getElementById('info-card-title');
        this.infoCardBody  = document.getElementById('info-card-body');

        this.currentTask          = null;
        this.onCompleteCallback   = null;
        this.currentInfoCardOnClose = null;

        // Оверлей затемнения за окном задания
        this._ensureOverlay();
    }

    /** Создаём div-оверлей если его нет */
    _ensureOverlay() {
        if (!document.getElementById('task-overlay-bg')) {
            const ov = document.createElement('div');
            ov.id = 'task-overlay-bg';
            ov.className = 'task-overlay-bg hidden';
            const uiOverlay = document.getElementById('ui-overlay');
            if (uiOverlay) uiOverlay.insertBefore(ov, uiOverlay.firstChild);
        }
        this._overlay = document.getElementById('task-overlay-bg');
    }

    _showOverlay() { this._overlay && this._overlay.classList.remove('hidden'); }
    _hideOverlay() { this._overlay && this._overlay.classList.add('hidden'); }

    /* ================================================
       INFO CARD
    ================================================ */

    showInfoCard(title, content, onClose = null) {
        this.currentInfoCardOnClose = onClose;
        this.infoCardTitle.textContent = title;

        if (Array.isArray(content)) {
            const list = document.createElement('ul');
            content.forEach(item => {
                const li = document.createElement('li');
                li.innerHTML = item;
                list.appendChild(li);
            });
            this.infoCardBody.innerHTML = '';
            this.infoCardBody.appendChild(list);
        } else {
            this.infoCardBody.innerHTML = content;
        }

        this.infoCard.classList.remove('hidden');
        this._showOverlay();

        const closeBtn = document.getElementById('info-card-close');
        closeBtn.onclick = () => {
            // Сначала запоминаем и вызываем callback, потом скрываем карточку
            // (иначе hideInfoCard сбросит currentInfoCardOnClose в null)
            const cb = this.currentInfoCardOnClose;
            this.currentInfoCardOnClose = null;
            this.hideInfoCard();
            if (cb) cb();
        };
    }

    hideInfoCard() {
        this.infoCard.classList.add('hidden');
        this._hideOverlay();
        this.currentInfoCardOnClose = null;
    }

    /* ================================================
       SHOW / HIDE TASK
    ================================================ */

    showTask(taskData, onComplete = null) {
        this.currentTask          = taskData;
        this.onCompleteCallback   = onComplete;
        this.taskContent.innerHTML = '';

        switch (taskData.type) {
            case 'password-lesson':
                this._startPasswordLesson(taskData);
                break;
            case 'rules-lesson':
                this._startRulesLesson(taskData);
                break;
            case 'choice-quiz':
                this._createChoiceQuiz(taskData);
                break;
            case 'text-input':
                this._createTextInput(taskData);
                break;
            case 'true-false':
                this._startTrueFalse(taskData);
                break;
            case 'danger-spotter':
                this._startDangerSpotter(taskData);
                break;
            case 'scenario-match':
                this._startScenarioMatch(taskData);
                break;
            default:
                console.warn('Неизвестный тип задания:', taskData.type);
        }

        this.taskContainer.classList.remove('hidden');
        this._showOverlay();
    }

    hideTask() {
        this.taskContainer.classList.add('hidden');
        this._hideOverlay();
        this.currentTask = null;
    }

    _complete(result) {
        this.hideTask();
        if (this.onCompleteCallback) this.onCompleteCallback(result);
    }

    /**
     * Принудительно завершить (скрыть) текущее задание.
     * Используется при пропуске эпизода.
     */
    forceComplete() {
        if (this.currentInfoCardOnClose) {
            const cb = this.currentInfoCardOnClose;
            this.currentInfoCardOnClose = null;
            cb();
        }
        this.hideInfoCard();
        this.hideTask();
        if (this.onCompleteCallback) {
            const cb = this.onCompleteCallback;
            this.onCompleteCallback = null;
            cb(null);
        }
    }

    /* ================================================
       ЭТАП 1: ПРАВИЛА ПАРОЛЯ (с 5-сек таймером)
    ================================================ */

    _startPasswordLesson(taskData) {
        const rules = taskData.rules || [
            { title: 'Минимальная длина пароля', text: 'Используй не менее 8 символов. Чем длиннее пароль, тем сложнее его взломать.' },
            { title: 'Смешанный регистр букв', text: 'Комбинируй заглавные и строчные буквы.' },
            { title: 'Специальные символы и цифры', text: 'Добавляй цифры и специальные символы (!, ?, *, _).' },
            { title: 'Хранение в секрете', text: 'Никому не сообщай свой пароль — даже друзьям.' },
        ];

        const TIMER_SEC = 5;

        this.taskContent.innerHTML = `
            <h2>Правила надёжного пароля</h2>
            <p class="task-subtitle">Прочитай внимательно — потом проверим!</p>
            <div class="rules-list">
                ${rules.map((r, i) => `
                    <div class="rule-item" style="animation-delay:${i * 0.1}s">
                        <span class="rule-icon">${String.fromCharCode(65 + i)}</span>
                        <span class="rule-text">
                            <strong>${r.title}</strong>${r.text}
                        </span>
                    </div>`).join('')}
            </div>
            <button class="btn-timer" id="rules-ok-btn" disabled>
                Понятно
                <span class="btn-timer-count" id="timer-count">${TIMER_SEC}</span>
            </button>
        `;

        // Таймер обратного отсчёта
        let left = TIMER_SEC;
        const countEl = document.getElementById('timer-count');
        const btn     = document.getElementById('rules-ok-btn');

        const tick = setInterval(() => {
            left--;
            countEl.textContent = left;
            if (left <= 0) {
                clearInterval(tick);
                countEl.style.display = 'none';
                btn.classList.add('ready');
                btn.disabled = false;
                btn.textContent = 'Понятно! Поехали →';
            }
        }, 1000);

        btn.onclick = () => this._startSortingGame(taskData);
    }

    _startRulesLesson(taskData) {
        const rules = taskData.rules || [];
        const heading = taskData.title || 'Правила';
        const TIMER_SEC = 5;

        this.taskContent.innerHTML = `
            <h2>${heading}</h2>
            <p class="task-subtitle">Прочитай внимательно — потом проверим!</p>
            <div class="rules-list">
                ${rules.map((r, i) => `
                    <div class="rule-item" style="animation-delay:${i * 0.1}s">
                        <span class="rule-icon">${String.fromCharCode(65 + i)}</span>
                        <span class="rule-text">
                            ${r.title ? '<strong>' + r.title + '</strong>' : ''}${r.text}
                        </span>
                    </div>`).join('')}
            </div>
            <button class="btn-timer" id="rules-ok-btn" disabled>
                Понятно
                <span class="btn-timer-count" id="timer-count">${TIMER_SEC}</span>
            </button>
        `;

        let left = TIMER_SEC;
        const countEl = document.getElementById('timer-count');
        const btn     = document.getElementById('rules-ok-btn');

        const tick = setInterval(() => {
            left--;
            countEl.textContent = left;
            if (left <= 0) {
                clearInterval(tick);
                countEl.style.display = 'none';
                btn.classList.add('ready');
                btn.disabled = false;
                btn.textContent = 'Понятно! Поехали →';
            }
        }, 1000);

        btn.onclick = () => this._complete({ type: 'rules-lesson' });
    }

    /* ================================================
       ЭТАП 2: СОРТИРОВКА ПАРОЛЕЙ
    ================================================ */

    _startSortingGame(taskData) {
        const passwords = taskData.passwords || [
            { text: '123456',          strong: false },
            { text: 'qwerty',          strong: false },
            { text: 'Kot!2024',        strong: true  },
            { text: 'password',        strong: false },
            { text: 'R@keta_77',       strong: true  },
            { text: '11111111',        strong: false },
            { text: 'Dima2015!',       strong: true  },
            { text: 'abc',             strong: false },
            { text: 'X9#mK2!pL',      strong: true  },
            { text: 'iloveyou',        strong: false },
        ];

        // Состояние: Map<index, 'strong'|'weak'|null>
        const assigned  = new Map(passwords.map((_, i) => [i, null]));
        let selectedIdx = null;

        this.taskContent.innerHTML = `
            <h2>🔀 Рассортируй пароли</h2>
            <p class="task-subtitle">Выбери пароль слева, затем нажми на нужный бокс справа</p>
            <div class="sort-arena" id="sort-arena">
                <svg class="sort-svg" id="sort-svg"></svg>

                <div class="sort-passwords" id="sort-passwords">
                    ${passwords.map((p, i) => `
                        <div class="sort-password-item" data-idx="${i}" id="pass-item-${i}">
                            ${p.text}
                        </div>`).join('')}
                </div>

                <div class="sort-boxes">
                    <div class="sort-box strong" id="box-strong">
                        <span class="sort-box-icon">💪</span>
                        <span class="sort-box-label">Сильный пароль</span>
                        <span class="sort-box-count" id="count-strong">0 / ${passwords.filter(p=>p.strong).length}</span>
                    </div>
                    <div class="sort-box weak" id="box-weak">
                        <span class="sort-box-icon">💀</span>
                        <span class="sort-box-label">Слабый пароль</span>
                        <span class="sort-box-count" id="count-weak">0 / ${passwords.filter(p=>!p.strong).length}</span>
                    </div>
                </div>
            </div>
            <button class="btn-primary" id="sort-submit-btn" style="margin-top:16px">Готово →</button>
        `;

        const svg       = document.getElementById('sort-svg');
        const arena     = document.getElementById('sort-arena');

        // Хелпер: координаты центра элемента относительно arena
        const getCenter = (el) => {
            const arenaRect = arena.getBoundingClientRect();
            const elRect    = el.getBoundingClientRect();
            return {
                x: elRect.left + elRect.width / 2  - arenaRect.left,
                y: elRect.top  + elRect.height / 2 - arenaRect.top,
            };
        };

        // Цвет линии
        const lineColor = (type) => type === 'strong' ? '#2ecc71' : '#e74c3c';

        // Перерисовать все линии
        const redrawLines = () => {
            svg.innerHTML = '';
            passwords.forEach((_, i) => {
                const type = assigned.get(i);
                if (!type) return;
                const passEl = document.getElementById(`pass-item-${i}`);
                const boxEl  = document.getElementById(`box-${type}`);
                if (!passEl || !boxEl) return;

                const a = getCenter(passEl);
                const b = getCenter(boxEl);
                const cx = (a.x + b.x) / 2;

                const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
                path.setAttribute('d', `M${a.x},${a.y} C${cx},${a.y} ${cx},${b.y} ${b.x},${b.y}`);
                path.setAttribute('class', 'sort-line');
                path.setAttribute('stroke', lineColor(type));
                path.setAttribute('stroke-dashoffset', '0');
                svg.appendChild(path);
            });
        };

        // Счётчики
        const updateCounts = () => {
            let strong = 0, weak = 0;
            assigned.forEach(v => { if (v === 'strong') strong++; if (v === 'weak') weak++; });
            document.getElementById('count-strong').textContent =
                `${strong} / ${passwords.filter(p=>p.strong).length}`;
            document.getElementById('count-weak').textContent =
                `${weak} / ${passwords.filter(p=>!p.strong).length}`;
        };

        // Клик по паролю
        document.getElementById('sort-passwords').addEventListener('click', e => {
            const item = e.target.closest('.sort-password-item');
            if (!item) return;
            const idx = parseInt(item.dataset.idx);

            // Снимаем выделение с предыдущего
            if (selectedIdx !== null) {
                document.getElementById(`pass-item-${selectedIdx}`)
                    ?.classList.remove('selected');
            }

            if (selectedIdx === idx) {
                selectedIdx = null;
                return;
            }

            selectedIdx = idx;
            item.classList.add('selected');

            // Подсветить боксы
            document.getElementById('box-strong').classList.add('highlighted');
            document.getElementById('box-weak').classList.add('highlighted');
        });

        // Клик по боксу
        ['strong', 'weak'].forEach(type => {
            document.getElementById(`box-${type}`).addEventListener('click', () => {
                if (selectedIdx === null) return;

                const prevType = assigned.get(selectedIdx);
                assigned.set(selectedIdx, type);

                const passEl = document.getElementById(`pass-item-${selectedIdx}`);
                passEl.classList.remove('selected', 'assigned-strong', 'assigned-weak');
                passEl.classList.add(`assigned-${type}`);

                document.getElementById('box-strong').classList.remove('highlighted');
                document.getElementById('box-weak').classList.remove('highlighted');

                selectedIdx = null;
                updateCounts();
                redrawLines();
            });
        });

        // Кнопка "Готово"
        document.getElementById('sort-submit-btn').onclick = () => {
            // Проверяем — все назначены?
            const unassigned = [...assigned.values()].filter(v => !v).length;
            if (unassigned > 0) {
                const btn = document.getElementById('sort-submit-btn');
                btn.textContent = `⚠️ Осталось распределить: ${unassigned}`;
                setTimeout(() => btn.textContent = 'Готово →', 2000);
                return;
            }
            this._showSortResults(passwords, assigned, taskData);
        };
    }

    /* Результаты сортировки */
    _showSortResults(passwords, assigned, taskData) {
        let correct = 0;
        const items = passwords.map((p, i) => {
            const userType  = assigned.get(i);
            const rightType = p.strong ? 'strong' : 'weak';
            const isOk      = userType === rightType;
            if (isOk) correct++;
            return { p, userType, rightType, isOk };
        });

        const pct = Math.round(correct / passwords.length * 100);

        this.taskContent.innerHTML = `
            <h2>${pct >= 70 ? '🎉 Отлично!' : '📚 Неплохо!'}</h2>
            <p class="task-subtitle">Ты правильно определил ${correct} из ${passwords.length} паролей (${pct}%)</p>
            <div class="sort-results">
                ${items.map(({p, isOk, rightType}) => `
                    <div class="sort-result-item ${isOk ? 'correct' : 'wrong'}">
                        <span>${isOk ? '✅' : '❌'}</span>
                        <span style="flex:1;font-family:'Courier New',monospace">${p.text}</span>
                        <span style="opacity:0.7">${rightType === 'strong' ? '💪 Сильный' : '💀 Слабый'}</span>
                    </div>`).join('')}
            </div>
            <button class="btn-primary" id="sort-next-btn" style="margin-top:20px">
                Следующее задание →
            </button>
        `;

        document.getElementById('sort-next-btn').onclick = () =>
            this._startCrackGame(taskData, correct, passwords.length);
    }

    /* ================================================
       ЭТАП 3: СИМУЛЯТОР ВЗЛОМА ПАРОЛЯ
    ================================================ */

    _startCrackGame(taskData, sortCorrect, sortTotal) {
        this.taskContent.innerHTML = `
            <h2>⏱️ Симулятор взломщика</h2>
            <p class="task-subtitle">Введи любой пароль и узнай — сколько времени нужно хакеру чтобы его взломать</p>

            <div class="crack-container">
                <div class="crack-input-wrap">
                    <input type="password" class="crack-input" id="crack-input"
                           placeholder="Введи пароль..." autocomplete="new-password" spellcheck="false">
                    <button class="crack-toggle-pass" id="crack-toggle" title="Показать/скрыть">👁️</button>
                    <div class="crack-strength-bar-wrap">
                        <div class="crack-strength-bar" id="crack-bar"></div>
                    </div>
                </div>

                <div class="crack-info" id="crack-info">
                    <div class="crack-time-label">Время взлома</div>
                    <div class="crack-time-value" id="crack-time">введи пароль...</div>
                    <div class="crack-hint" id="crack-hint"></div>
                </div>

                <div class="crack-tips">
                    <div class="crack-tip" id="tip-len">📏 Минимум 8 символов</div>
                    <div class="crack-tip" id="tip-case">🔡 Заглавные и строчные буквы</div>
                    <div class="crack-tip" id="tip-num">🔢 Цифры</div>
                    <div class="crack-tip" id="tip-sym">✨ Спецсимволы (!, ?, *, _)</div>
                </div>
            </div>

            <button class="btn-primary" id="crack-done-btn" style="margin-top:20px">
                Всё понятно! Завершить 🎓
            </button>
        `;

        const input    = document.getElementById('crack-input');
        const toggle   = document.getElementById('crack-toggle');
        const bar      = document.getElementById('crack-bar');
        const timeEl   = document.getElementById('crack-time');
        const hintEl   = document.getElementById('crack-hint');

        // Показать/скрыть пароль
        toggle.onclick = () => {
            input.type = input.type === 'password' ? 'text' : 'password';
            toggle.textContent = input.type === 'password' ? '👁️' : '🙈';
        };

        // Расчёт времени взлома
        input.addEventListener('input', () => {
            const pw = input.value;
            this._updateCrackDisplay(pw, bar, timeEl, hintEl);
        });

        document.getElementById('crack-done-btn').onclick = () =>
            this._complete({ type: 'password-lesson', correct: sortCorrect || 0, total: sortTotal || 0 });
    }

    /**
     * Обновить отображение времени взлома
     */
    _updateCrackDisplay(pw, bar, timeEl, hintEl) {
        if (!pw) {
            bar.style.width = '0%';
            bar.style.background = '#555';
            timeEl.style.color = '#fff';
            timeEl.textContent  = 'введи пароль...';
            hintEl.textContent  = '';
            ['tip-len','tip-case','tip-num','tip-sym'].forEach(id =>
                document.getElementById(id)?.classList.remove('active'));
            return;
        }

        // Подсказки
        const hasLen  = pw.length >= 8;
        const hasUp   = /[A-ZА-ЯЁ]/.test(pw);
        const hasLow  = /[a-zа-яё]/.test(pw);
        const hasNum  = /[0-9]/.test(pw);
        const hasSym  = /[^a-zA-Zа-яА-ЯёЁ0-9]/.test(pw);

        document.getElementById('tip-len') ?.classList.toggle('active', hasLen);
        document.getElementById('tip-case')?.classList.toggle('active', hasUp && hasLow);
        document.getElementById('tip-num') ?.classList.toggle('active', hasNum);
        document.getElementById('tip-sym') ?.classList.toggle('active', hasSym);

        // Оценка силы и расчёт времени
        const { seconds, label, color, pct, hint } = this._calcCrackTime(pw);

        bar.style.width      = pct + '%';
        bar.style.background = color;
        bar.style.boxShadow  = `0 0 8px ${color}`;
        timeEl.style.color   = color;
        timeEl.textContent   = label;
        hintEl.textContent   = hint;
    }

    /**
     * Расчёт времени взлома пароля (упрощённая модель)
     * Скорость перебора: ~10 млрд паролей/сек (современный GPU)
     */
    _calcCrackTime(pw) {
        let score = 0;
        if (pw.length >= 8)  score += 15;
        if (pw.length >= 10) score += 10;
        if (pw.length >= 12) score += 10;
        if (pw.length >= 14) score += 10;
        if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score += 15;
        if (/[0-9]/.test(pw)) score += 10;
        if (/[^a-zA-Zа-яА-ЯёЁ0-9]/.test(pw)) score += 15;
        if (pw.length >= 8 && /[a-z]/.test(pw) && /[A-Z]/.test(pw) && /[0-9]/.test(pw) && /[^a-zA-Zа-яА-ЯёЁ0-9]/.test(pw)) score += 15;

        let label, hint, color, pct;

        if (score < 15) {
            label = 'мгновенно'; color = '#e74c3c'; pct = 5;
            hint  = 'Такой пароль взломают за долю секунды!';
        } else if (score < 25) {
            label = 'несколько секунд'; color = '#e74c3c'; pct = 15;
            hint  = 'Очень слабый пароль — добавь больше символов';
        } else if (score < 35) {
            label = 'несколько минут'; color = '#e67e22'; pct = 30;
            hint  = 'Слабовато — попробуй добавить цифры и символы';
        } else if (score < 45) {
            label = 'несколько часов'; color = '#f39c12'; pct = 45;
            hint  = 'Неплохо, но можно лучше — добавь заглавные буквы';
        } else if (score < 55) {
            label = 'несколько дней'; color = '#2ecc71'; pct = 60;
            hint  = 'Хороший пароль! Ещё немного и будет отлично';
        } else if (score < 65) {
            label = 'несколько месяцев'; color = '#2ecc71'; pct = 75;
            hint  = 'Хороший пароль! Взломать его трудно.';
        } else if (score < 80) {
            label = 'много лет'; color = '#00d4ff'; pct = 85;
            hint  = 'Отличный пароль — взломать крайне сложно!';
        } else {
            label = 'невозможно взломать!'; color = '#a855f7'; pct = 100;
            hint  = 'Невероятно! Даже суперкомпьютер не справится!';
        }

        return { seconds: 0, label, color, pct, hint };
    }

    _strengthScore(pw) {
        let s = 0;
        if (pw.length >= 8)  s += 20;
        if (pw.length >= 12) s += 20;
        if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s += 20;
        if (/[0-9]/.test(pw)) s += 20;
        if (/[^a-zA-Z0-9]/.test(pw)) s += 20;
        return s;
    }

    /* ================================================
       ВИКТОРИНА С ВЫБОРОМ
    ================================================ */

    _createChoiceQuiz(taskData) {
        let questionHtml = (taskData.question || '').replace(/\n/g, '<br>');
        this._lastQuizCorrect = false;

        this.taskContent.innerHTML = `
            <h2>${taskData.title}</h2>
            <div class="quiz-question">${questionHtml}</div>
            <div class="quiz-options" id="quiz-options"></div>
            <div id="quiz-result" style="display:none"></div>
            <button class="btn-primary" id="quiz-next" style="display:none">Продолжить →</button>
        `;

        const optionsEl = document.getElementById('quiz-options');
        const resultEl  = document.getElementById('quiz-result');
        const nextBtn   = document.getElementById('quiz-next');

        const labels = ['A', 'B', 'C', 'D'];
        taskData.options.forEach((option, index) => {
            const btn = document.createElement('button');
            btn.className   = 'task-option-btn';
            btn.innerHTML = `<span class="opt-label">${labels[index]}</span><span class="opt-text">${option.text}</span>`;
            btn.onclick = () => {
                this._lastQuizCorrect = option.correct;
                optionsEl.querySelectorAll('button').forEach(b => b.disabled = true);
                btn.classList.add(option.correct ? 'correct' : 'incorrect');
                if (!option.correct) {
                    optionsEl.querySelectorAll('button').forEach((b, i) => {
                        if (taskData.options[i].correct) b.classList.add('correct');
                    });
                }
                // Звук правильного/неправильного ответа
                if (window.game && window.game.audioManager) {
                    const sfxPath = option.correct
                        ? 'assets/audio/effects/ui_correct.mp3'
                        : 'assets/audio/effects/ui_wrong.mp3';
                    window.game.audioManager.playSoundEffect('quiz', sfxPath);
                }
                resultEl.innerHTML = `
                    <div class="${option.correct ? 'result-correct' : 'result-incorrect'}">
                        <h3>${option.correct ? 'Правильно!' : 'Неправильно'}</h3>
                        <p>${option.explanation || taskData.explanation || ''}</p>
                    </div>`;
                resultEl.style.display = 'block';
                nextBtn.style.display  = 'block';
            };
            optionsEl.appendChild(btn);
        });

        nextBtn.onclick = () => this._complete({ type: 'choice-quiz', correct: this._lastQuizCorrect });
    }

    /* ================================================
       ТЕКСТОВЫЙ ВВОД
    ================================================ */

    _createTextInput(taskData) {
        this.taskContent.innerHTML = `
            <h2>${taskData.title}</h2>
            <p class="task-subtitle">${taskData.description}</p>
            <input type="text" id="text-inp" class="task-input"
                   placeholder="${taskData.placeholder || 'Введите ответ...'}">
            <button class="btn-primary" id="text-submit">Проверить</button>
            <div id="text-result" style="display:none"></div>
        `;

        const inp    = document.getElementById('text-inp');
        const submit = document.getElementById('text-submit');
        const result = document.getElementById('text-result');

        submit.onclick = () => {
            const answer    = inp.value.trim();
            const isCorrect = taskData.checkAnswer ? taskData.checkAnswer(answer) : false;
            if (window.game && window.game.audioManager) {
                const sfxPath = isCorrect
                    ? 'assets/audio/effects/ui_correct.mp3'
                    : 'assets/audio/effects/ui_wrong.mp3';
                window.game.audioManager.playSoundEffect('textQuiz', sfxPath);
            }
            result.innerHTML = `
                <div class="${isCorrect ? 'result-correct' : 'result-incorrect'}">
                    <h3>${isCorrect ? '✅ Правильно!' : '❌ Попробуй ещё раз'}</h3>
                </div>`;
            result.style.display = 'block';
            if (isCorrect) {
                setTimeout(() => this._complete({ type: 'text-input', correct: true, answer }), 2000);
            }
        };
    }

    /* ================================================
       ПРАВДА ИЛИ ЛОЖЬ (true-false)
    ================================================ */

    _startTrueFalse(taskData) {
        const statements = taskData.statements || [];
        const heading = taskData.title || 'Правда или ложь?';
        let current = 0;
        let correct = 0;

        const renderStatement = () => {
            if (current >= statements.length) {
                this._showTrueFalseResults(correct, statements.length);
                return;
            }
            const s = statements[current];
            const num = current + 1;
            const total = statements.length;

            this.taskContent.innerHTML = `
                <h2>${heading}</h2>
                <p class="task-subtitle">Утверждение ${num} из ${total}</p>
                <div class="tf-progress">
                    ${statements.map((_, i) => `<div class="tf-dot ${i < current ? 'done' : ''} ${i === current ? 'current' : ''}"></div>`).join('')}
                </div>
                <div class="tf-statement">${s.text}</div>
                <div class="tf-buttons">
                    <button class="tf-btn tf-true" id="tf-true">Правда</button>
                    <button class="tf-btn tf-false" id="tf-false">Ложь</button>
                </div>
                <div id="tf-feedback" style="display:none"></div>
            `;

            const trueBtn = document.getElementById('tf-true');
            const falseBtn = document.getElementById('tf-false');
            const feedback = document.getElementById('tf-feedback');

            const handleAnswer = (answer) => {
                trueBtn.disabled = true;
                falseBtn.disabled = true;
                const isCorrect = answer === s.correct;
                if (isCorrect) correct++;

                if (window.game && window.game.audioManager) {
                    const sfxPath = isCorrect
                        ? 'assets/audio/effects/ui_correct.mp3'
                        : 'assets/audio/effects/ui_wrong.mp3';
                    window.game.audioManager.playSoundEffect('trueFalse', sfxPath);
                }

                const btnClicked = answer ? trueBtn : falseBtn;
                btnClicked.classList.add(isCorrect ? 'correct' : 'incorrect');
                const otherBtn = answer ? falseBtn : trueBtn;
                otherBtn.classList.add(s.correct ? 'correct' : 'incorrect');

                feedback.innerHTML = `
                    <div class="${isCorrect ? 'result-correct' : 'result-incorrect'}">
                        <h3>${isCorrect ? 'Правильно!' : 'Неправильно'}</h3>
                        <p>${s.explanation || ''}</p>
                    </div>`;
                feedback.style.display = 'block';

                setTimeout(() => {
                    current++;
                    renderStatement();
                }, 2500);
            };

            trueBtn.onclick = () => handleAnswer(true);
            falseBtn.onclick = () => handleAnswer(false);
        };

        renderStatement();
    }

    _showTrueFalseResults(correct, total) {
        const pct = Math.round(correct / total * 100);
        const msg = pct >= 80 ? 'Отлично! Ты хорошо разбираешься в безопасности!' : pct >= 50 ? 'Неплохо, но стоит повторить правила!' : 'Нужно ещё потренироваться! Перечитай правила!';
        const cls = pct >= 80 ? 'result-correct' : 'result-incorrect';
        this.taskContent.innerHTML = `
            <h2>Результат</h2>
            <p class="task-subtitle">Правильных ответов: ${correct} из ${total}</p>
            <div class="tf-results-bar">
                <div class="tf-results-fill" style="width:${pct}%"></div>
            </div>
            <div class="${cls}"><p>${msg}</p></div>
            <button class="btn-primary" id="tf-done" style="margin-top:20px">Продолжить →</button>
        `;

        document.getElementById('tf-done').onclick = () =>
            this._complete({ type: 'true-false', correct, total });
    }

    /* ================================================
       НАЙДИ ОПАСНОСТИ (danger-spotter)
    ================================================ */

    _startDangerSpotter(taskData) {
        const situations = taskData.situations || [];
        const heading = taskData.title || 'Найди опасности';
        const subtitle = taskData.subtitle || '';
        let current = 0;
        let totalCorrect = 0;
        let totalItems = 0;

        const renderSituation = () => {
            if (current >= situations.length) {
                this._showDangerResults(totalCorrect, totalItems);
                return;
            }
            const sit = situations[current];
            const num = current + 1;

            this.taskContent.innerHTML = `
                <h2>${heading}</h2>
                <p class="task-subtitle">Ситуация ${num} из ${situations.length}</p>
                <div class="danger-description">${sit.description}</div>
                <p class="danger-instruction">Нажми на все опасные элементы:</p>
                <div class="danger-items" id="danger-items">
                    ${sit.items.map((item, i) => `
                        <button class="danger-item" data-idx="${i}" id="ditem-${i}">
                            <span class="danger-item-label">${String.fromCharCode(65 + i)}</span>
                            <span class="danger-item-text">${item.text}</span>
                        </button>
                    `).join('')}
                </div>
                <button class="btn-primary" id="danger-check" style="margin-top:16px">Проверить →</button>
                <div id="danger-feedback" style="display:none"></div>
            `;

            const selected = new Set();

            document.getElementById('danger-items').addEventListener('click', e => {
                const btn = e.target.closest('.danger-item');
                if (!btn || btn.classList.contains('revealed')) return;
                const idx = parseInt(btn.dataset.idx);
                if (selected.has(idx)) {
                    selected.delete(idx);
                    btn.classList.remove('selected');
                } else {
                    selected.add(idx);
                    btn.classList.add('selected');
                }
            });

            document.getElementById('danger-check').onclick = () => {
                let sitCorrect = 0;
                const items = sit.items;
                items.forEach((item, i) => {
                    const btn = document.getElementById(`ditem-${i}`);
                    btn.classList.add('revealed');
                    const wasSelected = selected.has(i);
                    if (item.danger) {
                        btn.classList.add('is-danger');
                        if (wasSelected) {
                            sitCorrect++;
                            btn.classList.add('correct');
                        } else {
                            btn.classList.add('missed');
                        }
                    } else {
                        if (wasSelected) {
                            btn.classList.add('incorrect');
                        } else {
                            sitCorrect++;
                            btn.classList.add('safe-ok');
                        }
                    }
                    btn.disabled = true;
                });

                totalCorrect += sitCorrect;
                totalItems += items.length;

                if (window.game && window.game.audioManager) {
                    const sfxPath = sitCorrect === items.length
                        ? 'assets/audio/effects/ui_correct.mp3'
                        : 'assets/audio/effects/ui_wrong.mp3';
                    window.game.audioManager.playSoundEffect('dangerSpotter', sfxPath);
                }

                document.getElementById('danger-check').style.display = 'none';

                const feedback = document.getElementById('danger-feedback');
                const allDangerCount = items.filter(i => i.danger).length;
                const foundDangerCount = [...selected].filter(i => items[i].danger).length;
                feedback.innerHTML = `
                    <div class="${sitCorrect >= items.length * 0.5 ? 'result-correct' : 'result-incorrect'}">
                        <h3>${foundDangerCount === allDangerCount ? 'Все опасности найдены!' : `Найдено ${foundDangerCount} из ${allDangerCount} опасностей`}</h3>
                    </div>`;
                feedback.style.display = 'block';

                setTimeout(() => {
                    current++;
                    renderSituation();
                }, 2500);
            };
        };

        renderSituation();
    }

    _showDangerResults(correct, total) {
        const pct = Math.round(correct / total * 100);
        const msg = pct >= 80 ? 'Отличный глаз! Ты замечаешь опасности!' : pct >= 50 ? 'Неплохо, но будь внимательнее!' : 'Нужно тренироваться! Опасности повсюду!';
        const cls = pct >= 80 ? 'result-correct' : 'result-incorrect';
        this.taskContent.innerHTML = `
            <h2>Результат</h2>
            <p class="task-subtitle">Ты нашёл ${correct} из ${total} правильных ответов</p>
            <div class="tf-results-bar">
                <div class="tf-results-fill" style="width:${pct}%"></div>
            </div>
            <div class="${cls}"><p>${msg}</p></div>
            <button class="btn-primary" id="danger-done" style="margin-top:20px">Продолжить →</button>
        `;

        document.getElementById('danger-done').onclick = () =>
            this._complete({ type: 'danger-spotter', correct, total });
    }

    /* ================================================
       ВЫБЕРИ ДЕЙСТВИЕ (scenario-match)
    ================================================ */

    _startScenarioMatch(taskData) {
        const scenarios = taskData.scenarios || [];
        const heading = taskData.title || 'Выбери правильное действие';
        let current = 0;
        let correct = 0;

        const renderScenario = () => {
            if (current >= scenarios.length) {
                this._showScenarioResults(correct, scenarios.length);
                return;
            }
            const sc = scenarios[current];
            const num = current + 1;
            const labels = ['A', 'B', 'C', 'D'];

            this.taskContent.innerHTML = `
                <h2>${heading}</h2>
                <p class="task-subtitle">Ситуация ${num} из ${scenarios.length}</p>
                <div class="scenario-description">${sc.description}</div>
                <div class="quiz-options" id="scenario-options">
                    ${sc.options.map((opt, i) => `
                        <button class="task-option-btn" data-idx="${i}" id="sopt-${i}">
                            <span class="opt-label">${labels[i]}</span>
                            <span class="opt-text">${opt.text}</span>
                        </button>
                    `).join('')}
                </div>
                <div id="scenario-feedback" style="display:none"></div>
            `;

            const optionsEl = document.getElementById('scenario-options');
            const feedback = document.getElementById('scenario-feedback');

            optionsEl.querySelectorAll('button').forEach(btn => {
                btn.onclick = () => {
                    const idx = parseInt(btn.dataset.idx);
                    const opt = sc.options[idx];
                    const isCorrect = opt.correct;
                    if (isCorrect) correct++;

                    optionsEl.querySelectorAll('button').forEach(b => b.disabled = true);
                    btn.classList.add(isCorrect ? 'correct' : 'incorrect');

                    if (!isCorrect) {
                        sc.options.forEach((o, i) => {
                            if (o.correct) document.getElementById(`sopt-${i}`).classList.add('correct');
                        });
                    }

                    if (window.game && window.game.audioManager) {
                        const sfxPath = isCorrect
                            ? 'assets/audio/effects/ui_correct.mp3'
                            : 'assets/audio/effects/ui_wrong.mp3';
                        window.game.audioManager.playSoundEffect('scenario', sfxPath);
                    }

                    feedback.innerHTML = `
                        <div class="${isCorrect ? 'result-correct' : 'result-incorrect'}">
                            <h3>${isCorrect ? 'Правильно!' : 'Неправильно'}</h3>
                            <p>${sc.explanation || ''}</p>
                        </div>`;
                    feedback.style.display = 'block';

                    setTimeout(() => {
                        current++;
                        renderScenario();
                    }, 2800);
                };
            });
        };

        renderScenario();
    }

    _showScenarioResults(correct, total) {
        const pct = Math.round(correct / total * 100);
        const msg = pct >= 80 ? 'Ты принимаешь правильные решения! Молодец!' : pct >= 50 ? 'Неплохо, но думай прежде чем действовать!' : 'Нужно быть осторожнее! Перечитай правила!';
        const cls = pct >= 80 ? 'result-correct' : 'result-incorrect';
        this.taskContent.innerHTML = `
            <h2>Результат</h2>
            <p class="task-subtitle">Правильных решений: ${correct} из ${total}</p>
            <div class="tf-results-bar">
                <div class="tf-results-fill" style="width:${pct}%"></div>
            </div>
            <div class="${cls}"><p>${msg}</p></div>
            <button class="btn-primary" id="scenario-done" style="margin-top:20px">Продолжить →</button>
        `;

        document.getElementById('scenario-done').onclick = () =>
            this._complete({ type: 'scenario-match', correct, total });
    }

    /* ================================================
       УСТАРЕВШИЙ МЕТОД (совместимость)
    ================================================ */

    evaluatePasswordStrength(password) {
        const score = this._strengthScore(password);
        if (score < 40) return { percentage: score, color: '#e74c3c', text: '❌ Слабый' };
        if (score < 70) return { percentage: score, color: '#f39c12', text: '⚠️ Средний' };
        return { percentage: score, color: '#2ecc71', text: '✅ Отличный!' };
    }
}

// Стили для заданий вынесены в style.css
