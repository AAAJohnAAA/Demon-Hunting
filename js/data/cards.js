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
    DEAL_DAMAGE_ALL:   'dealDamageAll',     // AOE：对所有敌方造成伤害
    DEAL_DAMAGE_PIERCE:'dealDamagePierce',  // 穿刺：无视护甲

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

    // 装备类
    EQUIP:             'equip',             // 装备武器/护具

    // 随从类
    SUMMON_MINION:     'summonMinion',      // 召唤随从

    // v2.1 新增
    REDUCE_STRENGTH:   'reduceStrength',    // 降低敌方力量
    CONVERT_ARMOR:     'convertArmor',      // 消耗护甲转化为力量
    SACRIFICE_MINION:  'sacrificeMinion',   // 牺牲随从获得力量
    HEAL_MINIONS:      'healMinions',       // 治疗所有友方随从
    MIND_CONTROL:      'mindControl',       // 控制敌方随从
});

// ===================== 所有卡牌注册表 =====================
// 分类：⚔️攻击 🛡️防御 ✨功能
// 新增卡牌：在此数组中追加对象即可
const ALL_CARDS = [
    // ==================== ⚔️ 攻击类（通用） ====================
    {
        id: 'quick_slash',
        name: '迅斩',        cost: 0, type: 'attack',
        description: '造成 3 点伤害', color: '#c0392b',
        effects: [{ type: EffectType.DEAL_DAMAGE, value: 3 }],
        rarity: 'basic', heroRestriction: null,
    },
    {
        id: 'slash',
        name: '斩击',        cost: 1, type: 'attack',
        description: '造成 6 点伤害', color: '#c0392b',
        effects: [{ type: EffectType.DEAL_DAMAGE, value: 6 }],
        rarity: 'basic', heroRestriction: null,
    },
    {
        id: 'precise_strike',
        name: '精准打击',    cost: 1, type: 'attack',
        description: '造成 7 点伤害', color: '#c0392b',
        effects: [{ type: EffectType.DEAL_DAMAGE, value: 7 }],
        rarity: 'common', heroRestriction: null,
    },
    {
        id: 'double_slash',
        name: '二连斩',      cost: 1, type: 'attack',
        description: '造成 3 点伤害 2 次', color: '#c0392b',
        effects: [{ type: EffectType.DEAL_DAMAGE_TIMES, value: 3, times: 2 }],
        rarity: 'common', heroRestriction: null,
    },
    {
        id: 'armor_break',
        name: '破甲',        cost: 1, type: 'attack',
        description: '造成 4 点伤害，施加 1 层易伤', color: '#c0392b',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 4 },
            { type: EffectType.APPLY_VULNERABLE, value: 1 }
        ], rarity: 'common', heroRestriction: null,
    },
    {
        id: 'rend',
        name: '撕裂',        cost: 1, type: 'attack',
        description: '造成 4 点伤害，施加 2 层流血', color: '#c0392b',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 4 },
            { type: EffectType.APPLY_BLEED, value: 2 }
        ], rarity: 'common', heroRestriction: null,
    },
    {
        id: 'whirlwind',
        name: '旋风斩',      cost: 2, type: 'attack',
        description: '造成 4 点伤害 2 次', color: '#c0392b',
        effects: [{ type: EffectType.DEAL_DAMAGE_TIMES, value: 4, times: 2 }],
        rarity: 'common', heroRestriction: null,
    },
    {
        id: 'heavy_strike',
        name: '重击',        cost: 2, type: 'attack',
        description: '造成 10 点伤害', color: '#c0392b',
        effects: [{ type: EffectType.DEAL_DAMAGE, value: 10 }],
        rarity: 'common', heroRestriction: null,
    },
    {
        id: 'war_stomp',
        name: '战争践踏',    cost: 2, type: 'attack',
        description: '造成 8 点伤害，施加 1 层易伤', color: '#c0392b',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 8 },
            { type: EffectType.APPLY_VULNERABLE, value: 1 }
        ], rarity: 'common', heroRestriction: null,
    },
    {
        id: 'flame_slash',
        name: '烈焰斩',      cost: 2, type: 'attack',
        description: '造成 9 点伤害，施加 1 层流血', color: '#c0392b',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 9 },
            { type: EffectType.APPLY_BLEED, value: 1 }
        ], rarity: 'common', heroRestriction: null,
    },
    {
        id: 'heavy_smash',
        name: '猛击',        cost: 2, type: 'attack',
        description: '造成 12 点伤害', color: '#c0392b',
        effects: [{ type: EffectType.DEAL_DAMAGE, value: 12 }],
        rarity: 'uncommon', heroRestriction: null,
    },
    {
        id: 'counter',
        name: '反击',        cost: 2, type: 'attack',
        description: '获得 6 点护甲，造成 4 点伤害', color: '#c0392b',
        effects: [
            { type: EffectType.GAIN_ARMOR, value: 6 },
            { type: EffectType.DEAL_DAMAGE, value: 4 }
        ], rarity: 'uncommon', heroRestriction: null,
    },
    {
        id: 'lethal_strike',
        name: '致命一击',    cost: 3, type: 'attack',
        description: '造成 15 点伤害，施加 2 层易伤', color: '#c0392b',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 15 },
            { type: EffectType.APPLY_VULNERABLE, value: 2 }
        ], rarity: 'rare', heroRestriction: null,
    },
    {
        id: 'execute',
        name: '处决',        cost: 3, type: 'attack',
        description: '造成 20 点伤害', color: '#c0392b',
        effects: [{ type: EffectType.DEAL_DAMAGE, value: 20 }],
        rarity: 'rare', heroRestriction: null,
    },

    // ==================== 🌪️ AOE类（通用，无需指定目标） ====================
    {
        id: 'whirlwind_slash',
        name: '旋风击',      cost: 1, type: 'attack',
        description: '对所有敌方造成 3 点伤害', color: '#c0392b',
        effects: [{ type: EffectType.DEAL_DAMAGE_ALL, value: 3 }],
        rarity: 'common', heroRestriction: null,
    },
    {
        id: 'flame_storm',
        name: '烈焰风暴',    cost: 2, type: 'attack',
        description: '对所有敌方造成 5 点伤害', color: '#c0392b',
        effects: [{ type: EffectType.DEAL_DAMAGE_ALL, value: 5 }],
        rarity: 'uncommon', heroRestriction: null,
    },
    {
        id: 'plague',
        name: '瘟疫',        cost: 2, type: 'skill',
        description: '对所有敌方施加 2 层流血', color: '#8e44ad',
        effects: [{ type: EffectType.APPLY_BLEED, value: 2 }],
        rarity: 'uncommon', heroRestriction: null, noTarget: true,
    },

    // ==================== 🎯 指定目标类（通用） ====================
    {
        id: 'snipe',
        name: '狙击',        cost: 1, type: 'attack',
        description: '造成 8 点伤害（只能对魔兽）', color: '#c0392b',
        effects: [{ type: EffectType.DEAL_DAMAGE, value: 8 }],
        rarity: 'common', heroRestriction: null, validTargets: 'monster',
    },
    {
        id: 'sweep',
        name: '清扫',        cost: 1, type: 'attack',
        description: '造成 6 点伤害（只能对随从）', color: '#c0392b',
        effects: [{ type: EffectType.DEAL_DAMAGE, value: 6 }],
        rarity: 'common', heroRestriction: null, validTargets: 'minion',
    },

    // ==================== � 保留类（通用，回合结束不弃牌） ====================
    {
        id: 'charged_slash',
        name: '蓄力斩',      cost: 1, type: 'attack',
        description: '造成 5 点伤害（保留）', color: '#c0392b',
        effects: [{ type: EffectType.DEAL_DAMAGE, value: 5 }],
        rarity: 'common', heroRestriction: null, retain: true,
    },
    {
        id: 'meditation_shield',
        name: '冥想盾',      cost: 1, type: 'defense',
        description: '获得 5 点护甲（保留）', color: '#2980b9',
        effects: [{ type: EffectType.GAIN_ARMOR, value: 5 }],
        rarity: 'common', heroRestriction: null, retain: true,
    },
    {
        id: 'inspire',
        name: '振奋',        cost: 1, type: 'skill',
        description: '获得 2 点力量（保留）', color: '#8e44ad',
        effects: [{ type: EffectType.GAIN_STRENGTH, value: 2 }],
        rarity: 'uncommon', heroRestriction: null, retain: true,
    },

    // ==================== 🏹 穿刺类（通用，无视护甲） ====================
    {
        id: 'piercing_arrow',
        name: '穿甲箭',      cost: 1, type: 'attack',
        description: '造成 6 点无视护甲伤害', color: '#e67e22',
        effects: [{ type: EffectType.DEAL_DAMAGE_PIERCE, value: 6 }],
        rarity: 'common', heroRestriction: null,
    },
    {
        id: 'armor_breaker',
        name: '破甲击',      cost: 2, type: 'attack',
        description: '造成 10 点无视护甲伤害', color: '#e67e22',
        effects: [{ type: EffectType.DEAL_DAMAGE_PIERCE, value: 10 }],
        rarity: 'uncommon', heroRestriction: null,
    },

    // ==================== 🎯 特殊效果（通用） ====================
    {
        id: 'sword_dance',
        name: '剑舞',        cost: 2, type: 'attack',
        description: '造成 4 点伤害 3 次', color: '#c0392b',
        effects: [{ type: EffectType.DEAL_DAMAGE_TIMES, value: 4, times: 3 }],
        rarity: 'uncommon', heroRestriction: null,
    },
    {
        id: 'multi_shot',
        name: '多重射击',    cost: 2, type: 'attack',
        description: '造成 3 点伤害 3 次', color: '#c0392b',
        effects: [{ type: EffectType.DEAL_DAMAGE_TIMES, value: 3, times: 3 }],
        rarity: 'common', heroRestriction: null,
    },
    {
        id: 'execute_blow',
        name: '斩杀',        cost: 2, type: 'attack',
        description: '造成 8 点伤害，若目标 HP 低于一半则翻倍', color: '#c0392b',
        effects: [{ type: EffectType.DEAL_DAMAGE, value: 8, executeThreshold: 0.5 }],
        rarity: 'rare', heroRestriction: null,
    },
    {
        id: 'iron_wall_retain',
        name: '铁壁防御',    cost: 2, type: 'defense',
        description: '获得 8 点护甲（保留）', color: '#2980b9',
        effects: [{ type: EffectType.GAIN_ARMOR, value: 8 }],
        rarity: 'uncommon', heroRestriction: null, retain: true,
    },

    // ==================== 🩸 血猎者新增 ====================
    {
        id: 'blood_boil',
        name: '血沸',        cost: 1, type: 'skill',
        description: '获得 3 点力量，失去 2 点生命（保留）', color: '#e74c3c',
        effects: [{ type: EffectType.LOSE_HP_GAIN_STR, hpLoss: 2, strGain: 3 }],
        rarity: 'uncommon', heroRestriction: 'blood_hunter', retain: true,
    },

    // ==================== 🗡️ 影刃新增 ====================
    {
        id: 'shadow_poison',
        name: '暗影毒刃',    cost: 1, type: 'skill',
        description: '施加 2 层流血，抽 1 张牌', color: '#2c3e50',
        effects: [
            { type: EffectType.APPLY_BLEED, value: 2 },
            { type: EffectType.DRAW_CARDS, value: 1 }
        ], rarity: 'uncommon', heroRestriction: 'shadow_blade',
    },

    // ==================== ✨ 圣光猎手新增 ====================
    {
        id: 'holy_judgment',
        name: '圣光审判',    cost: 2, type: 'attack',
        description: '造成 6 点伤害，回复 3 点生命', color: '#f39c12',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 6 },
            { type: EffectType.HEAL, value: 3 }
        ], rarity: 'uncommon', heroRestriction: 'light_hunter',
    },

    // ==================== �🛡️ 防御类（通用） ====================
    {
        id: 'defend',
        name: '防御',        cost: 1, type: 'defense',
        description: '获得 5 点护甲', color: '#2980b9',
        effects: [{ type: EffectType.GAIN_ARMOR, value: 5 }],
        rarity: 'basic', heroRestriction: null,
    },
    {
        id: 'parry',
        name: '招架',        cost: 1, type: 'defense',
        description: '获得 7 点护甲', color: '#2980b9',
        effects: [{ type: EffectType.GAIN_ARMOR, value: 7 }],
        rarity: 'basic', heroRestriction: null,
    },
    {
        id: 'holy_shield_gen',
        name: '圣盾',        cost: 1, type: 'defense',
        description: '获得 8 点护甲', color: '#2980b9',
        effects: [{ type: EffectType.GAIN_ARMOR, value: 8 }],
        rarity: 'common', heroRestriction: null,
    },
    {
        id: 'dodge',
        name: '闪避',        cost: 1, type: 'defense',
        description: '获得 6 点护甲，抽 1 张牌', color: '#2980b9',
        effects: [
            { type: EffectType.GAIN_ARMOR, value: 6 },
            { type: EffectType.DRAW_CARDS, value: 1 }
        ], rarity: 'common', heroRestriction: null,
    },
    {
        id: 'shield_wall',
        name: '盾墙',        cost: 2, type: 'defense',
        description: '获得 10 点护甲', color: '#2980b9',
        effects: [{ type: EffectType.GAIN_ARMOR, value: 10 }],
        rarity: 'common', heroRestriction: null,
    },
    {
        id: 'iron_wall',
        name: '铁壁',        cost: 2, type: 'defense',
        description: '获得 12 点护甲', color: '#2980b9',
        effects: [{ type: EffectType.GAIN_ARMOR, value: 12 }],
        rarity: 'uncommon', heroRestriction: null,
    },
    {
        id: 'iron_will',
        name: '钢铁意志',    cost: 2, type: 'defense',
        description: '获得 8 点护甲，获得 2 点力量', color: '#2980b9',
        effects: [
            { type: EffectType.GAIN_ARMOR, value: 8 },
            { type: EffectType.GAIN_STRENGTH, value: 2 }
        ], rarity: 'uncommon', heroRestriction: null,
    },
    {
        id: 'fortify',
        name: '固守',        cost: 3, type: 'defense',
        description: '获得 18 点护甲', color: '#2980b9',
        effects: [{ type: EffectType.GAIN_ARMOR, value: 18 }],
        rarity: 'rare', heroRestriction: null,
    },

    // ==================== ✨ 功能类（通用） ====================
    {
        id: 'battle_cry',
        name: '战吼',        cost: 0, type: 'skill',
        description: '获得 2 点力量', color: '#8e44ad',
        effects: [{ type: EffectType.GAIN_STRENGTH, value: 2 }],
        rarity: 'common', heroRestriction: null,
    },
    {
        id: 'prepare',
        name: '备战',        cost: 0, type: 'skill',
        description: '获得 1 点能量', color: '#8e44ad',
        effects: [{ type: EffectType.GAIN_ENERGY, value: 1 }],
        rarity: 'common', heroRestriction: null,
    },
    {
        id: 'energy_surge',
        name: '能量涌动',    cost: 0, type: 'skill',
        description: '获得 2 点能量', color: '#8e44ad',
        effects: [{ type: EffectType.GAIN_ENERGY, value: 2 }],
        rarity: 'uncommon', heroRestriction: null,
    },
    {
        id: 'fighting_spirit',
        name: '战意',        cost: 0, type: 'skill',
        description: '力量翻倍', color: '#8e44ad',
        effects: [{ type: EffectType.DOUBLE_STRENGTH }],
        rarity: 'rare', heroRestriction: null,
    },
    {
        id: 'intimidate',
        name: '威吓',        cost: 1, type: 'skill',
        description: '施加 2 层虚弱', color: '#8e44ad',
        effects: [{ type: EffectType.APPLY_WEAK, value: 2 }],
        rarity: 'common', heroRestriction: null,
    },
    {
        id: 'weakness_sense',
        name: '弱点感知',    cost: 1, type: 'skill',
        description: '施加 2 层易伤，施加 1 层虚弱', color: '#8e44ad',
        effects: [
            { type: EffectType.APPLY_VULNERABLE, value: 2 },
            { type: EffectType.APPLY_WEAK, value: 1 }
        ], rarity: 'uncommon', heroRestriction: null,
    },
    {
        id: 'poison_blade',
        name: '毒刃',        cost: 1, type: 'skill',
        description: '施加 3 层流血', color: '#8e44ad',
        effects: [{ type: EffectType.APPLY_BLEED, value: 3 }],
        rarity: 'uncommon', heroRestriction: null,
    },
    {
        id: 'adrenaline',
        name: '肾上腺素',    cost: 1, type: 'skill',
        description: '获得 1 点能量，抽 2 张牌', color: '#8e44ad',
        effects: [
            { type: EffectType.GAIN_ENERGY, value: 1 },
            { type: EffectType.DRAW_CARDS, value: 2 }
        ], rarity: 'uncommon', heroRestriction: null,
    },
    {
        id: 'tactical_retreat',
        name: '战术撤退',    cost: 1, type: 'skill',
        description: '获得 4 点护甲，抽 1 张牌', color: '#8e44ad',
        effects: [
            { type: EffectType.GAIN_ARMOR, value: 4 },
            { type: EffectType.DRAW_CARDS, value: 1 }
        ], rarity: 'common', heroRestriction: null,
    },
    {
        id: 'insight',
        name: '洞察',        cost: 1, type: 'skill',
        description: '抽 3 张牌', color: '#8e44ad',
        effects: [{ type: EffectType.DRAW_CARDS, value: 3 }],
        rarity: 'uncommon', heroRestriction: null,
    },
    {
        id: 'meditation',
        name: '冥想',        cost: 1, type: 'skill',
        description: '获得 1 点能量，抽 3 张牌', color: '#8e44ad',
        effects: [
            { type: EffectType.GAIN_ENERGY, value: 1 },
            { type: EffectType.DRAW_CARDS, value: 3 }
        ], rarity: 'rare', heroRestriction: null,
    },
    {
        id: 'blood_rage',
        name: '血怒',        cost: 1, type: 'skill',
        description: '失去 2 点生命，获得 3 点力量', color: '#8e44ad',
        effects: [
            { type: EffectType.LOSE_HP_GAIN_STR, hpLoss: 2, strGain: 3 }
        ], rarity: 'uncommon', heroRestriction: null,
    },
    {
        id: 'frenzy',
        name: '狂暴',        cost: 2, type: 'skill',
        description: '获得 4 点力量', color: '#8e44ad',
        effects: [{ type: EffectType.GAIN_STRENGTH, value: 4 }],
        rarity: 'uncommon', heroRestriction: null,
    },
    {
        id: 'tactician',
        name: '战术大师',    cost: 2, type: 'skill',
        description: '抽 4 张牌', color: '#8e44ad',
        effects: [{ type: EffectType.DRAW_CARDS, value: 4 }],
        rarity: 'rare', heroRestriction: null,
    },

    // ==================== 🩸 血猎者专属 ====================
    {
        id: 'blood_fury',
        name: '血之狂怒',    cost: 1, type: 'skill',
        description: '失去 3 点生命，获得 4 点力量', color: '#e74c3c',
        effects: [{ type: EffectType.LOSE_HP_GAIN_STR, hpLoss: 3, strGain: 4 }],
        rarity: 'uncommon', heroRestriction: 'blood_hunter',
    },
    {
        id: 'bloodthirst',
        name: '嗜血',        cost: 1, type: 'attack',
        description: '造成 5 点伤害，回复 3 点生命', color: '#e74c3c',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 5 },
            { type: EffectType.HEAL, value: 3 }
        ], rarity: 'uncommon', heroRestriction: 'blood_hunter',
    },
    {
        id: 'life_drain',
        name: '生命汲取',    cost: 1, type: 'attack',
        description: '造成 3 点伤害，回复 3 点生命', color: '#e74c3c',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 3 },
            { type: EffectType.HEAL, value: 3 }
        ], rarity: 'common', heroRestriction: 'blood_hunter',
    },
    {
        id: 'crimson_pact',
        name: '猩红契约',    cost: 0, type: 'skill',
        description: '失去 2 点生命，抽 3 张牌', color: '#e74c3c',
        effects: [{ type: EffectType.LOSE_HP_GAIN_STR, hpLoss: 2, strGain: 0, drawCards: 3 }],
        rarity: 'rare', heroRestriction: 'blood_hunter',
    },
    {
        id: 'vampiric_blade',
        name: '吸血之刃',    cost: 2, type: 'attack',
        description: '造成 8 点伤害，回复 4 点生命', color: '#e74c3c',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 8 },
            { type: EffectType.HEAL, value: 4 }
        ], rarity: 'uncommon', heroRestriction: 'blood_hunter',
    },
    {
        id: 'blood_drain',
        name: '血之汲取',    cost: 2, type: 'attack',
        description: '造成 6 点伤害，回复等同于伤害的生命', color: '#e74c3c',
        effects: [{ type: EffectType.DEAL_DAMAGE, value: 6, lifesteal: true }],
        rarity: 'rare', heroRestriction: 'blood_hunter',
    },
    {
        id: 'blood_sacrifice',
        name: '血祭',        cost: 2, type: 'skill',
        description: '失去 4 点生命，获得 6 点力量', color: '#e74c3c',
        effects: [{ type: EffectType.LOSE_HP_GAIN_STR, hpLoss: 4, strGain: 6 }],
        rarity: 'rare', heroRestriction: 'blood_hunter',
    },
    {
        id: 'blood_pact',
        name: '血之契约',    cost: 3, type: 'skill',
        description: '失去 5 点生命，获得 8 点力量', color: '#e74c3c',
        effects: [{ type: EffectType.LOSE_HP_GAIN_STR, hpLoss: 5, strGain: 8 }],
        rarity: 'rare', heroRestriction: 'blood_hunter',
    },

    // ==================== 🗡️ 影刃专属 ====================
    {
        id: 'shadow_strike',
        name: '暗影突袭',    cost: 1, type: 'attack',
        description: '造成 4 点伤害，抽 1 张牌', color: '#2c3e50',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 4 },
            { type: EffectType.DRAW_CARDS, value: 1 }
        ], rarity: 'uncommon', heroRestriction: 'shadow_blade',
    },
    {
        id: 'weak_point',
        name: '弱点打击',    cost: 1, type: 'attack',
        description: '造成 3 点伤害，施加 2 层易伤', color: '#2c3e50',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 3 },
            { type: EffectType.APPLY_VULNERABLE, value: 2 }
        ], rarity: 'uncommon', heroRestriction: 'shadow_blade',
    },
    {
        id: 'shadow_evade',
        name: '暗影闪避',    cost: 1, type: 'skill',
        description: '获得 3 点护甲，抽 2 张牌', color: '#2c3e50',
        effects: [
            { type: EffectType.GAIN_ARMOR, value: 3 },
            { type: EffectType.DRAW_CARDS, value: 2 }
        ], rarity: 'uncommon', heroRestriction: 'shadow_blade',
    },
    {
        id: 'smoke_bomb',
        name: '烟雾弹',      cost: 1, type: 'skill',
        description: '获得 3 点护甲，施加 1 层虚弱', color: '#2c3e50',
        effects: [
            { type: EffectType.GAIN_ARMOR, value: 3 },
            { type: EffectType.APPLY_WEAK, value: 1 }
        ], rarity: 'common', heroRestriction: 'shadow_blade',
    },
    {
        id: 'death_mark',
        name: '死亡标记',    cost: 1, type: 'skill',
        description: '施加 3 层易伤', color: '#2c3e50',
        effects: [{ type: EffectType.APPLY_VULNERABLE, value: 3 }],
        rarity: 'rare', heroRestriction: 'shadow_blade',
    },
    {
        id: 'shadow_step',
        name: '影步',        cost: 0, type: 'skill',
        description: '获得 2 点能量，抽 1 张牌', color: '#2c3e50',
        effects: [
            { type: EffectType.GAIN_ENERGY, value: 2 },
            { type: EffectType.DRAW_CARDS, value: 1 }
        ], rarity: 'rare', heroRestriction: 'shadow_blade',
    },
    {
        id: 'combo',
        name: '连击',        cost: 2, type: 'attack',
        description: '造成 5 点伤害 2 次', color: '#2c3e50',
        effects: [{ type: EffectType.DEAL_DAMAGE_TIMES, value: 5, times: 2 }],
        rarity: 'uncommon', heroRestriction: 'shadow_blade',
    },
    {
        id: 'assassinate',
        name: '暗杀',        cost: 2, type: 'attack',
        description: '造成 10 点伤害', color: '#2c3e50',
        effects: [{ type: EffectType.DEAL_DAMAGE, value: 10 }],
        rarity: 'rare', heroRestriction: 'shadow_blade',
    },

    // ==================== ✨ 圣光猎手专属 ====================
    {
        id: 'holy_shield',
        name: '圣光护盾',    cost: 1, type: 'defense',
        description: '获得 8 点护甲', color: '#f39c12',
        effects: [{ type: EffectType.GAIN_ARMOR, value: 8 }],
        rarity: 'uncommon', heroRestriction: 'light_hunter',
    },
    {
        id: 'divine_blessing',
        name: '神圣祝福',    cost: 1, type: 'skill',
        description: '回复 8 点生命', color: '#f39c12',
        effects: [{ type: EffectType.HEAL, value: 8 }],
        rarity: 'rare', heroRestriction: 'light_hunter',
    },
    {
        id: 'smite',
        name: '惩击',        cost: 1, type: 'attack',
        description: '造成 8 点伤害', color: '#f39c12',
        effects: [{ type: EffectType.DEAL_DAMAGE, value: 8 }],
        rarity: 'uncommon', heroRestriction: 'light_hunter',
    },
    {
        id: 'purifying_light',
        name: '净化之光',    cost: 2, type: 'attack',
        description: '造成 6 点伤害，获得 5 点护甲', color: '#f39c12',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 6 },
            { type: EffectType.GAIN_ARMOR, value: 5 }
        ], rarity: 'uncommon', heroRestriction: 'light_hunter',
    },
    {
        id: 'holy_heal',
        name: '圣疗',        cost: 2, type: 'skill',
        description: '回复 12 点生命', color: '#f39c12',
        effects: [{ type: EffectType.HEAL, value: 12 }],
        rarity: 'rare', heroRestriction: 'light_hunter',
    },
    {
        id: 'holy_shield_greater',
        name: '圣光之盾',    cost: 2, type: 'defense',
        description: '获得 10 点护甲，回复 4 点生命', color: '#f39c12',
        effects: [
            { type: EffectType.GAIN_ARMOR, value: 10 },
            { type: EffectType.HEAL, value: 4 }
        ], rarity: 'rare', heroRestriction: 'light_hunter',
    },
    {
        id: 'holy_fire',
        name: '神圣之火',    cost: 2, type: 'attack',
        description: '造成 8 点伤害，获得 4 点护甲', color: '#f39c12',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 8 },
            { type: EffectType.GAIN_ARMOR, value: 4 }
        ], rarity: 'uncommon', heroRestriction: 'light_hunter',
    },
    {
        id: 'radiant_burst',
        name: '圣光爆发',    cost: 3, type: 'attack',
        description: '造成 14 点伤害，回复 6 点生命', color: '#f39c12',
        effects: [
            { type: EffectType.DEAL_DAMAGE, value: 14 },
            { type: EffectType.HEAL, value: 6 }
        ], rarity: 'rare', heroRestriction: 'light_hunter',
    },
    // ==================== 🔧 装备类（通用） ====================
    {
        id: 'holy_sword',
        name: '圣光长剑',    cost: 2, type: 'equipment',
        description: '装备：攻击力 +2，耐久 3 回合', color: '#f1c40f',
        effects: [{ type: EffectType.EQUIP, equipType: 'weapon', effect: 'strength', value: 2, durability: 3 }],
        rarity: 'uncommon', heroRestriction: null,
    },
    {
        id: 'frost_barrier',
        name: '寒冰屏障',    cost: 2, type: 'equipment',
        description: '装备：免疫伤害，耐久 2 回合', color: '#3498db',
        effects: [{ type: EffectType.EQUIP, equipType: 'armor', effect: 'immune', durability: 2 }],
        rarity: 'rare', heroRestriction: null,
    },
    {
        id: 'vine_armor',
        name: '藤甲盔',      cost: 2, type: 'equipment',
        description: '装备：受伤减半，耐久 3 回合', color: '#27ae60',
        effects: [{ type: EffectType.EQUIP, equipType: 'armor', effect: 'damageHalved', durability: 3 }],
        rarity: 'uncommon', heroRestriction: null,
    },
    {
        id: 'spiked_shield',
        name: '尖刺盾牌',    cost: 1, type: 'equipment',
        description: '装备：荆棘 +2，耐久 3 回合', color: '#e67e22',
        effects: [{ type: EffectType.EQUIP, equipType: 'armor', effect: 'thorns', value: 2, durability: 3 }],
        rarity: 'common', heroRestriction: null,
    },
    {
        id: 'energy_amulet',
        name: '能量护符',    cost: 1, type: 'equipment',
        description: '装备：每回合 +1 能量，耐久 3 回合', color: '#9b59b6',
        effects: [{ type: EffectType.EQUIP, equipType: 'accessory', effect: 'energyPerTurn', value: 1, durability: 3 }],
        rarity: 'uncommon', heroRestriction: null,
    },
    {
        id: 'berserker_axe',
        name: '狂战士之斧',  cost: 3, type: 'equipment',
        description: '装备：攻击力 +4，耐久 3 回合', color: '#e74c3c',
        effects: [{ type: EffectType.EQUIP, equipType: 'weapon', effect: 'strength', value: 4, durability: 3 }],
        rarity: 'rare', heroRestriction: null,
    },

    // ==================== 🐾 随从类（召唤随从助战） ====================
    {
        id: 'summon_spirit_wolf',
        name: '召唤灵狼',    cost: 1, type: 'skill',
        description: '召唤一只灵狼（8HP，3攻）', color: '#7f8c8d',
        effects: [{ type: EffectType.SUMMON_MINION, minionId: 'spirit_wolf' }],
        rarity: 'common', heroRestriction: null, noTarget: true,
    },
    {
        id: 'summon_stone_golem',
        name: '召唤石魔像',  cost: 2, type: 'skill',
        description: '召唤石魔像（14HP，2攻，嘲讽）', color: '#95a5a6',
        effects: [{ type: EffectType.SUMMON_MINION, minionId: 'stone_golem' }],
        rarity: 'common', heroRestriction: null, noTarget: true,
    },
    {
        id: 'summon_fire_elemental',
        name: '召唤火元素',  cost: 2, type: 'skill',
        description: '召唤火元素（6HP，6攻）', color: '#d35400',
        effects: [{ type: EffectType.SUMMON_MINION, minionId: 'fire_elemental' }],
        rarity: 'uncommon', heroRestriction: null, noTarget: true,
    },
    {
        id: 'summon_phantom',
        name: '召唤幻影',    cost: 3, type: 'skill',
        description: '召唤幻影刺客（5HP，8攻）', color: '#8e44ad',
        effects: [{ type: EffectType.SUMMON_MINION, minionId: 'phantom' }],
        rarity: 'uncommon', heroRestriction: null, noTarget: true,
    },
    {
        id: 'summon_guardian',
        name: '召唤守护者',  cost: 3, type: 'skill',
        description: '召唤守护者（16HP，1攻，嘲讽）', color: '#2980b9',
        effects: [{ type: EffectType.SUMMON_MINION, minionId: 'guardian' }],
        rarity: 'rare', heroRestriction: null, noTarget: true,
    },
    {
        id: 'summon_blood_beast',
        name: '召唤血兽',    cost: 3, type: 'skill',
        description: '召唤血兽（10HP，5攻，吸血）', color: '#c0392b',
        effects: [{ type: EffectType.SUMMON_MINION, minionId: 'blood_beast' }],
        rarity: 'rare', heroRestriction: 'blood_hunter', noTarget: true,
    },
    {
        id: 'summon_shadow_stalker',
        name: '暗影召唤',    cost: 3, type: 'skill',
        description: '召唤暗影潜行者（7HP，7攻）', color: '#2c3e50',
        effects: [{ type: EffectType.SUMMON_MINION, minionId: 'shadow_stalker' }],
        rarity: 'rare', heroRestriction: 'shadow_blade', noTarget: true,
    },
    {
        id: 'summon_light_warden',
        name: '圣光召唤',    cost: 3, type: 'skill',
        description: '召唤圣光守卫（12HP，3攻，嘲讽+回合末回复）', color: '#f1c40f',
        effects: [{ type: EffectType.SUMMON_MINION, minionId: 'light_warden' }],
        rarity: 'rare', heroRestriction: 'light_hunter', noTarget: true,
    },

    // ==================== v2.1 新增 ====================
    {
        id: 'curse',
        name: '诅咒',        cost: 2, type: 'skill',
        description: '施加 1 层虚弱、1 层易伤、2 层流血', color: '#8e44ad',
        effects: [
            { type: EffectType.APPLY_WEAK, value: 1 },
            { type: EffectType.APPLY_VULNERABLE, value: 1 },
            { type: EffectType.APPLY_BLEED, value: 2 }
        ], rarity: 'rare', heroRestriction: null,
    },
    {
        id: 'last_stand',
        name: '破釜沉舟',    cost: 1, type: 'attack',
        description: '造成 5 点伤害，若英雄 HP 低于一半则 +5', color: '#c0392b',
        effects: [{ type: EffectType.DEAL_DAMAGE, value: 5, lowHpBonus: 5 }],
        rarity: 'uncommon', heroRestriction: null,
    },
    {
        id: 'disarm',
        name: '缴械',        cost: 1, type: 'skill',
        description: '降低 2 点力量，施加 1 层虚弱', color: '#8e44ad',
        effects: [
            { type: EffectType.REDUCE_STRENGTH, value: 2 },
            { type: EffectType.APPLY_WEAK, value: 1 }
        ], rarity: 'common', heroRestriction: null,
    },
    {
        id: 'lightning_bolt',
        name: '闪电箭',      cost: 1, type: 'attack',
        description: '造成 4 点伤害，若击杀则抽 1 张牌', color: '#f39c12',
        effects: [{ type: EffectType.DEAL_DAMAGE, value: 4, killDraw: 1 }],
        rarity: 'common', heroRestriction: null,
    },
    {
        id: 'power_burst',
        name: '力量爆发',    cost: 1, type: 'skill',
        description: '消耗所有护甲，每 2 点护甲转化为 1 点力量', color: '#e74c3c',
        effects: [{ type: EffectType.CONVERT_ARMOR, ratio: 2 }],
        rarity: 'uncommon', heroRestriction: null,
    },
    {
        id: 'endurance',
        name: '坚韧',        cost: 2, type: 'defense',
        description: '获得相当于已损失生命 50% 的护甲', color: '#2980b9',
        effects: [{ type: EffectType.GAIN_ARMOR, value: 0, missingHpRatio: 0.5 }],
        rarity: 'uncommon', heroRestriction: null,
    },
    {
        id: 'healing_wave',
        name: '治疗波',      cost: 1, type: 'skill',
        description: '回复 3 点生命，所有友方随从回复 3 点', color: '#2ecc71',
        effects: [
            { type: EffectType.HEAL, value: 3 },
            { type: EffectType.HEAL_MINIONS, value: 3 }
        ], rarity: 'uncommon', heroRestriction: null,
    },
    {
        id: 'double_cast',
        name: '双重施法',    cost: 2, type: 'skill',
        description: '抽 2 张牌，获得 1 点能量', color: '#9b59b6',
        effects: [
            { type: EffectType.DRAW_CARDS, value: 2 },
            { type: EffectType.GAIN_ENERGY, value: 1 }
        ], rarity: 'uncommon', heroRestriction: null,
    },
    {
        id: 'holy_nova',
        name: '神圣新星',    cost: 2, type: 'attack',
        description: '对所有敌方造成 3 点伤害，回复 4 点生命', color: '#f1c40f',
        effects: [
            { type: EffectType.DEAL_DAMAGE_ALL, value: 3 },
            { type: EffectType.HEAL, value: 4 }
        ], rarity: 'uncommon', heroRestriction: 'light_hunter',
    },
    {
        id: 'shadow_ambush',
        name: '影袭',        cost: 1, type: 'attack',
        description: '造成 5 点伤害，若场上无敌方随从则 +3', color: '#2c3e50',
        effects: [{ type: EffectType.DEAL_DAMAGE, value: 5, soloBonus: 3 }],
        rarity: 'uncommon', heroRestriction: 'shadow_blade',
    },
    {
        id: 'blood_offering',
        name: '血之牺牲',    cost: 1, type: 'skill',
        description: '牺牲一个友方随从，获得等于其最大生命的 50% 力量', color: '#c0392b',
        effects: [{ type: EffectType.SACRIFICE_MINION, strRatio: 0.5 }],
        rarity: 'rare', heroRestriction: 'blood_hunter',
    },
    {
        id: 'divine_shield',
        name: '圣盾术',      cost: 2, type: 'defense',
        description: '获得 20 点护甲，力量清零', color: '#f1c40f',
        effects: [
            { type: EffectType.GAIN_ARMOR, value: 20 },
        ], rarity: 'rare', heroRestriction: 'light_hunter', resetStrength: true,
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

    /** 判断卡牌是否需要选择目标 */
    needsTarget(card) {
        if (card.noTarget) return false;
        return card.effects.some(e =>
            e.type === EffectType.DEAL_DAMAGE ||
            e.type === EffectType.DEAL_DAMAGE_TIMES ||
            e.type === EffectType.DEAL_DAMAGE_PIERCE ||
            e.type === EffectType.APPLY_WEAK ||
            e.type === EffectType.APPLY_VULNERABLE ||
            e.type === EffectType.APPLY_BLEED ||
            e.type === EffectType.REDUCE_STRENGTH
        );
    },

    /** 获取卡牌有效目标类型: 'any' | 'monster' | 'minion' */
    getValidTargets(card) {
        // 默认可攻击任意敌人，未来卡牌可设置 validTargets 字段
        return card.validTargets || 'any';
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
