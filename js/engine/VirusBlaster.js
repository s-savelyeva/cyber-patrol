class VirusBlaster {
    constructor() {
        this.canvas = document.getElementById('virus-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.overlay = document.getElementById('virus-overlay');
        this.startBtn = document.getElementById('virus-start-btn');
        this.backBtn = document.getElementById('virus-back-btn');
        this.scoreEl = document.getElementById('virus-score');
        this.highScoreEl = document.getElementById('virus-highscore');
        this.livesEl = document.getElementById('virus-lives');

        this.W = 480;
        this.H = 720;
        this.canvas.width = this.W;
        this.canvas.height = this.H;

        this.gameState = 'menu';
        this.score = 0;
        this.highScore = parseInt(localStorage.getItem('cp_virusHighScore') || '0');
        this.lives = 3;
        this.damageMultiplier = 1;
        this.invulnerable = false;
        this.invulnerableTimer = 0;
        this.gameTime = 0;
        this.spawnTimer = 0;
        this.spawnInterval = 90;
        this.autoFireTimer = 0;
        this.autoFireInterval = 12;
        this.running = false;

        this.images = {};
        this.assetList = [
            'hero', 'virus_green', 'virus_yellow', 'virus_red', 'virus_purple', 'virus_boss',
            'bonus_2fa', 'bonus_antivirus', 'bonus_update'
        ];
        this.assetPath = 'assets/photos/minigame/';

        this.VIRUS_TYPES = [
            { name: 'green', key: 'virus_green', hp: 10, speed: 1.5, size: 32, points: 10, color: '#44ff44' },
            { name: 'yellow', key: 'virus_yellow', hp: 20, speed: 1.8, size: 38, points: 25, color: '#ffcc00' },
            { name: 'red', key: 'virus_red', hp: 35, speed: 2.0, size: 44, points: 50, color: '#ff4444' },
            { name: 'purple', key: 'virus_purple', hp: 60, speed: 2.2, size: 50, points: 100, color: '#aa44ff' },
        ];

        this.BONUS_TYPES = [
            { name: '2fa', key: 'bonus_2fa', color: '#4488ff', size: 18 },
            { name: 'antivirus', key: 'bonus_antivirus', color: '#44cc44', size: 18 },
            { name: 'update', key: 'bonus_update', color: '#44bbff', size: 18 },
        ];

        this.player = { x: this.W / 2, y: this.H - 50, width: 60, height: 40, speed: 5 };

        this.bullets = [];
        this.viruses = [];
        this.bonuses = [];
        this.particles = [];
        this.floatingTexts = [];
        this.stars = [];

        this.keys = {};
        this.touchX = null;

        this.blasterAudio = null;
        this.bgMusicAudio = null;
        this.onHideCallback = null;

        this._boundLoop = this._loop.bind(this);

        this._initInput();
        this._initStars();
        this.highScoreEl.textContent = this.highScore;
    }

    loadAssets(resourceLoader) {
        this.assetList.forEach(name => {
            const url = resourceLoader ? resourceLoader.getUrl(this.assetPath + name + '.png') : null;
            if (url) {
                const img = new Image();
                img.src = url;
                this.images[name] = img;
            } else {
                const img = new Image();
                img.src = this.assetPath + name + '.png';
                this.images[name] = img;
            }
        });

        const blasterUrl = resourceLoader ? resourceLoader.getUrl('assets/audio/effects/blaster.mp3') : 'assets/audio/effects/blaster.mp3';
        this.blasterAudio = new Audio(blasterUrl);
        this.blasterAudio.volume = 0.3;

        const bgUrl = resourceLoader ? resourceLoader.getUrl('assets/audio/music/mini_game.mp3') : 'assets/audio/music/mini_game.mp3';
        this.bgMusicAudio = new Audio(bgUrl);
        this.bgMusicAudio.loop = true;
        this.bgMusicAudio.volume = 0.5;
    }

    _initInput() {
        this._keyDown = e => {
            this.keys[e.key.toLowerCase()] = true;
            if (e.key === ' ') e.preventDefault();
        };
        this._keyUp = e => {
            this.keys[e.key.toLowerCase()] = false;
        };
        this._touchStart = e => {
            e.preventDefault();
            this.touchX = e.touches[0].clientX;
        };
        this._touchMove = e => {
            e.preventDefault();
            this.touchX = e.touches[0].clientX;
        };
        this._touchEnd = () => { this.touchX = null; };
    }

    _initStars() {
        this.stars = [];
        for (let i = 0; i < 80; i++) {
            this.stars.push({
                x: Math.random() * this.W,
                y: Math.random() * this.H,
                size: Math.random() * 2 + 0.5,
                speed: Math.random() * 0.5 + 0.1,
                brightness: Math.random()
            });
        }
    }

    show() {
        if (!this.running) {
            this.running = true;
            requestAnimationFrame(this._boundLoop);
        }
        this._attachInput();
        this.gameState = 'menu';
        this._showOverlay();
    }

    hide() {
        this.running = false;
        this._detachInput();
        if (this.bgMusicAudio) this.bgMusicAudio.pause();
        this.overlay.classList.add('hidden');
        if (this.onHideCallback) this.onHideCallback();
    }

    _attachInput() {
        document.addEventListener('keydown', this._keyDown);
        document.addEventListener('keyup', this._keyUp);
        this.canvas.addEventListener('touchstart', this._touchStart, { passive: false });
        this.canvas.addEventListener('touchmove', this._touchMove, { passive: false });
        this.canvas.addEventListener('touchend', this._touchEnd);
    }

    _detachInput() {
        document.removeEventListener('keydown', this._keyDown);
        document.removeEventListener('keyup', this._keyUp);
        this.canvas.removeEventListener('touchstart', this._touchStart);
        this.canvas.removeEventListener('touchmove', this._touchMove);
        this.canvas.removeEventListener('touchend', this._touchEnd);
    }

    _startGame() {
        this.score = 0;
        this.lives = 3;
        this.damageMultiplier = 1;
        this.invulnerable = false;
        this.invulnerableTimer = 0;
        this.gameTime = 0;
        this.spawnTimer = 0;
        this.spawnInterval = 90;
        this.autoFireTimer = 0;
        this.player.x = this.W / 2;
        this.bullets = [];
        this.viruses = [];
        this.bonuses = [];
        this.particles = [];
        this.floatingTexts = [];
        this.gameState = 'playing';
        this.overlay.classList.add('hidden');
        this._updateUI();
        if (this.bgMusicAudio) this.bgMusicAudio.play().catch(() => {});
    }

    _showOverlay() {
        this.overlay.classList.remove('hidden');
        if (this.gameState === 'menu') {
            this.overlay.innerHTML = `
                <h2 class="virus-overlay-title">ВИРУСНЫЙ УРОН</h2>
                <p class="virus-overlay-sub">Защити систему от вирусов!</p>
                <button class="btn-primary" id="virus-start-btn">Играть</button>
                <button class="btn-primary virus-back-btn" id="virus-back-btn">Назад в меню</button>
            `;
        } else if (this.gameState === 'gameover') {
            this.overlay.innerHTML = `
                <h2 class="virus-overlay-title">ИГРА ОКОНЧЕНА</h2>
                <p class="virus-overlay-score">Счёт: ${this.score}</p>
                <p class="virus-overlay-high">Рекорд: ${this.highScore}</p>
                ${this.score >= this.highScore && this.score > 0 ? '<p class="virus-overlay-record">НОВЫЙ РЕКОРД!</p>' : ''}
                <button class="btn-primary" id="virus-start-btn">Играть снова</button>
                <button class="btn-primary virus-back-btn" id="virus-back-btn">Назад в меню</button>
            `;
        }
        const startBtn = document.getElementById('virus-start-btn');
        const backBtn = document.getElementById('virus-back-btn');
        if (startBtn) startBtn.onclick = () => this._startGame();
        if (backBtn) backBtn.onclick = () => this.hide();
        const exitBtn = document.getElementById('virus-exit-btn');
        if (exitBtn) exitBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); this.hide(); };
    }

    _updateUI() {
        this.scoreEl.textContent = this.score;
        this.highScoreEl.textContent = this.highScore;
        this.livesEl.innerHTML = '';
        for (let i = 0; i < this.lives; i++) {
            const el = document.createElement('div');
            el.className = 'virus-life';
            this.livesEl.appendChild(el);
        }
    }

    _shoot() {
        const spd = 7;
        const offX = 22;
        this.bullets.push({ x: this.player.x - offX, y: this.player.y - this.player.height / 2, vy: -spd, damage: 1 * this.damageMultiplier, width: 3, height: 10 });
        this.bullets.push({ x: this.player.x + offX, y: this.player.y - this.player.height / 2, vy: -spd, damage: 1 * this.damageMultiplier, width: 3, height: 10 });
        if (this.blasterAudio) {
            const snd = this.blasterAudio.cloneNode();
            snd.volume = 0.15;
            snd.play().catch(() => {});
        }
    }

    _spawnVirus() {
        let maxType = 0;
        if (this.gameTime > 300) maxType = 1;
        if (this.gameTime > 900) maxType = 2;
        if (this.gameTime > 1800) maxType = 3;

        let weights = [];
        for (let i = 0; i <= maxType; i++) weights.push(Math.max(1, (maxType + 1 - i) * 2));
        let total = weights.reduce((a, b) => a + b, 0);
        let r = Math.random() * total;
        let idx = 0;
        for (let i = 0; i <= maxType; i++) { r -= weights[i]; if (r <= 0) { idx = i; break; } }

        const type = this.VIRUS_TYPES[idx];
        const wave = Math.floor(this.gameTime / 600) + 1;
        const hpScale = 1 + (wave - 1) * 0.5;
        const hp = Math.round(type.hp * hpScale);
        const x = Math.random() * (this.W - type.size * 2) + type.size;
        this.viruses.push({
            x, y: -type.size,
            vy: type.speed + (this.gameTime / 6000),
            vx: (Math.random() - 0.5) * 1.5,
            type, hp, maxHp: hp, size: type.size,
            bounceCount: 0, rotation: 0, rotationSpeed: (Math.random() - 0.5) * 0.05,
        });
    }

    _spawnBonus() {
        if (Math.random() > 0.006) return;
        const r = Math.random();
        let type;
        if (r < 0.50) type = this.BONUS_TYPES[1]; // antivirus — 50%
        else if (r < 0.85) type = this.BONUS_TYPES[0]; // 2fa — 35%
        else type = this.BONUS_TYPES[2]; // update — 15%
        const x = Math.random() * (this.W - 60) + 30;
        this.bonuses.push({ x, y: -type.size, vy: 2, type, size: type.size, rotation: 0 });
    }

    _createExplosion(x, y, color, count) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 4 + 1;
            this.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1, decay: Math.random() * 0.03 + 0.02, size: Math.random() * 4 + 2, color });
        }
    }

    _addFloatingText(x, y, text, color) {
        this.floatingTexts.push({ x, y, text, color, life: 1, vy: -2 });
    }

    _takeDamage() {
        if (this.invulnerable) return;
        this.lives--;
        this._updateUI();
        this._createExplosion(this.player.x, this.player.y, '#ff4444', 20);
        if (this.lives <= 0) { this._gameOver(); return; }
        this.invulnerable = true;
        this.invulnerableTimer = 180;
    }

    _gameOver() {
        this.gameState = 'gameover';
        if (this.bgMusicAudio) this.bgMusicAudio.pause();
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('cp_virusHighScore', this.highScore.toString());
        }
        this._showOverlay();
    }

    _collectBonus(bonus) {
        switch (bonus.type.name) {
            case '2fa':
                if (this.lives < 10) { this.lives++; this._addFloatingText(bonus.x, bonus.y, '+1 ЖИЗНЬ', '#4488ff'); this._createExplosion(bonus.x, bonus.y, '#4488ff', 15); }
                else { this._addFloatingText(bonus.x, bonus.y, 'МАКС ЖИЗНЕЙ', '#4488ff'); }
                break;
            case 'antivirus':
                const wave = Math.floor(this.gameTime / 600) + 1;
                const maxDmg = 3 + wave;
                this.damageMultiplier = Math.min(this.damageMultiplier + 0.5, maxDmg);
                this._addFloatingText(bonus.x, bonus.y, `УРОН x${this.damageMultiplier.toFixed(1)}`, '#44cc44');
                this._createExplosion(bonus.x, bonus.y, '#44cc44', 15);
                break;
            case 'update':
                this._addFloatingText(bonus.x, bonus.y, 'ОЧИСТКА!', '#44bbff');
                for (const v of this.viruses) { this.score += v.type.points; this._createExplosion(v.x, v.y, v.type.color, 15); }
                this.viruses = [];
                this._createExplosion(this.W / 2, this.H / 2, '#44bbff', 40);
                break;
        }
        this._updateUI();
    }

    _update() {
        if (this.gameState !== 'playing') return;
        this.gameTime++;

        if (this.gameTime % 600 === 0) this.spawnInterval = Math.max(25, this.spawnInterval - 3);

        let moveDir = 0;
        if (this.keys['arrowleft'] || this.keys['a']) moveDir = -1;
        if (this.keys['arrowright'] || this.keys['d']) moveDir = 1;

        if (this.touchX !== null) {
            const rect = this.canvas.getBoundingClientRect();
            const cx = (this.touchX - rect.left) / rect.width * this.W;
            if (cx < this.player.x - 10) moveDir = -1;
            else if (cx > this.player.x + 10) moveDir = 1;
        }

        this.player.x += moveDir * this.player.speed;
        this.player.x = Math.max(this.player.width / 2, Math.min(this.W - this.player.width / 2, this.player.x));

        this.autoFireTimer++;
        if (this.autoFireTimer >= this.autoFireInterval) { this._shoot(); this.autoFireTimer = 0; }
        if (this.keys[' '] && this.autoFireTimer >= this.autoFireInterval / 2) { this._shoot(); this.autoFireTimer = 0; }

        if (this.invulnerable) { this.invulnerableTimer--; if (this.invulnerableTimer <= 0) this.invulnerable = false; }

        this.spawnTimer++;
        const wave = Math.floor(this.gameTime / 600) + 1;
        const maxOnScreen = Math.min(3 + Math.floor(wave / 2), 7);
        if (this.spawnTimer >= this.spawnInterval && this.viruses.length < maxOnScreen) { this._spawnVirus(); this.spawnTimer = 0; }
        this._spawnBonus();

        for (let i = this.bullets.length - 1; i >= 0; i--) {
            this.bullets[i].y += this.bullets[i].vy;
            if (this.bullets[i].y < -20) this.bullets.splice(i, 1);
        }

        for (let i = this.viruses.length - 1; i >= 0; i--) {
            const v = this.viruses[i];
            v.y += v.vy;
            v.x += v.vx;
            v.rotation += v.rotationSpeed;

            if (v.x - v.size < 0 || v.x + v.size > this.W) {
                v.vx *= -1;
                v.x = Math.max(v.size, Math.min(this.W - v.size, v.x));
            }

            if (v.y + v.size > this.H - 15) {
                v.vy = -(2 + v.type.speed);
                v.y = this.H - 15 - v.size;
                v.bounceCount++;
                if (v.bounceCount > 5) { this.viruses.splice(i, 1); continue; }
            }

            v.vy += 0.04;

            const dx = v.x - this.player.x;
            const dy = v.y - this.player.y;
            if (Math.sqrt(dx * dx + dy * dy) < v.size + 18) {
                this._takeDamage();
                this.viruses.splice(i, 1);
                continue;
            }

            if (v.y > this.H + 100) this.viruses.splice(i, 1);
        }

        for (let bi = this.bullets.length - 1; bi >= 0; bi--) {
            const b = this.bullets[bi];
            for (let vi = this.viruses.length - 1; vi >= 0; vi--) {
                const v = this.viruses[vi];
                const dx = b.x - v.x;
                const dy = b.y - v.y;
                if (Math.sqrt(dx * dx + dy * dy) < v.size) {
                    v.hp -= b.damage;
                    this.bullets.splice(bi, 1);
                    this._createExplosion(b.x, b.y, v.type.color, 5);
                    if (v.hp <= 0) {
                        this.score += v.type.points;
                        this._updateUI();
                        this._createExplosion(v.x, v.y, v.type.color, 20);
                        this._addFloatingText(v.x, v.y, `+${v.type.points}`, '#ffd700');
                        this.viruses.splice(vi, 1);
                    }
                    break;
                }
            }
        }

        for (let i = this.bonuses.length - 1; i >= 0; i--) {
            const b = this.bonuses[i];
            b.y += b.vy;
            b.rotation += 0.02;
            const dx = b.x - this.player.x;
            const dy = b.y - this.player.y;
            if (Math.sqrt(dx * dx + dy * dy) < b.size + 28) {
                this._collectBonus(b);
                this.bonuses.splice(i, 1);
                continue;
            }
            if (b.y > this.H + 50) this.bonuses.splice(i, 1);
        }

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx; p.y += p.vy; p.life -= p.decay;
            if (p.life <= 0) this.particles.splice(i, 1);
        }

        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.y += ft.vy; ft.life -= 0.02;
            if (ft.life <= 0) this.floatingTexts.splice(i, 1);
        }

        for (const s of this.stars) {
            s.y += s.speed;
            if (s.y > this.H) { s.y = 0; s.x = Math.random() * this.W; }
            s.brightness = 0.5 + Math.sin(this.gameTime * 0.02 + s.x) * 0.5;
        }
    }

    _draw() {
        const ctx = this.ctx;
        const W = this.W;
        const H = this.H;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, '#0a0a2e');
        grad.addColorStop(0.5, '#0d1b3e');
        grad.addColorStop(1, '#0a0a2e');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        for (const s of this.stars) {
            ctx.globalAlpha = s.brightness * 0.7;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        if (this.gameState !== 'playing') return;

        for (const b of this.bullets) {
            ctx.shadowColor = '#00f7ff'; ctx.shadowBlur = 8;
            ctx.fillStyle = '#00f7ff';
            ctx.fillRect(b.x - b.width / 2, b.y - b.height / 2, b.width, b.height);
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(b.x - b.width / 4, b.y - b.height / 2, b.width / 2, b.height);
        }
        ctx.shadowBlur = 0;

        for (const v of this.viruses) {
            ctx.save();
            ctx.translate(v.x, v.y);
            ctx.rotate(v.rotation);
            const img = this.images[v.type.key];
            if (img && img.complete && img.naturalWidth > 0) {
                ctx.drawImage(img, -v.size, -v.size, v.size * 2, v.size * 2);
            } else {
                ctx.fillStyle = v.type.color;
                ctx.beginPath();
                ctx.arc(0, 0, v.size, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();

            if (v.hp < v.maxHp) {
                const bw = v.size * 1.5, bh = 4;
                const bx = v.x - bw / 2, by = v.y - v.size - 10;
                ctx.fillStyle = 'rgba(255,0,0,0.5)';
                ctx.fillRect(bx, by, bw, bh);
                ctx.fillStyle = '#44ff44';
                ctx.fillRect(bx, by, bw * (v.hp / v.maxHp), bh);
            }
        }

        for (const b of this.bonuses) {
            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            const img = this.images[b.type.key];
            if (img && img.complete && img.naturalWidth > 0) {
                ctx.shadowColor = b.type.color; ctx.shadowBlur = 10;
                ctx.drawImage(img, -b.size, -b.size, b.size * 2, b.size * 2);
            } else {
                ctx.fillStyle = b.type.color;
                ctx.beginPath(); ctx.arc(0, 0, b.size, 0, Math.PI * 2); ctx.fill();
            }
            ctx.shadowBlur = 0;
            ctx.restore();
        }

        ctx.save();
        ctx.translate(this.player.x, this.player.y);
        if (this.invulnerable && Math.floor(this.invulnerableTimer / 5) % 2 === 0) ctx.globalAlpha = 0.4;
        if (this.invulnerable) {
            ctx.shadowColor = '#00f7ff'; ctx.shadowBlur = 20;
            ctx.strokeStyle = 'rgba(0, 247, 255, 0.5)'; ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(0, -5, this.player.width / 2 + 10, this.player.height / 2 + 15, 0, 0, Math.PI * 2);
            ctx.stroke(); ctx.shadowBlur = 0;
        }
        const heroImg = this.images.hero;
        if (heroImg && heroImg.complete && heroImg.naturalWidth > 0) {
            ctx.drawImage(heroImg, -this.player.width / 2 - 10, -this.player.height / 2 - 10, this.player.width + 20, this.player.height + 20);
        } else {
            ctx.fillStyle = '#4488ff';
            ctx.fillRect(-this.player.width / 2, -this.player.height / 2, this.player.width, this.player.height);
        }
        ctx.globalAlpha = 1;
        ctx.restore();

        if (this.autoFireTimer < 3) {
            ctx.fillStyle = 'rgba(0, 247, 255, 0.6)';
            ctx.beginPath(); ctx.arc(this.player.x - 22, this.player.y - this.player.height / 2 - 5, 4, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(this.player.x + 22, this.player.y - this.player.height / 2 - 5, 4, 0, Math.PI * 2); ctx.fill();
        }

        for (const p of this.particles) {
            ctx.globalAlpha = p.life;
            ctx.fillStyle = p.color;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;

        for (const ft of this.floatingTexts) {
            ctx.globalAlpha = ft.life;
            ctx.fillStyle = ft.color;
            ctx.font = 'bold 16px "Nunito", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(ft.text, ft.x, ft.y);
        }
        ctx.globalAlpha = 1;

        if (this.damageMultiplier > 1) {
            ctx.fillStyle = '#44cc44';
            ctx.font = 'bold 12px "Nunito", sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(`УРОН x${this.damageMultiplier.toFixed(1)}`, 10, H - 10);
        }

        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.font = '11px "Nunito", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`Волна ${Math.floor(this.gameTime / 600) + 1}`, W - 10, H - 10);
    }

    _loop() {
        if (!this.running) return;
        this._update();
        this._draw();
        requestAnimationFrame(this._boundLoop);
    }
}
