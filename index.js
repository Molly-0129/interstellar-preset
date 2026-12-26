const panelId = 'interstellar-preset-panel';
const editions = [
    ['Argon v0.64', 'argon.json'],
    ['Carbon v0.65', 'interstellar.json'],
];

function mountPanel() {
    const container = document.getElementById('extensions_settings');
    if (!container || document.getElementById(panelId)) {
        return;
    }

    const panel = document.createElement('details');
    panel.id = panelId;
    panel.className = 'extension_container';

    const heading = document.createElement('summary');
    heading.textContent = '✦ 星间';

    const help = document.createElement('p');
    help.textContent = '首次点击会添加并选用，之后可直接切换。保留已安装版本的本地修改。';
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    const actions = document.createElement('div');
    actions.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
    const buttons = editions.map(([label, file]) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'menu_button';
        button.style.width = 'auto';
        button.textContent = label;
        button.addEventListener('click', async () => {
            buttons.forEach(b => b.disabled = true);
            status.textContent = '正在选用 ' + label + '…';
            try {
                const context = SillyTavern.getContext();
                if (context.mainApi !== 'openai') {
                    status.textContent = '请先将 API 切换到「聊天补全」。';
                    return;
                }
                const manager = context.getPresetManager('openai');
                const name = '✦ 星间 · INTERSTELLAR · ' + label;
                const existing = () => manager.findPreset(name);
                let value = existing();
                if (value == null) {
                    const url = new URL('./presets/' + file, import.meta.url);
                    const response = await fetch(url, { cache: 'no-store' });
                    if (!response.ok) throw Error('HTTP ' + response.status);
                    const preset = await response.json();
                    if (preset.name !== name || !Array.isArray(preset.prompts) ||
                        !Array.isArray(preset.prompt_order)) {
                        throw Error('预设版本不符，请更新扩展并刷新酒馆');
                    }
                    if (SillyTavern.getContext().mainApi !== 'openai') {
                        throw Error('请切回聊天补全后重试');
                    }
                    value = existing();
                    if (value == null) {
                        await manager.savePreset(name, preset);
                        value = existing();
                        if (value == null) throw Error('请检查聊天补全预设列表');
                    }
                }
                if (manager.getSelectedPreset() !== value) await manager.selectPreset(value);
                if (manager.getSelectedPreset() !== value) throw Error('请在预设列表中手动选用');
                status.textContent = '已选用 ' + label + '。';
            } catch (error) {
                console.error('[Interstellar]', error);
                status.textContent = label + ' 选用失败，' + error.message;
            } finally {
                buttons.forEach(b => b.disabled = false);
            }
        });
        actions.append(button);
        return button;
    });

    panel.append(heading, help, actions, status);
    container.append(panel);
}

mountPanel();
if (!document.getElementById(panelId)) {
    const { eventSource, event_types: eventTypes } = SillyTavern.getContext();
    eventSource.once(eventTypes.APP_INITIALIZED, mountPanel);
}
