/**
 * 本地存储模块
 * 
 * 使用 localStorage 实现：
 * - 用户登录（记录用户名）
 * - 战斗记录（保留最近 10 条）
 */

const Storage = {
    KEYS: {
        USERNAME: 'dh_username',
        RECORDS:  'dh_battle_records',
        LEVEL:    'dh_level',
        UPGRADES: 'dh_upgrades',
        DECK:     'dh_deck',
        HERO_ID:  'dh_hero_id',
    },

    // ========== 用户 ==========

    isLoggedIn() {
        return !!localStorage.getItem(this.KEYS.USERNAME);
    },

    getUsername() {
        return localStorage.getItem(this.KEYS.USERNAME) || '';
    },

    login(username) {
        const trimmed = username.trim();
        if (!trimmed) return false;
        if (trimmed.length > 12) return false;
        localStorage.setItem(this.KEYS.USERNAME, trimmed);
        // 新用户初始化等级
        if (!localStorage.getItem(this.KEYS.LEVEL)) {
            localStorage.setItem(this.KEYS.LEVEL, '1');
        }
        return true;
    },

    logout() {
        localStorage.removeItem(this.KEYS.USERNAME);
    },

    // ========== 等级系统 ==========

    getLevel() {
        return parseInt(localStorage.getItem(this.KEYS.LEVEL) || '1', 10);
    },

    setLevel(level) {
        localStorage.setItem(this.KEYS.LEVEL, String(level));
    },

    /** 获取卡牌升级记录 { cardId: upgradeCount } */
    getUpgrades() {
        try {
            const raw = localStorage.getItem(this.KEYS.UPGRADES);
            return raw ? JSON.parse(raw) : {};
        } catch (e) {
            return {};
        }
    },

    /** 保存卡牌升级记录 */
    setUpgrades(upgrades) {
        localStorage.setItem(this.KEYS.UPGRADES, JSON.stringify(upgrades));
    },

    /** 重置所有进度 */
    resetProgress() {
        localStorage.setItem(this.KEYS.LEVEL, '1');
        localStorage.removeItem(this.KEYS.UPGRADES);
        localStorage.removeItem(this.KEYS.RECORDS);
        localStorage.removeItem(this.KEYS.DECK);
        localStorage.removeItem(this.KEYS.HERO_ID);
    },

    saveDeck(deck) { localStorage.setItem(this.KEYS.DECK, JSON.stringify(deck)); },
    getDeck() {
        try { const raw = localStorage.getItem(this.KEYS.DECK); return raw ? JSON.parse(raw) : []; }
        catch (e) { return []; }
    },
    saveHeroId(id) { localStorage.setItem(this.KEYS.HERO_ID, id); },
    getHeroId() { return localStorage.getItem(this.KEYS.HERO_ID) || null; },

    /** 本轮进度 */
    saveRoundProgress(data) { localStorage.setItem('dh_round', JSON.stringify(data)); },
    getRoundProgress() {
        try { const raw = localStorage.getItem('dh_round'); return raw ? JSON.parse(raw) : null; }
        catch (e) { return null; }
    },
    clearRoundProgress() { localStorage.removeItem('dh_round'); },

    // ========== 战斗记录 ==========

    /**
     * 保存一条战斗记录
     * @param {object} record - { heroId, heroName, monsterId, monsterName, result, turns, hpRemaining, deckSize }
     */
    saveBattleRecord(record) {
        const records = this.getBattleRecords();
        // 添加时间戳
        record.timestamp = Date.now();
        records.unshift(record);
        // 只保留最近 10 条
        if (records.length > 10) {
            records.length = 10;
        }
        localStorage.setItem(this.KEYS.RECORDS, JSON.stringify(records));
    },

    /** 获取所有战斗记录 */
    getBattleRecords() {
        try {
            const raw = localStorage.getItem(this.KEYS.RECORDS);
            return raw ? JSON.parse(raw) : [];
        } catch (e) {
            return [];
        }
    },

    /** 格式化时间戳 */
    formatTime(timestamp) {
        const d = new Date(timestamp);
        const pad = n => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    },
};
