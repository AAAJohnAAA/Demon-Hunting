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
};
