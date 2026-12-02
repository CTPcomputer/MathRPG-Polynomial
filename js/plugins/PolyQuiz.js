/*:
 * @plugindesc PolyQuiz v1.0 —— Embed Polynomial Long Division Lab, GameBoy-style
 * @author 你的名字
 *
 * @command OpenPolyQuiz
 * @text 開啟 Polynomial Lab
 * @desc 開啟全螢幕 Polynomial Long Division Lab 介面，凍結玩家鍵盤與觸控輸入，放行滑鼠
 *
 * @help
 * 插件指令用法：
 * PolyQuiz OpenPolyQuiz
 *
 * 功能：
 *  1. 開啟全螢幕 Polynomial Long Division Lab (funmathkids.com)
 *  2. GameBoy 配色外框（淺綠背景、深綠邊框）
 *  3. 開啟期間玩家鍵盤／觸控輸入被凍結，無法移動或觸發事件
 *  4. 滑鼠事件完全放行，可以點擊、拖曳、輸入網頁內容
 *  5. 點擊「關閉」按鈕後輸入恢復
 *
 * 備註：
 *  - 網頁以 iframe 嵌入。若對方網站設置 X-Frame-Options: DENY
 *    或 CSP frame-ancestors，嵌入可能被瀏覽器阻止。
 *    此時會顯示提示，可改用外部瀏覽器開啟（見 fallback 按鈕）。
 */

(function() {
    'use strict';

    const PLUGIN_NAME = 'PolyQuiz';
    const GAME_URL = 'https://funmathkids.com/games/young-geniuses/polynomial-long-division-lab';

    // ============================================================
    // GameBoy 配色
    // ============================================================
    const GB = {
        bg:    '#9BBC0F',
        dark:  '#0F380F',
        mid:   '#306230',
        light: '#8BAC0F'
    };

    // ============================================================
    // 執行時狀態
    // ============================================================
    let overlayEl = null;
    let iframeEl = null;
    let isOpen = false;

    // 凍結鍵盤／觸控用
    const _Input_update = Input.update.bind(Input);
    const _Input_clear = Input.clear ? Input.clear.bind(Input) : null;
    let inputFrozen = false;

    function blockKey(e) {
        e.stopPropagation();
        e.stopImmediatePropagation();
    }

    // ============================================================
    // 凍結／解凍玩家輸入（只凍結鍵盤／觸控，滑鼠放行）
    // ============================================================
    function freezeGameInput() {
        if (inputFrozen) return;

        if (_Input_clear) _Input_clear();
        Input._currentState = {};
        Input._currentState2 = {};
        Input._latestButton = null;
        Input._pressedTime = 0;
        Input._dir4 = 0;
        Input._dir8 = 0;

        Input.update = function() {};

        window.addEventListener('keydown', blockKey, true);
        window.addEventListener('keyup', blockKey, true);
        window.addEventListener('keypress', blockKey, true);

        inputFrozen = true;
        console.log('[PolyQuiz] 玩家鍵盤／觸控輸入已凍結，滑鼠放行');
    }

    function unfreezeGameInput() {
        if (!inputFrozen) return;

        window.removeEventListener('keydown', blockKey, true);
        window.removeEventListener('keyup', blockKey, true);
        window.removeEventListener('keypress', blockKey, true);

        Input.update = _Input_update;
        if (_Input_clear) _Input_clear();

        inputFrozen = false;
        console.log('[PolyQuiz] 玩家輸入已恢復');
    }

    // ============================================================
    // UI
    // ============================================================
    function createUI() {
        const old = document.getElementById('poly-quiz-overlay');
        if (old) old.remove();

        // 背景遮罩
        const overlay = document.createElement('div');
        overlay.id = 'poly-quiz-overlay';
        overlay.style.cssText = [
            'position: fixed',
            'top: 0', 'left: 0',
            'width: 100%', 'height: 100%',
            'background: ' + GB.dark,
            'z-index: 9999',
            'display: flex',
            'align-items: center',
            'justify-content: center',
            "font-family: 'Courier New', monospace"
        ].join(';');

        // 外框
        const frame = document.createElement('div');
        frame.style.cssText = [
            'background: ' + GB.mid,
            'padding: 20px',
            'border-radius: 12px',
            'box-shadow: 0 0 0 4px ' + GB.dark + ', 0 0 40px rgba(0,0,0,0.6)',
            'display: flex',
            'flex-direction: column',
            'align-items: center',
            'max-width: 96vw',
            'max-height: 96vh'
        ].join(';');

        // 標題列
        const title = document.createElement('div');
        title.textContent = '▶ Polynomial Long Division Lab';
        title.style.cssText = [
            'color: ' + GB.dark,
            'background: ' + GB.light,
            'font-size: 16px',
            'padding: 8px 16px',
            'margin-bottom: 12px',
            'border-radius: 4px',
            'border: 2px solid ' + GB.dark,
            'letter-spacing: 1px',
            'white-space: nowrap'
        ].join(';');

        // iframe 容器
        const wrapper = document.createElement('div');
        wrapper.style.cssText = [
            'width: min(1000px, 90vw)',
            'height: min(640px, 75vh)',
            'border: 4px solid ' + GB.dark,
            'border-radius: 6px',
            'background: ' + GB.bg,
            'overflow: hidden',
            'position: relative'
        ].join(';');

        // iframe
        iframeEl = document.createElement('iframe');
        iframeEl.src = GAME_URL;
        iframeEl.setAttribute('allow', 'fullscreen; autoplay');
        iframeEl.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
        iframeEl.style.cssText = [
            'width: 100%',
            'height: 100%',
            'border: 0',
            'display: block',
            'background: ' + GB.bg
        ].join(';');
        wrapper.appendChild(iframeEl);

        // 按鈕列
        const buttonArea = document.createElement('div');
        buttonArea.style.cssText = 'margin-top: 16px; display: flex; gap: 16px; flex-wrap: wrap; justify-content: center;';

        const openExternalBtn = makeGBButton('瀏覽器開啟', function() {
            window.open(GAME_URL, '_blank', 'noopener');
        });
        const closeBtn = makeGBButton('關閉', closeQuiz);

        buttonArea.appendChild(openExternalBtn);
        buttonArea.appendChild(closeBtn);

        frame.appendChild(title);
        frame.appendChild(wrapper);
        frame.appendChild(buttonArea);
        overlay.appendChild(frame);
        document.body.appendChild(overlay);
        overlayEl = overlay;
    }

    function makeGBButton(text, onClick) {
        const btn = document.createElement('button');
        btn.textContent = text;
        btn.style.cssText = [
            'padding: 10px 28px',
            'font-size: 16px',
            "font-family: 'Courier New', monospace",
            'font-weight: bold',
            'background: ' + GB.light,
            'color: ' + GB.dark,
            'border: 3px solid ' + GB.dark,
            'border-radius: 6px',
            'cursor: pointer',
            'letter-spacing: 1px',
            'box-shadow: 3px 3px 0 ' + GB.dark,
            'transition: all 0.08s'
        ].join(';');
        btn.onmouseover = function() {
            btn.style.background = GB.mid;
            btn.style.color = GB.bg;
        };
        btn.onmouseout = function() {
            btn.style.background = GB.light;
            btn.style.color = GB.dark;
        };
        btn.onclick = onClick;
        return btn;
    }

    // ============================================================
    // 關閉
    // ============================================================
    function closeQuiz() {
        if (!isOpen) return;

        unfreezeGameInput();

        if (overlayEl && overlayEl.parentNode) {
            overlayEl.parentNode.removeChild(overlayEl);
        }
        // 清掉 iframe 以停止音訊/計時器
        if (iframeEl && iframeEl.parentNode) {
            iframeEl.parentNode.removeChild(iframeEl);
        }

        overlayEl = null;
        iframeEl = null;
        isOpen = false;

        console.log('[PolyQuiz] 已關閉');
    }

    // ============================================================
    // 插件指令
    // ============================================================
    PluginManager.registerCommand(PLUGIN_NAME, 'OpenPolyQuiz', function() {
        if (isOpen) {
            console.warn('[PolyQuiz] 已開啟，忽略重複呼叫');
            return;
        }
        isOpen = true;

        try {
            createUI();
            freezeGameInput();
        } catch (e) {
            console.error('[PolyQuiz] 開啟失敗:', e);
            isOpen = false;
            alert('無法開啟 Polynomial Lab 介面。');
        }
    });

    // 對外暴露（可選）
    window.PolyQuiz = {
        open: function() {
            PluginManager.callCommand ? null : null;
            if (!isOpen) {
                isOpen = true;
                createUI();
                freezeGameInput();
            }
        },
        close: closeQuiz,
        isOpen: function() { return isOpen; }
    };

})();