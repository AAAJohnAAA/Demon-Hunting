/**
 * 魔兽（怪物）数据定义
 * 
 * 新增怪物：在 ALL_MONSTERS 数组中追加对象即可
 * 怪物技能通过 skills 数组定义，AI 随机选取使用
 */

const ALL_MONSTERS = [
    {
        id: 'shadow_wolf',
        name: '暗影狼',
        title: '暗影猎手',
        description: '迅捷而凶狠的暗影生物，以撕裂与嚎叫削弱猎物。',
        maxHp: 30,
        color: '#7f8c8d',
        icon: '🐺',
        // 怪物技能列表（每回合随机选择一个使用）
        skills: [
            {
                name: '撕裂',
                description: '造成 5 点伤害，施加 2 层流血',
                effects: [
                    { type: 'dealDamage', value: 5 },
                    { type: 'applyBleed', value: 2 }
                ],
                weight: 2,  // 权重（越高越容易被选中）
            },
            {
                name: '嚎叫',
                description: '获得 3 点力量',
                effects: [
                    { type: 'gainStrength', value: 3 }
                ],
                weight: 1,
            },
            {
                name: '暗影扑击',
                description: '造成 8 点伤害',
                effects: [
                    { type: 'dealDamage', value: 8 }
                ],
                weight: 1,
            },
            {
                name: '召唤幼狼',
                description: '召唤一只暗影幼狼（最多5只）',
                effects: [{ type: 'summonMinion', minionId: 'shadow_pup' }],
                weight: 2,
            },
        ],
        // 怪物意图模式：某些回合有固定行为
        intentPattern: null,  // null = 完全随机
    },
    {
        id: 'lava_troll',
        name: '熔岩巨魔',
        title: '火山之怒',
        description: '皮糙肉厚的熔岩生物，攻击缓慢但威力惊人，能用熔岩护甲保护自己。',
        maxHp: 30,
        color: '#d35400',
        icon: '👹',
        skills: [
            {
                name: '重锤',
                description: '造成 12 点伤害',
                effects: [
                    { type: 'dealDamage', value: 12 }
                ],
                weight: 3,
            },
            {
                name: '熔岩护甲',
                description: '获得 8 点护甲',
                effects: [
                    { type: 'gainArmor', value: 8 }
                ],
                weight: 2,
            },
            {
                name: '地震',
                description: '造成 7 点伤害，施加 1 层易伤',
                effects: [
                    { type: 'dealDamage', value: 7 },
                    { type: 'applyVulnerable', value: 1 }
                ],
                weight: 1,
            },
            {
                name: '召唤熔灵',
                description: '召唤一只熔岩之灵（最多5只）',
                effects: [{ type: 'summonMinion', minionId: 'lava_spirit' }],
                weight: 2,
            },
        ],
        intentPattern: { type: 'cycle', sequence: [0, 0, 1, 3] },
    },
    {
        id: 'frost_witch',
        name: '冰霜女巫',
        title: '极寒之拥',
        description: '操控冰霜魔法的女巫，能冻结对手的行动并用暴风雪削弱敌人。',
        maxHp: 30,
        color: '#3498db',
        icon: '🧙',
        skills: [
            {
                name: '冰霜箭',
                description: '造成 7 点伤害，施加 1 层虚弱',
                effects: [
                    { type: 'dealDamage', value: 7 },
                    { type: 'applyWeak', value: 1 }
                ],
                weight: 2,
            },
            {
                name: '暴风雪',
                description: '造成 5 点伤害，施加 1 层易伤',
                effects: [
                    { type: 'dealDamage', value: 5 },
                    { type: 'applyVulnerable', value: 1 }
                ],
                weight: 2,
            },
            {
                name: '寒冰护体',
                description: '获得 6 点护甲，回复 4 点生命',
                effects: [
                    { type: 'gainArmor', value: 6 },
                    { type: 'heal', value: 4 }
                ],
                weight: 1,
            },
            {
                name: '召唤冰片',
                description: '召唤一只冰霜碎片（最多5只）',
                effects: [{ type: 'summonMinion', minionId: 'frost_shard' }],
                weight: 2,
            },
        ],
        intentPattern: null,
    },
];

// ===================== 怪物库接口 =====================
const MonsterLibrary = {
    _monsters: {},

    init() {
        this._monsters = {};
        ALL_MONSTERS.forEach(m => {
            this._monsters[m.id] = m;
        });
    },

    /** 获取所有怪物 */
    getAll() {
        return ALL_MONSTERS.map(m => ({ ...m, skills: m.skills.map(s => ({ ...s, effects: s.effects.map(e => ({ ...e })) })) }));
    },

    /** 根据 id 获取怪物 */
    getMonster(id) {
        const monster = this._monsters[id];
        if (!monster) throw new Error(`怪物不存在: ${id}`);
        return JSON.parse(JSON.stringify(monster));
    },

    /** 获取随机怪物 */
    getRandom() {
        const idx = Math.floor(Math.random() * ALL_MONSTERS.length);
        return JSON.parse(JSON.stringify(ALL_MONSTERS[idx]));
    },

    /** 获取指定怪物的技能（深拷贝） */
    getSkills(monsterId) {
        const monster = this._monsters[monsterId];
        if (!monster) return [];
        return monster.skills.map(s => ({
            name: s.name,
            description: s.description,
            effects: s.effects.map(e => ({ ...e })),
            weight: s.weight,
        }));
    },
};

MonsterLibrary.init();
