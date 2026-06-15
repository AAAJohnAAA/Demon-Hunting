/**
 * 魔兽附加属性库
 * 每轮随机分配给魔兽，随等级增强
 */

const MONSTER_MODIFIERS = [
    {
        id: 'tough',
        name: '坚韧',
        desc: '最大生命 +{val}',
        icon: '❤️',
        apply(monster, val) {
            monster.maxHp += val;
            monster.hp += val;
        },
        baseVal: 4,     // Lv.1 基础值
        perLevel: 2,    // 每级增加值
    },
    {
        id: 'fury',
        name: '狂暴',
        desc: '力量 +{val}',
        icon: '💪',
        apply(monster, val) {
            monster.strength = (monster.strength || 0) + val;
        },
        baseVal: 2,
        perLevel: 1,
    },
    {
        id: 'shield',
        name: '护盾',
        desc: '开局 +{val} 护甲',
        icon: '🛡️',
        apply(monster, val) {
            monster.armor = (monster.armor || 0) + val;
        },
        baseVal: 5,
        perLevel: 3,
    },
    {
        id: 'thorns',
        name: '荆棘',
        desc: '受到攻击反伤 {val}',
        icon: '🌿',
        apply(monster, val) {
            monster.thorns = (monster.thorns || 0) + val;
        },
        baseVal: 1,
        perLevel: 1,
    },
    {
        id: 'heal_regen',
        name: '再生',
        desc: '每回合回复 {val} 生命',
        icon: '💚',
        apply(monster, val) {
            monster.regen = (monster.regen || 0) + val;
        },
        baseVal: 1,
        perLevel: 1,
    },
];

const ModifierSystem = {
    /**
     * 为一轮中的所有魔兽随机分配属性
     * @param {number} level - 当前等级
     * @returns {object} { monsterId: [{ id, name, desc, icon, val }] }
     */
    generateRoundModifiers(level) {
        const result = {};
        const monsters = MonsterLibrary.getAll();

        for (const m of monsters) {
            // 确定获得几个属性：等级越高越多
            const count = level <= 2 ? 1 : level <= 5 ? (Math.random() < 0.5 ? 1 : 2) : level <= 8 ? 2 : (Math.random() < 0.5 ? 2 : 3);
            
            // 随机选择属性（不重复）
            const pool = [...MONSTER_MODIFIERS];
            const chosen = [];
            for (let i = 0; i < count && pool.length > 0; i++) {
                const idx = Math.floor(Math.random() * pool.length);
                const mod = pool.splice(idx, 1)[0];
                const val = mod.baseVal + mod.perLevel * (level - 1);
                chosen.push({
                    id: mod.id,
                    name: mod.name,
                    desc: mod.desc.replace('{val}', String(val)),
                    icon: mod.icon,
                    val: val,
                    apply: mod.apply,
                });
            }
            result[m.id] = chosen;
        }
        return result;
    },
};
