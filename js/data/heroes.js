/**
 * 猎魔者（英雄）数据定义
 * 
 * 新增英雄：在 ALL_HEROES 数组中追加对象即可
 */

const ALL_HEROES = [
    {
        id: 'blood_hunter',
        name: '血猎者',
        title: '猩红猎手',
        description: '以血换血，在伤害中汲取力量。擅长生命偷取与牺牲换取爆发。',
        maxHp: 30,
        color: '#e74c3c',
        icon: '🩸',
        // 被动技能描述（目前仅作展示，后续可扩展）
        passiveName: '血之渴望',
        passiveDesc: '每场战斗首次击杀回复 5 点生命',
        // 英雄技能（每场战斗可使用一次）
        skillName: '鲜血仪式',
        skillDescription: '消耗 5 点生命，获得 3 点力量（每场战斗限一次）',
        skillCooldown: 1,       // 每场战斗可用次数
        skillHpCost: 5,
        skillStrGain: 3,
    },
    {
        id: 'shadow_blade',
        name: '影刃',
        title: '暗影行者',
        description: '来去如风，以连击与灵活性著称。擅长多段攻击与过牌。',
        maxHp: 30,
        color: '#2c3e50',
        icon: '🗡️',
        passiveName: '暗影本能',
        passiveDesc: '每回合使用的第一张攻击牌费用 -1',
        skillName: '暗影分身',
        skillDescription: '本回合获得 2 点能量（每场战斗限一次）',
        skillCooldown: 1,
        skillEnergyGain: 2,
    },
    {
        id: 'light_hunter',
        name: '圣光猎手',
        title: '光明使者',
        description: '圣光庇佑，攻守兼备。擅长护甲与回复，持久作战。',
        maxHp: 30,
        color: '#f39c12',
        icon: '✨',
        passiveName: '圣光庇护',
        passiveDesc: '每回合结束时若拥有护甲，回复 2 点生命',
        skillName: '圣光洗礼',
        skillDescription: '获得 10 点护甲并回复 5 点生命（每场战斗限一次）',
        skillCooldown: 1,
        skillArmor: 10,
        skillHeal: 5,
    },
];

// ===================== 英雄库接口 =====================
const HeroLibrary = {
    _heroes: {},

    init() {
        this._heroes = {};
        ALL_HEROES.forEach(h => {
            this._heroes[h.id] = h;
        });
    },

    /** 获取所有英雄 */
    getAll() {
        return ALL_HEROES.map(h => ({ ...h }));
    },

    /** 根据 id 获取英雄 */
    getHero(id) {
        const hero = this._heroes[id];
        if (!hero) throw new Error(`英雄不存在: ${id}`);
        return { ...hero };
    },
};

HeroLibrary.init();
