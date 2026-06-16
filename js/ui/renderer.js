/**
 * UI 渲染器
 * 
 * 负责所有 DOM 操作，将游戏状态渲染为可视化界面。
 * 不包含业务逻辑，只做展示。
 */

const UI = {
    // ========== 屏幕切换 ==========

    /** 渲染当前屏幕 */
    render() {
        const app = document.getElementById('app');
        app.innerHTML = '';

        switch (GameState.currentScreen) {
            case 'login':
                this._renderLogin(app);
                break;
            case 'main_menu':
                this._renderMainMenu(app);
                break;
            case 'hero_select':
                this._renderHeroSelect(app);
                break;
            case 'deck_build':
                this._renderDeckBuild(app);
                break;
            case 'battle':
                this._renderBattle(app);
                break;
            case 'upgrade_card':
                this._renderUpgradeCard(app);
                break;
            case 'deck_rebuild':
                this._renderDeckRebuild(app);
                break;
            case 'defeat':
                this._renderDefeat(app);
                break;
            case 'game_complete':
                this._renderGameComplete(app);
                break;
        }
    },

    // ========== 登录界面 ==========

    _renderLogin(app) {
        app.innerHTML = `
            <div class="login-screen">
                <div class="game-title">
                    <h1>⚔️ 猎魔者</h1>
                    <p class="subtitle">Demon Hunter — 单机卡牌战斗</p>
                </div>
                <div class="login-card">
                    <h2>👤 欢迎，猎魔者</h2>
                    <p class="login-hint">请输入你的名字开始狩猎</p>
                    <input type="text" class="login-input" id="login-username" 
                           placeholder="输入用户名（最多12字）" maxlength="12" autofocus>
                    <button class="btn-login" id="btn-login">⚔️ 进入游戏</button>
                    <p class="login-skip" id="login-skip">跳过登录（不记录对战数据）</p>
                </div>
            </div>
        `;

        const doEnter = (username) => {
            if (username && username.trim()) {
                Storage.login(username.trim());
            }
            GameState.currentScreen = 'main_menu';
            this.render();
        };

        document.getElementById('btn-login').addEventListener('click', () => {
            const input = document.getElementById('login-username');
            if (!input.value.trim()) {
                input.style.borderColor = '#e74c3c';
                input.placeholder = '请输入用户名！';
                return;
            }
            doEnter(input.value);
        });

        document.getElementById('login-username').addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                doEnter(e.target.value);
            }
        });

        document.getElementById('login-skip').addEventListener('click', () => {
            doEnter('');
        });
    },

    // ========== 主菜单 ==========

    _renderMainMenu(app) {
        const username = Storage.getUsername();
        const progressHTML = this._renderProgressBar();

        app.innerHTML = `
            <div class="main-menu-screen">
                <div class="top-bar main-top-bar">
                    <div class="top-bar-left">
                        <span class="menu-logo">⚔️ 猎魔者</span>
                        <span class="menu-version">v1.6</span>
                    </div>
                    <div class="top-bar-right">
                        <div class="user-info">
                            👤 ${username || '游客'}
                            ${username ? `<span class="level-badge">⭐ Lv.${GameState.level}</span>` : ''}
                            ${username ? '<span class="btn-logout" id="btn-logout">退出</span>' : ''}
                        </div>
                        ${username ? progressHTML : ''}
                    </div>
                </div>
                <div class="menu-center">
                    <div class="menu-buttons">
                        <button class="btn-menu-primary" id="btn-start-game">⚔️ 开始游戏</button>
                        <button class="btn-menu" id="btn-menu-library">📚 牌库</button>
                        <button class="btn-menu" id="btn-menu-deck">🃏 牌组</button>
                        <button class="btn-menu" id="btn-menu-history">📊 历史记录</button>
                        ${username ? '<button class="btn-menu btn-reset-main" id="btn-reset-main">🔄 重置</button>' : ''}
                    </div>
                </div>
            </div>
        `;

        document.getElementById('btn-start-game').addEventListener('click', () => {
            GameState.currentScreen = 'hero_select';
            this.render();
        });
        document.getElementById('btn-menu-library').addEventListener('click', () => this._showCardLibrary(app));
        document.getElementById('btn-menu-deck').addEventListener('click', () => this._showCurrentDeck(app));
        document.getElementById('btn-menu-history').addEventListener('click', () => this._showHistory(app));
        if (username) {
            document.getElementById('btn-logout').addEventListener('click', () => {
                Storage.logout();
                GameState.init();
                this.render();
            });
            document.getElementById('btn-reset-main').addEventListener('click', () => {
                if (confirm('确定要重置所有存档数据吗？')) {
                    Storage.resetProgress();
                    GameState.init();
                    this.render();
                }
            });
        }
    },

    /** 弹窗：历史记录 */
    _showHistory(app) {
        const records = Storage.getBattleRecords();
        const overlay = this._createOverlay(app);
        const content = records.length > 0 ? `
            <div class="history-table">
                <div class="history-header">
                    <span>英雄</span><span>魔兽</span><span>结果</span><span>回合</span><span>剩余HP</span><span>时间</span>
                </div>
                ${records.map(r => `
                    <div class="history-row ${r.result}">
                        <span>${r.heroIcon} ${r.heroName}</span>
                        <span>${r.monsterIcon} ${r.monsterName}</span>
                        <span class="result-badge ${r.result}">${r.result === 'win' ? '🏆 胜利' : '💀 失败'}</span>
                        <span>${r.turns}回合</span>
                        <span>❤️ ${r.hpRemaining}</span>
                        <span class="history-time">${Storage.formatTime(r.timestamp)}</span>
                    </div>
                `).join('')}
            </div>
        ` : '<p class="modal-empty">📭 暂无对战记录</p>';

        overlay.innerHTML = `
            <div class="modal-card">
                <h2>📊 最近对战记录</h2>
                ${content}
                <button class="btn-home modal-close">关闭</button>
            </div>
        `;
        overlay.querySelector('.modal-close').addEventListener('click', () => overlay.remove());
        overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    },

    // ========== 英雄选择界面 ==========

    _renderHeroSelect(app) {
        const heroes = HeroLibrary.getAll();
        const savedHeroId = Storage.getHeroId();
        const savedRound = Storage.getRoundProgress();
        const hasProgress = savedHeroId && savedRound && savedRound.order && savedRound.order.length > 0;

        app.innerHTML = `
            <div class="hero-select-screen">
                <div class="hero-select-top">
                    <button class="btn-back" id="btn-back-hero">← 返回</button>
                    <span class="hero-select-title">选择猎魔者</span>
                </div>
                ${this._renderProgressBar()}
                <div class="hero-cards">
                    ${heroes.map(h => `
                        <div class="hero-card" style="border-color: ${h.color};">
                            <div class="hero-icon">${h.icon}</div>
                            <div class="hero-name" style="color: ${h.color};">${h.name}</div>
                            <div class="hero-title">${h.title}</div>
                            <div class="hero-desc">${h.description}</div>
                            <div class="hero-stats"><span>❤️ HP: ${h.maxHp}</span></div>
                            <div class="hero-passive">
                                <strong>被动：</strong>${h.passiveName}<br><small>${h.passiveDesc}</small>
                            </div>
                            <div class="hero-skill">
                                <strong>技能：</strong>${h.skillName}<br><small>${h.skillDescription}</small>
                            </div>
                            ${h.id === savedHeroId && hasProgress
                                ? `<button class="btn-select btn-continue" data-hero="${h.id}">▶ 继续冒险</button>`
                                : `<button class="btn-select" data-hero="${h.id}">选择 ${h.name}</button>`
                            }
                        </div>
                    `).join('')}
                </div>
            </div>
        `;

        document.getElementById('btn-back-hero').addEventListener('click', () => {
            GameState.currentScreen = 'main_menu';
            this.render();
        });

        app.querySelectorAll('.btn-select').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const heroId = e.target.dataset.hero;
                const isContinue = e.target.classList.contains('btn-continue');
                GameState.selectHero(heroId);
                if (isContinue) GameState.continueAdventure();
                this.render();
            });
        });
    },

    /** 进度条：当前等级 + 即将挑战的魔兽 */
    _renderProgressBar() {
        const order = GameState.roundMonsterOrder;
        const index = GameState.roundMonsterIndex;
        const hasProgress = order && order.length > 0 && index < order.length;

        let progressHTML = '';
        if (hasProgress) {
            const nextMonsterId = order[index];
            const nextMonster = MonsterLibrary.getMonster(nextMonsterId);
            progressHTML = `
                <div class="progress-detail">
                    <span>⚔️ 进度：第 <strong>${index}/${order.length}</strong> 只</span>
                    <span class="progress-monster">🐺 即将挑战：${nextMonster.icon} ${nextMonster.name}</span>
                </div>
            `;
        } else if (GameState.deck.length > 0) {
            progressHTML = `<div class="progress-detail"><span>📭 本轮已完成，选择英雄开始新一轮</span></div>`;
        }

        return `
            <div class="progress-bar">
                <div class="progress-level">
                    <span class="progress-label">🏰 等级</span>
                    <span class="progress-value">Lv.${GameState.level} / 10</span>
                </div>
                ${progressHTML}
            </div>
        `;
    },

    /** 弹窗：查看牌库 */
    _showCardLibrary(app) {
        const allCards = CardLibrary.getAllCards();
        const overlay = this._createOverlay(app);
        overlay.innerHTML = `
            <div class="modal-card">
                <h2>📚 全部卡牌 (${allCards.length} 张)</h2>
                <div class="modal-grid">${allCards.map(c => {
                    const upgLv = GameState.cardUpgrades[c.id] || 0;
                    const desc = CardLibrary.getUpgradedDescription(c, upgLv);
                    return `
                    <div class="modal-card-item" style="border-color: ${c.color};${upgLv > 0 ? ' box-shadow: 0 0 6px rgba(46,204,113,0.35);' : ''}">
                        <div class="card-cost">⚡${c.cost}</div>
                        <div class="card-name" style="color: ${c.color};">${c.name}</div>
                        <div class="card-type">${this._typeLabel(c.type)}</div>
                        <div class="card-desc"${upgLv > 0 ? ' style="color:#2ecc71;"' : ''}>${desc}</div>
                        ${upgLv > 0 ? `<div class="upgrade-badge" style="position:static;display:inline-block;margin-top:4px;">+${upgLv}</div>` : ''}
                        ${c.heroRestriction ? `<div class="card-hero-only">${c.heroRestriction === 'blood_hunter' ? '🩸血猎' : c.heroRestriction === 'shadow_blade' ? '🗡️影刃' : '✨圣光'}专属</div>` : ''}
                    </div>
                `; }).join('')}</div>
                <button class="btn-home modal-close">关闭</button>
            </div>
        `;
        overlay.querySelector('.modal-close').addEventListener('click', () => overlay.remove());
        overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    },

    /** 弹窗：查看当前牌组 */
    _showCurrentDeck(app) {
        const overlay = this._createOverlay(app);
        if (!GameState.deck || GameState.deck.length === 0) {
            overlay.innerHTML = `
                <div class="modal-card">
                    <h2>🃏 当前牌组</h2>
                    <p class="modal-empty">尚未组建牌组，请先选择英雄并组牌。</p>
                    <button class="btn-home modal-close">关闭</button>
                </div>
            `;
        } else {
            const counts = {};
            GameState.deck.forEach(id => { counts[id] = (counts[id] || 0) + 1; });
            const cards = Object.entries(counts).map(([id, count]) => {
                const card = CardLibrary.getCard(id);
                const upgLv = GameState.cardUpgrades[id] || 0;
                const desc = CardLibrary.getUpgradedDescription(card, upgLv);
                return { ...card, count, upgLv, desc };
            });

            overlay.innerHTML = `
                <div class="modal-card">
                    <h2>🃏 当前牌组 (${GameState.deck.length} 张)</h2>
                    <div class="modal-grid">${cards.map(c => `
                        <div class="modal-card-item" style="border-color: ${c.color};${c.upgLv > 0 ? ' box-shadow: 0 0 6px rgba(46,204,113,0.35);' : ''}">
                            <div class="card-cost">⚡${c.cost} <span class="card-count">×${c.count}</span></div>
                            <div class="card-name" style="color: ${c.color};">${c.name}</div>
                            <div class="card-desc"${c.upgLv > 0 ? ' style="color:#2ecc71;"' : ''}>${c.desc}</div>
                            ${c.upgLv > 0 ? `<div class="upgrade-badge" style="position:static;display:inline-block;margin-top:4px;">+${c.upgLv}</div>` : ''}
                        </div>
                    `).join('')}</div>
                    <button class="btn-home modal-close">关闭</button>
                </div>
            `;
        }
        overlay.querySelector('.modal-close').addEventListener('click', () => overlay.remove());
        overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    },

    /** 创建遮罩层 */
    _createOverlay(app) {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        app.appendChild(overlay);
        return overlay;
    },

    // ========== 战斗界面 ==========

    _renderBattle(app) {
        const hero = GameState.hero;
        const monster = GameState.monster;
        const heroDef = HeroLibrary.getHero(GameState.heroId);

        app.innerHTML = `
            <div class="battle-screen">
                <!-- 左侧：战斗日志 -->
                <div class="log-sidebar">
                    <div class="log-title">📋 战斗日志</div>
                    <div class="log-content" id="battle-log">
                        ${GameState.battleLog.map(l => `<div class="log-line">${l}</div>`).join('')}
                    </div>
                </div>

                <!-- 右侧：主战斗区域 -->
                <div class="battle-main">
                    <!-- 顶栏：返回按钮 -->
                    <div class="battle-top-bar">
                        <span class="turn-info">第 ${GameState.turn} 回合</span>
                        <button class="btn-return" id="btn-return-battle" title="放弃本场战斗">🏠 返回</button>
                    </div>

                    <!-- 上方：魔兽 -->
                    <div class="monster-zone">
                        <div class="monster-card${GameState.targeting ? ' targetable' : ''}" style="border-color: ${monster.color};" data-target="-1">
                            <div class="monster-icon">${monster.icon}</div>
                            <div class="monster-info">
                                <div class="monster-name">${monster.name}</div>
                                <div class="hp-bar-container">
                                    <div class="hp-bar-wrap"><div class="hp-bar monster-hp-bar" style="width:${Math.max(0, monster.hp / monster.maxHp * 100)}%; background: ${monster.color};"></div></div>
                                    <span class="hp-text">❤️ ${Math.max(0, monster.hp)}/${monster.maxHp}</span>
                                </div>
                                <div class="status-icons">
                                    ${monster.armor > 0 ? `<span class="status armor" title="护甲：抵挡等量伤害">🛡️${monster.armor}</span>` : ''}
                                    ${monster.strength > 0 ? `<span class="status strength" title="力量：攻击伤害 +${monster.strength}">💪${monster.strength}</span>` : ''}
                                    ${monster.weak > 0 ? `<span class="status debuff" title="虚弱：造成的伤害 -25%（每层）">😵${monster.weak}</span>` : ''}
                                    ${monster.vulnerable > 0 ? `<span class="status debuff" title="易伤：受到的伤害 +50%（每层）">🎯${monster.vulnerable}</span>` : ''}
                                    ${monster.bleed > 0 ? `<span class="status debuff" title="流血：每回合失去 ${monster.bleed} 点生命">🩸${monster.bleed}</span>` : ''}
                                    ${monster.thorns > 0 ? `<span class="status buff" title="荆棘：受到攻击时反伤 ${monster.thorns} 点">🌿${monster.thorns}</span>` : ''}
                                    ${monster.regen > 0 ? `<span class="status buff" title="再生：每回合回复 ${monster.regen} 点生命">💚${monster.regen}</span>` : ''}
                                </div>
                            </div>
                        </div>
                        ${GameState.lastMonsterAction ? `
                        <div class="monster-action-card" style="border-color: ${GameState.lastMonsterAction.color || monster.color};">
                            <div class="monster-action-icon">${this._actionIcon(GameState.lastMonsterAction)}</div>
                            <div class="monster-action-name">${GameState.lastMonsterAction.name}</div>
                            <div class="monster-action-desc">${GameState.lastMonsterAction.description}</div>
                        </div>
                        ` : ''}
                    </div>

                    <!-- 中间：随从对战区 -->
                    <div class="minion-battle-zone">
                        <!-- 怪物随从区 -->
                        <div class="minion-row monster-minion-row">
                            <span class="minion-row-label">🐺 敌方随从</span>
                            <div class="minion-slots">
                                ${[0,1,2,3,4].map(i => this._renderMonsterMinionSlot(i)).join('')}
                            </div>
                        </div>
                        <!-- 玩家随从区 -->
                        <div class="minion-row player-minion-row">
                            <span class="minion-row-label">⚔️ 我方随从</span>
                            <div class="minion-slots">
                                ${[0,1,2,3,4].map(i => this._renderPlayerMinionSlot(i)).join('')}
                            </div>
                        </div>
                    </div>

                    <!-- 下方：英雄 -->
                    <div class="hero-zone">
                        <div class="hero-battle-card">
                            <div class="hero-battle-info">
                                <span class="hero-battle-name">${heroDef.icon} ${heroDef.name}</span>
                                <div class="hp-bar-container small">
                                    <div class="hp-bar-wrap"><div class="hp-bar hero-hp-bar" style="width:${Math.max(0, hero.hp / hero.maxHp * 100)}%;"></div></div>
                                    <span class="hp-text">❤️ ${Math.max(0, hero.hp)}/${hero.maxHp}</span>
                                </div>
                                <div class="status-icons">
                                    <span class="status energy" title="能量：用于打出卡牌">⚡${hero.energy}</span>
                                    ${hero.armor > 0 ? `<span class="status armor" title="护甲：抵挡等量伤害">🛡️${hero.armor}</span>` : ''}
                                    ${hero.strength > 0 ? `<span class="status strength" title="力量：攻击伤害 +${hero.strength}">💪${hero.strength}</span>` : ''}
                                    ${hero.weak > 0 ? `<span class="status debuff" title="虚弱：造成的伤害 -25%（每层）">😵${hero.weak}</span>` : ''}
                                    ${hero.vulnerable > 0 ? `<span class="status debuff" title="易伤：受到的伤害 +50%（每层）">🎯${hero.vulnerable}</span>` : ''}
                                    ${hero.bleed > 0 ? `<span class="status debuff" title="流血：每回合失去 ${hero.bleed} 点生命">🩸${hero.bleed}</span>` : ''}
                                </div>
                                <div class="deck-info">
                                    📦 抽牌堆: ${GameState.drawPile.length} | 🗑️ 弃牌堆: ${GameState.discardPile.length}
                                </div>
                            </div>
                            ${this._renderEquipment()}
                            <div class="hero-actions">
                                <button class="btn-skill" id="btn-hero-skill" 
                                    ${GameState.heroSkillUsed ? 'disabled' : ''}
                                    title="${heroDef.skillDescription}">
                                    ⭐ ${heroDef.skillName}
                                    ${GameState.heroSkillUsed ? '(已使用)' : ''}
                                </button>
                                <button class="btn-end-turn" id="btn-end-turn">⏩ 结束回合</button>
                            </div>
                        </div>
                    </div>

                    <!-- 底部：手牌 -->
                    <div class="hand-zone">
                        <div class="hand-label">🃏 手牌（点击出牌）</div>
                        <div class="hand-cards" id="hand-cards">
                            ${this._renderHandCards()}
                        </div>
                    </div>
                </div>
            </div>
        `;

        // 绑定事件
        this._bindBattleEvents();
        this._scrollLogToBottom();

        // 播放随从攻击动画
        if (GameState._minionAttackAnims && GameState._minionAttackAnims.length > 0) {
            this._playMinionAttackAnims();
        }
    },

    /** 渲染手牌 */
    _renderHandCards() {
        if (GameState.hand.length === 0) {
            return '<div class="no-cards">手中无牌</div>';
        }

        return GameState.hand.map((cardId, idx) => {
            const card = CardLibrary.getCard(cardId);
            const canPlay = CombatEngine.canPlayCard(GameState, cardId);
            const actualCost = CombatEngine.getActualCost(GameState, card);
            const costDisplay = actualCost !== card.cost
                ? `<span class="cost-discount">${card.cost}→${actualCost}</span>`
                : `${actualCost}`;

            const upgradeLv = GameState.cardUpgrades[card.id] || 0;
            const upgBadge = upgradeLv > 0
                ? `<div class="card-upgrade-badge">+${upgradeLv}</div>`
                : '';
            const displayDesc = CardLibrary.getUpgradedDescription(card, upgradeLv);

            return `
                <div class="card ${canPlay ? 'playable' : 'unplayable'}" 
                     data-card-id="${card.id}"
                     style="border-color: ${card.color}; z-index: ${idx + 1}; ${upgradeLv > 0 ? ' box-shadow: 0 0 6px rgba(46,204,113,0.35);' : ''}"
                     title="${displayDesc}${!canPlay ? ' (能量不足)' : ''}">
                    <div class="card-cost">⚡${costDisplay}</div>
                    <div class="card-name" style="color: ${card.color};">${card.name}</div>
                    <div class="card-type">${this._typeLabel(card.type)}</div>
                    <div class="card-desc"${upgradeLv > 0 ? ' style="color:#2ecc71;"' : ''}>${displayDesc}</div>
                    ${upgBadge}
                    ${card.rarity === 'rare' ? '<div class="card-rarity">稀有</div>' : ''}
                    ${card.rarity === 'uncommon' ? '<div class="card-rarity uncommon">精良</div>' : ''}
                </div>
            `;
        }).join('');
    },

    /** 渲染怪物随从槽位（中间随从区） */
    _renderMonsterMinionSlot(index) {
        const minions = GameState.monsterMinions || [];
        const m = minions[index];
        const targeting = GameState.targeting;
        const isTarget = targeting ? ' targetable' : '';
        if (!m) return '<div class="minion-slot-battle empty"></div>';
        return `
            <div class="minion-slot-battle ${isTarget}" style="border-color: ${m.color};" data-target="${index}">
                ${m.taunt ? '<div class="taunt-badge" title="嘲讽">🛡️</div>' : ''}
                <div class="minion-icon-sm">${m.icon}</div>
                <div class="minion-name-sm">${m.name}</div>
                <div class="minion-atk">⚔️${m.damage}</div>
                <div class="hp-bar-micro"><div style="width:${Math.max(0, m.hp / m.maxHp * 100)}%; background:${m.color};"></div></div>
                <div class="hp-text-sm">${Math.max(0, m.hp)}/${m.maxHp}</div>
            </div>
        `;
    },

    /** 渲染玩家随从槽位（中间随从区） */
    _renderPlayerMinionSlot(index) {
        const minions = GameState.playerMinions || [];
        const m = minions[index];
        if (!m) return '<div class="minion-slot-battle empty"></div>';
        return `
            <div class="minion-slot-battle player-minion" style="border-color: ${m.color};">
                ${m.taunt ? '<div class="taunt-badge" title="嘲讽">🛡️</div>' : ''}
                <div class="minion-icon-sm">${m.icon}</div>
                <div class="minion-name-sm">${m.name}</div>
                <div class="minion-atk">⚔️${m.damage}</div>
                <div class="hp-bar-micro"><div style="width:${Math.max(0, m.hp / m.maxHp * 100)}%; background:${m.color};"></div></div>
                <div class="hp-text-sm">${Math.max(0, m.hp)}/${m.maxHp}</div>
            </div>
        `;
    },

    /** 渲染装备区 */
    _renderEquipment() {
        const eqs = GameState.hero.equipment || [];
        if (eqs.length === 0) return '';
        return `
            <div class="equipment-zone">
                ${eqs.map(eq => `
                    <div class="equipment-icon" style="border-color: ${eq.color};" title="${eq.name}：${this._eqDesc(eq)} 剩余 ${eq.durability}/${eq.maxDurability} 回合">
                        <span class="eq-icon">${eq.icon}</span>
                        <span class="eq-durability">${eq.durability}</span>
                    </div>
                `).join('')}
            </div>
        `;
    },

    _eqDesc(eq) {
        const map = {
            strength: `攻击力 +${eq.value}`,
            immune: '免疫伤害',
            damageHalved: '受伤减半',
            thorns: `荆棘 +${eq.value}`,
            energyPerTurn: `每回合 +${eq.value} 能量`,
        };
        return map[eq.effect] || eq.effect;
    },

    _typeLabel(type) {
        const map = { attack: '⚔️ 攻击', defense: '🛡️ 防御', skill: '✨ 技能', equipment: '🔧 装备' };
        return map[type] || type;
    },

    _actionIcon(action) {
        const desc = (action.description || '').toLowerCase();
        if (desc.includes('伤害')) return '⚔️';
        if (desc.includes('护甲')) return '🛡️';
        if (desc.includes('力量')) return '💪';
        if (desc.includes('流血')) return '🩸';
        if (desc.includes('虚弱')) return '😵';
        if (desc.includes('易伤')) return '🎯';
        if (desc.includes('回复') || desc.includes('生命')) return '💚';
        if (desc.includes('召唤')) return '🐾';
        return '🐺';
    },

    /** 绑定战斗事件 */
    _bindBattleEvents() {
        const targeting = GameState.targeting;

        // 目标选择模式
        if (targeting) {
            const card = CardLibrary.getCard(targeting.cardId);
            const validTargets = CardLibrary.getValidTargets(card);
            const hasTaunt = (GameState.monsterMinions || []).some(m => m.taunt && m.hp > 0);

            // 创建瞄准画布
            const canvas = document.createElement('canvas');
            canvas.id = 'target-arrow';
            canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:999;';
            document.body.appendChild(canvas);
            const ctx = canvas.getContext('2d');
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;

            // 找到触发卡牌的位置
            const playedCard = document.querySelector(`.card[data-card-id="${targeting.cardId}"]`);
            const cardRect = playedCard ? playedCard.getBoundingClientRect() : null;
            const startX = cardRect ? cardRect.left + cardRect.width / 2 : window.innerWidth / 2;
            const startY = cardRect ? cardRect.top + cardRect.height / 2 : window.innerHeight / 2;

            const onMouseMove = (e) => {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                ctx.setLineDash([6, 4]);
                ctx.strokeStyle = 'rgba(243,156,18,0.8)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(startX, startY);
                ctx.lineTo(e.clientX, e.clientY);
                ctx.stroke();
            };
            document.addEventListener('mousemove', onMouseMove);
            onMouseMove({ clientX: startX, clientY: startY + 50 });

            const cleanup = () => {
                document.removeEventListener('mousemove', onMouseMove);
                document.removeEventListener('keydown', cancel);
                if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
            };

            document.querySelectorAll('.targetable').forEach(el => {
                const tid = parseInt(el.dataset.target);
                // 嘲讽检查：有嘲讽随从时只能选嘲讽随从
                let isValid = (tid === -1 && validTargets !== 'minion') ||
                              (tid >= 0 && validTargets !== 'monster');
                if (hasTaunt && tid === -1) isValid = false; // 有嘲讽时不能选魔兽
                if (hasTaunt && tid >= 0) {
                    const m = (GameState.monsterMinions || [])[tid];
                    isValid = m && m.taunt && m.hp > 0;
                }

                if (isValid) {
                    el.classList.add('valid-target');
                    el.addEventListener('click', function handler(e) {
                        e.stopPropagation(); e.preventDefault();
                        cleanup();
                        GameState.playCard(targeting.cardId, tid);
                        this.render();
                    }.bind(this));
                } else {
                    // 不可选目标点击弹窗
                    el.addEventListener('click', function handler(e) {
                        e.stopPropagation(); e.preventDefault();
                        if (hasTaunt && tid === -1) {
                            alert('存在嘲讽随从，必须先攻击嘲讽随从！');
                        } else {
                            alert(`该对象不可被释放【${card.name}】`);
                        }
                    }.bind(this));
                }
            });

            // ESC 或右键取消
            const cancel = (e) => {
                if (e.type === 'contextmenu' || e.key === 'Escape') {
                    if (e.type === 'contextmenu') e.preventDefault();
                    cleanup();
                    GameState.targeting = null;
                    this.render();
                }
            };
            document.addEventListener('contextmenu', cancel, { once: true });
            document.addEventListener('keydown', cancel, { once: true });
            return;
        }

        // 卡牌点击
        document.querySelectorAll('.card.playable').forEach(cardEl => {
            cardEl.addEventListener('click', (e) => {
                const cardId = e.currentTarget.dataset.cardId;
                const result = GameState.playCard(cardId);
                if (result === 'targeting') {
                    this.render();
                } else {
                    this.render();
                }
            });
        });

        // 英雄技能
        const skillBtn = document.getElementById('btn-hero-skill');
        if (skillBtn && !GameState.heroSkillUsed) {
            skillBtn.addEventListener('click', () => {
                GameState.useHeroSkill();
                this.render();
            });
        }

        // 结束回合
        const endTurnBtn = document.getElementById('btn-end-turn');
        if (endTurnBtn) {
            endTurnBtn.addEventListener('click', () => {
                GameState.endPlayerTurn();
                this.render();
                // render重建DOM，需重新query并禁用按钮
                const btn = document.getElementById('btn-end-turn');
                if (btn) btn.disabled = true;
                // 动画系统会处理新回合开始
                const noAnims = !GameState._minionAttackAnims || GameState._minionAttackAnims.length === 0;
                if (GameState._needsNewTurn && noAnims) {
                    setTimeout(() => {
                        if (GameState.currentScreen === 'battle' && GameState._needsNewTurn) {
                            GameState.startNewTurn();
                            this.render();
                        }
                    }, 1200);
                }
            });
        }

        // 返回主界面
        const returnBtn = document.getElementById('btn-return-battle');
        if (returnBtn) {
            returnBtn.addEventListener('click', () => {
                if (confirm('确定要放弃本场战斗返回主界面吗？')) {
                    GameState.returnToMain();
                    this.render();
                }
            });
        }
    },

    /** 滚动日志到底部 */
    _scrollLogToBottom() {
        setTimeout(() => {
            const logEl = document.getElementById('battle-log');
            if (logEl) logEl.scrollTop = logEl.scrollHeight;
        }, 50);
    },

    /** 播放随从攻击动画序列 */
    _playMinionAttackAnims() {
        const anims = GameState._minionAttackAnims;
        if (!anims || anims.length === 0) return;
        GameState._minionAttackAnims = [];

        // 禁用按钮防止动画期间操作（重新查询，render可能已重建DOM）
        const endTurnBtn = document.getElementById('btn-end-turn');
        if (endTurnBtn) endTurnBtn.disabled = true;

        const DURATION = 250; // 单次飞行时间(ms)

        const playNext = (index) => {
            if (index >= anims.length) {
                // 动画全部完成，清理并处理回合结束
                const btn = document.getElementById('btn-end-turn');
                if (btn) btn.disabled = false;
                GameState._minionAttackAnims = null;
                // 延迟判定：胜负或新回合
                GameState.finishTurnAfterAnim();
                this.render();
                if (GameState._needsNewTurn) {
                    setTimeout(() => {
                        if (GameState.currentScreen === 'battle' && GameState._needsNewTurn) {
                            GameState.startNewTurn();
                            this.render();
                        }
                    }, 400);
                }
                return;
            }

            const anim = anims[index];
            if (anim.targetType === 'dead') {
                // 随从死亡动画：立即缩小消失
                const side = anim.attackerSide === 'monster' ? 'monster' : 'player';
                const slots = document.querySelectorAll(`.${side === 'monster' ? 'monster-minion-row' : 'player-minion-row'} .minion-slot-battle`);
                const el = slots[anim.attackerIndex];
                if (el && !el.classList.contains('empty')) {
                    el.style.transition = 'opacity 0.15s, transform 0.15s';
                    el.style.opacity = '0';
                    el.style.transform = 'scale(0.3)';
                    setTimeout(() => {
                        el.classList.add('empty');
                        el.style.opacity = '';
                        el.style.transform = '';
                    }, 150);
                }
                setTimeout(() => playNext(index + 1), 180);
                return;
            }

            // 找到攻击者元素
            const attackerSide = anim.attackerSide === 'monster' ? 'monster' : 'player';
            const attackerSlots = document.querySelectorAll(`.${attackerSide === 'monster' ? 'monster-minion-row' : 'player-minion-row'} .minion-slot-battle`);
            const attackerEl = attackerSlots[anim.attackerIndex];
            if (!attackerEl || attackerEl.classList.contains('empty')) {
                setTimeout(() => playNext(index + 1), 50);
                return;
            }

            // 找到目标元素
            let targetEl = null;
            if (anim.targetType === 'hero') {
                targetEl = document.querySelector('.hero-battle-card');
            } else if (anim.targetType === 'monster') {
                targetEl = document.querySelector('.monster-card');
            } else if (anim.targetType === 'monsterMinion') {
                const targetSlots = document.querySelectorAll('.monster-minion-row .minion-slot-battle');
                targetEl = targetSlots[anim.targetIndex];
            } else if (anim.targetType === 'playerMinion') {
                const targetSlots = document.querySelectorAll('.player-minion-row .minion-slot-battle');
                targetEl = targetSlots[anim.targetIndex];
            }
            if (!targetEl) {
                setTimeout(() => playNext(index + 1), 50);
                return;
            }

            // 解析目标HP信息（用于动画中更新HP条）
            let targetMaxHp = 100, targetCurHp = 0;
            const hpText = targetEl.querySelector('.hp-text');
            if (hpText) {
                const match = hpText.textContent.match(/(\d+)\/(\d+)/);
                if (match) { targetCurHp = parseInt(match[1]); targetMaxHp = parseInt(match[2]); }
            }
            const newHp = Math.max(0, targetCurHp - anim.damage);

            const aRect = attackerEl.getBoundingClientRect();
            const tRect = targetEl.getBoundingClientRect();

            // 克隆攻击者
            const clone = attackerEl.cloneNode(true);
            clone.style.position = 'fixed';
            clone.style.left = aRect.left + 'px';
            clone.style.top = aRect.top + 'px';
            clone.style.width = aRect.width + 'px';
            clone.style.height = aRect.height + 'px';
            clone.style.zIndex = '999';
            clone.style.transition = `left ${DURATION}ms ease-in, top ${DURATION}ms ease-in, transform ${DURATION/2}ms ease-out`;
            clone.style.margin = '0';
            clone.style.pointerEvents = 'none';
            document.body.appendChild(clone);

            // 隐藏原元素
            attackerEl.style.opacity = '0.3';

            // 飞行到目标
            requestAnimationFrame(() => {
                clone.style.left = (tRect.left + tRect.width / 2 - aRect.width / 2) + 'px';
                clone.style.top = (tRect.top + tRect.height / 2 - aRect.height / 2) + 'px';
                clone.style.transform = 'scale(1.15)';
            });

            // 撞击闪烁 + 更新HP
            setTimeout(() => {
                targetEl.style.transition = 'background 0.15s';
                targetEl.style.background = anim.killed ? '#e74c3c' : '#f39c12';
                // 伤害数字
                this._showDamageNumber(targetEl, anim.damage);
                // 同步更新HP条
                const hpBar = targetEl.querySelector('.hp-bar, .hp-bar-micro div');
                const hpTextEl = targetEl.querySelector('.hp-text, .hp-text-sm');
                if (hpBar) hpBar.style.width = Math.max(0, newHp / targetMaxHp * 100) + '%';
                if (hpTextEl) hpTextEl.textContent = `❤️ ${newHp}/${targetMaxHp}`;
            }, DURATION);

            // 飞回
            setTimeout(() => {
                clone.style.left = aRect.left + 'px';
                clone.style.top = aRect.top + 'px';
                clone.style.transform = 'scale(1)';
                targetEl.style.background = '';
            }, DURATION + 150);

            // 清理
            setTimeout(() => {
                clone.remove();
                attackerEl.style.opacity = '';
                if (anim.killed) {
                    if (anim.targetType === 'monsterMinion' || anim.targetType === 'playerMinion') {
                        // 随从死亡立即消失
                        targetEl.style.transition = 'opacity 0.15s, transform 0.15s';
                        targetEl.style.opacity = '0';
                        targetEl.style.transform = 'scale(0.3)';
                        setTimeout(() => {
                            targetEl.classList.add('empty');
                            targetEl.style.opacity = '';
                            targetEl.style.transform = '';
                        }, 150);
                    } else if (anim.targetType === 'monster') {
                        targetEl.style.transition = 'opacity 0.5s, transform 0.5s';
                        targetEl.style.opacity = '0';
                        targetEl.style.transform = 'scale(0.8)';
                    }
                }
                playNext(index + 1);
            }, DURATION * 1.6 + 150);
        };

        playNext(0);
    },

    /** 显示伤害数字 */
    _showDamageNumber(targetEl, damage) {
        const num = document.createElement('div');
        num.textContent = '-' + damage;
        num.style.cssText = `
            position: fixed;
            left: ${targetEl.getBoundingClientRect().left + targetEl.getBoundingClientRect().width / 2}px;
            top: ${targetEl.getBoundingClientRect().top}px;
            color: #e74c3c;
            font-size: 22px;
            font-weight: bold;
            pointer-events: none;
            z-index: 1000;
            text-shadow: 0 0 8px rgba(231,76,60,0.8);
            animation: dmgFloat 0.8s ease-out forwards;
        `;
        document.body.appendChild(num);
        setTimeout(() => num.remove(), 800);
    },

    // ========== 组牌界面 ==========

    _renderDeckBuild(app) {
        const allCards = CardLibrary.getAllCards();
        // selected counts: { cardId: count }
        const selected = {};
        let totalSelected = 0;

        const isAvailable = (card) => !card.heroRestriction || card.heroRestriction === GameState.heroId;

        const renderContent = () => {
            const gridHTML = allCards.map(c => {
                const count = selected[c.id] || 0;
                const avail = isAvailable(c);
                return `
                    <div class="deck-build-card ${count > 0 ? 'selected' : ''} ${!avail ? 'restricted' : ''}" data-card-id="${c.id}"
                         style="border-color: ${c.color};"
                         title="${!avail ? '该卡牌为其他英雄专属' : ''}">
                        <div class="card-cost">⚡${c.cost}</div>
                        <div class="card-name" style="color: ${c.color};">${c.name}</div>
                        <div class="card-type">${this._typeLabel(c.type)}</div>
                        <div class="card-desc">${c.description}</div>
                        ${!avail ? '<div class="restricted-tag">🔒 专属</div>' : ''}
                        <div class="select-count">${count > 0 ? '✅ ×' + count : (!avail ? '' : '左键添加')}</div>
                    </div>
                `;
            }).join('');

            return `
                <div class="deck-build-screen">
                    <h1>🃏 组建牌组</h1>
                    <p class="build-info">选择 <strong>20</strong> 张卡牌组成你的牌组 
                        <span class="build-progress">（已选：${totalSelected}/20）</span>
                    </p>
                    <p class="rebuild-note">💡 左键添加（每张最多2张），右键撤销</p>
                    <div class="build-grid">${gridHTML}</div>
                    <div class="build-actions">
                        <button class="btn-home" id="btn-cancel-build">返回</button>
                        <button class="btn-confirm-build ${totalSelected === 20 ? '' : 'disabled'}" 
                                id="btn-confirm-build" ${totalSelected === 20 ? '' : 'disabled'}>
                            ⚔️ 开始冒险
                        </button>
                    </div>
                </div>
            `;
        };

        app.innerHTML = renderContent();

        const bindEvents = () => {
            app.querySelectorAll('.deck-build-card').forEach(cardEl => {
                cardEl.addEventListener('click', (e) => {
                    if (e.currentTarget.classList.contains('restricted')) return;
                    const cardId = e.currentTarget.dataset.cardId;
                    const cur = selected[cardId] || 0;
                    if (cur >= 2 || totalSelected >= 20) return;
                    selected[cardId] = cur + 1;
                    totalSelected++;
                    const grid = app.querySelector('.build-grid');
                    const scrollTop = grid ? grid.scrollTop : 0;
                    app.innerHTML = renderContent();
                    const newGrid = app.querySelector('.build-grid');
                    if (newGrid) newGrid.scrollTop = scrollTop;
                    bindEvents();
                });
                cardEl.addEventListener('contextmenu', (e) => {
                    e.preventDefault();
                    if (e.currentTarget.classList.contains('restricted')) return;
                    const cardId = e.currentTarget.dataset.cardId;
                    if (selected[cardId]) {
                        selected[cardId]--;
                        totalSelected--;
                        if (!selected[cardId]) delete selected[cardId];
                        const grid = app.querySelector('.build-grid');
                        const scrollTop = grid ? grid.scrollTop : 0;
                        app.innerHTML = renderContent();
                        const newGrid = app.querySelector('.build-grid');
                        if (newGrid) newGrid.scrollTop = scrollTop;
                        bindEvents();
                    }
                });
            });

            const confirmBtn = document.getElementById('btn-confirm-build');
            if (confirmBtn && totalSelected === 20) {
                confirmBtn.addEventListener('click', () => {
                    const cardIds = [];
                    for (const [id, count] of Object.entries(selected)) {
                        for (let i = 0; i < count; i++) cardIds.push(id);
                    }
                    GameState.buildDeck(cardIds);
                    this.render();
                });
            }

            const cancelBtn = document.getElementById('btn-cancel-build');
            if (cancelBtn) {
                cancelBtn.addEventListener('click', () => {
                    GameState.returnToMain();
                    this.render();
                });
            }
        };
        bindEvents();
    },

    // ========== 击杀升级界面（每只魔兽后） ==========

    _renderUpgradeCard(app) {
        const nextMonsterIdx = GameState.roundMonsterIndex + 1;
        const hasMore = nextMonsterIdx < GameState.roundMonsterOrder.length;
        const nextMonsterName = hasMore
            ? MonsterLibrary.getMonster(GameState.roundMonsterOrder[nextMonsterIdx]).name
            : '';

        const uniqueCards = [...new Set(GameState.deck)].map(id => {
            const card = CardLibrary.getCard(id);
            const upgradeCount = GameState.cardUpgrades[id] || 0;
            const displayDesc = CardLibrary.getUpgradedDescription(card, upgradeCount);
            return { ...card, upgradeCount, displayDesc };
        });

        app.innerHTML = `
            <div class="result-screen victory">
                <h1>🎉 胜利！</h1>
                <p>击败了 <strong>${GameState.monster.name}</strong>！</p>
                <div class="battle-stats">
                    <p>生命：❤️ ${GameState.hero.hp}/${GameState.hero.maxHp} | 进度：${GameState.roundMonsterIndex}/${GameState.roundMonsterOrder.length}</p>
                </div>
                <h2>⬆️ 选择一张牌升级</h2>
                <p class="upgrade-hint-text">从牌组中选择一张卡牌永久增强属性值</p>
                <div class="upgrade-cards">
                    ${uniqueCards.map(c => `
                        <div class="upgrade-card" data-card-id="${c.id}" style="border-color: ${c.color};">
                            <div class="card-cost">⚡${c.cost}</div>
                            <div class="card-name" style="color: ${c.color};">${c.name}</div>
                            <div class="card-type">${this._typeLabel(c.type)}</div>
                            <div class="card-desc">${c.displayDesc}</div>
                            ${c.upgradeCount > 0 ? `<div class="upgrade-badge">已升级 ${c.upgradeCount} 次</div>` : ''}
                            <div class="upgrade-hint">+${c.type === 'attack' || c.type === 'defense' ? '2' : '1'} 属性</div>
                        </div>
                    `).join('')}
                </div>
                <p class="next-info">${hasMore ? `下一场：🐺 ${nextMonsterName}` : '本轮最后一只！'}</p>
            </div>
        `;

        app.querySelectorAll('.upgrade-card').forEach(cardEl => {
            cardEl.addEventListener('click', (e) => {
                const cardId = e.currentTarget.dataset.cardId;
                GameState.upgradeCard(cardId);

                const newCount = GameState.cardUpgrades[cardId] || 0;
                const card = CardLibrary.getCard(cardId);
                const newDesc = CardLibrary.getUpgradedDescription(card, newCount);

                // 视觉反馈：高亮选中卡牌，禁用所有卡牌
                app.querySelectorAll('.upgrade-card').forEach(el => {
                    el.style.pointerEvents = 'none';
                    el.style.opacity = '0.5';
                });
                e.currentTarget.style.opacity = '1';
                e.currentTarget.style.borderColor = '#2ecc71';
                e.currentTarget.style.boxShadow = '0 0 20px rgba(46, 204, 113, 0.6)';

                // 更新描述文字为升级后数值
                const descEl = e.currentTarget.querySelector('.card-desc');
                if (descEl) {
                    descEl.textContent = newDesc;
                    descEl.style.color = '#2ecc71';
                }

                // 更新升级徽章
                const badge = e.currentTarget.querySelector('.upgrade-badge');
                if (badge) {
                    badge.textContent = `已升级 ${newCount} 次 ✅`;
                    badge.style.background = '#2ecc71';
                } else {
                    const div = document.createElement('div');
                    div.className = 'upgrade-badge';
                    div.textContent = `已升级 ${newCount} 次 ✅`;
                    div.style.background = '#2ecc71';
                    e.currentTarget.appendChild(div);
                }
                // 更新提示文字
                const hint = e.currentTarget.querySelector('.upgrade-hint');
                if (hint) hint.textContent = '✅ 升级完成！';

                // 延迟后进入下一场
                setTimeout(() => {
                    GameState.finishUpgrade();
                    this.render();
                }, 1200);
            });
        });
    },

    // ========== 重组牌组界面（每轮结束后） ==========

    _renderDeckRebuild(app) {
        const allCards = CardLibrary.getAllCards();
        const selected = {};
        let totalSelected = 0;

        const isAvailable = (card) => !card.heroRestriction || card.heroRestriction === GameState.heroId;

        const renderContent = () => {
            const gridHTML = allCards.map(c => {
                const count = selected[c.id] || 0;
                const upgLv = GameState.cardUpgrades[c.id] || 0;
                const displayDesc = CardLibrary.getUpgradedDescription(c, upgLv);
                const avail = isAvailable(c);
                return `
                    <div class="deck-build-card ${count > 0 ? 'selected' : ''} ${!avail ? 'restricted' : ''}" data-card-id="${c.id}"
                         style="border-color: ${c.color};"
                         title="${!avail ? '该卡牌为其他英雄专属' : ''}">
                        <div class="card-cost">⚡${c.cost}</div>
                        <div class="card-name" style="color: ${c.color};">${c.name}</div>
                        <div class="card-desc"${upgLv > 0 ? ' style="color:#2ecc71;"' : ''}>${displayDesc}</div>
                        ${upgLv > 0 ? `<div class="upgrade-badge">已升级 ${upgLv} 次</div>` : ''}
                        ${!avail ? '<div class="restricted-tag">🔒 专属</div>' : ''}
                        <div class="select-count">${count > 0 ? '✅ ×' + count : (!avail ? '' : '左键添加')}</div>
                    </div>
                `;
            }).join('');

            return `
                <div class="deck-build-screen">
                    <h1>🔄 重组牌组</h1>
                    <p class="build-info">
                        等级 <strong>Lv.${GameState.level}</strong> → <strong>Lv.${GameState.level + 1}</strong> | 
                        选择 <strong>20</strong> 张卡牌
                        <span class="build-progress">（已选：${totalSelected}/20）</span>
                    </p>
                    <p class="rebuild-note">💡 左键添加（每张最多2张），右键撤销 | 卡牌升级永久保留</p>
                    <div class="build-grid">${gridHTML}</div>
                    <div class="build-actions">
                        <button class="btn-confirm-build ${totalSelected === 20 ? '' : 'disabled'}" 
                                id="btn-confirm-rebuild" ${totalSelected === 20 ? '' : 'disabled'}>
                            ✅ 确认牌组，继续 Lv.${GameState.level + 1}
                        </button>
                    </div>
                </div>
            `;
        };

        app.innerHTML = renderContent();

        const bindEvents = () => {
            app.querySelectorAll('.deck-build-card').forEach(cardEl => {
                cardEl.addEventListener('click', (e) => {
                    if (e.currentTarget.classList.contains('restricted')) return;
                    const cardId = e.currentTarget.dataset.cardId;
                    const cur = selected[cardId] || 0;
                    if (cur >= 2 || totalSelected >= 20) return;
                    selected[cardId] = cur + 1;
                    totalSelected++;
                    const grid = app.querySelector('.build-grid');
                    const st = grid ? grid.scrollTop : 0;
                    app.innerHTML = renderContent();
                    const ng = app.querySelector('.build-grid');
                    if (ng) ng.scrollTop = st;
                    bindEvents();
                });
                cardEl.addEventListener('contextmenu', (e) => {
                    e.preventDefault();
                    if (e.currentTarget.classList.contains('restricted')) return;
                    const cardId = e.currentTarget.dataset.cardId;
                    if (selected[cardId]) {
                        selected[cardId]--;
                        totalSelected--;
                        if (!selected[cardId]) delete selected[cardId];
                        const grid = app.querySelector('.build-grid');
                        const st = grid ? grid.scrollTop : 0;
                        app.innerHTML = renderContent();
                        const ng = app.querySelector('.build-grid');
                        if (ng) ng.scrollTop = st;
                        bindEvents();
                    }
                });
            });

            const confirmBtn = document.getElementById('btn-confirm-rebuild');
            if (confirmBtn && totalSelected === 20) {
                confirmBtn.addEventListener('click', () => {
                    const cardIds = [];
                    for (const [id, count] of Object.entries(selected)) {
                        for (let i = 0; i < count; i++) cardIds.push(id);
                    }
                    GameState.rebuildDeck(cardIds);
                    GameState.finishRebuild();
                    this.render();
                });
            }
        };
        bindEvents();
    },

    // ========== 通关界面 ==========

    _renderGameComplete(app) {
        app.innerHTML = `
            <div class="result-screen game-complete">
                <h1>👑 通关！</h1>
                <p class="complete-desc">恭喜！你已达到 <strong>Lv.10</strong>，完成了所有狩猎！</p>
                <div class="battle-stats">
                    <p>🏆 最强猎魔者</p>
                </div>
                <p class="reset-note">游戏数据已重置，牌库恢复原始状态。</p>
                <button class="btn-restart" id="btn-reset">🔄 重新开始</button>
            </div>
        `;

        document.getElementById('btn-reset').addEventListener('click', () => {
            GameState.resetGame();
            this.render();
        });
    },

    // ========== 失败界面 ==========

    _renderDefeat(app) {
        app.innerHTML = `
            <div class="result-screen defeat">
                <h1>💀 阵亡</h1>
                <p>你被 <strong>${GameState.monster.name}</strong> 击败了...</p>
                <div class="battle-stats">
                    <p>坚持了 ${GameState.turn} 回合</p>
                    <p>牌组大小：🃏 ${GameState.deck.length} 张</p>
                </div>
                <div class="battle-log-summary">
                    <h3>📋 战斗回顾</h3>
                    <div class="log-content">
                        ${GameState.battleLog.map(l => `<div class="log-line">${l}</div>`).join('')}
                    </div>
                </div>
                <div class="defeat-actions">
                    <button class="btn-restart" id="btn-restart">🔄 重新开始</button>
                    <button class="btn-home" id="btn-home">🏠 返回主界面</button>
                </div>
            </div>
        `;

        document.getElementById('btn-restart').addEventListener('click', () => {
            GameState.init();
            this.render();
        });

        document.getElementById('btn-home').addEventListener('click', () => {
            GameState.init();
            this.render();
        });
    },
};
