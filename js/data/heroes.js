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
        description: '以血换血，在伤害中汲取力量。HP 充沛，擅长生命偷取与牺牲换取爆发。',
        maxHp: 35,
        color: '#e74c3c',
        icon: '🩸',
        passiveName: '血之渴望',
        passiveDesc: '回合开始时若 HP 低于一半，获得 1 点力量',
        skillName: '鲜血仪式',
        skillDescription: '消耗 8 点生命，获得 5 点力量（每场战斗限一次）',
        skillCooldown: 1,
        skillHpCost: 8,
        skillStrGain: 5,
    },
    {
        id: 'shadow_blade',
        name: '影刃',
        title: '暗影行者',
        description: '来去如风，身手敏捷。擅长多段攻击与过牌，但身板脆弱。',
        maxHp: 25,
        color: '#2c3e50',
        icon: '🗡️',
        passiveName: '暗影本能',
        passiveDesc: '每回合使用的第一张攻击牌费用 -1',
        skillName: '暗影分身',
        skillDescription: '获得 3 点能量，抽 2 张牌（每场战斗限一次）',
        skillCooldown: 1,
        skillEnergyGain: 3,
        skillDrawCards: 2,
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
        passiveDesc: '每回合结束时若拥有护甲，回复 3 点生命',
        skillName: '圣光洗礼',
        skillDescription: '获得 12 点护甲并回复 6 点生命（每场战斗限一次）',
        skillCooldown: 1,
        skillArmor: 12,
        skillHeal: 6,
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
