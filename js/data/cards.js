/**
 * 卡牌数据系统 —— 牌库中心
 * 
 * 设计原则：
 * 1. 所有卡牌在此注册，CardLibrary 提供统一的查询接口
 * 2. 每张卡牌用 id 唯一标识
 * 3. 新增卡牌只需在 ALL_CARDS 数组中追加对象即可
 * 4. 卡牌效果通过 effect 字段描述，由 CombatEngine 解析执行
 */

// ===================== 效果类型枚举 =====================
const EffectType = Object.freeze({
    // 攻击类
    DEAL_DAMAGE:       'dealDamage',        // 造成伤害
    DEAL_DAMAGE_TIMES: 'dealDamageTimes',   // 多次造成伤害

    // 防御类
    GAIN_ARMOR:        'gainArmor',         // 获得护甲

    // 属性修改类
    GAIN_STRENGTH:     'gainStrength',      // 获得力量（+伤害）
    APPLY_WEAK:        'applyWeak',         // 施加虚弱（敌方伤害-25%）
    APPLY_VULNERABLE:  'applyVulnerable',   // 施加易伤（敌方受伤+50%）
    APPLY_BLEED:       'applyBleed',        // 施加流血（每回合掉血）

    // 资源类
    DRAW_CARDS:        'drawCards',         // 抽牌
    GAIN_ENERGY:       'gainEnergy',        // 获得能量

    // 回复类
    HEAL:              'heal',              // 回复生命

    // 特殊类
    DOUBLE_STRENGTH:   'doubleStrength',    // 力量翻倍
    LOSE_HP_GAIN_STR:  'loseHpGainStr',    // 失去生命获得力量
});

// ===================== 所有卡牌注册表 =====================
// 新增卡牌：在此数组中追加对象即可
const ALL_CARDS = [
    // ========== 通用基础卡牌 ==========
    {
        id: 'slash',
        name: '斩击',
        cost: 1,
        type: 'attack',
        description: '造成 6 点伤害',
        color: '#c0392b',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 6 }
        ],
        rarity: 'basic',
        heroRestriction: null,  // null = 所有英雄可用
    },
    {
        id: 'defend',
        name: '防御',
        cost: 1,
        type: 'defense',
        description: '获得 5 点护甲',
        color: '#2980b9',
        effects: [
            { type: EffectType.GAIN_ARMOR, value: 5 }
        ],
        rarity: 'basic',
        heroRestriction: null,
    },
    {
        id: 'heavy_strike',
        name: '重击',
        cost: 2,
        type: 'attack',
        description: '造成 10 点伤害',
        color: '#c0392b',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 10 }
        ],
        rarity: 'common',
        heroRestriction: null,
    },
    {
        id: 'battle_cry',
        name: '战吼',
        cost: 0,
        type: 'skill',
        description: '获得 2 点力量',
        color: '#8e44ad',
        effects: [
            { type: EffectType.GAIN_STRENGTH, value: 2 }
        ],
        rarity: 'common',
        heroRestriction: null,
    },
    {
        id: 'quick_slash',
        name: '迅斩',
        cost: 0,
        type: 'attack',
        description: '造成 3 点伤害',
        color: '#c0392b',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 3 }
        ],
        rarity: 'basic',
        heroRestriction: null,
    },
    {
        id: 'shield_wall',
        name: '盾墙',
        cost: 2,
        type: 'defense',
        description: '获得 10 点护甲',
        color: '#2980b9',
        effects: [
            { type: EffectType.GAIN_ARMOR, value: 10 }
        ],
        rarity: 'common',
        heroRestriction: null,
    },
    {
        id: 'war_stomp',
        name: '战争践踏',
        cost: 2,
        type: 'attack',
        description: '造成 8 点伤害，施加 1 层易伤',
        color: '#c0392b',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 8 },
            { type: EffectType.APPLY_VULNERABLE, value: 1 }
        ],
        rarity: 'common',
        heroRestriction: null,
    },
    {
        id: 'adrenaline',
        name: '肾上腺素',
        cost: 1,
        type: 'skill',
        description: '获得 1 点能量，抽 2 张牌',
        color: '#8e44ad',
        effects: [
            { type: EffectType.GAIN_ENERGY, value: 1 },
            { type: EffectType.DRAW_CARDS, value: 2 }
        ],
        rarity: 'uncommon',
        heroRestriction: null,
    },
    {
        id: 'tactical_retreat',
        name: '战术撤退',
        cost: 1,
        type: 'skill',
        description: '获得 4 点护甲，抽 1 张牌',
        color: '#8e44ad',
        effects: [
            { type: EffectType.GAIN_ARMOR, value: 4 },
            { type: EffectType.DRAW_CARDS, value: 1 }
        ],
        rarity: 'common',
        heroRestriction: null,
    },
    {
        id: 'rend',
        name: '撕裂',
        cost: 1,
        type: 'attack',
        description: '造成 4 点伤害，施加 2 层流血',
        color: '#c0392b',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 4 },
            { type: EffectType.APPLY_BLEED, value: 2 }
        ],
        rarity: 'common',
        heroRestriction: null,
    },
    {
        id: 'intimidate',
        name: '威吓',
        cost: 1,
        type: 'skill',
        description: '施加 2 层虚弱',
        color: '#8e44ad',
        effects: [
            { type: EffectType.APPLY_WEAK, value: 2 }
        ],
        rarity: 'common',
        heroRestriction: null,
    },
    {
        id: 'execute',
        name: '处决',
        cost: 3,
        type: 'attack',
        description: '造成 20 点伤害',
        color: '#c0392b',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 20 }
        ],
        rarity: 'rare',
        heroRestriction: null,
    },
    {
        id: 'fortify',
        name: '固守',
        cost: 3,
        type: 'defense',
        description: '获得 18 点护甲',
        color: '#2980b9',
        effects: [
            { type: EffectType.GAIN_ARMOR, value: 18 }
        ],
        rarity: 'rare',
        heroRestriction: null,
    },

    // ========== 血猎者专属卡牌 ==========
    {
        id: 'vampiric_blade',
        name: '吸血之刃',
        cost: 2,
        type: 'attack',
        description: '造成 8 点伤害，回复 4 点生命',
        color: '#e74c3c',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 8 },
            { type: EffectType.HEAL, value: 4 }
        ],
        rarity: 'uncommon',
        heroRestriction: 'blood_hunter',
    },
    {
        id: 'blood_fury',
        name: '血之狂怒',
        cost: 1,
        type: 'skill',
        description: '失去 3 点生命，获得 4 点力量',
        color: '#e74c3c',
        effects: [
            { type: EffectType.LOSE_HP_GAIN_STR, hpLoss: 3, strGain: 4 }
        ],
        rarity: 'uncommon',
        heroRestriction: 'blood_hunter',
    },
    {
        id: 'crimson_pact',
        name: '猩红契约',
        cost: 0,
        type: 'skill',
        description: '失去 2 点生命，抽 3 张牌',
        color: '#e74c3c',
        effects: [
            { type: EffectType.LOSE_HP_GAIN_STR, hpLoss: 2, strGain: 0, drawCards: 3 }
        ],
        rarity: 'rare',
        heroRestriction: 'blood_hunter',
    },
    {
        id: 'blood_drain',
        name: '血之汲取',
        cost: 2,
        type: 'attack',
        description: '造成 6 点伤害，回复等同于伤害的生命',
        color: '#e74c3c',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 6, lifesteal: true }
        ],
        rarity: 'rare',
        heroRestriction: 'blood_hunter',
    },

    // ========== 影刃专属卡牌 ==========
    {
        id: 'shadow_strike',
        name: '暗影突袭',
        cost: 1,
        type: 'attack',
        description: '造成 4 点伤害，抽 1 张牌',
        color: '#2c3e50',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 4 },
            { type: EffectType.DRAW_CARDS, value: 1 }
        ],
        rarity: 'uncommon',
        heroRestriction: 'shadow_blade',
    },
    {
        id: 'combo',
        name: '连击',
        cost: 2,
        type: 'attack',
        description: '造成 5 点伤害 2 次',
        color: '#2c3e50',
        effects: [
            { type: EffectType.DEAL_DAMAGE_TIMES, value: 5, times: 2 }
        ],
        rarity: 'uncommon',
        heroRestriction: 'shadow_blade',
    },
    {
        id: 'shadow_step',
        name: '影步',
        cost: 0,
        type: 'skill',
        description: '获得 2 点能量，抽 1 张牌',
        color: '#2c3e50',
        effects: [
            { type: EffectType.GAIN_ENERGY, value: 2 },
            { type: EffectType.DRAW_CARDS, value: 1 }
        ],
        rarity: 'rare',
        heroRestriction: 'shadow_blade',
    },
    {
        id: 'death_mark',
        name: '死亡标记',
        cost: 1,
        type: 'skill',
        description: '施加 3 层易伤',
        color: '#2c3e50',
        effects: [
            { type: EffectType.APPLY_VULNERABLE, value: 3 }
        ],
        rarity: 'rare',
        heroRestriction: 'shadow_blade',
    },

    // ========== 圣光猎手专属卡牌 ==========
    {
        id: 'holy_shield',
        name: '圣光护盾',
        cost: 1,
        type: 'defense',
        description: '获得 8 点护甲',
        color: '#f39c12',
        effects: [
            { type: EffectType.GAIN_ARMOR, value: 8 }
        ],
        rarity: 'uncommon',
        heroRestriction: 'light_hunter',
    },
    {
        id: 'purifying_light',
        name: '净化之光',
        cost: 2,
        type: 'attack',
        description: '造成 6 点伤害，获得 5 点护甲',
        color: '#f39c12',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 6 },
            { type: EffectType.GAIN_ARMOR, value: 5 }
        ],
        rarity: 'uncommon',
        heroRestriction: 'light_hunter',
    },
    {
        id: 'divine_blessing',
        name: '神圣祝福',
        cost: 1,
        type: 'skill',
        description: '回复 8 点生命',
        color: '#f39c12',
        effects: [
            { type: EffectType.HEAL, value: 8 }
        ],
        rarity: 'rare',
        heroRestriction: 'light_hunter',
    },
    {
        id: 'radiant_burst',
        name: '圣光爆发',
        cost: 3,
        type: 'attack',
        description: '造成 14 点伤害，回复 6 点生命',
        color: '#f39c12',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 14 },
            { type: EffectType.HEAL, value: 6 }
        ],
        rarity: 'rare',
        heroRestriction: 'light_hunter',
    },
];

// ===================== 卡牌库接口 =====================
const CardLibrary = {
    _cards: {},

    /** 初始化：建立 id -> card 索引 */
    init() {
        this._cards = {};
        ALL_CARDS.forEach(card => {
            this._cards[card.id] = card;
        });
    },

    /** 根据 id 获取卡牌 */
    getCard(id) {
        const card = this._cards[id];
        if (!card) throw new Error(`卡牌不存在: ${id}`);
        // 返回深拷贝，避免修改原始数据
        return JSON.parse(JSON.stringify(card));
    },

    /** 获取所有卡牌 */
    getAllCards() {
        return ALL_CARDS.map(c => JSON.parse(JSON.stringify(c)));
    },

    /** 获取指定英雄可用的卡牌 */
    getCardsForHero(heroId) {
        return ALL_CARDS
            .filter(c => c.heroRestriction === null || c.heroRestriction === heroId)
            .map(c => JSON.parse(JSON.stringify(c)));
    },

    /** 根据稀有度筛选 */
    getCardsByRarity(rarity) {
        return ALL_CARDS
            .filter(c => c.rarity === rarity)
            .map(c => JSON.parse(JSON.stringify(c)));
    },

    /** 
     * 构建初始牌组
     * 返回卡牌 ID 数组，表示牌组构成
     */
    buildStarterDeck(heroId) {
        // 通用基础卡牌
        const deck = [
            'slash', 'slash', 'slash', 'slash', 'slash',
            'defend', 'defend', 'defend', 'defend',
            'quick_slash',
        ];

        // 英雄专属卡牌
        if (heroId === 'blood_hunter') {
            deck.push('vampiric_blade', 'blood_fury');
        } else if (heroId === 'shadow_blade') {
            deck.push('shadow_strike', 'combo');
        } else if (heroId === 'light_hunter') {
            deck.push('holy_shield', 'purifying_light');
        }

        return deck;
    },

    /** 获取所有卡牌 ID 列表（方便遍历） */
    getAllCardIds() {
        return ALL_CARDS.map(c => c.id);
    },

    /**
     * 获取卡牌升级后的完整描述（数字直接替换为升级值）
     */
    getUpgradedDescription(card, upgradeLv) {
        if (!upgradeLv || upgradeLv <= 0) return card.description;

        let desc = card.description;
        // 按效果顺序，逐个替换描述中的数字
        for (const effect of card.effects) {
            if (effect.value === undefined) continue;
            const isSkillLike = (
                effect.type === EffectType.GAIN_STRENGTH ||
                effect.type === EffectType.APPLY_WEAK ||
                effect.type === EffectType.APPLY_VULNERABLE ||
                effect.type === EffectType.APPLY_BLEED ||
                effect.type === EffectType.DRAW_CARDS ||
                effect.type === EffectType.GAIN_ENERGY
            );
            const perLevel = isSkillLike ? 1 : 2;
            const newValue = effect.value + upgradeLv * perLevel;
            // 替换第一个匹配的数字
            desc = desc.replace(/\d+/, String(newValue));
        }
        return desc;
    },

    /**
     * 获取卡牌升级后的效果加成值（用于徽章显示）
     */
    getUpgradeBonus(card, upgradeLv) {
        if (!upgradeLv || upgradeLv <= 0) return { bonus: 0, desc: '' };
        const firstEffect = card.effects[0];
        if (!firstEffect || firstEffect.value === undefined) return { bonus: 0, desc: '' };

        const isSkillLike = (
            firstEffect.type === EffectType.GAIN_STRENGTH ||
            firstEffect.type === EffectType.APPLY_WEAK ||
            firstEffect.type === EffectType.APPLY_VULNERABLE ||
            firstEffect.type === EffectType.APPLY_BLEED ||
            firstEffect.type === EffectType.DRAW_CARDS ||
            firstEffect.type === EffectType.GAIN_ENERGY
        );
        const perLevel = isSkillLike ? 1 : 2;
        const totalBonus = upgradeLv * perLevel;

        return { bonus: totalBonus, desc: `+${totalBonus}` };
    },
};

// 自动初始化
CardLibrary.init();
