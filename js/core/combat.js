/**
 * 战斗引擎 —— 核心战斗逻辑
 * 
 * 负责：
 * - 执行卡牌效果（伤害、护甲、Buff/Debuff 等）
 * - 处理怪物行动
 * - 结算回合开始/结束效果（流血、被动等）
 */

const CombatEngine = {
    /**
     * 执行一张卡牌的所有效果
     * @param {object} state - 游戏状态（会被直接修改）
     * @param {object} card - 卡牌对象
     */
    playCard(state, card) {
        const log = state.battleLog;
        const hero = state.hero;
        const monster = state.monster;

        // 卡牌升级加成：每级 +2 伤害/+2 护甲/+1 技能值
        const upgradeLv = (state.cardUpgrades && state.cardUpgrades[card.id]) || 0;

        for (const effect of card.effects) {
            // 应用升级加成
            const boostedEffect = { ...effect };
            if (upgradeLv > 0) {
                const bonus = effect.type === EffectType.GAIN_STRENGTH ||
                              effect.type === EffectType.APPLY_WEAK ||
                              effect.type === EffectType.APPLY_VULNERABLE ||
                              effect.type === EffectType.APPLY_BLEED ||
                              effect.type === EffectType.DRAW_CARDS ||
                              effect.type === EffectType.GAIN_ENERGY
                    ? upgradeLv  // 技能类每级 +1
                    : upgradeLv * 2;  // 攻防类每级 +2

                if (boostedEffect.value !== undefined) {
                    boostedEffect.value += bonus;
                }
                if (boostedEffect.strGain !== undefined && boostedEffect.strGain > 0) {
                    boostedEffect.strGain += bonus;
                }
            }

            if (upgradeLv > 0) {
                const valDiff = (boostedEffect.value !== undefined && effect.value !== undefined)
                    ? boostedEffect.value - effect.value : 0;
                const strDiff = (boostedEffect.strGain !== undefined && effect.strGain !== undefined)
                    ? boostedEffect.strGain - effect.strGain : 0;
                const totalBonus = valDiff || strDiff;
                if (totalBonus > 0) {
                    log.push(`⬆️ 【${card.name}】升级 Lv.${upgradeLv} → 效果 +${totalBonus}`);
                }
            }
            switch (boostedEffect.type) {
                case EffectType.DEAL_DAMAGE:
                    this._dealDamage(state, boostedEffect, card, 'single');
                    break;

                case EffectType.DEAL_DAMAGE_TIMES:
                    for (let i = 0; i < (boostedEffect.times || 1); i++) {
                        this._dealDamage(state, boostedEffect, card, 'single');
                    }
                    break;

                case EffectType.GAIN_ARMOR:
                    hero.armor += boostedEffect.value;
                    log.push(`🛡️ 获得 ${boostedEffect.value} 点护甲（当前：${hero.armor}）`);
                    break;

                case EffectType.GAIN_STRENGTH:
                    hero.strength += boostedEffect.value;
                    log.push(`💪 获得 ${boostedEffect.value} 点力量（当前：${hero.strength}）`);
                    break;

                case EffectType.APPLY_WEAK:
                    monster.weak += boostedEffect.value;
                    log.push(`😵 对怪物施加 ${boostedEffect.value} 层虚弱（当前：${monster.weak}）`);
                    break;

                case EffectType.APPLY_VULNERABLE:
                    monster.vulnerable += boostedEffect.value;
                    log.push(`🎯 对怪物施加 ${boostedEffect.value} 层易伤（当前：${monster.vulnerable}）`);
                    break;

                case EffectType.APPLY_BLEED:
                    monster.bleed += boostedEffect.value;
                    log.push(`🩸 对怪物施加 ${boostedEffect.value} 层流血（当前：${monster.bleed}）`);
                    break;

                case EffectType.DRAW_CARDS:
                    this._drawCards(state, boostedEffect.value);
                    break;

                case EffectType.GAIN_ENERGY:
                    hero.energy += boostedEffect.value;
                    log.push(`⚡ 获得 ${boostedEffect.value} 点能量（当前：${hero.energy}）`);
                    break;

                case EffectType.HEAL:
                    hero.hp = Math.min(hero.maxHp, hero.hp + boostedEffect.value);
                    log.push(`💚 回复 ${boostedEffect.value} 点生命（当前：${hero.hp}/${hero.maxHp}）`);
                    break;

                case EffectType.LOSE_HP_GAIN_STR:
                    hero.hp -= (boostedEffect.hpLoss || 0);
                    log.push(`💔 失去 ${boostedEffect.hpLoss || 0} 点生命（当前：${hero.hp}/${hero.maxHp}）`);
                    if (boostedEffect.strGain > 0) {
                        hero.strength += boostedEffect.strGain;
                        log.push(`💪 获得 ${boostedEffect.strGain} 点力量（当前：${hero.strength}）`);
                    }
                    if (boostedEffect.drawCards > 0) {
                        this._drawCards(state, boostedEffect.drawCards);
                    }
                    break;

                case EffectType.DOUBLE_STRENGTH:
                    hero.strength *= 2;
                    log.push(`💪 力量翻倍！（当前：${hero.strength}）`);
                    break;

                case EffectType.EQUIP:
                    hero.equipment = hero.equipment || [];
                    // 移除旧同类型装备的效果
                    const oldEq = hero.equipment.find(eq => eq.equipType === boostedEffect.equipType);
                    if (oldEq && oldEq.effect === 'strength') hero.strength -= oldEq.value;
                    if (oldEq && oldEq.effect === 'thorns') hero.thorns = (hero.thorns || 0) - oldEq.value;
                    // 过滤旧装备
                    hero.equipment = hero.equipment.filter(eq => eq.equipType !== boostedEffect.equipType);
                    // 装备新装备
                    const newEq = {
                        name: card.name,
                        icon: card.name.includes('剑') || card.name.includes('斧') ? '⚔️' :
                              card.name.includes('屏障') ? '❄️' :
                              card.name.includes('藤') ? '🛡️' :
                              card.name.includes('盾') ? '🛡️' : '💍',
                        equipType: boostedEffect.equipType,
                        effect: boostedEffect.effect,
                        value: boostedEffect.value || 0,
                        durability: boostedEffect.durability,
                        maxDurability: boostedEffect.durability,
                        color: card.color,
                    };
                    hero.equipment.push(newEq);
                    // 立即应用效果
                    if (newEq.effect === 'strength') hero.strength += newEq.value;
                    if (newEq.effect === 'thorns') hero.thorns = (hero.thorns || 0) + newEq.value;
                    log.push(`🔧 装备了【${card.name}】（${boostedEffect.equipType === 'weapon' ? '武器' : '护具'}，耐久 ${boostedEffect.durability}）`);
                    break;

                default:
                    log.push(`⚠️ 未知效果类型: ${boostedEffect.type}`);
                    break;
            }
        }
    },

    /**
     * 造成伤害（内部方法）
     */
    _dealDamage(state, effect, card, mode) {
        const hero = state.hero;
        const monster = state.monster;
        const log = state.battleLog;
        const minions = state.minions || [];

        let baseDamage = effect.value;
        baseDamage += hero.strength;
        // 易伤只对主怪物有效
        if (monster.vulnerable > 0 && minions.length === 0) {
            baseDamage = Math.floor(baseDamage * (1 + 0.5 * monster.vulnerable));
        }
        const lifesteal = effect.lifesteal || false;

        // 优先攻击随从
        if (minions.length > 0) {
            const target = minions[0];
            let remaining = baseDamage;
            if (target.hp <= remaining) {
                remaining -= target.hp;
                minions.shift();
                log.push(`⚔️ ${card.name} 击杀随从【${target.name}】`);
                // 溢出伤害打到下一个随从或主怪物
                if (remaining > 0 && minions.length > 0) {
                    const next = minions[0];
                    if (next.hp <= remaining) {
                        remaining -= next.hp;
                        minions.shift();
                        log.push(`⚔️ ${card.name} 击杀随从【${next.name}】`);
                    } else {
                        next.hp -= remaining;
                        remaining = 0;
                        log.push(`⚔️ ${card.name} 对【${next.name}】造成伤害（剩余 HP: ${next.hp}）`);
                    }
                }
                if (remaining > 0 && minions.length === 0) {
                    // 溢出伤害打主怪物
                    this._applyDamageToMonster(state, remaining, card, lifesteal);
                }
            } else {
                target.hp -= remaining;
                log.push(`⚔️ ${card.name} 对【${target.name}】造成 ${baseDamage} 点伤害（剩余 HP: ${target.hp}）`);
            }
            if (lifesteal && baseDamage > 0) {
                hero.hp = Math.min(hero.maxHp, hero.hp + baseDamage);
                log.push(`💚 吸血回复 ${baseDamage} 点生命`);
            }
            return;
        }

        // 无随从，直接攻击主怪物
        this._applyDamageToMonster(state, baseDamage, card, lifesteal);
    },

    /** 对主怪物造成伤害 */
    _applyDamageToMonster(state, damage, card, lifesteal) {
        const hero = state.hero;
        const monster = state.monster;
        const log = state.battleLog;

        let remaining = damage;
        if (monster.armor > 0) {
            const blocked = Math.min(monster.armor, remaining);
            monster.armor -= blocked;
            remaining -= blocked;
            log.push(`⚔️ ${card.name} 造成 ${damage} 点伤害（护甲抵挡 ${blocked}）`);
        }

        if (remaining > 0) {
            monster.hp -= remaining;
            if (monster.armor === 0) {
                log.push(`⚔️ ${card.name} 造成 ${damage} 点伤害（怪物剩余 HP: ${Math.max(0, monster.hp)}）`);
            }
        } else if (remaining === 0 && monster.armor === 0) {
            log.push(`⚔️ ${card.name} 造成 ${damage} 点伤害（怪物剩余 HP: ${Math.max(0, monster.hp)}）`);
        }

        // 吸血
        if (lifesteal && baseDamage > 0) {
            const healAmount = baseDamage;
            hero.hp = Math.min(hero.maxHp, hero.hp + healAmount);
            log.push(`💚 吸血回复 ${healAmount} 点生命`);
        }

        // 荆棘反伤
        if (monster.thorns > 0 && baseDamage > 0) {
            let reflect = monster.thorns;
            if (hero.armor > 0) {
                const blocked = Math.min(hero.armor, reflect);
                hero.armor -= blocked;
                reflect -= blocked;
            }
            if (reflect > 0) {
                hero.hp -= reflect;
            }
            log.push(`🌿 荆棘反伤：受到 ${monster.thorns} 点反伤`);
        }
    },

    /**
     * 抽牌
     */
    _drawCards(state, count) {
        const log = state.battleLog;
        const drawn = [];
        for (let i = 0; i < count; i++) {
            if (state.drawPile.length === 0) {
                // 洗入弃牌堆
                if (state.discardPile.length === 0) {
                    log.push('📭 牌堆已空，无法抽牌');
                    break;
                }
                this._shuffleDiscardIntoDraw(state);
            }
            const cardId = state.drawPile.pop();
            state.hand.push(cardId);
            drawn.push(CardLibrary.getCard(cardId).name);
        }
        if (drawn.length > 0) {
            log.push(`🃏 抽到：${drawn.join('、')}`);
        }
    },

    /**
     * 将弃牌堆洗入抽牌堆
     */
    _shuffleDiscardIntoDraw(state) {
        state.drawPile = state.drawPile.concat(state.discardPile);
        state.discardPile = [];
        // Fisher-Yates 洗牌
        for (let i = state.drawPile.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [state.drawPile[i], state.drawPile[j]] = [state.drawPile[j], state.drawPile[i]];
        }
        state.battleLog.push('🔄 弃牌堆洗入抽牌堆');
    },

    /**
     * 怪物行动
     * @returns {object} 怪物使用的技能
     */
    monsterAct(state) {
        const monster = state.monster;
        const hero = state.hero;
        const log = state.battleLog;

        // 选择技能
        const skill = this._selectMonsterSkill(state);
        if (!skill) return null;

        log.push(`\n🐺 ${monster.name} 使用【${skill.name}】`);
        log.push(`   ${skill.description}`);

        // 执行技能效果
        for (const effect of skill.effects) {
            switch (effect.type) {
                case 'dealDamage': {
                    let damage = effect.value;
                    damage += (monster.strength || 0);
                    if ((monster.weak || 0) > 0) {
                        damage = Math.floor(damage * Math.max(0, 1 - 0.25 * monster.weak));
                    }

                    // 装备：免疫伤害
                    const immune = (hero.equipment || []).some(eq => eq.effect === 'immune');
                    if (immune) {
                        log.push('❄️ 寒冰屏障：免疫本次伤害！');
                        break;
                    }

                    // 装备：伤害减半
                    const halved = (hero.equipment || []).some(eq => eq.effect === 'damageHalved');
                    if (halved) {
                        damage = Math.ceil(damage / 2);
                        log.push('🛡️ 藤甲盔：伤害减半');
                    }

                    let remaining = damage;
                    if (hero.armor > 0) {
                        const blocked = Math.min(hero.armor, remaining);
                        hero.armor -= blocked;
                        remaining -= blocked;
                        log.push(`🛡️ 护甲抵挡 ${blocked} 点伤害`);
                    }
                    if (remaining > 0) {
                        hero.hp -= remaining;
                    }
                    log.push(`💥 对英雄造成 ${damage} 点伤害（英雄剩余 HP: ${Math.max(0, hero.hp)}）`);
                    break;
                }
                case 'gainArmor':
                    monster.armor += effect.value;
                    log.push(`🛡️ ${monster.name} 获得 ${effect.value} 点护甲`);
                    break;
                case 'gainStrength':
                    monster.strength = (monster.strength || 0) + effect.value;
                    log.push(`💪 ${monster.name} 获得 ${effect.value} 点力量（当前：${monster.strength}）`);
                    break;
                case 'applyWeak':
                    hero.weak = (hero.weak || 0) + effect.value;
                    log.push(`😵 英雄被施加 ${effect.value} 层虚弱（当前：${hero.weak}）`);
                    break;
                case 'applyVulnerable':
                    hero.vulnerable = (hero.vulnerable || 0) + effect.value;
                    log.push(`🎯 英雄被施加 ${effect.value} 层易伤（当前：${hero.vulnerable}）`);
                    break;
                case 'applyBleed':
                    hero.bleed = (hero.bleed || 0) + effect.value;
                    log.push(`🩸 英雄被施加 ${effect.value} 层流血（当前：${hero.bleed}）`);
                    break;
                case 'heal':
                    monster.hp = Math.min(monster.maxHp, monster.hp + effect.value);
                    log.push(`💚 ${monster.name} 回复 ${effect.value} 点生命`);
                    break;
                case 'summonMinion':
                    state.minions = state.minions || [];
                    if (state.minions.length >= 2) {
                        log.push('⚠️ 随从已满，无法召唤');
                    } else {
                        const minionDef = MINION_TYPES[effect.minionId];
                        if (minionDef) {
                            state.minions.push({
                                id: minionDef.id,
                                name: minionDef.name,
                                icon: minionDef.icon,
                                hp: minionDef.hp,
                                maxHp: minionDef.hp,
                                damage: minionDef.damage,
                                color: minionDef.color,
                            });
                            log.push(`🐾 ${monster.name} 召唤了【${minionDef.name}】！`);
                        }
                    }
                    break;
                default:
                    log.push(`⚠️ 未知怪物效果: ${effect.type}`);
                    break;
            }
        }

        // 减少怪物身上的 debuff 层数
        this._tickDebuffs(monster);

        // 随从攻击
        const minions = state.minions || [];
        for (const m of minions) {
            let dmg = m.damage;
            const immuneM = (hero.equipment || []).some(eq => eq.effect === 'immune');
            if (immuneM) {
                log.push(`❄️ 寒冰屏障：免疫 ${m.name} 的伤害！`);
                continue;
            }
            const halvedM = (hero.equipment || []).some(eq => eq.effect === 'damageHalved');
            if (halvedM) dmg = Math.ceil(dmg / 2);
            let rem = dmg;
            if (hero.armor > 0) {
                const blocked = Math.min(hero.armor, rem);
                hero.armor -= blocked;
                rem -= blocked;
            }
            if (rem > 0) hero.hp -= rem;
            log.push(`🐾 ${m.name} 攻击，造成 ${dmg} 点伤害`);
        }

        return skill;
    },

    /**
     * 选择怪物技能
     */
    _selectMonsterSkill(state) {
        const monster = state.monster;
        const skills = monster.definition.skills;

        if (!skills || skills.length === 0) return null;

        // 意图模式
        if (monster.definition.intentPattern) {
            const pattern = monster.definition.intentPattern;
            if (pattern.type === 'cycle') {
                const idx = (state.turn - 1) % pattern.sequence.length;
                return skills[pattern.sequence[idx]] || skills[0];
            }
        }

        // 加权随机
        const totalWeight = skills.reduce((sum, s) => sum + (s.weight || 1), 0);
        let roll = Math.random() * totalWeight;
        for (const skill of skills) {
            roll -= (skill.weight || 1);
            if (roll <= 0) return skill;
        }
        return skills[skills.length - 1];
    },

    /**
     * 回合开始结算
     */
    startTurn(state) {
        const hero = state.hero;
        const monster = state.monster;
        const log = state.battleLog;

        log.push(`\n--- 第 ${state.turn} 回合 ---`);

        // 重置能量 + 装备加成
        hero.energy = state.baseEnergy;
        const energyEq = (hero.equipment || []).find(eq => eq.effect === 'energyPerTurn');
        if (energyEq) hero.energy += energyEq.value;

        // 流血结算（英雄）
        if (hero.bleed > 0) {
            log.push(`🩸 英雄流血：失去 ${hero.bleed} 点生命`);
            hero.hp -= hero.bleed;
        }

        // 流血结算（怪物）
        if (monster.bleed > 0) {
            log.push(`🩸 ${monster.name} 流血：失去 ${monster.bleed} 点生命`);
            monster.hp -= monster.bleed;
        }

        // 怪物再生
        if (monster.regen > 0) {
            monster.hp = Math.min(monster.maxHp, monster.hp + monster.regen);
            log.push(`💚 ${monster.name} 再生：回复 ${monster.regen} 点生命`);
        }

        // 减少 debuff 层数
        this._tickDebuffs(hero);
        this._tickDebuffs(monster);

        // 影刃被动：首张攻击牌减费
        if (state.heroId === 'shadow_blade') {
            hero.firstAttackDiscount = true;
        }

        // 抽牌
        const drawCount = state.cardsPerTurn;
        log.push(`📥 回合开始，抽 ${drawCount} 张牌`);
        this._drawCards(state, drawCount);
    },

    /**
     * 回合结束结算
     */
    endTurn(state) {
        const hero = state.hero;
        const log = state.battleLog;

        // 圣光猎手被动：回合结束时有护甲则回复
        if (state.heroId === 'light_hunter' && hero.armor > 0) {
            hero.hp = Math.min(hero.maxHp, hero.hp + 2);
            log.push('✨ 圣光庇护：回复 2 点生命');
        }

        // 弃掉手牌
        state.discardPile = state.discardPile.concat(state.hand);
        state.hand = [];
        log.push('🗑️ 手牌弃入弃牌堆');
    },

    /**
     * 减少 debuff 层数（每回合减1）
     */
    _tickDebuffs(entity) {
        if (entity.weak > 0) entity.weak--;
        if (entity.vulnerable > 0) entity.vulnerable--;
        if (entity.bleed > 0) entity.bleed--;
    },

    /**
     * 检查战斗是否结束
     * @returns {string|null} 'win' | 'lose' | null
     */
    checkBattleEnd(state) {
        if (state.monster.hp <= 0) return 'win';
        if (state.hero.hp <= 0) return 'lose';
        return null;
    },

    /**
     * 检查卡牌是否可打出
     */
    canPlayCard(state, cardId) {
        const card = CardLibrary.getCard(cardId);
        const hero = state.hero;
        let cost = card.cost;

        // 影刃被动：首张攻击牌减费
        if (state.heroId === 'shadow_blade' && hero.firstAttackDiscount && card.type === 'attack') {
            cost = Math.max(0, cost - 1);
        }

        return cost <= hero.energy;
    },

    /**
     * 获取卡牌实际费用（考虑被动等）
     */
    getActualCost(state, card) {
        let cost = card.cost;
        if (state.heroId === 'shadow_blade' && state.hero.firstAttackDiscount && card.type === 'attack') {
            cost = Math.max(0, cost - 1);
        }
        return cost;
    },
};
