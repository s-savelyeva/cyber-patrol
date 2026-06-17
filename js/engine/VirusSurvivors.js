class VirusSurvivors {
    constructor() {
        this.canvas = null;
        this.ctx = null;
        this.state = 'menu';
        this.gTime = 0;
        this.kills = 0;
        this.level = 1;
        this.xp = 0;
        this.xpToNext = 8;
        this.camX = 0;
        this.camY = 0;
        this.MAP_W = 3000;
        this.MAP_H = 3000;
        this.playerAngle = -Math.PI / 2;
        this.targetAngle = -Math.PI / 2;
        this.CW = 960;
        this.CH = 540;
        this.running = false;
        this.lastTime = 0;
        this.spawnAccum = 0;
        this.weaponTimers = {};
        this.itemSpawnTimer = 0; // Таймер для спавна редких предметов (1% в секунду)

        this.P = { x: 1500, y: 1500, speed: 170, hp: 150, maxHp: 150, radius: 20, invTime: 0, weapons: [], passives: {} };

        this.images = {};
        this.assetPath = 'assets/photos/minigame/';
        this.assetList = ['hero','virus_green','virus_yellow','virus_red','virus_purple','virus_boss','bonus_2fa','bonus_antivirus','bonus_update'];

        // Аудио эффекты оружия
        this.audio = {
            blaster: null,
            fire: null,
            lightning: null,
            rocket: null,
            laser: null,
            bgMusicTracks: [], // Массив из 3 саундтреков
            currentTrackIndex: 0
        };
        this.fireSoundInterval = null; // Для огнемёта (loop)
        this.MUSIC_TRACKS = [
            { file: 'mini_game2.mp3', name: 'Cyber Ambush' },
            { file: 'mini_game2_2.mp3', name: 'Neon Onslaught' },
            { file: 'mini_game2_3.mp3', name: 'Digital Apocalypse' }
        ];

        this.WEAPON_DEFS = {
            blaster: { icon:'svg', svg:'blaster', color:'#00ccff', name:'\u0410\u043d\u0442\u0438\u0432\u0438\u0440\u0443\u0441\u043d\u044b\u0439 \u043b\u0443\u0447', desc:'\u041e\u0447\u0438\u0449\u0430\u0435\u0442 \u043f\u0440\u043e\u0433\u0440\u0430\u043c\u043c\u044b \u0441\u0432\u0435\u0442\u043e\u043c \u043e\u0442 \u0443\u0433\u0440\u043e\u0437', maxLvl:8, stats:function(l){return{dmg:10+l*5,cd:Math.max(0.15,0.8-l*0.08),spd:320,pierce:l>=5?2:1,count:l>=6?3:(l>=3?2:1),projSize:5+l,radius:l>=7?15:0};}},
            flame: { icon:'svg', svg:'flame', color:'#ff6622', name:'\u041e\u0447\u0438\u0441\u0442\u0438\u0442\u0435\u043b\u044c', desc:'\u0423\u0434\u0430\u043b\u044f\u0435\u0442 \u0432\u0440\u0435\u0434\u043e\u043d\u043e\u0441\u043d\u044b\u0435 \u0444\u0430\u0439\u043b\u044b \u0432\u043e\u043a\u0440\u0443\u0433', maxLvl:8, stats:function(l){return{dmg:4+l*2,cd:0.1,range:80+l*15,angle:0.6+l*0.08,tickRate:0.15};}},
            aura: { icon:'svg', svg:'aura', color:'#aa44ff', name:'\u0417\u0430\u0449\u0438\u0442\u043d\u044b\u0439 \u0449\u0438\u0442', desc:'\u0421\u0442\u0435\u0440\u0438\u043b\u0438\u0437\u0443\u0435\u0442 \u0443\u0433\u0440\u043e\u0437\u044b \u0440\u044f\u0434\u043e\u043c', maxLvl:8, stats:function(l){return{dmg:4+l*3,radius:70+l*18,tickRate:Math.max(0.15,0.45-l*0.03)};}},
            lightning: { icon:'svg', svg:'lightning', color:'#ffdd00', name:'\u0421\u0435\u0442\u0435\u0432\u043e\u0439 \u0440\u0430\u0437\u0432\u0435\u0442\u0432\u0438\u0442\u0435\u043b\u044c', desc:'\u0420\u0430\u0441\u0441\u044b\u043b\u0430\u0435\u0442 \u0437\u0430\u0449\u0438\u0442\u0443 \u043d\u0430 \u043d\u0435\u0441\u043a\u043e\u043b\u044c\u043a\u043e \u0446\u0435\u043b\u0435\u0439', maxLvl:8, stats:function(l){return{dmg:14+l*7,cd:Math.max(0.8,2.2-l*0.18),chains:2+l,range:150+l*20};}},
            ring: { icon:'svg', svg:'ring', color:'#ffaa00', name:'\u041e\u0431\u043e\u0440\u043e\u043d\u0438\u0442\u0435\u043b\u044c\u043d\u044b\u0439 \u043e\u0440\u0431\u0438\u0442', desc:'\u0412\u0440\u0430\u0449\u0430\u044e\u0449\u0438\u0435\u0441\u044f \u0438\u043d\u0441\u0442\u0440\u0443\u043c\u0435\u043d\u0442\u044b \u0437\u0430\u0449\u0438\u0442\u044b', maxLvl:8, stats:function(l){return{dmg:7+l*4,count:2+l,radius:75+l*12,rotSpeed:2.2+l*0.3};}},
            rockets: { icon:'svg', svg:'rockets', color:'#ff4455', name:'\u0410\u0432\u0442\u043e-\u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u044f', desc:'\u0423\u043c\u043d\u044b\u0435 \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u044f \u0438\u0449\u0443\u0442 \u0443\u044f\u0437\u0432\u0438\u043c\u043e\u0441\u0442\u0438', maxLvl:8, stats:function(l){return{dmg:20+l*10,cd:Math.max(0.6,2.0-l*0.15),count:1+Math.floor(l/2),spd:200,aoe:40+l*10};}},
            wave: { icon:'svg', svg:'wave', color:'#44ddff', name:'\u0421\u0431\u0440\u043e\u0441 \u0441\u0438\u0441\u0442\u0435\u043c\u044b', desc:'\u041e\u0442\u043f\u0443\u0441\u043a\u0430\u0435\u0442 \u0443\u0433\u0440\u043e\u0437\u044b \u0432\u043e \u0432\u0441\u0435 \u0441\u0442\u043e\u0440\u043e\u043d\u044b', maxLvl:8, stats:function(l){return{dmg:8+l*4,cd:Math.max(1.0,2.8-l*0.2),radius:130+l*30,knockback:60+l*25};}},
            laser: { icon:'svg', svg:'laser', color:'#ff2288', name:'\u0421\u043a\u0430\u043d\u0435\u0440 \u0431\u0435\u0437\u043e\u043f\u0430\u0441\u043d\u043e\u0441\u0442\u0438', desc:'\u0422\u0449\u0430\u0442\u0435\u043b\u044c\u043d\u043e \u043f\u0440\u043e\u0432\u0435\u0440\u044f\u0435\u0442 \u0432\u0441\u0435 \u0443\u0433\u0440\u043e\u0437\u044b', maxLvl:8, stats:function(l){return{dmg:18+l*8,cd:Math.max(0.8,2.5-l*0.2),width:6+l*2,range:300+l*40,duration:0.3+l*0.05};}},
        };

        this.PASSIVE_DEFS = {
            maxHp:{icon:'svg',svg:'heart',color:'#ff4466',name:'\u0417\u0430\u043f\u0430\u0441 \u044d\u043d\u0435\u0440\u0433\u0438\u0438',desc:'\u0411\u043e\u043b\u044c\u0448\u0435 \u0437\u0430\u0449\u0438\u0442\u044b +25',maxLvl:5,apply:function(l){this.P.maxHp=150+l*25;this.P.hp=Math.min(this.P.hp,this.P.maxHp);}.bind(this)},
            speed:{icon:'svg',svg:'speed',color:'#44ccff',name:'\u0411\u044b\u0441\u0442\u0440\u044b\u0439 \u043f\u0440\u043e\u0446\u0435\u0441\u0441\u043e\u0440',desc:'\u0421\u043a\u043e\u0440\u043e\u0441\u0442\u044c +12%',maxLvl:5,apply:function(l){this.P.speed=170*(1+l*0.12);}.bind(this)},
            regen:{icon:'svg',svg:'regen',color:'#44ff88',name:'\u0421\u0430\u043c\u043e\u0432\u043e\u0441\u0441\u0442\u0430\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u0435',desc:'\u0412\u043e\u0441\u0441\u0442\u0430\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u0435 1.5/\u0441\u0435\u043a',maxLvl:5,apply:function(){}},
            armor:{icon:'svg',svg:'shield',color:'#4488ff',name:'\u0423\u0441\u0438\u043b\u0435\u043d\u043d\u0430\u044f \u0437\u0430\u0449\u0438\u0442\u0430',desc:'\u0417\u0430\u0449\u0438\u0442\u0430 \u043e\u0442 \u0443\u0433\u0440\u043e\u0437 -10%',maxLvl:5,apply:function(){}},
            xpBonus:{icon:'svg',svg:'xpup',color:'#cc66ff',name:'\u0423\u0441\u043a\u043e\u0440\u0435\u043d\u043d\u043e\u0435 \u043e\u0431\u0443\u0447\u0435\u043d\u0438\u0435',desc:'\u041e\u043f\u044b\u0442 +20%',maxLvl:5,apply:function(){}},
            dmgBoost:{icon:'svg',svg:'burst',color:'#ff8844',name:'\u042d\u0444\u0444\u0435\u043a\u0442\u0438\u0432\u043d\u043e\u0441\u0442\u044c',desc:'\u042d\u0444\u0444\u0435\u043a\u0442\u0438\u0432\u043d\u043e\u0441\u0442\u044c \u0437\u0430\u0449\u0438\u0442\u044b +12%',maxLvl:5,apply:function(){}},
            cooldown:{icon:'svg',svg:'clock',color:'#66aaff',name:'\u041e\u043f\u0442\u0438\u043c\u0438\u0437\u0430\u0446\u0438\u044f',desc:'\u0411\u044b\u0441\u0442\u0440\u043e\u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435 -8%',maxLvl:5,apply:function(){}},
            magnet:{icon:'svg',svg:'magnet',color:'#ffcc44',name:'\u041c\u0430\u0433\u043d\u0438\u0442 \u0437\u043d\u0430\u043d\u0438\u0439',desc:'\u0420\u0430\u0434\u0438\u0443\u0441 \u0441\u0431\u043e\u0440\u0430 \u043e\u043f\u044b\u0442\u0430 +25',maxLvl:5,apply:function(){}},
            luck:{icon:'svg',svg:'clover',color:'#88ff66',name:'\u0423\u0434\u0430\u0447\u0430',desc:'\u0428\u0430\u043d\u0441 \u0443\u0441\u043f\u0435\u0448\u043d\u043e\u0439 \u0437\u0430\u0449\u0438\u0442\u044b +8%',maxLvl:5,apply:function(){}},
            thorns:{icon:'svg',svg:'thorns',color:'#ffaa44',name:'\u0417\u0435\u0440\u043a\u0430\u043b\u043e \u0437\u0430\u0449\u0438\u0442\u044b',desc:'\u041e\u0442\u0440\u0430\u0436\u0430\u0435\u0442 \u0443\u0433\u0440\u043e\u0437\u044b',maxLvl:3,apply:function(){}},
            evolution:{icon:'svg',svg:'evolution',color:'#ff00ff',name:'\u041e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u0435 \u0441\u0438\u0441\u0442\u0435\u043c\u044b',desc:'+1 \u043a \u043c\u0430\u043a\u0441. \u0443\u0440\u043e\u0432\u043d\u044e \u0432\u0441\u0435\u0445 \u043f\u0440\u043e\u0433\u0440\u0430\u043c\u043c',maxLvl:999,apply:function(l){}},
        };

        this.SVG_ICONS = {
            blaster: `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="6" fill="none" stroke="currentColor" stroke-width="2.5"/><line x1="20" y1="4" x2="20" y2="10" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><line x1="20" y1="30" x2="20" y2="36" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><line x1="4" y1="20" x2="10" y2="20" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><line x1="30" y1="20" x2="36" y2="20" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><line x1="9" y1="9" x2="13" y2="13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="27" y1="9" x2="31" y2="5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="9" y1="31" x2="13" y2="27" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="27" y1="27" x2="31" y2="31" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
            flame: `<svg viewBox="0 0 40 40"><path d="M20 4 C24 12, 32 18, 28 28 C26 34, 22 36, 20 36 C18 36, 14 34, 12 28 C8 18, 16 12, 20 4Z" fill="currentColor" opacity="0.3"/><path d="M20 12 C22 16, 26 20, 24 26 C23 30, 21 32, 20 32 C19 32, 17 30, 16 26 C14 20, 18 16, 20 12Z" fill="currentColor" opacity="0.7"/><path d="M20 20 C21 22, 23 24, 22 27 C21.5 29, 20.5 30, 20 30 C19.5 30, 18.5 29, 18 27 C17 24, 19 22, 20 20Z" fill="currentColor"/></svg>`,
            aura: `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="4 3"/><circle cx="20" cy="20" r="10" fill="none" stroke="currentColor" stroke-width="2" opacity="0.6"/><circle cx="20" cy="20" r="4" fill="currentColor" opacity="0.8"/></svg>`,
            lightning: `<svg viewBox="0 0 40 40"><polygon points="22,2 10,22 18,22 16,38 32,16 22,16" fill="currentColor"/></svg>`,
            ring: `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" fill="none" stroke="currentColor" stroke-width="2" opacity="0.4"/><circle cx="20" cy="5" r="4" fill="currentColor"/><circle cx="33" cy="28" r="4" fill="currentColor"/><circle cx="7" cy="28" r="4" fill="currentColor"/></svg>`,
            rockets: `<svg viewBox="0 0 40 40"><polygon points="20,4 24,14 34,14 26,22 30,34 20,26 10,34 14,22 6,14 16,14" fill="currentColor"/></svg>`,
            wave: `<svg viewBox="0 0 40 40"><path d="M4 20 Q10 10, 16 20 Q22 30, 28 20 Q34 10, 38 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M4 28 Q10 18, 16 28 Q22 38, 28 28 Q34 18, 38 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.5"/></svg>`,
            laser: `<svg viewBox="0 0 40 40"><line x1="2" y1="20" x2="38" y2="20" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><line x1="6" y1="14" x2="12" y2="20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="6" y1="26" x2="12" y2="20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="38" cy="20" r="2" fill="currentColor"/></svg>`,
            heart: `<svg viewBox="0 0 40 40"><path d="M20 34 C10 26, 2 18, 8 10 C12 4, 18 6, 20 10 C22 6, 28 4, 32 10 C38 18, 30 26, 20 34Z" fill="currentColor"/></svg>`,
            speed: `<svg viewBox="0 0 40 40"><polygon points="24,4 12,20 20,20 16,36 28,20 20,20" fill="currentColor"/></svg>`,
            regen: `<svg viewBox="0 0 40 40"><path d="M20 6 L24 14 L32 14 L26 20 L28 28 L20 24 L12 28 L14 20 L8 14 L16 14Z" fill="currentColor" opacity="0.8"/><line x1="20" y1="30" x2="20" y2="36" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><line x1="16" y1="34" x2="20" y2="36" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="24" y1="34" x2="20" y2="36" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
            shield: `<svg viewBox="0 0 40 40"><path d="M20 4 L34 12 L34 24 C34 32, 20 38, 20 38 C20 38, 6 32, 6 24 L6 12Z" fill="currentColor" opacity="0.3"/><path d="M20 4 L34 12 L34 24 C34 32, 20 38, 20 38 C20 38, 6 32, 6 24 L6 12Z" fill="none" stroke="currentColor" stroke-width="2.5"/><line x1="20" y1="14" x2="20" y2="28" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="14" y1="20" x2="26" y2="20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
            xpup: `<svg viewBox="0 0 40 40"><polygon points="20,2 24,14 36,14 26,22 30,34 20,26 10,34 14,22 4,14 16,14" fill="currentColor" opacity="0.6"/><polygon points="20,10 22,18 30,18 24,22 26,30 20,26 14,30 16,22 10,18 18,18" fill="currentColor"/></svg>`,
            burst: `<svg viewBox="0 0 40 40"><polygon points="20,2 23,14 36,8 28,18 38,20 28,22 36,32 23,26 20,38 17,26 4,32 12,22 2,20 12,18 4,8 17,14" fill="currentColor"/></svg>`,
            clock: `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" stroke-width="2.5"/><line x1="20" y1="20" x2="20" y2="8" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><line x1="20" y1="20" x2="28" y2="24" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
            magnet: `<svg viewBox="0 0 40 40"><path d="M8 10 L8 24 C8 32, 20 36, 20 36 C20 36, 32 32, 32 24 L32 10" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><rect x="4" y="4" width="8" height="8" rx="2" fill="currentColor" opacity="0.8"/><rect x="28" y="4" width="8" height="8" rx="2" fill="currentColor" opacity="0.4"/></svg>`,
            clover: `<svg viewBox="0 0 40 40"><circle cx="20" cy="12" r="7" fill="currentColor" opacity="0.7"/><circle cx="12" cy="22" r="7" fill="currentColor" opacity="0.7"/><circle cx="28" cy="22" r="7" fill="currentColor" opacity="0.7"/><line x1="20" y1="28" x2="20" y2="38" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>`,
            thorns: `<svg viewBox="0 0 40 40"><path d="M20 4 L20 36" stroke="currentColor" stroke-width="2.5"/><path d="M20 12 L12 6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><path d="M20 18 L28 12" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><path d="M20 24 L12 18" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><path d="M20 30 L28 24" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>`,
            evolution: `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="20" cy="20" r="8" fill="currentColor" opacity="0.6"/><path d="M20 4 L24 12 L32 12 L26 18 L28 26 L20 22 L12 26 L14 18 L8 12 L16 12 Z" fill="currentColor"/><path d="M20 2 L20 6" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M20 34 L20 38" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M2 20 L6 20" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M34 20 L38 20" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`,
            // Специальные предметы на карте
            mapMagnet: `<svg viewBox="0 0 50 50"><defs><linearGradient id="magGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" style="stop-color:#ffdd44"/><stop offset="100%" style="stop-color:#ff8822"/></linearGradient></defs><circle cx="25" cy="25" r="22" fill="url(#magGrad)" stroke="#ffaa00" stroke-width="3"/><path d="M25 5 L15 25 L22 25 L22 42 L28 42 L28 25 L35 25 Z" fill="#fff" stroke="#cc6600" stroke-width="2"/><circle cx="25" cy="25" r="18" fill="none" stroke="#ffee88" stroke-width="2" stroke-dasharray="6 3" opacity="0.8"><animateTransform attributeName="transform" type="rotate" from="0 25 25" to="360 25 25" dur="3s" repeatCount="indefinite"/></circle></svg>`,
            healthPack: `<svg viewBox="0 0 50 50"><defs><linearGradient id="hpGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" style="stop-color:#44ff88"/><stop offset="100%" style="stop-color:#00cc44"/></linearGradient></defs><rect x="8" y="8" width="34" height="34" rx="6" fill="url(#hpGrad)" stroke="#22aa44" stroke-width="3"/><rect x="18" y="4" width="14" height="42" rx="3" fill="#fff" stroke="#22aa44" stroke-width="2"/><rect x="4" y="18" width="42" height="14" rx="3" fill="#fff" stroke="#22aa44" stroke-width="2"/><circle cx="25" cy="25" r="8" fill="#22aa44"/></svg>`,
        };

        this.ENEMY_TYPES = [
            {key:'virus_green',hp:10,speed:42,size:18,xp:2,dmg:5,color:'#44ff44'},
            {key:'virus_yellow',hp:25,speed:46,size:22,xp:4,dmg:8,color:'#ffcc00'},
            {key:'virus_red',hp:50,speed:52,size:26,xp:7,dmg:12,color:'#ff4444'},
            {key:'virus_purple',hp:100,speed:42,size:30,xp:12,dmg:18,color:'#aa44ff'},
            {key:'virus_boss',hp:350,speed:32,size:48,xp:40,dmg:30,color:'#6600cc'},
        ];

        this.enemies=[];
        this.projectiles=[];
        this.xpGems=[];
        this.particles=[];
        this.floatTexts=[];
        this.dmgNumbers=[];
        this.laserBeams=[];
        this.rocketProjs=[];
        this.specialItems=[]; // Редкие предметы: магнит и хилка

        this.keys = {};
        this.touchStartPos = null;
        this.touchMovePos = null;
        this._boundLoop = this._loop.bind(this);
        this._resizeHandler = this._onResize.bind(this);
    }

    loadAssets(resourceLoader) {
        this.assetList.forEach(name => {
            const url = resourceLoader ? resourceLoader.getUrl(this.assetPath + name + '.png') : null;
            const img = new Image();
            img.src = url || this.assetPath + name + '.png';
            this.images[name] = img;
        });

        // Загрузка иконок для специальных предметов (магнит и хилка)
        const uiPath = 'assets/photos/Ui/';
        ['magnet', 'heal'].forEach(name => {
            const url = resourceLoader ? resourceLoader.getUrl(uiPath + name + '.png') : null;
            const img = new Image();
            img.src = url || uiPath + name + '.png';
            this.images[name] = img;
        });

        // Загрузка аудио эффектов
        const audioPath = 'assets/audio/effects/';
        const bgPath = 'assets/audio/music/';

        this.audio.blaster = new Audio(resourceLoader ? resourceLoader.getUrl(audioPath + 'plasmablaster.mp3') : audioPath + 'plasmablaster.mp3');
        this.audio.blaster.volume = 0.4;

        this.audio.fire = new Audio(resourceLoader ? resourceLoader.getUrl(audioPath + 'fire.mp3') : audioPath + 'fire.mp3');
        this.audio.fire.volume = 0.125; // Огнемёт очень громкий - убавляем в 8 раз
        this.audio.fire.loop = true;

        this.audio.lightning = new Audio(resourceLoader ? resourceLoader.getUrl(audioPath + 'lighting.mp3') : audioPath + 'lighting.mp3');
        this.audio.lightning.volume = 0.5;

        this.audio.rocket = new Audio(resourceLoader ? resourceLoader.getUrl(audioPath + 'rocket.mp3') : audioPath + 'rocket.mp3');
        this.audio.rocket.volume = 0.5;

        this.audio.laser = new Audio(resourceLoader ? resourceLoader.getUrl(audioPath + 'laser.mp3') : audioPath + 'laser.mp3');
        this.audio.laser.volume = 0.5;

        // Загрузка 3 саундтреков мини-игры (без loop - автопереключение по окончании)
        this.MUSIC_TRACKS.forEach((track, index) => {
            const trackAudio = new Audio(resourceLoader ? resourceLoader.getUrl(bgPath + track.file) : bgPath + track.file);
            trackAudio.loop = false; // Отключаем loop для автопереключения
            trackAudio.volume = 0.6;
            trackAudio.preload = 'auto'; // Предзагрузка аудио
            
            // Обработчик окончания трека - автопереключение на следующий
            trackAudio.addEventListener('ended', () => {
                if (window.DEBUG_MODE) console.log(`[Music] Track ${index} ended, switching to next`);
                this._switchToNextTrack();
            });
            
            // Обработчик ошибок загрузки
            trackAudio.addEventListener('error', (e) => {
                if (window.DEBUG_MODE) console.warn(`[Music] Failed to load track ${index}:`, track.file, e);
            });
            
            // Обработчик успешной загрузки
            trackAudio.addEventListener('canplaythrough', () => {
                if (window.DEBUG_MODE) console.log(`[Music] Track ${index} loaded:`, track.file);
            });
            
            this.audio.bgMusicTracks[index] = trackAudio;
        });
        this.audio.currentTrackIndex = 0;
        if (window.DEBUG_MODE) console.log('[Music] Initialized', this.MUSIC_TRACKS.length, 'tracks');
    }

    // Переключение на следующий саундтрек
    _switchToNextTrack() {
        if (!this.audio.bgMusicTracks.length) return;
        
        // Останавливаем текущий трек
        const currentTrack = this.audio.bgMusicTracks[this.audio.currentTrackIndex];
        if (currentTrack) {
            currentTrack.pause();
            currentTrack.currentTime = 0;
        }
        
        // Переходим к следующему треку (циклически: 0->1->2->0)
        const oldIndex = this.audio.currentTrackIndex;
        this.audio.currentTrackIndex = (this.audio.currentTrackIndex + 1) % this.audio.bgMusicTracks.length;
        const nextTrack = this.audio.bgMusicTracks[this.audio.currentTrackIndex];
        
        if (window.DEBUG_MODE) console.log(`[Music] Switching from track ${oldIndex} to ${this.audio.currentTrackIndex}`);
        
        // Воспроизводим новый трек
        if (nextTrack && this.state === 'playing') {
            nextTrack.currentTime = 0;
            const playPromise = nextTrack.play();
            if (playPromise) {
                playPromise.catch((err) => {
                    if (window.DEBUG_MODE) console.warn(`[Music] Failed to play track ${this.audio.currentTrackIndex}:`, err);
                });
            }
        }
    }

    // Получить текущий трек
    _getCurrentTrack() {
        return this.audio.bgMusicTracks[this.audio.currentTrackIndex] || null;
    }

    // Обновление громкости аудио из глобальных настроек
    updateVolumesFromSettings() {
        const settings = window.gameApp && window.gameApp.audioManager ? window.gameApp.audioManager.getSettings() : null;
        if (!settings) return;
        
        const musicVol = settings.musicVolume;
        const sfxVol = settings.sfxVolume;
        
        // Обновляем громкость музыки (базовая 0.6 * настройку)
        this.audio.bgMusicTracks.forEach((track) => {
            if (track) track.volume = 0.6 * musicVol;
        });
        
        // Обновляем громкость эффектов
        if (this.audio.blaster) this.audio.blaster.volume = 0.4 * sfxVol;
        if (this.audio.lightning) this.audio.lightning.volume = 0.5 * sfxVol;
        if (this.audio.rocket) this.audio.rocket.volume = 0.5 * sfxVol;
        if (this.audio.laser) this.audio.laser.volume = 0.5 * sfxVol;
        // Огнемёт тише (0.125 базовая)
        if (this.audio.fire) this.audio.fire.volume = 0.125 * sfxVol;
    }

    // Методы воспроизведения звуков
    _playSound(soundName) {
        const sound = this.audio[soundName];
        if(!sound) return;
        
        // Для огнемёта управляем loop отдельно
        if(soundName === 'fire') return;
        
        // Для остальных - клонируем для перекрытия звуков
        const clone = sound.cloneNode();
        clone.volume = sound.volume;
        clone.play().catch(() => {});
    }

    _startFireLoop() {
        if(this.audio.fire && this.state === 'playing') {
            this.audio.fire.currentTime = 0;
            this.audio.fire.play().catch(() => {});
        }
    }

    _stopFireLoop() {
        if(this.audio.fire) {
            this.audio.fire.pause();
            this.audio.fire.currentTime = 0;
        }
    }

    start() {
        this.canvas = document.getElementById('vs-canvas');
        this.ctx = this.canvas.getContext('2d');
        this._onResize();
        this.running = true;
        this.state = 'menu';
        this.lastTime = performance.now();
        this._showMenuOverlay();

        document.addEventListener('keydown', this._keyDown = e => { this.keys[e.key.toLowerCase()] = true; });
        document.addEventListener('keyup', this._keyUp = e => { this.keys[e.key.toLowerCase()] = false; });
        window.addEventListener('resize', this._resizeHandler);

        document.getElementById('vs-play-btn').onclick = () => this._startGame();
        document.getElementById('vs-back-btn').onclick = () => this.hide();

        // Настройки и выход (кнопки в правом верхнем углу)
        const settingsBtn = document.getElementById('vs-settings-btn');
        const exitBtn = document.getElementById('vs-exit-btn');
        
        if (settingsBtn) {
            settingsBtn.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                // Пауза игры при открытии настроек
                const wasPlaying = this.state === 'playing';
                if (wasPlaying) {
                    this.state = 'paused';
                    this.running = false;
                }
                
                // Открываем глобальное окно настроек
                const modal = document.getElementById('settings-modal');
                if (modal) {
                    // ФУНКЦИЯ ЗАКРЫТИЯ с полным сбросом стилей
                    const closeSettings = (event) => {
                        if (event) {
                            event.preventDefault();
                            event.stopPropagation();
                        }
                        modal.classList.add('hidden');
                        modal.style.display = '';
                        modal.style.opacity = '';
                        modal.style.pointerEvents = '';
                        modal.style.zIndex = '';
                        modal.onclick = null;
                        
                        if (wasPlaying) {
                            this.state = 'playing';
                            this.running = true;
                            this.lastTime = performance.now();
                            requestAnimationFrame(this._boundLoop);
                        }
                    };
                    
                    // Принудительно показываем модальное окно
                    modal.classList.remove('hidden');
                    modal.style.display = 'flex';
                    modal.style.opacity = '1';
                    modal.style.pointerEvents = 'auto';
                    modal.style.zIndex = '99999';
                    
                    // Загружаем текущие настройки
                    if (window.gameApp && window.gameApp.loadAudioSettings) {
                        window.gameApp.loadAudioSettings();
                    }
                    
                    // Настраиваем обработчики ползунков
                    const musicSlider = document.getElementById('music-volume');
                    const sfxSlider = document.getElementById('sfx-volume');
                    
                    if (musicSlider) {
                        const handleMusicChange = (e) => {
                            const value = parseInt(e.target.value, 10);
                            document.getElementById('music-volume-value').textContent = value + '%';
                            if (window.gameApp && window.gameApp.audioManager) {
                                window.gameApp.audioManager.setMusicVolume(value / 100);
                                window.gameApp.audioManager.setMusicEnabled(value > 0);
                            }
                            // Обновляем громкость музыки мини-игры
                            const musicVol = value / 100;
                            const newVolume = 0.6 * musicVol;
                            const currentTrack = this._getCurrentTrack();
                            if (currentTrack) currentTrack.volume = newVolume;
                            this.audio.bgMusicTracks.forEach((track) => {
                                if (track) track.volume = newVolume;
                            });
                        };
                        musicSlider.oninput = handleMusicChange;
                        musicSlider.onchange = handleMusicChange;
                    }
                    
                    if (sfxSlider) {
                        const handleSfxChange = (e) => {
                            const value = parseInt(e.target.value, 10);
                            document.getElementById('sfx-volume-value').textContent = value + '%';
                            if (window.gameApp && window.gameApp.audioManager) {
                                window.gameApp.audioManager.setSfxVolume(value / 100);
                                window.gameApp.audioManager.setSfxEnabled(value > 0);
                            }
                            // Обновляем громкость эффектов мини-игры
                            const sfxVol = value / 100;
                            if (this.audio.blaster) this.audio.blaster.volume = 0.4 * sfxVol;
                            if (this.audio.lightning) this.audio.lightning.volume = 0.5 * sfxVol;
                            if (this.audio.rocket) this.audio.rocket.volume = 0.5 * sfxVol;
                            if (this.audio.laser) this.audio.laser.volume = 0.5 * sfxVol;
                            if (this.audio.fire) this.audio.fire.volume = 0.125 * sfxVol;
                        };
                        sfxSlider.oninput = handleSfxChange;
                        sfxSlider.onchange = handleSfxChange;
                    }
                    
                    // Настраиваем обработчик закрытия
                    const closeBtn = document.getElementById('settings-close');
                    if (closeBtn) {
                        closeBtn.onclick = closeSettings;
                    }
                    
                    // Закрытие по клику вне модалки
                    modal.onclick = (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (e.target === modal) {
                            closeSettings(e);
                        }
                    };
                }
            };
        }
        
        if (exitBtn) {
            exitBtn.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.hide();
            };
        }

        requestAnimationFrame(this._boundLoop);
    }

    _onResize() {
        if (!this.canvas) return;
        const screen = document.getElementById('survivors-screen');
        if (!screen) return;
        const sw = screen.clientWidth || window.innerWidth;
        const sh = screen.clientHeight || window.innerHeight;
        const maxW = sw * 0.92;
        const maxH = sh * 0.88;
        const aspect = 16 / 9;
        let w, h;
        if (maxW / maxH > aspect) {
            h = maxH;
            w = h * aspect;
        } else {
            w = maxW;
            h = w / aspect;
        }
        this.CW = Math.floor(w);
        this.CH = Math.floor(h);
        this.canvas.width = this.CW;
        this.canvas.height = this.CH;
        this.canvas.style.width = this.CW + 'px';
        this.canvas.style.height = this.CH + 'px';
    }

    hide() {
        this.running = false;
        document.removeEventListener('keydown', this._keyDown);
        document.removeEventListener('keyup', this._keyUp);
        window.removeEventListener('resize', this._resizeHandler);
        // Остановка всей музыки при выходе
        this.audio.bgMusicTracks.forEach(track => {
            if(track) {
                track.pause();
                track.currentTime = 0;
            }
        });
        this._stopFireLoop();
        if (this.onHideCallback) this.onHideCallback();
    }

    _showMenuOverlay() {
        const overlay = document.getElementById('vs-overlay');
        if (!overlay) return;
        overlay.classList.remove('hidden');
        overlay.innerHTML = `
            <h2 class="vs-overlay-title">VIRUS SURVIVORS</h2>
            <p class="vs-overlay-sub">\u0412\u044b\u0436\u0438\u0432\u0438 \u0441\u0440\u0435\u0434\u0438 \u0431\u0435\u0441\u043a\u043e\u043d\u0435\u0447\u043d\u044b\u0445 \u0432\u0438\u0440\u0443\u0441\u043e\u0432</p>
            <button class="btn-primary" id="vs-play-btn">\u0418\u0433\u0440\u0430\u0442\u044c</button>
            <button class="btn-primary vs-back-btn" id="vs-back-btn">\u041d\u0430\u0437\u0430\u0434 \u0432 \u043c\u0435\u043d\u044e</button>
        `;
        document.getElementById('vs-play-btn').onclick = () => this._startGame();
        document.getElementById('vs-back-btn').onclick = () => this.hide();
    }

    _startGame() {
        this.P = {x:this.MAP_W/2,y:this.MAP_H/2,speed:170,hp:150,maxHp:150,radius:20,invTime:0,weapons:[{id:'blaster',lvl:1}],passives:{}};
        this.enemies=[];this.projectiles=[];this.xpGems=[];this.particles=[];
        this.floatTexts=[];this.dmgNumbers=[];this.laserBeams=[];this.rocketProjs=[];
        this.specialItems=[]; // Магниты и хилки на карте
        this.kills=0;this.level=1;this.xp=0;this.xpToNext=8;this.gTime=0;this.spawnAccum=0;this.itemSpawnTimer=0;
        this.weaponTimers={blaster:0};this.playerAngle=-Math.PI/2;this.targetAngle=-Math.PI/2;
        this.state='playing';
        this.audio.currentTrackIndex = 0; // Всегда начинаем с первого трека
        document.getElementById('vs-overlay').classList.add('hidden');
        this._updateHUD();
        this._updateWeaponsBar();
        this._updatePassivesBar();

        // Устанавливаем громкость из настроек перед запуском музыки
        this.updateVolumesFromSettings();

        // Запуск музыки и сброс звуков
        const currentTrack = this._getCurrentTrack();
        if(currentTrack) {
            currentTrack.currentTime = 0;
            currentTrack.play().catch(() => {});
        }
        this._stopFireLoop();
    }

    _updateHUD() {
        const t = document.getElementById('vs-time');
        const k = document.getElementById('vs-kills');
        const l = document.getElementById('vs-level');
        const xpBar = document.getElementById('vs-xp-bar');
        const hpBar = document.getElementById('vs-hp-bar');
        const xpLabel = document.getElementById('vs-xp-label');
        const hpLabel = document.getElementById('vs-hp-label');
        if(t) t.textContent = this._formatTime(this.gTime);
        if(k) k.textContent = this.kills;
        if(l) l.textContent = this.level;
        if(xpBar) xpBar.style.width = (this.xp/this.xpToNext*100)+'%';
        if(hpBar) hpBar.style.width = (this.P.hp/this.P.maxHp*100)+'%';
        if(xpLabel) xpLabel.textContent = 'XP: '+this.xp+'/'+this.xpToNext;
        if(hpLabel) hpLabel.textContent = 'HP: '+Math.ceil(this.P.hp)+'/'+this.P.maxHp;
    }

    _updateAbilitiesPanel() {
        // MOBA-стиль: способности снизу с кулдаунами
        const abilitiesContainer = document.getElementById('vs-abilities');
        const passivesContainer = document.getElementById('vs-passives-moba');
        if(!abilitiesContainer || !passivesContainer) return;
        
        // Очищаем только если количество изменилось (для оптимизации)
        const weaponCount = this.P.weapons.length;
        const passiveCount = Object.keys(this.P.passives).filter(id => this.P.passives[id] > 0).length;
        
        // Обновляем способности
        abilitiesContainer.innerHTML = '';
        this.P.weapons.forEach((w, index) => {
            const def = this.WEAPON_DEFS[w.id];
            const slot = document.createElement('div');
            slot.className = 'vs-ability-slot';
            slot.dataset.weaponId = w.id;
            slot.dataset.index = index;
            
            const svgIcon = this.SVG_ICONS[def.svg] || '';
            const isTickBased = w.id === 'flame' || w.id === 'aura';
            
            // HTML для слота (без кулдауна для tick-based оружия)
            slot.innerHTML = `
                <div class="vs-icon" style="color:${def.color}">${svgIcon}</div>
                <div class="vs-ability-level">${w.lvl}</div>
            `;
            
            abilitiesContainer.appendChild(slot);
        });
        
        // Пустые слоты (всего 5 слотов для оружия)
        for(let i = weaponCount; i < 5; i++) {
            const emptySlot = document.createElement('div');
            emptySlot.className = 'vs-ability-slot empty';
            abilitiesContainer.appendChild(emptySlot);
        }
        
        // Обновляем пассивки
        passivesContainer.innerHTML = '';
        for(const id in this.P.passives) {
            const lvl = this.P.passives[id];
            if(lvl <= 0) continue;
            const def = this.PASSIVE_DEFS[id];
            const slot = document.createElement('div');
            slot.className = 'vs-passive-slot';
            const svgIcon = this.SVG_ICONS[def.svg] || '';
            slot.innerHTML = `
                <div class="vs-icon" style="color:${def.color}">${svgIcon}</div>
                <div class="vs-passive-count">${lvl}</div>
            `;
            passivesContainer.appendChild(slot);
        }
    }
    
    // Устаревшие методы - заменены на _updateAbilitiesPanel
    _updateWeaponsBar() { this._updateAbilitiesPanel(); }
    _updatePassivesBar() { this._updateAbilitiesPanel(); }

    _formatTime(s) { return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'); }
    _dist(a,b) { return Math.hypot(a.x-b.x,a.y-b.y); }
    _angle(a,b) { return Math.atan2(b.y-a.y,b.x-a.x); }
    _clamp(v,lo,hi) { return Math.max(lo,Math.min(hi,v)); }
    _rnd(lo,hi) { return Math.random()*(hi-lo)+lo; }

    _spawnParticles(x,y,color,count,speed) {
        for(let i=0;i<count;i++){
            const a=this._rnd(0,Math.PI*2),s=this._rnd(speed*0.3,speed);
            this.particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:1,decay:this._rnd(0.02,0.05),size:this._rnd(2,5),color});
        }
    }

    _addFloatText(x,y,text,color) { this.floatTexts.push({x,y,text,color,life:1,vy:-50}); }

    _addDmgNumber(x,y,dmg,color) {
        const isCrit=Math.random()<(this.P.passives.luck||0)*0.08;
        const finalDmg=isCrit?dmg*2:dmg;
        this.dmgNumbers.push({x:x+this._rnd(-10,10),y:y+this._rnd(-10,10),
            text:(isCrit?'\u041a\u0420\u0418\u0422! ':'')+Math.round(finalDmg),color:isCrit?'#ff44ff':color,life:1,vy:-70,size:isCrit?18:14});
        return finalDmg;
    }

    _dealDamage(enemy,dmg) {
        const actualDmg=this._addDmgNumber(enemy.x,enemy.y-enemy.size,dmg,'#ffcc00');
        enemy.hp-=actualDmg; enemy.hitFlash=0.15;
        if(enemy.hp<=0){
            this.kills++;
            const gc=Math.ceil(enemy.xp/2);
            for(let i=0;i<gc;i++){this.xpGems.push({x:enemy.x+this._rnd(-15,15),y:enemy.y+this._rnd(-15,15),value:Math.ceil(enemy.xp/gc),size:6,life:30,pulse:this._rnd(0,Math.PI*2)});}
            this._spawnParticles(enemy.x,enemy.y,enemy.color,14,120);
        }
    }

    _gainXP(amount) {
        const bonus=1+(this.P.passives.xpBonus||0)*0.20;
        this.xp+=Math.round(amount*bonus);
        while(this.xp>=this.xpToNext){
            this.xp-=this.xpToNext;
            this.level++;
            this.xpToNext=Math.floor(8+this.level*4+this.level*this.level*0.4);
            
            // Проверяем, есть ли что прокачивать
            const availableUpgrades = this._generateUpgrades(1);
            if (availableUpgrades.length > 0) {
                this._showLevelUp();
            }
            // Если нечего прокачивать - просто продолжаем игру
        }
        this._updateHUD();
    }

    _getCdMult() { return 1-(this.P.passives.cooldown||0)*0.08; }

    _showLevelUp() {
        const overlay=document.getElementById('vs-levelup');
        const choices=document.getElementById('vs-upgrades');
        if(!overlay||!choices) return;
        
        const options=this._generateUpgrades(3);
        // Если нечего прокачивать - не показываем окно
        if(options.length===0) return;
        
        this.state='levelup';
        overlay.classList.remove('hidden');
        choices.innerHTML='';
        options.forEach(opt=>{
            const card=document.createElement('div');card.className='vs-upgrade-card';
            const w=this.P.weapons.find(w=>w.id===opt.id);
            const curLvl=opt.type==='weapon'?(w?w.lvl:0):(this.P.passives[opt.id]||0);
            const isNew=curLvl===0;
            const svgIcon = this.SVG_ICONS[opt.svg] || '';
            const color = opt.color || '#fff';
            card.innerHTML='<div class="vs-uc-icon" style="color:'+color+'">'+svgIcon+'</div><div class="vs-uc-name">'+opt.name+'</div><div class="vs-uc-desc">'+opt.desc+'</div><div class="vs-uc-badge'+(isNew?' new':'')+'">'+(isNew?'\u041d\u041e\u0412\u041e\u0415':'\u0423\u0440. '+(curLvl+1))+'</div>';
            card.onclick=()=>this._applyUpgrade(opt);
            choices.appendChild(card);
        });
    }

    _generateUpgrades(count) {
        const pool=[];
        const weaponCount = this.P.weapons.length;
        const maxWeapons = 5; // Максимум 5 пушек
        const evolutionBonus = this.P.passives.evolution || 0; // Бонус от эволюции (+к макс уровню)
        
        for(const id in this.WEAPON_DEFS){
            const def=this.WEAPON_DEFS[id];
            const w=this.P.weapons.find(w=>w.id===id);
            const upgradeData={type:'weapon',id,svg:def.svg,color:def.color,name:def.name,desc:def.desc};
            const maxLvlWithBonus = def.maxLvl + evolutionBonus; // Увеличенный макс уровень
            if(!w && weaponCount < maxWeapons) {
                // Новая пушка только если меньше 5
                pool.push(upgradeData);
            } else if(w && w.lvl < maxLvlWithBonus) {
                // Прокачка существующей (с учетом бонуса эволюции)
                pool.push(upgradeData);
            }
        }
        for(const id in this.PASSIVE_DEFS){
            const def=this.PASSIVE_DEFS[id];
            const maxLvlWithBonus = def.maxLvl + evolutionBonus; // Увеличенный макс уровень
            if((this.P.passives[id]||0) < maxLvlWithBonus) pool.push({type:'passive',id,svg:def.svg,color:def.color,name:def.name,desc:def.desc});
        }
        for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
        return pool.slice(0,count);
    }

    _applyUpgrade(opt) {
        if(opt.type==='weapon'){
            const w=this.P.weapons.find(w=>w.id===opt.id);
            if(w) w.lvl++; else{this.P.weapons.push({id:opt.id,lvl:1});this.weaponTimers[opt.id]=0;}
        }else{
            this.P.passives[opt.id]=(this.P.passives[opt.id]||0)+1;
            if(this.PASSIVE_DEFS[opt.id].apply) this.PASSIVE_DEFS[opt.id].apply(this.P.passives[opt.id]);
        }
        const overlay=document.getElementById('vs-levelup');
        if(overlay) overlay.classList.add('hidden');
        this.state='playing';
        this._updateWeaponsBar();this._updatePassivesBar();this._updateHUD();
    }

    _spawnEnemies(dt) {
        const rate=0.8+this.gTime*0.04; this.spawnAccum+=rate*dt;
        while(this.spawnAccum>=1){
            this.spawnAccum--;
            let maxType=0;
            if(this.gTime>45)maxType=1;if(this.gTime>120)maxType=2;if(this.gTime>240)maxType=3;if(this.gTime>420)maxType=4;
            const weights=[];
            for(let i=0;i<=maxType;i++) weights.push(Math.max(1,(maxType+1-i)*3));
            const total=weights.reduce((a,b)=>a+b,0);let r=Math.random()*total,ti=0;
            for(let i=0;i<=maxType;i++){r-=weights[i];if(r<=0){ti=i;break;}}
            const type=this.ENEMY_TYPES[ti];const hpScale=1+this.gTime/120;const margin=100;let ex,ey;
            const side=Math.floor(Math.random()*4);
            if(side===0){ex=this.P.x+this._rnd(-this.CW/2-margin,this.CW/2+margin);ey=this.P.y-this.CH/2-margin;}
            else if(side===1){ex=this.P.x+this._rnd(-this.CW/2-margin,this.CW/2+margin);ey=this.P.y+this.CH/2+margin;}
            else if(side===2){ex=this.P.x-this.CW/2-margin;ey=this.P.y+this._rnd(-this.CH/2-margin,this.CH/2+margin);}
            else{ex=this.P.x+this.CW/2+margin;ey=this.P.y+this._rnd(-this.CH/2-margin,this.CH/2+margin);}
            const hp=Math.round(type.hp*hpScale);
            // Усиление урона мобов с 8 уровня игрока: +25% за каждый уровень начиная с 8
            const dmgScale = this.level >= 8 ? 1 + (this.level - 7) * 0.25 : 1;
            const scaledDmg = Math.round(type.dmg * dmgScale);
            this.enemies.push({x:ex,y:ey,hp,maxHp:hp,speed:type.speed+this._rnd(-5,5),size:type.size,xp:type.xp,dmg:scaledDmg,color:type.color,key:type.key,hitFlash:0,knockX:0,knockY:0});
        }
    }

    _spawnSpecialItem() {
        // 50/50 шанс между магнитом и хилкой
        const isMagnet = Math.random() < 0.5;
        const margin = 150;
        // Спавним в пределах видимой области игрока, но не прямо на нем
        let ix, iy;
        const angle = Math.random() * Math.PI * 2;
        const dist = 150 + Math.random() * 300; // На расстоянии 150-450 от игрока
        ix = this.P.x + Math.cos(angle) * dist;
        iy = this.P.y + Math.sin(angle) * dist;
        // Ограничиваем границами карты
        ix = Math.max(50, Math.min(this.MAP_W - 50, ix));
        iy = Math.max(50, Math.min(this.MAP_H - 50, iy));
        
        const item = {
            x: ix,
            y: iy,
            type: isMagnet ? 'magnet' : 'health',
            life: 20, // Исчезает через 20 секунд
            pulse: 0,
            scale: 1
        };
        this.specialItems.push(item);
        
        // Показываем всплывающий текст о появлении редкого предмета
        const itemName = isMagnet ? 'МАГНИТ!' : 'ХИЛКА!';
        this.floatTexts.push({x:this.P.x,y:this.P.y-50,text:itemName,life:2,color:isMagnet?'#ffdd44':'#44ff88'});
    }

    _fireWeapons(dt) {
        const dmgMult=1+(this.P.passives.dmgBoost||0)*0.12;const cdMult=this._getCdMult();
        const POST_CD_DELAY = 0.3; // Задержка 0.3с после кулдауна перед выстрелом
        this.P.weapons.forEach(w=>{
            const def=this.WEAPON_DEFS[w.id],s=def.stats(w.lvl);
            this.weaponTimers[w.id]=(this.weaponTimers[w.id]||0)-dt;

            // Для огнемёта и ауры (tickRate) - без задержки, только для cd-based оружия
            const isTickBased = w.id === 'flame' || w.id === 'aura';
            const canFire = isTickBased 
                ? this.weaponTimers[w.id] <= 0 
                : this.weaponTimers[w.id] <= -POST_CD_DELAY; // Для остальных: кд + 0.3с задержка

            if(w.id==='blaster'&&canFire){
                this.weaponTimers[w.id]=s.cd*cdMult + POST_CD_DELAY; // Кд + задержка
                this._playSound('blaster');
                const sorted=this.enemies.filter(e=>e.hp>0).sort((a,b)=>this._dist(this.P,a)-this._dist(this.P,b));
                for(let i=0;i<s.count&&i<sorted.length;i++){
                    const e=sorted[i],a=this._angle(this.P,e);
                    this.projectiles.push({x:this.P.x,y:this.P.y,vx:Math.cos(a)*s.spd,vy:Math.sin(a)*s.spd,dmg:s.dmg*dmgMult,pierce:s.pierce,life:3,radius:s.projSize,type:'blaster',color:'#00ccff',trail:'#0066aa'});
                }
            }
            if(w.id==='flame'&&canFire){
                this.weaponTimers[w.id]=s.tickRate*cdMult; // Без задержки для огнемёта
                // Звук огнемёта включается отдельно через _startFireLoop / _stopFireLoop
                this._startFireLoop();
                this.enemies.forEach(e=>{
                    if(e.hp<=0)return;const d=this._dist(this.P,e);if(d>s.range)return;
                    let diff=this._angle(this.P,e)-this.playerAngle;
                    while(diff>Math.PI)diff-=Math.PI*2;while(diff<-Math.PI)diff+=Math.PI*2;
                    if(Math.abs(diff)<s.angle){
                        this._dealDamage(e,s.dmg*dmgMult);
                        const pa=this._angle(this.P,e),md=d*0.5;
                        this.particles.push({x:this.P.x+Math.cos(pa)*md+this._rnd(-8,8),y:this.P.y+Math.sin(pa)*md+this._rnd(-8,8),vx:Math.cos(pa)*60,vy:Math.sin(pa)*60,life:0.4,decay:0.05,size:this._rnd(4,8),color:Math.random()>0.5?'#ff6622':'#ffaa00'});
                    }
                });
            } else if(w.id !== 'flame') {
                // Если не огнемёт - выключаем его звук
                if(this.P.weapons.find(ww => ww.id === 'flame')) {
                    // Есть огнемёт в арсенале, но сейчас не он стреляет
                } else {
                    this._stopFireLoop();
                }
            }
            if(w.id==='aura'&&canFire){
                this.weaponTimers[w.id]=s.tickRate*cdMult; // Без задержки для ауры
                this.enemies.forEach(e=>{if(e.hp>0&&this._dist(this.P,e)<s.radius)this._dealDamage(e,s.dmg*dmgMult);});
            }
            if(w.id==='lightning'&&canFire){
                this.weaponTimers[w.id]=s.cd*cdMult + POST_CD_DELAY;
                this._playSound('lightning');
                if(this.enemies.length>0){
                    const sorted=this.enemies.filter(e=>e.hp>0).sort((a,b)=>this._dist(this.P,a)-this._dist(this.P,b));
                    let target=sorted[0];
                    if(target&&this._dist(this.P,target)<350){
                        const hit=new Set();
                        for(let c=0;c<s.chains&&target;c++){
                            this._dealDamage(target,s.dmg*dmgMult);this._spawnParticles(target.x,target.y,'#aaddff',4,60);hit.add(target);
                            let next=null,bestDist=s.range;
                            for(let ei=0;ei<this.enemies.length;ei++){const en=this.enemies[ei];if(!hit.has(en)&&en.hp>0){const d2=this._dist(target,en);if(d2<bestDist){bestDist=d2;next=en;}}}
                            if(next){for(let s2=0;s2<6;s2++){const t=s2/6;this.particles.push({x:target.x+(next.x-target.x)*t+this._rnd(-6,6),y:target.y+(next.y-target.y)*t+this._rnd(-6,6),vx:0,vy:0,life:0.5,decay:0.05,size:3,color:'#88ccff'});}}
                            target=next;
                        }
                    }
                }
            }
            if(w.id==='ring'){
                const rs=this.WEAPON_DEFS.ring.stats(w.lvl),dm=1+(this.P.passives.dmgBoost||0)*0.12;
                this.enemies.forEach(e=>{if(e.hp<=0)return;for(let oi=0;oi<rs.count;oi++){const oa=this.gTime*rs.rotSpeed+(oi/rs.count)*Math.PI*2;const ox=this.P.x+Math.cos(oa)*rs.radius,oy=this.P.y+Math.sin(oa)*rs.radius;if(Math.hypot(e.x-ox,e.y-oy)<e.size+12){if(!e._ringHit||this.gTime-e._ringHit>0.25){this._dealDamage(e,rs.dmg*dm);e._ringHit=this.gTime;}break;}}});
            }
            if(w.id==='rockets'&&canFire){
                this.weaponTimers[w.id]=s.cd*cdMult + POST_CD_DELAY;
                this._playSound('rocket');
                const targets=this.enemies.filter(e=>e.hp>0).sort(()=>Math.random()-0.5).slice(0,s.count);
                targets.forEach(t=>{this.rocketProjs.push({x:this.P.x,y:this.P.y,target:t,speed:s.spd,dmg:s.dmg*dmgMult,aoe:s.aoe,life:5,angle:this._angle(this.P,t)});});
            }
            if(w.id==='wave'&&canFire){
                this.weaponTimers[w.id]=s.cd*cdMult + POST_CD_DELAY;
                this.enemies.forEach(e=>{if(e.hp>0&&this._dist(this.P,e)<s.radius){this._dealDamage(e,s.dmg*dmgMult);const a=this._angle(this.P,e);e.knockX+=Math.cos(a)*s.knockback;e.knockY+=Math.sin(a)*s.knockback;}});
                for(let a=0;a<Math.PI*2;a+=0.1){this.particles.push({x:this.P.x,y:this.P.y,vx:Math.cos(a)*s.radius*2.5,vy:Math.sin(a)*s.radius*2.5,life:0.6,decay:0.03,size:5,color:'#44ddff'});}
            }
            if(w.id==='laser'&&canFire){
                this.weaponTimers[w.id]=s.cd*cdMult + POST_CD_DELAY;
                this._playSound('laser');
                if(this.enemies.length>0){
                    const nearest=this.enemies.filter(e=>e.hp>0).sort((a,b)=>this._dist(this.P,a)-this._dist(this.P,b))[0];
                    if(nearest){
                        const a=this._angle(this.P,nearest);
                        this.laserBeams.push({x:this.P.x,y:this.P.y,angle:a,range:s.range,width:s.width,life:s.duration,maxLife:s.duration,dmg:s.dmg*dmgMult,color:'#ff2244'});
                        this.enemies.forEach(e=>{if(e.hp<=0)return;const ex=e.x-this.P.x,ey=e.y-this.P.y;const proj=ex*Math.cos(a)+ey*Math.sin(a);if(proj<0||proj>s.range)return;const perp=Math.abs(-ex*Math.sin(a)+ey*Math.cos(a));if(perp<s.width+e.size)this._dealDamage(e,s.dmg*dmgMult);});
                    }
                }
            }
        });
    }

    _gameOver() {
        this.state='gameover';
        const overlay=document.getElementById('vs-overlay');
        if(!overlay) return;
        overlay.classList.remove('hidden');
        overlay.innerHTML=`
            <h2 class="vs-overlay-title">Игра окончена</h2>
            <p class="vs-overlay-sub">Система перегружена...</p>
            <p class="vs-overlay-score">Работа системы: ${this._formatTime(this.gTime)} | Очищено программ: ${this.kills} | Уровень: ${this.level}</p>
            <button class="btn-primary" id="vs-play-btn">Попробовать снова</button>
            <button class="btn-primary vs-back-btn" id="vs-back-btn">Назад в меню</button>
        `;
        document.getElementById('vs-play-btn').onclick = () => this._startGame();
        document.getElementById('vs-back-btn').onclick = () => this.hide();

        // Остановка музыки и звуков
        this.audio.bgMusicTracks.forEach(track => {
            if(track) track.pause();
        });
        this._stopFireLoop();
    }

    _update(dt) {
        if(this.state!=='playing') return;
        this.gTime+=dt;
        
        // Спавн редких предметов с шансом 1% в секунду
        this.itemSpawnTimer += dt;
        if (this.itemSpawnTimer >= 1.0) {
            this.itemSpawnTimer = 0;
            if (Math.random() < 0.01) {
                this._spawnSpecialItem();
            }
        }
        
        let mx=0,my=0;
        if(this.keys['w']||this.keys['arrowup'])my=-1;if(this.keys['s']||this.keys['arrowdown'])my=1;
        if(this.keys['a']||this.keys['arrowleft'])mx=-1;if(this.keys['d']||this.keys['arrowright'])mx=1;
        if(mx||my){const len=Math.hypot(mx,my);mx/=len;my/=len;this.P.x+=mx*this.P.speed*dt;this.P.y+=my*this.P.speed*dt;this.targetAngle=Math.atan2(my,mx);}
        this.P.x=this._clamp(this.P.x,24,this.MAP_W-24);this.P.y=this._clamp(this.P.y,24,this.MAP_H-24);
        let diff=this.targetAngle-this.playerAngle;while(diff>Math.PI)diff-=Math.PI*2;while(diff<-Math.PI)diff+=Math.PI*2;
        this.playerAngle+=diff*Math.min(1,dt*10);
        if(this.P.invTime>0)this.P.invTime-=dt;
        const regenLvl=this.P.passives.regen||0;if(regenLvl>0)this.P.hp=Math.min(this.P.maxHp,this.P.hp+regenLvl*1.5*dt);
        this.camX=this.P.x-this.CW/2;this.camY=this.P.y-this.CH/2;
        this._spawnEnemies(dt);this._fireWeapons(dt);

        // Управление звуком огнемёта - остановка если не стреляет
        const hasFlame = this.P.weapons.find(w => w.id === 'flame');
        if(hasFlame) {
            const flameTimer = this.weaponTimers['flame'] || 0;
            // Если огнемёт недавно стрелял (таймер > 0) - звук уже запущен
            // Если таймер <= 0 и звук играет - останавливаем
            if(flameTimer <= -0.1 && this.audio.fire && !this.audio.fire.paused) {
                this._stopFireLoop();
            }
        } else {
            // Нет огнемёта - точно выключаем звук
            this._stopFireLoop();
        }

        for(let i=this.projectiles.length-1;i>=0;i--){
            const p=this.projectiles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;
            if(p.life<=0){this.projectiles.splice(i,1);continue;}
            if(Math.random()>0.5)this.particles.push({x:p.x+this._rnd(-2,2),y:p.y+this._rnd(-2,2),vx:this._rnd(-10,10),vy:this._rnd(-10,10),life:0.3,decay:0.04,size:p.radius*0.6,color:p.trail||p.color});
            for(let j=this.enemies.length-1;j>=0;j--){const e=this.enemies[j];if(e.hp<=0)continue;if(this._dist(p,e)<p.radius+e.size){this._dealDamage(e,p.dmg);p.pierce--;if(p.pierce<=0){this.projectiles.splice(i,1);break;}}}
        }
        for(let i=this.rocketProjs.length-1;i>=0;i--){
            const r=this.rocketProjs[i];r.life-=dt;
            if(r.life<=0||!r.target||r.target.hp<=0){this._spawnParticles(r.x,r.y,'#ff8800',10,80);this.enemies.forEach(e=>{if(e.hp>0&&this._dist(r,e)<r.aoe)this._dealDamage(e,r.dmg*0.5);});this.rocketProjs.splice(i,1);continue;}
            let ta=this._angle(r,r.target);let ad=ta-r.angle;while(ad>Math.PI)ad-=Math.PI*2;while(ad<-Math.PI)ad+=Math.PI*2;
            r.angle+=this._clamp(ad,-4*dt,4*dt);r.x+=Math.cos(r.angle)*r.speed*dt;r.y+=Math.sin(r.angle)*r.speed*dt;
            this.particles.push({x:r.x+this._rnd(-3,3),y:r.y+this._rnd(-3,3),vx:-Math.cos(r.angle)*30,vy:-Math.sin(r.angle)*30,life:0.4,decay:0.04,size:this._rnd(3,5),color:Math.random()>0.5?'#ff6622':'#ffaa44'});
            if(this._dist(r,r.target)<r.target.size+10){this._dealDamage(r.target,r.dmg);this._spawnParticles(r.x,r.y,'#ff8800',12,100);this.enemies.forEach(e=>{if(e!==r.target&&e.hp>0&&this._dist(r,e)<r.aoe)this._dealDamage(e,r.dmg*0.3);});this.rocketProjs.splice(i,1);}
        }
        for(let i=this.laserBeams.length-1;i>=0;i--){this.laserBeams[i].life-=dt;if(this.laserBeams[i].life<=0)this.laserBeams.splice(i,1);}

        const armorMult=1-(this.P.passives.armor||0)*0.1;const thornsDmg=(this.P.passives.thorns||0)*5;
        for(let i=this.enemies.length-1;i>=0;i--){
            const e=this.enemies[i];if(e.hp<=0){this.enemies.splice(i,1);continue;}
            const a=this._angle(e,this.P);e.x+=Math.cos(a)*e.speed*dt;e.y+=Math.sin(a)*e.speed*dt;
            if(e.knockX||e.knockY){e.x+=e.knockX*dt*3;e.y+=e.knockY*dt*3;e.knockX*=0.9;e.knockY*=0.9;if(Math.abs(e.knockX)<1)e.knockX=0;if(Math.abs(e.knockY)<1)e.knockY=0;}
            e.hitFlash=Math.max(0,e.hitFlash-dt);
            if(this._dist(e,this.P)<e.size+this.P.radius){
                if(this.P.invTime<=0){const dmgTaken=e.dmg*armorMult;this.P.hp-=dmgTaken;this.P.invTime=1.2;this._spawnParticles(this.P.x,this.P.y,'#ff4444',10,80);this._addFloatText(this.P.x,this.P.y-30,'-'+Math.round(dmgTaken)+' HP','#ff4444');if(thornsDmg>0){e.hp-=thornsDmg;e.hitFlash=0.2;}if(this.P.hp<=0){this._gameOver();return;}}
                const pa=this._angle(this.P,e);e.x+=Math.cos(pa)*50*dt;e.y+=Math.sin(pa)*50*dt;
            }
            if(this._dist(this.P,e)>1200)this.enemies.splice(i,1);
        }
        const magnetBonus=(this.P.passives.magnet||0)*25;const collectRadius=120+magnetBonus;
        for(let i=this.xpGems.length-1;i>=0;i--){
            const g=this.xpGems[i];g.life-=dt;g.pulse+=dt*4;
            if(g.life<=0){this.xpGems.splice(i,1);continue;}
            const d=this._dist(this.P,g);
            if(d<collectRadius){const a=this._angle(g,this.P);g.x+=Math.cos(a)*400*dt;g.y+=Math.sin(a)*400*dt;}
            if(d<20){this._gainXP(g.value);this.xpGems.splice(i,1);}
        }
        // Обновление и сбор специальных предметов (магнит, хилка)
        for(let i=this.specialItems.length-1;i>=0;i--){
            const item=this.specialItems[i];
            item.life-=dt;
            item.pulse+=dt*3;
            if(item.life<=0){this.specialItems.splice(i,1);continue;}
            const d=this._dist(this.P,item);
            // Большой радиус сбора для предметов (магнит притягивается сильнее)
            const itemCollectRadius=item.type==='magnet'?200:40;
            if(d<itemCollectRadius){
                // Собираем предмет
                if(item.type==='magnet'){
                    // Магнит: всасывает ВЕСЬ опыт на карте
                    let totalXP=0;
                    this.xpGems.forEach(g=>{totalXP+=g.value;});
                    if(totalXP>0){
                        this._gainXP(totalXP);
                        this.xpGems=[]; // Удаляем все кристаллы опыта
                        this.floatTexts.push({x:this.P.x,y:this.P.y-40,text:'+'+totalXP+' XP!',life:1.5,color:'#ffdd44'});
                    }
                    // Эффект частиц
                    for(let a=0;a<Math.PI*2;a+=0.3){this.particles.push({x:this.P.x,y:this.P.y,vx:Math.cos(a)*250,vy:Math.sin(a)*250,life:0.8,decay:0.02,size:6,color:'#ffdd44'});}
                }else if(item.type==='health'){
                    // Хилка: +50 HP
                    const healAmount=50;
                    const oldHp=this.P.hp;
                    this.P.hp=Math.min(this.P.hp+healAmount,this.P.maxHp);
                    const actualHeal=this.P.hp-oldHp;
                    if(actualHeal>0){
                        this.floatTexts.push({x:this.P.x,y:this.P.y-40,text:'+'+actualHeal+' HP',life:1.5,color:'#44ff88'});
                        // Эффект частиц
                        for(let a=0;a<Math.PI*2;a+=0.3){this.particles.push({x:this.P.x,y:this.P.y,vx:Math.cos(a)*200,vy:Math.sin(a)*200,life:0.6,decay:0.03,size:5,color:'#44ff88'});}
                    }
                }
                this.specialItems.splice(i,1);
            }
        }
        for(let i=this.particles.length-1;i>=0;i--){const p=this.particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=p.decay;if(p.life<=0)this.particles.splice(i,1);}
        for(let i=this.floatTexts.length-1;i>=0;i--){const f=this.floatTexts[i];f.y+=f.vy*dt;f.life-=dt*0.8;if(f.life<=0)this.floatTexts.splice(i,1);}
        for(let i=this.dmgNumbers.length-1;i>=0;i--){const d=this.dmgNumbers[i];d.y+=d.vy*dt;d.life-=dt*1.5;if(d.life<=0)this.dmgNumbers.splice(i,1);}
        this._updateHUD();
    }

    _draw() {
        const ctx=this.ctx;const CW=this.CW;const CH=this.CH;const camX=this.camX;const camY=this.camY;
        ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
        ctx.fillStyle='#080814';ctx.fillRect(0,0,CW,CH);
        if(this.state==='menu'||this.state==='gameover') return;

        const gridSize=64;ctx.strokeStyle='rgba(40,60,120,0.08)';ctx.lineWidth=1;
        const startX=Math.floor(camX/gridSize)*gridSize,startY=Math.floor(camY/gridSize)*gridSize;
        for(let x=startX;x<camX+CW+gridSize;x+=gridSize){ctx.beginPath();ctx.moveTo(x-camX,0);ctx.lineTo(x-camX,CH);ctx.stroke();}
        for(let y=startY;y<camY+CH+gridSize;y+=gridSize){ctx.beginPath();ctx.moveTo(0,y-camY);ctx.lineTo(CW,y-camY);ctx.stroke();}
        ctx.strokeStyle='rgba(255,40,40,0.25)';ctx.lineWidth=4;ctx.strokeRect(-camX,-camY,this.MAP_W,this.MAP_H);

        const auraW=this.P.weapons.find(w=>w.id==='aura');
        if(auraW){const as=this.WEAPON_DEFS.aura.stats(auraW.lvl),sx=this.P.x-camX,sy=this.P.y-camY;const grad=ctx.createRadialGradient(sx,sy,0,sx,sy,as.radius);grad.addColorStop(0,'rgba(120,40,220,0.04)');grad.addColorStop(0.6,'rgba(120,40,220,0.08)');grad.addColorStop(1,'rgba(120,40,220,0)');ctx.fillStyle=grad;ctx.beginPath();ctx.arc(sx,sy,as.radius,0,Math.PI*2);ctx.fill();ctx.strokeStyle='rgba(150,60,255,0.2)';ctx.lineWidth=2;ctx.setLineDash([6,4]);ctx.stroke();ctx.setLineDash([]);}

        const flameW=this.P.weapons.find(w=>w.id==='flame');
        if(flameW){const fs=this.WEAPON_DEFS.flame.stats(flameW.lvl),sx=this.P.x-camX,sy=this.P.y-camY;const grad=ctx.createRadialGradient(sx,sy,0,sx,sy,fs.range);grad.addColorStop(0,'rgba(255,100,0,0.05)');grad.addColorStop(0.5,'rgba(255,60,0,0.08)');grad.addColorStop(1,'rgba(255,30,0,0)');ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(sx,sy);ctx.arc(sx,sy,fs.range,this.playerAngle-fs.angle,this.playerAngle+fs.angle);ctx.closePath();ctx.fill();}

        this.xpGems.forEach(g=>{const sx=g.x-camX,sy=g.y-camY;if(sx<-20||sx>CW+20||sy<-20||sy>CH+20)return;const pulse=1+Math.sin(g.pulse)*0.2,sz=g.size*pulse;ctx.shadowColor='#44ff88';ctx.shadowBlur=10;ctx.fillStyle='#44ff88';ctx.beginPath();ctx.moveTo(sx,sy-sz);ctx.lineTo(sx+sz*0.7,sy);ctx.lineTo(sx,sy+sz);ctx.lineTo(sx-sz*0.7,sy);ctx.closePath();ctx.fill();ctx.fillStyle='#88ffbb';ctx.beginPath();ctx.moveTo(sx,sy-sz*0.5);ctx.lineTo(sx+sz*0.3,sy);ctx.lineTo(sx,sy+sz*0.5);ctx.lineTo(sx-sz*0.3,sy);ctx.closePath();ctx.fill();ctx.shadowBlur=0;});

        // Отрисовка специальных предметов (магнит и хилка) с использованием PNG иконок
        this.specialItems.forEach(item=>{
            const sx=item.x-camX,sy=item.y-camY;
            if(sx<-60||sx>CW+60||sy<-60||sy>CH+60)return;
            const pulse=1+Math.sin(item.pulse)*0.15;
            const imgKey=item.type==='magnet'?'magnet':'heal';
            const img=this.images[imgKey];
            const iconSize=40; // Базовый размер иконки (отмасштабирован)
            const sz=iconSize*pulse;
            const color=item.type==='magnet'?'#ffdd44':'#44ff88';
            
            // Свечение под иконкой
            ctx.shadowColor=color;
            ctx.shadowBlur=15;
            ctx.fillStyle='rgba(0,0,0,0.3)';
            ctx.beginPath();
            ctx.arc(sx,sy+sz*0.2,sz*0.4,0,Math.PI*2);
            ctx.fill();
            
            // Рамка (круг под иконкой)
            ctx.strokeStyle=color;
            ctx.lineWidth=2;
            ctx.beginPath();
            ctx.arc(sx,sy,sz*0.6,0,Math.PI*2);
            ctx.stroke();
            
            // Отрисовка PNG иконки с масштабированием
            ctx.shadowBlur=0;
            if(img && img.complete && img.naturalWidth){
                // Масштабируем иконку до нужного размера
                const drawSize=sz*1.2;
                ctx.drawImage(img,sx-drawSize/2,sy-drawSize/2,drawSize,drawSize);
            }else{
                // Fallback: рисуем круг с буквой если иконка не загружена
                ctx.fillStyle=color;
                ctx.beginPath();
                ctx.arc(sx,sy,sz*0.5,0,Math.PI*2);
                ctx.fill();
                ctx.fillStyle='#fff';
                ctx.textAlign='center';
                ctx.textBaseline='middle';
                ctx.font='bold 20px Arial';
                ctx.fillText(item.type==='magnet'?'M':'H',sx,sy);
            }
            
            // Текст под предметом
            ctx.font='bold 12px "Baloo 2",sans-serif';
            ctx.fillStyle=color;
            ctx.textAlign='center';
            ctx.fillText(item.type==='magnet'?'МАГНИТ':'50 HP',sx,sy+sz*0.8+12);
        });

        this.enemies.forEach(e=>{if(e.hp<=0)return;const sx=e.x-camX,sy=e.y-camY;if(sx<-e.size*2-20||sx>CW+e.size*2+20||sy<-e.size*2-20||sy>CH+e.size*2+20)return;const img=this.images[e.key];if(img&&img.complete&&img.naturalWidth){if(e.hitFlash>0){ctx.globalAlpha=0.7;ctx.filter='brightness(2.5) saturate(0.5)';}ctx.drawImage(img,sx-e.size,sy-e.size,e.size*2,e.size*2);ctx.filter='none';ctx.globalAlpha=1;}else{ctx.fillStyle=e.hitFlash>0?'#fff':e.color;ctx.beginPath();ctx.arc(sx,sy,e.size,0,Math.PI*2);ctx.fill();}if(e.hp<e.maxHp){const bw=e.size*1.8;ctx.fillStyle='rgba(0,0,0,0.6)';ctx.fillRect(sx-bw/2-1,sy-e.size-10,bw+2,5);ctx.fillStyle='rgba(255,30,30,0.5)';ctx.fillRect(sx-bw/2,sy-e.size-9,bw,3);const hpPct=e.hp/e.maxHp;ctx.fillStyle=hpPct>0.5?'#44ff44':hpPct>0.25?'#ffcc00':'#ff4444';ctx.fillRect(sx-bw/2,sy-e.size-9,bw*hpPct,3);}});

        this.laserBeams.forEach(l=>{const sx=l.x-camX,sy=l.y-camY,alpha=l.life/l.maxLife;ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=l.color;ctx.lineWidth=l.width*2;ctx.shadowColor=l.color;ctx.shadowBlur=20;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+Math.cos(l.angle)*l.range,sy+Math.sin(l.angle)*l.range);ctx.stroke();ctx.strokeStyle='#ffaaaa';ctx.lineWidth=l.width*0.5;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+Math.cos(l.angle)*l.range,sy+Math.sin(l.angle)*l.range);ctx.stroke();ctx.restore();});

        this.projectiles.forEach(p=>{const sx=p.x-camX,sy=p.y-camY;ctx.shadowColor=p.color;ctx.shadowBlur=12;ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(sx,sy,p.radius,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ffffff';ctx.globalAlpha=0.6;ctx.beginPath();ctx.arc(sx,sy,p.radius*0.4,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;ctx.shadowBlur=0;});

        this.rocketProjs.forEach(r=>{const sx=r.x-camX,sy=r.y-camY;ctx.save();ctx.translate(sx,sy);ctx.rotate(r.angle);ctx.fillStyle='#ff6622';ctx.shadowColor='#ff4400';ctx.shadowBlur=8;ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-4,-4);ctx.lineTo(-4,4);ctx.closePath();ctx.fill();ctx.fillStyle='#ffcc44';ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(-2,-2);ctx.lineTo(-2,2);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.restore();});

        const ringWp=this.P.weapons.find(w=>w.id==='ring');
        if(ringWp){const rs=this.WEAPON_DEFS.ring.stats(ringWp.lvl);for(let i=0;i<rs.count;i++){const oa=this.gTime*rs.rotSpeed+(i/rs.count)*Math.PI*2;const ox=this.P.x+Math.cos(oa)*rs.radius-camX,oy=this.P.y+Math.sin(oa)*rs.radius-camY;ctx.shadowColor='#ffaa00';ctx.shadowBlur=14;ctx.fillStyle='#ffcc44';ctx.beginPath();ctx.arc(ox,oy,9,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ffffaa';ctx.beginPath();ctx.arc(ox,oy,4,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;}}

        const px=this.P.x-camX,py=this.P.y-camY;
        let alpha=1;if(this.P.invTime>0&&Math.floor(this.P.invTime*8)%2===0)alpha=0.35;
        ctx.save();ctx.globalAlpha=alpha;ctx.translate(px,py);ctx.rotate(this.playerAngle+Math.PI/2);
        ctx.shadowColor='#00aaff';ctx.shadowBlur=12;ctx.fillStyle='#1a2844';
        ctx.beginPath();ctx.moveTo(0,-24);ctx.lineTo(-14,16);ctx.lineTo(-8,20);ctx.lineTo(0,14);ctx.lineTo(8,20);ctx.lineTo(14,16);ctx.closePath();ctx.fill();
        ctx.fillStyle='#2a4466';ctx.beginPath();ctx.moveTo(0,-20);ctx.lineTo(-10,12);ctx.lineTo(0,8);ctx.lineTo(10,12);ctx.closePath();ctx.fill();
        ctx.fillStyle='#556688';ctx.fillRect(-16,4,3,12);ctx.fillRect(13,4,3,12);
        ctx.fillStyle='#88ccff';ctx.shadowColor='#44aaff';ctx.shadowBlur=6;
        ctx.beginPath();ctx.arc(-14.5,4,2,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(14.5,4,2,0,Math.PI*2);ctx.fill();
        ctx.shadowBlur=0;ctx.restore();

        this.particles.forEach(p=>{const sx=p.x-camX,sy=p.y-camY;ctx.globalAlpha=Math.max(0,p.life);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(sx,sy,p.size*p.life,0,Math.PI*2);ctx.fill();});ctx.globalAlpha=1;
        ctx.textAlign='center';
        this.dmgNumbers.forEach(d=>{const sx=d.x-camX,sy=d.y-camY;ctx.globalAlpha=Math.max(0,d.life);ctx.fillStyle=d.color;ctx.font='bold '+d.size+'px "Baloo 2",sans-serif';ctx.fillText(d.text,sx,sy);});
        this.floatTexts.forEach(f=>{const sx=f.x-camX,sy=f.y-camY;ctx.globalAlpha=Math.max(0,f.life);ctx.fillStyle=f.color;ctx.font='bold 14px "Baloo 2",sans-serif';ctx.textAlign='center';ctx.fillText(f.text,sx,sy);});
        ctx.globalAlpha=1;
    }

    _loop(time) {
        if(!this.running) return;
        const dt=Math.min((time-this.lastTime)/1000,0.05);this.lastTime=time;
        this._update(dt);this._draw();
        this._updateCooldownUI(dt);
        requestAnimationFrame(this._boundLoop);
    }
    
    _updateCooldownUI(dt) {
        // Обновляем визуализацию кулдаунов в MOBA-панели
        const abilitiesContainer = document.getElementById('vs-abilities');
        if(!abilitiesContainer || this.state !== 'playing') return;
        
        const POST_CD_DELAY = 0.3;
        const slots = abilitiesContainer.querySelectorAll('.vs-ability-slot:not(.empty)');
        slots.forEach((slot, index) => {
            const weaponId = slot.dataset.weaponId;
            if(!weaponId) return;
            
            const w = this.P.weapons.find(w => w.id === weaponId);
            if(!w) return;
            
            const def = this.WEAPON_DEFS[weaponId];
            const cdMult = this._getCdMult();
            const stats = def.stats(w.lvl);
            
            // Для огнемёта и ауры нет кулдауна (tick-based)
            const isTickBased = w.id === 'flame' || w.id === 'aura';
            if(isTickBased) return; // Не показываем кулдаун для tick-based оружия
            
            const maxCd = stats.cd * cdMult;
            const rawTimer = this.weaponTimers[weaponId] || 0;
            // Показываем кулдаун только если > 0 (не показываем задержку 0.3с)
            const currentCd = Math.max(0, rawTimer);
            
            const overlay = slot.querySelector('.vs-cooldown-overlay');
            const progressCircle = slot.querySelector('.cd-progress');
            const cdText = slot.querySelector('.vs-cooldown-text');
            
            if(currentCd > 0.05) { // Показываем если есть реальный кулдаун (не задержка)
                const cdPercent = maxCd > 0 ? (currentCd / (maxCd + POST_CD_DELAY)) : 0;
                const circumference = 157;
                const offset = circumference * cdPercent;
                
                if(!overlay) {
                    const svgIcon = this.SVG_ICONS[def.svg] || '';
                    slot.innerHTML = `
                        <div class="vs-icon" style="color:${def.color}">${svgIcon}</div>
                        <div class="vs-ability-level">${w.lvl}</div>
                        <div class="vs-cooldown-overlay">
                            <svg class="vs-cooldown-circle" viewBox="0 0 100 100">
                                <circle cx="50" cy="50" r="50" fill="rgba(0,0,0,0.6)" />
                                <circle class="cd-progress" cx="50" cy="50" r="25" 
                                    stroke="rgba(0,0,0,0.85)" stroke-width="50"
                                    stroke-dasharray="${circumference}"
                                    stroke-dashoffset="${offset}"
                                    transform="rotate(-90 50 50)"
                                />
                            </svg>
                            <div class="vs-cooldown-text">${currentCd.toFixed(1)}</div>
                        </div>
                    `;
                } else {
                    if(progressCircle) progressCircle.style.strokeDashoffset = offset;
                    if(cdText) cdText.textContent = currentCd.toFixed(1);
                }
            } else if(overlay) {
                // Удаляем оверлей когда оружие готово (включая задержку)
                const svgIcon = this.SVG_ICONS[def.svg] || '';
                slot.innerHTML = `
                    <div class="vs-icon" style="color:${def.color}">${svgIcon}</div>
                    <div class="vs-ability-level">${w.lvl}</div>
                `;
            }
        });
    }
}
