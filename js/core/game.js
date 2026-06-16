/**
 * 游戏状态管理器
 * 
 * 流程：登录 → 选英雄 → 组牌(20张) → 战斗 → 击杀升级 → 下一只 → 轮清重组 → 升级 → ... → Lv.10通关
 */

const GameState = {
    // ========== 持久状态 ==========
    currentScreen: 'login',  // login | main_menu | hero_select | deck_build | battle | upgrade_card | defeat | deck_rebuild | game_complete
    heroId: null,
    hero: null,
    monster: null,
    deck: [],               // 当前牌组（20张）
    defeatedMonsters: [],
    level: 1,
    cardUpgrades: {},

    // ========== 本轮状态 ==========
    roundMonsterOrder: [],     // 魔兽出场顺序（随机固定）
    roundMonsterIndex: 0,
    roundModifiers: {},        // { monsterId: [modifier] }

    // ========== 战斗临时状态 ==========
    drawPile: [],
    hand: [],
    discardPile: [],
    turn: 1,
    baseEnergy: 3,
    cardsPerTurn: 5,
    battleLog: [],
    heroSkillUsed: false,
    playedCardsThisTurn: [],
    lastMonsterAction: null,
    _needsNewTurn: false,
    minions: [],            // 旧字段，保留兼容（怪物随从）
    monsterMinions: [],     // 怪物方随从（上限5）
    playerMinions: [],      // 玩家方随从（上限5）
    targeting: null,  // { cardId } 正在选择目标

    /** 初始化游戏 */
    init() {
        this.currentScreen = Storage.isLoggedIn() ? 'main_menu' : 'login';
        this.heroId = Storage.getHeroId();
        this.hero = null;
        this.monster = null;
        this.deck = this.heroId ? Storage.getDeck() : [];
        this.defeatedMonsters = [];
        this.level = Storage.getLevel();
        this.cardUpgrades = Storage.getUpgrades();
        this._restoreRoundProgress();
        this._resetBattleState();
    },

    /** 保存本轮进度到存储 */
    _saveRoundProgress() {
        if (!this.heroId) return;
        Storage.saveRoundProgress({
            order: this.roundMonsterOrder,
            index: this.roundMonsterIndex,
            defeated: this.defeatedMonsters,
            hp: this.hero ? this.hero.hp : null,
        });
    },

    /** 从存储恢复本轮进度 */
    _restoreRoundProgress() {
        const data = Storage.getRoundProgress();
        const totalMonsters = MonsterLibrary.getAll().length;
        if (data && this.heroId) {
            // 版本升级检测：魔兽数量变化则清除旧进度
            if (data.order && data.order.length !== totalMonsters) {
                Storage.clearRoundProgress();
                this.roundMonsterOrder = [];
                this.roundMonsterIndex = 0;
                return;
            }
            this.roundMonsterOrder = data.order || [];
            this.roundMonsterIndex = data.index || 0;
            this.defeatedMonsters = data.defeated || [];
            if (data.hp != null && this.hero) {
                this.hero.hp = data.hp;
            }
        } else {
            this.roundMonsterOrder = [];
            this.roundMonsterIndex = 0;
            this.roundModifiers = {};
        }
    },

    /** 战斗中返回主界面（保留牌组、升级、本轮进度） */
    returnToMain() {
        this.currentScreen = 'main_menu';
        this.hero = null;
        this.monster = null;
        this.playedCardsThisTurn = [];
        this.lastMonsterAction = null;
        this._resetBattleState();
    },

    /** 选择英雄 → 进入组牌界面 */
    selectHero(heroId) {
        const heroDef = HeroLibrary.getHero(heroId);
        this.heroId = heroId;
        this.hero = {
            hp: heroDef.maxHp, maxHp: heroDef.maxHp,
            armor: 0, strength: 0, energy: this.baseEnergy,
            weak: 0, vulnerable: 0, bleed: 0,
            firstAttackDiscount: false,
            equipment: [],
        };
        this.currentScreen = 'deck_build';
    },

    /** 继续冒险：恢复进度直接进入战斗 */
    continueAdventure() {
        const data = Storage.getRoundProgress();
        if (!data) { this.currentScreen = 'deck_build'; return; }
        this.roundMonsterOrder = data.order;
        this.roundMonsterIndex = data.index;
        this.defeatedMonsters = data.defeated || [];
        if (data.hp != null) this.hero.hp = data.hp;
        this.roundModifiers = ModifierSystem.generateRoundModifiers(this.level);
        this._startNextBattle();
    },

    /** 组牌：选择 20 张卡牌开始冒险 */
    buildDeck(cardIds) {
        if (cardIds.length !== 20) return false;
        this.deck = [...cardIds];
        Storage.saveDeck(this.deck);
        Storage.saveHeroId(this.heroId);
        this._startRound();
        return true;
    },

    /** 开始新一轮：随机固定魔兽顺序 + 随机属性 */
    _startRound() {
        const allIds = MonsterLibrary.getAll().map(m => m.id);
        this.roundMonsterOrder = [...allIds];
        for (let i = this.roundMonsterOrder.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.roundMonsterOrder[i], this.roundMonsterOrder[j]] =
                [this.roundMonsterOrder[j], this.roundMonsterOrder[i]];
        }
        this.roundModifiers = ModifierSystem.generateRoundModifiers(this.level);
        this.roundMonsterIndex = 0;
        this.defeatedMonsters = [];
        this.hero.hp = this.hero.maxHp;
        this._saveRoundProgress();
        this._startNextBattle();
    },

    /** 按顺序开始下一场战斗 */
    _startNextBattle() {
        const monsterId = this.roundMonsterOrder[this.roundMonsterIndex];
        const monsterDef = MonsterLibrary.getMonster(monsterId);

        const hpBonus = (this.level - 1) * 3;
        const strBonus = Math.floor((this.level - 1) / 3);

        this.monster = {
            definition: monsterDef,
            name: monsterDef.name, icon: monsterDef.icon, color: monsterDef.color,
            hp: monsterDef.maxHp + hpBonus, maxHp: monsterDef.maxHp + hpBonus,
            armor: 0, strength: strBonus, weak: 0, vulnerable: 0, bleed: 0,
            thorns: 0, regen: 0, lifesteal: 0,
        };

        // 应用本轮随机属性
        const mods = this.roundModifiers[monsterId] || [];
        for (const mod of mods) {
            mod.apply(this.monster, mod.val);
        }

        this._resetBattleState();
        this._initDrawPile();
        this.currentScreen = 'battle';
        this.turn = 1;
        this.battleLog = [];
        const progress = `(${this.roundMonsterIndex + 1}/${this.roundMonsterOrder.length})`;
        const lvTag = this.level > 1 ? ` [Lv.${this.level}]` : '';
        this.battleLog.push(`⚔️ ${progress} 遭遇 ${monsterDef.name}（${monsterDef.title}）${lvTag}！`);
        this.battleLog.push(`   ${monsterDef.description}`);
        if (hpBonus > 0) this.battleLog.push(`   📈 等级加成：+${hpBonus} HP${strBonus > 0 ? ', +' + strBonus + ' 力量' : ''}`);
        if (mods.length > 0) this.battleLog.push(`   🎲 随机属性：${mods.map(m => m.desc).join('，')}`);

        CombatEngine.startTurn(this);
    },

    /** 重置战斗临时状态 */
    _resetBattleState() {
        this.drawPile = []; this.hand = []; this.discardPile = [];
        this.turn = 1; this.battleLog = [];
        this.heroSkillUsed = false;
        this.playedCardsThisTurn = [];
        this.lastMonsterAction = null;
        this._needsNewTurn = false;
        this.monsterMinions = [];
        this.playerMinions = [];
        this.minions = [];
        if (this.hero) {
            this.hero.armor = 0; this.hero.strength = 0;
            this.hero.energy = this.baseEnergy;
            this.hero.weak = 0; this.hero.vulnerable = 0; this.hero.bleed = 0;
            this.hero.firstAttackDiscount = false;
        }
    },

    /** 初始化抽牌堆 */
    _initDrawPile() {
        this.drawPile = [...this.deck];
        this.discardPile = []; this.hand = [];
        for (let i = this.drawPile.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.drawPile[i], this.drawPile[j]] = [this.drawPile[j], this.drawPile[i]];
        }
    },

    /** 英雄打出卡牌 */
    playCard(cardId, targetIndex) {
        // 检查是否需要目标
        const card = CardLibrary.getCard(cardId);
        if (CardLibrary.needsTarget(card) && targetIndex === undefined) {
            // 进入目标选择模式
            this.targeting = { cardId };
            return 'targeting';
        }
        this.targeting = null;

        if (!CombatEngine.canPlayCard(this, cardId)) {
            this.battleLog.push('❌ 能量不足，无法打出此牌');
            return false;
        }
        const actualCost = CombatEngine.getActualCost(this, card);

        this.hero.energy -= actualCost;
        if (actualCost < card.cost)
            this.battleLog.push(`💲 影刃被动：${card.name} 费用 ${card.cost} → ${actualCost}`);

        const handIdx = this.hand.indexOf(cardId);
        if (handIdx >= 0) this.hand.splice(handIdx, 1);
        this.discardPile.push(cardId);

        if (this.heroId === 'shadow_blade' && this.hero.firstAttackDiscount && card.type === 'attack')
            this.hero.firstAttackDiscount = false;

        this.battleLog.push(`\n🎴 使用【${card.name}】（消耗 ${actualCost} 能量）`);
        // noTarget牌：召唤/内部AOE只执行一次，其余按全体生效
        const hasSummon = card.effects.some(e => e.type === EffectType.SUMMON_MINION);
        const hasInternalAOE = card.effects.some(e => e.type === EffectType.DEAL_DAMAGE_ALL);
        if (card.noTarget && !hasSummon && !hasInternalAOE) {
            CombatEngine.playCard(this, card, -1);
            const mins = this.monsterMinions || [];
            for (let i = mins.length - 1; i >= 0; i--) {
                CombatEngine.playCard(this, card, i);
            }
        } else {
            CombatEngine.playCard(this, card, targetIndex);
        }
        this.playedCardsThisTurn.push({ card: card });

        const result = CombatEngine.checkBattleEnd(this);
        if (result === 'win') this._onVictory();
        else if (result === 'lose') this._onDefeat();
        return true;
    },

    /** 使用英雄技能 */
    useHeroSkill() {
        if (this.heroSkillUsed) { this.battleLog.push('❌ 英雄技能已使用'); return false; }
        const heroDef = HeroLibrary.getHero(this.heroId);
        this.battleLog.push(`\n⭐ 使用英雄技能【${heroDef.skillName}】`);
        this.playedCardsThisTurn.push({
            card: { name: heroDef.skillName, color: '#9b59b6', type: 'skill', description: heroDef.skillDescription, isSkill: true }
        });

        switch (this.heroId) {
            case 'blood_hunter':
                this.hero.hp -= heroDef.skillHpCost;
                this.hero.strength += heroDef.skillStrGain;
                this.battleLog.push(`💔 消耗 ${heroDef.skillHpCost} 生命，获得 ${heroDef.skillStrGain} 力量`);
                break;
            case 'shadow_blade':
                this.hero.energy += heroDef.skillEnergyGain;
                this.battleLog.push(`⚡ 获得 ${heroDef.skillEnergyGain} 点能量`);
                if (heroDef.skillDrawCards > 0) {
                    CombatEngine._drawCards(this, heroDef.skillDrawCards);
                }
                break;
            case 'light_hunter':
                this.hero.armor += heroDef.skillArmor;
                this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + heroDef.skillHeal);
                this.battleLog.push(`🛡️ 获得 ${heroDef.skillArmor} 护甲，回复 ${heroDef.skillHeal} 生命`);
                break;
        }
        this.heroSkillUsed = true;
        // 检查技能扣血是否导致死亡
        const result = CombatEngine.checkBattleEnd(this);
        if (result === 'win') this._onVictory();
        else if (result === 'lose') this._onDefeat();
        return true;
    },

    /** 结束回合 */
    endPlayerTurn() {
        CombatEngine.endTurn(this);
        const skill = CombatEngine.monsterAct(this);
        if (skill) {
            this.lastMonsterAction = { name: skill.name, color: this.monster.color, description: skill.description };
        }
        const result = CombatEngine.checkBattleEnd(this);
        // 若有攻击动画，延迟判定到动画结束后
        if (this._minionAttackAnims && this._minionAttackAnims.length > 0) {
            this._pendingBattleResult = result;
        } else {
            if (result === 'win') this._onVictory();
            else if (result === 'lose') this._onDefeat();
            else this._needsNewTurn = true;
        }
    },

    /** 动画完成后处理回合结束结果 */
    finishTurnAfterAnim() {
        this._minionAttackAnims = null;
        const result = this._pendingBattleResult;
        this._pendingBattleResult = null;
        if (result === 'win') this._onVictory();
        else if (result === 'lose') this._onDefeat();
        else this._needsNewTurn = true;
    },

    /** 开始新回合（由渲染器延迟调用） */
    startNewTurn() {
        this._needsNewTurn = false;
        this.playedCardsThisTurn = [];
        // 装备耐久 -1，移除过期装备并撤销效果
        this.hero.equipment = (this.hero.equipment || []).filter(eq => {
            eq.durability--;
            if (eq.durability <= 0) {
                if (eq.effect === 'strength') this.hero.strength -= eq.value;
                if (eq.effect === 'thorns') this.hero.thorns = (this.hero.thorns || 0) - eq.value;
                this.battleLog.push(`🔧 ${eq.name} 耐久耗尽，已损坏`);
                return false;
            }
            return true;
        });
        this.turn++;
        CombatEngine.startTurn(this);
        // 检查流血/再生导致的战斗结束
        const result = CombatEngine.checkBattleEnd(this);
        if (result === 'win') this._onVictory();
        else if (result === 'lose') this._onDefeat();
    },

    /** 战斗胜利 → 进入升级界面 */
    _onVictory() {
        this.battleLog.push(`\n🎉 胜利！击败了 ${this.monster.name}！`);
        this.defeatedMonsters.push(this.monster.definition.id);
        this._saveRecord('win');

        this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + 10);
        this.battleLog.push(`💚 战斗后休息，回复 10 点生命（当前：${this.hero.hp}）`);
        this.hero.armor = 0; this.hero.strength = 0;
        this.hero.weak = 0; this.hero.vulnerable = 0; this.hero.bleed = 0;
        this.hero.energy = this.baseEnergy;

        this.currentScreen = 'upgrade_card';
    },

    /** 升级一张卡牌 */
    upgradeCard(cardId) {
        if (!this.cardUpgrades[cardId]) this.cardUpgrades[cardId] = 0;
        this.cardUpgrades[cardId]++;
        Storage.setUpgrades(this.cardUpgrades);
    },

    /** 升级完成 → 下一只或本轮结束 */
    finishUpgrade() {
        this.roundMonsterIndex++;
        Storage.saveRoundProgress({
            order: this.roundMonsterOrder,
            index: this.roundMonsterIndex,
            defeated: this.defeatedMonsters,
            hp: this.hero.hp,
        });
        if (this.roundMonsterIndex >= this.roundMonsterOrder.length) {
            this._onRoundClear();
        } else {
            this._startNextBattle();
        }
    },

    /** 一轮全部魔兽清空 */
    _onRoundClear() {
        Storage.clearRoundProgress();
        if (this.level >= 10) {
            this.currentScreen = 'game_complete';
            Storage.resetProgress();
        } else {
            this.currentScreen = 'deck_rebuild';
        }
    },

    /** 重组牌组（升级永久保留，不受牌组更换影响） */
    rebuildDeck(cardIds) {
        if (cardIds.length !== 20) return false;
        this.deck = [...cardIds];
        Storage.saveDeck(this.deck);
        return true;
    },

    /** 重组完成 → 等级+1，开始新一轮 */
    finishRebuild() {
        this.level++;
        Storage.setLevel(this.level);
        this._startRound();
    },

    /** 战斗失败 */
    _onDefeat() {
        this.battleLog.push(`\n💀 你被 ${this.monster.name} 击败了...`);
        this._saveRecord('lose');
        this.currentScreen = 'defeat';
    },

    /** 通关后重置一切 */
    resetGame() {
        Storage.resetProgress();
        this.init();
    },

    /** 保存战斗记录 */
    _saveRecord(result) {
        if (!Storage.isLoggedIn()) return;
        const heroDef = HeroLibrary.getHero(this.heroId);
        Storage.saveBattleRecord({
            heroId: this.heroId,
            heroName: heroDef.name,
            heroIcon: heroDef.icon,
            monsterId: this.monster.definition.id,
            monsterName: this.monster.name,
            monsterIcon: this.monster.icon,
            result: result,
            turns: this.turn,
            hpRemaining: this.hero.hp,
            deckSize: this.deck.length,
        });
    },
};
