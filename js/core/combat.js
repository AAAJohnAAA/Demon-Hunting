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
    playCard(state, card, targetIndex) {
        const log = state.battleLog;
        const hero = state.hero;
        const monster = state.monster;
        const minions = state.monsterMinions || [];
        const playerMins = state.playerMinions || [];

        // 解析目标：-1=主怪物, 0~4=怪物随从, 100~104=玩家随从（己方buff目标）
        const getTarget = () => {
            if (targetIndex === undefined || targetIndex === -1 || targetIndex >= minions.length) return monster;
            return minions[targetIndex];
        };
        const target = getTarget();
        const targetName = target === monster ? monster.name : (target.name || '随从');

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
                case EffectType.DEAL_DAMAGE_ALL:
                    // 对所有敌方造成伤害
                    this._dealDamage(state, boostedEffect, card, -1); // 主怪物
                    const mins = state.monsterMinions || [];
                    for (let i = mins.length - 1; i >= 0; i--) {
                        this._dealDamage(state, boostedEffect, card, i);
                    }
                    break;
                case EffectType.DEAL_DAMAGE_PIERCE:
                case EffectType.DEAL_DAMAGE:
                    this._dealDamage(state, boostedEffect, card, targetIndex);
                    break;

                case EffectType.DEAL_DAMAGE_TIMES:
                    for (let i = 0; i < (boostedEffect.times || 1); i++) {
                        this._dealDamage(state, boostedEffect, card, targetIndex);
                    }
                    break;

                case EffectType.GAIN_ARMOR:
                    let armorVal = boostedEffect.value;
                    if (boostedEffect.missingHpRatio) {
                        armorVal = Math.floor((hero.maxHp - hero.hp) * boostedEffect.missingHpRatio);
                    }
                    hero.armor += armorVal;
                    log.push(`🛡️ 获得 ${armorVal} 点护甲（当前：${hero.armor}）`);
                    break;

                case EffectType.GAIN_STRENGTH:
                    hero.strength += boostedEffect.value;
                    log.push(`💪 获得 ${boostedEffect.value} 点力量（当前：${hero.strength}）`);
                    break;

                case EffectType.APPLY_WEAK:
                    target.weak = (target.weak || 0) + boostedEffect.value;
                    log.push(`😵 对【${targetName}】施加 ${boostedEffect.value} 层虚弱（当前：${target.weak}）`);
                    break;

                case EffectType.APPLY_VULNERABLE:
                    target.vulnerable = (target.vulnerable || 0) + boostedEffect.value;
                    log.push(`🎯 对【${targetName}】施加 ${boostedEffect.value} 层易伤（当前：${target.vulnerable}）`);
                    break;

                case EffectType.APPLY_BLEED:
                    target.bleed = (target.bleed || 0) + boostedEffect.value;
                    log.push(`🩸 对【${targetName}】施加 ${boostedEffect.value} 层流血（当前：${target.bleed}）`);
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

                case EffectType.SUMMON_MINION:
                    state.playerMinions = state.playerMinions || [];
                    if (state.playerMinions.length >= 5) {
                        log.push('⚠️ 玩家随从已满（最多5个），无法召唤');
                    } else {
                        const minionDef = PLAYER_MINION_TYPES[boostedEffect.minionId];
                        if (minionDef) {
                            state.playerMinions.push({
                                id: minionDef.id, name: minionDef.name, icon: minionDef.icon,
                                hp: minionDef.hp, maxHp: minionDef.hp, damage: minionDef.damage,
                                armor: 0, strength: 0, weak: 0, vulnerable: 0, bleed: 0,
                                color: minionDef.color, taunt: minionDef.taunt || false,
                                lifesteal: minionDef.lifesteal || false,
                                healOnTurnEnd: minionDef.healOnTurnEnd || 0,
                            });
                            log.push(`🐾 召唤了【${minionDef.name}】！`);
                        }
                    }
                    break;

                case EffectType.REDUCE_STRENGTH:
                    target.strength = Math.max(0, (target.strength || 0) - boostedEffect.value);
                    log.push(`💪 降低【${targetName}】${boostedEffect.value} 点力量（当前：${target.strength}）`);
                    break;

                case EffectType.CONVERT_ARMOR:
                    if (hero.armor > 0) {
                        const gained = Math.floor(hero.armor / (boostedEffect.ratio || 2));
                        hero.strength += gained;
                        log.push(`🔄 消耗 ${hero.armor} 点护甲，获得 ${gained} 点力量（当前力量：${hero.strength}）`);
                        hero.armor = 0;
                    } else {
                        log.push('⚠️ 没有护甲可以转化');
                    }
                    break;

                case EffectType.SACRIFICE_MINION:
                    if (state.playerMinions && state.playerMinions.length > 0) {
                        // 牺牲第一个友方随从
                        const sac = state.playerMinions[0];
                        const strGain = Math.floor(sac.maxHp * (boostedEffect.strRatio || 0.5));
                        hero.strength += strGain;
                        log.push(`💀 牺牲【${sac.name}】，获得 ${strGain} 点力量（当前：${hero.strength}）`);
                        state.playerMinions.splice(0, 1);
                    } else {
                        log.push('⚠️ 没有友方随从可以牺牲');
                    }
                    break;

                case EffectType.HEAL_MINIONS:
                    if (state.playerMinions) {
                        for (const pm of state.playerMinions) {
                            pm.hp = Math.min(pm.maxHp, pm.hp + boostedEffect.value);
                        }
                        log.push(`💚 所有友方随从回复 ${boostedEffect.value} 点生命`);
                    }
                    break;

                default:
                    log.push(`⚠️ 未知效果类型: ${boostedEffect.type}`);
                    break;
            }
        }

        // 圣盾术：力量清零
        if (card.resetStrength) {
            hero.strength = 0;
            log.push('🛡️ 圣盾术：力量清零');
        }
    },

    /**
     * 造成伤害（内部方法）
     */
    _dealDamage(state, effect, card, targetIndex) {
        const hero = state.hero;
        const monster = state.monster;
        const log = state.battleLog;
        const minions = state.monsterMinions || [];
        const isPierce = effect.type === EffectType.DEAL_DAMAGE_PIERCE;

        let target, targetName;
        if (targetIndex !== undefined && targetIndex >= 0 && targetIndex < minions.length) {
            target = minions[targetIndex]; targetName = target.name;
        } else {
            target = monster; targetName = monster.name;
        }

        let baseDamage = effect.value + hero.strength;
        // 斩杀：目标 HP 低于阈值时伤害翻倍
        if (effect.executeThreshold && target.hp <= target.maxHp * effect.executeThreshold) {
            baseDamage *= 2;
            log.push('💀 斩杀！伤害翻倍');
        }
        // 破釜沉舟：英雄 HP 低于一半时追加伤害
        if (effect.lowHpBonus && hero.hp <= hero.maxHp * 0.5) {
            baseDamage += effect.lowHpBonus;
            log.push('🔥 破釜沉舟！追加伤害');
        }
        // 影袭：场上无敌方随从时追加伤害
        if (effect.soloBonus && (state.monsterMinions || []).length === 0) {
            baseDamage += effect.soloBonus;
            log.push('🌑 孤立无援！追加伤害');
        }
        const strBonus = hero.strength;
        if ((target.vulnerable || 0) > 0) baseDamage = Math.floor(baseDamage * (1 + 0.5 * (target.vulnerable || 0)));
        const lifesteal = effect.lifesteal || false;

        const dmgNote = strBonus > 0 ? `（基础 ${effect.value} + 力量 ${strBonus}）` : '';

        let remaining = baseDamage;
        if (!isPierce && (target.armor || 0) > 0) {
            const blocked = Math.min(target.armor || 0, remaining);
            target.armor -= blocked; remaining -= blocked;
            log.push(`⚔️ ${card.name} 对【${targetName}】造成 ${baseDamage} 点伤害${dmgNote}（护甲抵挡 ${blocked}）`);
        }
        if (remaining > 0) {
            target.hp -= remaining;
            if (isPierce) log.push(`🏹 ${card.name} 穿刺【${targetName}】造成 ${baseDamage} 点伤害${dmgNote}（无视护甲，剩余 HP: ${Math.max(0, target.hp)}）`);
            else if (!target.armor) log.push(`⚔️ ${card.name} 对【${targetName}】造成 ${baseDamage} 点伤害${dmgNote}（剩余 HP: ${Math.max(0, target.hp)}）`);
        }

        if (lifesteal && baseDamage > 0) {
            hero.hp = Math.min(hero.maxHp, hero.hp + baseDamage);
            log.push(`💚 吸血回复 ${baseDamage} 点生命`);
        }

        // 闪电箭：击杀抽牌
        if (effect.killDraw && target.hp <= 0) {
            this._drawCards(state, effect.killDraw);
        }

        if (target === monster && (monster.thorns || 0) > 0 && baseDamage > 0) {
            let reflect = monster.thorns || 0;
            if (hero.armor > 0) { const b = Math.min(hero.armor, reflect); hero.armor -= b; reflect -= b; }
            if (reflect > 0) hero.hp -= reflect;
            log.push(`🌿 荆棘反伤：受到 ${monster.thorns} 点反伤`);
        }

        for (let i = state.monsterMinions.length - 1; i >= 0; i--) {
            if (state.monsterMinions[i].hp <= 0) {
                log.push(`💀 随从【${state.monsterMinions[i].name}】被击败`);
                state.monsterMinions.splice(i, 1);
            }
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
                    // 怪物吸血
                    if (effect.lifesteal && damage > 0) {
                        monster.hp = Math.min(monster.maxHp, monster.hp + damage);
                        log.push(`💚 ${monster.name} 吸血回复 ${damage} 点生命`);
                    }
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
                    state.monsterMinions = state.monsterMinions || [];
                    if (state.monsterMinions.length >= 5) {
                        log.push('⚠️ 随从已满，无法召唤');
                    } else {
                        const minionDef = MINION_TYPES[effect.minionId];
                        if (minionDef) {
                            state.monsterMinions.push({
                                id: minionDef.id, name: minionDef.name, icon: minionDef.icon,
                                hp: minionDef.hp, maxHp: minionDef.hp, damage: minionDef.damage,
                                armor: 0, strength: 0, weak: 0, vulnerable: 0, bleed: 0,
                                color: minionDef.color, taunt: minionDef.taunt || false,
                            });
                            log.push(`🐾 ${monster.name} 召唤了【${minionDef.name}】！`);
                        }
                    }
                    break;
                case 'mindControl':
                    if (state.playerMinions && state.playerMinions.length > 0) {
                        const stolen = state.playerMinions.shift();
                        state.monsterMinions = state.monsterMinions || [];
                        if (state.monsterMinions.length < 5) {
                            stolen.color = monster.color;
                            state.monsterMinions.push(stolen);
                            log.push(`🧠 ${monster.name} 控制了【${stolen.name}】！`);
                        } else {
                            log.push('⚠️ 随从已满，控制失败');
                        }
                    } else {
                        log.push('🧠 没有敌方随从可以控制');
                    }
                    break;
                default:
                    log.push(`⚠️ 未知怪物效果: ${effect.type}`);
                    break;
            }
        }

        // 减少怪物身上的 debuff 层数
        this._tickDebuffs(monster);

        // 随从攻击（优先攻击玩家嘲讽随从，目标死亡则切换）
        const minions = state.monsterMinions || [];
        state._minionAttackAnims = state._minionAttackAnims || [];
        for (let mi = 0; mi < minions.length; mi++) {
            const m = minions[mi];
            if (m.hp <= 0) continue; // 攻击者已死则跳过
            let dmg = m.damage;
            const immuneM = (hero.equipment || []).some(eq => eq.effect === 'immune');
            if (immuneM) {
                log.push(`❄️ 寒冰屏障：免疫 ${m.name} 的伤害！`);
                continue;
            }
            const halvedM = (hero.equipment || []).some(eq => eq.effect === 'damageHalved');
            if (halvedM) dmg = Math.ceil(dmg / 2);

            // 实时检测：存活嘲讽随从优先
            const aliveTaunts = (state.playerMinions || []).filter(m => m.taunt && m.hp > 0);
            let targetEntity, targetType, targetIndex;
            if (aliveTaunts.length > 0) {
                targetEntity = aliveTaunts[0];
                targetType = 'playerMinion';
                targetIndex = state.playerMinions.indexOf(targetEntity);
            } else {
                targetEntity = hero;
                targetType = 'hero';
                targetIndex = -1;
            }

            // 目标已死则跳过
            if (targetEntity.hp <= 0) continue;
            let rem = dmg;
            if (targetEntity.armor > 0) {
                const blocked = Math.min(targetEntity.armor, rem);
                targetEntity.armor -= blocked;
                rem -= blocked;
            }
            if (rem > 0) targetEntity.hp -= rem;
            const targetName = targetType === 'hero' ? '英雄' : targetEntity.name;
            log.push(`🐾 ${m.name} 攻击${targetName}，造成 ${dmg} 点伤害`);
            state._minionAttackAnims.push({
                attackerSide: 'monster', attackerIndex: mi,
                targetType: targetType, targetIndex: targetIndex,
                damage: dmg,
                killed: targetEntity.hp <= 0,
            });
        }

        // 玩家随从攻击
        const playerMins = state.playerMinions || [];
        for (let pi = 0; pi < playerMins.length; pi++) {
            const pm = playerMins[pi];
            if (pm.hp <= 0) continue; // 攻击者已死则跳过
            // 检查是否有嘲讽随从
            const tauntMinions = (state.monsterMinions || []).filter(m => m.taunt && m.hp > 0);
            let target, targetType, targetIndex;
            if (tauntMinions.length > 0) {
                target = tauntMinions[0];
                targetType = 'monsterMinion';
                targetIndex = state.monsterMinions.indexOf(target);
            } else {
                target = state.monster;
                targetType = 'monster';
                targetIndex = -1;
            }
            // 目标已死则跳过
            if (target.hp <= 0) continue;
            let dmg = pm.damage;
            const lifesteal = pm.lifesteal || false;

            const hpBefore = target.hp;
            let remaining = dmg;
            if (target.armor > 0) {
                const blocked = Math.min(target.armor, remaining);
                target.armor -= blocked; remaining -= blocked;
            }
            if (remaining > 0) target.hp -= remaining;
            const killed = target.hp <= 0 && hpBefore > 0;
            log.push(`🐾 我方【${pm.name}】攻击${target === state.monster ? state.monster.name : target.name}，造成 ${dmg} 点伤害`);

            if (lifesteal && dmg > 0) {
                hero.hp = Math.min(hero.maxHp, hero.hp + dmg);
                log.push(`💚 ${pm.name} 吸血回复 ${dmg} 点生命`);
            }

            state._minionAttackAnims.push({
                attackerSide: 'player', attackerIndex: pi,
                targetType: targetType, targetIndex: targetIndex,
                damage: dmg, killed: killed,
            });

            // 荆棘反伤
            if (target === state.monster && (state.monster.thorns || 0) > 0) {
                let reflect = state.monster.thorns || 0;
                if (pm.armor > 0) { const b = Math.min(pm.armor, reflect); pm.armor -= b; reflect -= b; }
                if (reflect > 0) pm.hp -= reflect;
                log.push(`🌿 荆棘反伤：${pm.name} 受到 ${state.monster.thorns} 点反伤`);
            }

            if (killed && targetType === 'monster') break;
        }

        // 清理死亡玩家随从
        for (let i = state.playerMinions.length - 1; i >= 0; i--) {
            if (state.playerMinions[i].hp <= 0) {
                log.push(`💀 我方随从【${state.playerMinions[i].name}】被击败`);
                state._minionAttackAnims.push({ attackerSide: 'player', attackerIndex: i, targetType: 'dead', killed: true });
                state.playerMinions.splice(i, 1);
                // 修正后续动画的索引
                state._minionAttackAnims.forEach(a => { if (a.attackerSide === 'player' && a.attackerIndex > i) a.attackerIndex--; });
            }
        }
        // 清理死亡怪物随从
        for (let i = state.monsterMinions.length - 1; i >= 0; i--) {
            if (state.monsterMinions[i].hp <= 0) {
                log.push(`💀 随从【${state.monsterMinions[i].name}】被击败`);
                state._minionAttackAnims.push({ attackerSide: 'monster', attackerIndex: i, targetType: 'dead', killed: true });
                state.monsterMinions.splice(i, 1);
                state._minionAttackAnims.forEach(a => { if (a.attackerSide === 'monster' && a.attackerIndex > i) a.attackerIndex--; });
            }
        }

        // 无动画则清空标记
        if (state._minionAttackAnims && state._minionAttackAnims.length === 0) {
            state._minionAttackAnims = null;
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

        // 随从流血 + debuff
        const mins = state.monsterMinions || [];
        for (const m of mins) {
            if (m.bleed > 0) { m.hp -= m.bleed; log.push(`🩸 ${m.name} 流血：失去 ${m.bleed} 点生命`); }
            this._tickDebuffs(m);
        }
        // 清理死亡随从
        for (let i = state.monsterMinions.length - 1; i >= 0; i--) {
            if (state.monsterMinions[i].hp <= 0) { log.push(`💀 随从【${state.monsterMinions[i].name}】被击败`); state.monsterMinions.splice(i, 1); }
        }

        // 玩家随从流血 + debuff
        const playerMins = state.playerMinions || [];
        for (const pm of playerMins) {
            if (pm.bleed > 0) { pm.hp -= pm.bleed; log.push(`🩸 我方${pm.name}流血：失去 ${pm.bleed} 点生命`); }
            this._tickDebuffs(pm);
        }
        for (let i = state.playerMinions.length - 1; i >= 0; i--) {
            if (state.playerMinions[i].hp <= 0) { log.push(`💀 我方随从【${state.playerMinions[i].name}】被击败`); state.playerMinions.splice(i, 1); }
        }

        // 减少 debuff 层数
        this._tickDebuffs(hero);
        this._tickDebuffs(monster);

        // 影刃被动：首张攻击牌减费
        if (state.heroId === 'shadow_blade') {
            hero.firstAttackDiscount = true;
        }

        // 血猎者被动：HP低于一半时获得力量
        if (state.heroId === 'blood_hunter' && hero.hp <= hero.maxHp * 0.5) {
            hero.strength += 1;
            log.push('🩸 血之渴望：获得 1 点力量');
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
            hero.hp = Math.min(hero.maxHp, hero.hp + 3);
            log.push('✨ 圣光庇护：回复 3 点生命');
        }

        // 玩家随从回合末效果
        const playerMinsEnd = state.playerMinions || [];
        for (const pm of playerMinsEnd) {
            if (pm.healOnTurnEnd > 0 && hero.hp < hero.maxHp) {
                hero.hp = Math.min(hero.maxHp, hero.hp + pm.healOnTurnEnd);
                log.push(`✨ ${pm.name} 圣光回复英雄 ${pm.healOnTurnEnd} 点生命`);
            }
        }

        // 弃掉手牌（保留 retain 牌）
        const retainCards = state.hand.filter(cid => {
            const c = CardLibrary.getCard(cid);
            return c.retain;
        });
        const discardCards = state.hand.filter(cid => !retainCards.includes(cid));
        state.discardPile = state.discardPile.concat(discardCards);
        state.hand = retainCards;
        if (discardCards.length > 0) log.push('🗑️ 手牌弃入弃牌堆');
        if (retainCards.length > 0) log.push(`🔒 保留 ${retainCards.length} 张牌`);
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
