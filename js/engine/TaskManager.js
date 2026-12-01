/* Иконки-значки вместо эмодзи (рисуются линиями, цвет берут из текста) */
const CP_ICONS = {
    check: '<svg class="cp-icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 12.5l5 5 10-11"/></svg>',
    cross: '<svg class="cp-icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    eye:   '<svg class="cp-icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff:'<svg class="cp-icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/></svg>'
};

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

    /**
     * Список правил. Если у правил есть поле kind (no / yes / note) — рисуем метки
     * «нельзя», «можно», «запомни»; иначе — нумерация буквами A, B, C…
     * sub: true — вложенное пояснение к предыдущему пункту.
     */
    _renderRulesList(rules) {
        const marked = rules.some(r => r.kind);
        const items = rules.map((r, i) => {
            const text = `${r.title ? '<strong>' + r.title + '</strong>' : ''}${r.text}`;
            if (!marked) {
                return `<div class="rule-item" style="animation-delay:${i * 0.1}s">
                    <span class="rule-icon">${String.fromCharCode(65 + i)}</span>
                    <span class="rule-text">${text}</span>
                </div>`;
            }
            const kind = r.kind || 'note';
            const icon = kind === 'no' ? CP_ICONS.cross : kind === 'yes' ? CP_ICONS.check : '!';
            return `<div class="rule-item rule-${kind}${r.sub ? ' rule-sub' : ''}" style="animation-delay:${i * 0.1}s">
                <span class="rule-icon">${icon}</span>
                <span class="rule-text">${text}</span>
            </div>`;
        });
        return `<div class="rules-list">${items.join('')}</div>`;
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
            ${this._renderRulesList(rules)}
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
                btn.textContent = 'Понятно! Поехали';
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
            ${this._renderRulesList(rules)}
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
                btn.textContent = 'Понятно! Поехали';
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
            <h2>Рассортируй пароли</h2>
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
                        <span class="sort-box-label">Сильный пароль</span>
                        <span class="sort-box-count" id="count-strong">0 / ${passwords.filter(p=>p.strong).length}</span>
                    </div>
                    <div class="sort-box weak" id="box-weak">
                        <span class="sort-box-label">Слабый пароль</span>
                        <span class="sort-box-count" id="count-weak">0 / ${passwords.filter(p=>!p.strong).length}</span>
                    </div>
                </div>
            </div>
            <button class="btn-primary" id="sort-submit-btn" style="margin-top:16px">Готово</button>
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
        const lineColor = (type) => type === 'strong' ? '#4fd1a5' : '#ff7467';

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
                btn.textContent = `Осталось распределить: ${unassigned}`;
                setTimeout(() => btn.textContent = 'Готово', 2000);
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
            <h2>${pct >= 70 ? 'Отлично!' : 'Неплохо!'}</h2>
            <p class="task-subtitle">Ты правильно определил ${correct} из ${passwords.length} паролей (${pct}%)</p>
            <div class="sort-results">
                ${items.map(({p, isOk, rightType}) => `
                    <div class="sort-result-item ${isOk ? 'correct' : 'wrong'}">
                        <span class="sort-mark ${isOk ? 'ok' : 'bad'}">${isOk ? CP_ICONS.check : CP_ICONS.cross}</span>
                        <span style="flex:1;font-family:'Courier New',monospace">${p.text}</span>
                        <span style="opacity:0.7">${rightType === 'strong' ? 'Сильный' : 'Слабый'}</span>
                    </div>`).join('')}
            </div>
            <button class="btn-primary" id="sort-next-btn" style="margin-top:20px">
                Следующее задание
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
            <h2>Симулятор взломщика</h2>
            <p class="task-subtitle">Введи любой пароль и узнай — сколько времени нужно хакеру чтобы его взломать</p>

            <div class="crack-container">
                <div class="crack-input-wrap">
                    <input type="password" class="crack-input" id="crack-input"
                           placeholder="Введи пароль..." autocomplete="new-password" spellcheck="false">
                    <button class="crack-toggle-pass" id="crack-toggle" title="Показать/скрыть" aria-label="Показать или скрыть пароль">${CP_ICONS.eye}</button>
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
                    <div class="crack-tip" id="tip-len">Минимум 8 символов</div>
                    <div class="crack-tip" id="tip-case">Заглавные и строчные буквы</div>
                    <div class="crack-tip" id="tip-num">Цифры</div>
                    <div class="crack-tip" id="tip-sym">Спецсимволы (!, ?, *, _)</div>
                </div>
            </div>

            <button class="btn-primary" id="crack-done-btn" style="margin-top:20px">
                Всё понятно! Завершить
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
            toggle.innerHTML = input.type === 'password' ? CP_ICONS.eye : CP_ICONS.eyeOff;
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
            label = 'мгновенно'; color = '#ff7467'; pct = 5;
            hint  = 'Такой пароль взломают за долю секунды!';
        } else if (score < 25) {
            label = 'несколько секунд'; color = '#ff7467'; pct = 15;
            hint  = 'Очень слабый пароль — добавь больше символов';
        } else if (score < 35) {
            label = 'несколько минут'; color = '#e67e22'; pct = 30;
            hint  = 'Слабовато — попробуй добавить цифры и символы';
        } else if (score < 45) {
            label = 'несколько часов'; color = '#f7c15a'; pct = 45;
            hint  = 'Неплохо, но можно лучше — добавь заглавные буквы';
        } else if (score < 55) {
            label = 'несколько дней'; color = '#4fd1a5'; pct = 60;
            hint  = 'Хороший пароль! Ещё немного и будет отлично';
        } else if (score < 65) {
            label = 'несколько месяцев'; color = '#4fd1a5'; pct = 75;
            hint  = 'Хороший пароль! Взломать его трудно.';
        } else if (score < 80) {
            label = 'много лет'; color = '#4fd1a5'; pct = 85;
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

    /**
     * Нарисованная страница сайта (для заданий «Проверь сайт»).
     * Данные берутся из taskData.site, чтобы контент правился в episodes.js.
     */
    _buildSiteMock(site) {
        const fields  = (site.fields  || []).map(f => `<div class="site-field">${f}</div>`).join('');
        const reviews = (site.reviews || []).map(r => `<div class="site-review">${r}</div>`).join('');
        const links   = (site.links   || []).map(l => `<span class="site-link">${l}</span>`).join('');
        return `
            <div class="site-mock" role="img" aria-label="Страница сайта конкурса">
                <div class="site-bar"><span class="site-url">${site.url}</span></div>
                <div class="site-page">
                    <div class="site-banner">${site.headline}</div>
                    <div class="site-subline">${site.subline}</div>
                    ${site.timer ? `<div class="site-timer">${site.timer}</div>` : ''}
                    <div class="site-tablets" aria-hidden="true"><i></i><i></i><i></i></div>
                    <div class="site-form">
                        <div class="site-form-title">${site.formTitle}</div>
                        ${fields}
                        <div class="site-submit">${site.button}</div>
                    </div>
                    <div class="site-reviews">${reviews}</div>
                    <div class="site-foot">${links}</div>
                </div>
            </div>`;
    }

    _createChoiceQuiz(taskData) {
        let questionHtml = (taskData.question || '').replace(/\n/g, '<br>');
        this._lastQuizCorrect = false;

        // Если у вопроса есть страница сайта — рисуем её рядом с вопросом,
        // чтобы ребёнок искал признаки обмана на самом деле, а не гадал.
        const quizBody = `
            <div class="quiz-question">${questionHtml}</div>
            <div class="quiz-options" id="quiz-options"></div>
            <div id="quiz-result" style="display:none"></div>
            <button class="btn-primary" id="quiz-next" style="display:none">Продолжить</button>`;

        this.taskContent.innerHTML = `
            <h2>${taskData.title}</h2>
            ${taskData.site
                ? `<div class="quiz-with-site">
                       <div class="quiz-site-col">${this._buildSiteMock(taskData.site)}</div>
                       <div class="quiz-main-col">${quizBody}</div>
                   </div>`
                : quizBody}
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
                    <h3>${isCorrect ? 'Правильно!' : 'Попробуй ещё раз'}</h3>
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

                // Подсвечиваем зелёным только правильный ответ,
                // красным — только выбранный неправильный.
                const btnClicked = answer ? trueBtn : falseBtn;
                const otherBtn = answer ? falseBtn : trueBtn;
                if (isCorrect) {
                    btnClicked.classList.add('correct');
                    otherBtn.classList.add('dimmed');
                } else {
                    btnClicked.classList.add('dimmed');
                    otherBtn.classList.add('correct');
                }

                feedback.innerHTML = `
                    <div class="${isCorrect ? 'result-correct' : 'result-incorrect'}">
                        <h3>${isCorrect ? 'Правильно!' : 'Неправильно'}</h3>
                        <p>${s.explanation || ''}</p>
                    </div>`;
                feedback.style.display = 'block';

                this._showNextButton(feedback, current + 1 >= total ? 'Результат' : 'Дальше', () => {
                    current++;
                    renderStatement();
                });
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
            <button class="btn-primary" id="tf-done" style="margin-top:20px">Продолжить</button>
        `;

        document.getElementById('tf-done').onclick = () =>
            this._complete({ type: 'true-false', correct, total });
    }

    /**
     * Кнопка «Дальше» после ответа — вместо авто-перехода по таймеру,
     * чтобы ребёнок успел прочитать объяснение.
     */
    _showNextButton(container, label, onNext) {
        const btn = document.createElement('button');
        btn.className = 'btn-primary task-next-btn';
        btn.textContent = label;
        btn.style.marginTop = '14px';
        btn.onclick = () => {
            btn.disabled = true;
            onNext();
        };
        container.appendChild(btn);
        btn.focus({ preventScroll: true });
        if (btn.scrollIntoView) btn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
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
                <button class="btn-primary" id="danger-check" style="margin-top:16px">Проверить</button>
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
                            // Безопасный пункт, верно НЕ выбранный: не красим в зелёный,
                            // чтобы ребёнок не принял его за правильный ответ.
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
                const wrongPicked = [...selected].filter(i => !items[i].danger).length;
                const perfect = sitCorrect === items.length;
                let title;
                if (perfect) title = 'Все опасности найдены!';
                else if (foundDangerCount === allDangerCount) title = 'Опасности найдены, но лишнее тоже выбрано';
                else title = `Найдено ${foundDangerCount} из ${allDangerCount} опасностей`;
                const hint = wrongPicked > 0
                    ? '<p>Зелёным отмечены настоящие опасности, серым — твой неверный выбор.</p>'
                    : (!perfect ? '<p>Зелёным отмечены пропущенные опасности.</p>' : '');
                feedback.innerHTML = `
                    <div class="${perfect ? 'result-correct' : 'result-incorrect'}">
                        <h3>${title}</h3>${hint}
                    </div>`;
                feedback.style.display = 'block';

                this._showNextButton(feedback, current + 1 >= situations.length ? 'Результат' : 'Дальше', () => {
                    current++;
                    renderSituation();
                });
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
            <button class="btn-primary" id="danger-done" style="margin-top:20px">Продолжить</button>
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

                    this._showNextButton(feedback, current + 1 >= scenarios.length ? 'Результат' : 'Дальше', () => {
                        current++;
                        renderScenario();
                    });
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
            <button class="btn-primary" id="scenario-done" style="margin-top:20px">Продолжить</button>
        `;

        document.getElementById('scenario-done').onclick = () =>
            this._complete({ type: 'scenario-match', correct, total });
    }

    /* ================================================
       УСТАРЕВШИЙ МЕТОД (совместимость)
    ================================================ */

    evaluatePasswordStrength(password) {
        const score = this._strengthScore(password);
        if (score < 40) return { percentage: score, color: '#ff7467', text: 'Слабый' };
        if (score < 70) return { percentage: score, color: '#f7c15a', text: 'Средний' };
        return { percentage: score, color: '#4fd1a5', text: 'Отличный!' };
    }
}

// Стили для заданий вынесены в style.css
