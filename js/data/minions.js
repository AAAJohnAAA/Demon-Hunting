/**
 * 随从数据
 */

const MINION_TYPES = {
    shadow_pup: {
        id: 'shadow_pup', name: '暗影幼狼', icon: '🐺',
        hp: 10, damage: 3, description: '每回合造成 3 点伤害',
        color: '#7f8c8d', taunt: false,
    },
    lava_spirit: {
        id: 'lava_spirit', name: '熔岩之灵', icon: '🔥',
        hp: 12, damage: 5, description: '每回合造成 5 点伤害',
        color: '#d35400', taunt: true,
    },
    frost_shard: {
        id: 'frost_shard', name: '冰霜碎片', icon: '❄️',
        hp: 8, damage: 4, description: '每回合造成 4 点伤害',
        color: '#3498db', taunt: false,
    },
    wyrm_spawn: {
        id: 'wyrm_spawn', name: '深渊幼体', icon: '🐛',
        hp: 15, damage: 2, description: '每回合造成 2 点伤害',
        color: '#27ae60', taunt: true,
    },
};

// 玩家可召唤的随从
const PLAYER_MINION_TYPES = {
    // ===== 通用随从 =====
    spirit_wolf: {
        id: 'spirit_wolf', name: '灵狼', icon: '🐺',
        hp: 8, damage: 3, description: '每回合造成 3 点伤害',
        color: '#7f8c8d', taunt: false, rarity: 'common',
    },
    stone_golem: {
        id: 'stone_golem', name: '石魔像', icon: '🗿',
        hp: 14, damage: 2, description: '每回合造成 2 点伤害',
        color: '#95a5a6', taunt: true, rarity: 'common',
    },
    fire_elemental: {
        id: 'fire_elemental', name: '火元素', icon: '🔥',
        hp: 6, damage: 6, description: '每回合造成 6 点伤害',
        color: '#d35400', taunt: false, rarity: 'uncommon',
    },
    phantom: {
        id: 'phantom', name: '幻影刺客', icon: '👤',
        hp: 5, damage: 8, description: '每回合造成 8 点伤害',
        color: '#8e44ad', taunt: false, rarity: 'uncommon',
    },
    guardian: {
        id: 'guardian', name: '守护者', icon: '🛡️',
        hp: 16, damage: 1, description: '每回合造成 1 点伤害',
        color: '#2980b9', taunt: true, rarity: 'rare',
    },
    // ===== 英雄专属随从 =====
    blood_beast: {
        id: 'blood_beast', name: '血兽', icon: '👹',
        hp: 10, damage: 5, description: '每回合造成 5 点伤害，攻击时吸血',
        color: '#c0392b', taunt: false, rarity: 'rare',
        heroRestriction: 'blood_hunter', lifesteal: true,
    },
    shadow_stalker: {
        id: 'shadow_stalker', name: '暗影潜行者', icon: '🌑',
        hp: 7, damage: 7, description: '每回合造成 7 点伤害',
        color: '#2c3e50', taunt: false, rarity: 'rare',
        heroRestriction: 'shadow_blade',
    },
    light_warden: {
        id: 'light_warden', name: '圣光守卫', icon: '✨',
        hp: 12, damage: 3, description: '每回合造成 3 点伤害，回合末回复英雄2点生命',
        color: '#f1c40f', taunt: true, rarity: 'rare',
        heroRestriction: 'light_hunter', healOnTurnEnd: 2,
    },
};
