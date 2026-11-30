// Interactive state management & export logic for HLTV Top 20 Card Generator

(function () {
  const STORAGE_KEY = 'hltv_top20_generator_state_v2';

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  let state = loadInitialState();
  let renderPending = false;

  const canvas = document.getElementById('cardCanvas');
  const statusText = document.getElementById('statusText');

  function loadInitialState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.header && parsed.theme) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load saved state:', e);
    }
    return deepClone(window.HLTV_PRESETS.hltv2026_top1);
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Ignore quota exceeded if user uploads a huge image
    }
  }

  function scheduleRender() {
    saveState();
    if (renderPending) return;
    renderPending = true;
    requestAnimationFrame(async () => {
      renderPending = false;
      const previewScale = Math.min(window.devicePixelRatio || 1, 2);
      await window.HLTVRenderer.renderCard(canvas, state, { scale: previewScale, isExport: false });
    });
  }

  // Tabs
  document.getElementById('editorTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('.tab');
    if (!btn) return;
    const target = btn.dataset.tab;
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t === btn));
    document.querySelectorAll('.tab-pane').forEach(p => {
      p.classList.toggle('active', p.dataset.pane === target);
    });
  });

  // Populate presets dropdown
  const presetSelect = document.getElementById('presetSelect');
  Object.values(window.HLTV_PRESETS).forEach((preset) => {
    const opt = document.createElement('option');
    opt.value = preset.id;
    opt.textContent = preset.presetName;
    presetSelect.appendChild(opt);
  });

  presetSelect.addEventListener('change', () => {
    const chosen = window.HLTV_PRESETS[presetSelect.value];
    if (!chosen) return;
    const prevMedia = state.media;
    state = deepClone(chosen);
    // Preserve user uploaded portrait if they had one
    if (prevMedia?.portrait) {
      state.media.portrait = prevMedia.portrait;
      state.media.portraitX = prevMedia.portraitX;
      state.media.portraitY = prevMedia.portraitY;
      state.media.portraitScale = prevMedia.portraitScale;
      state.media.portraitFlipX = prevMedia.portraitFlipX;
    }
    syncFormFromState();
    scheduleRender();
  });

  // Theme Swatches
  const swatchesWrap = document.getElementById('themeSwatches');
  window.THEME_PRESETS.forEach((tp) => {
    const btn = document.createElement('button');
    btn.className = 'swatch-btn';
    btn.type = 'button';
    btn.innerHTML = `<span class="swatch-dot" style="background:${tp.accent}"></span><span>${tp.name}</span>`;
    btn.addEventListener('click', () => {
      state.theme.accent = tp.accent;
      state.theme.accentBright = tp.accentBright;
      state.theme.accentDim = tp.accentDim;
      state.theme.panelBg = tp.panelBg;
      state.theme.panelBgSecondary = tp.panelBgSecondary;
      state.theme.bgTint = tp.bgTint;
      syncFormFromState();
      scheduleRender();
    });
    swatchesWrap.appendChild(btn);
  });

  // Helper to bind simple text inputs
  function bindText(id, getter, setter) {
    const el = document.getElementById(id);
    el.addEventListener('input', () => {
      setter(el.value);
      scheduleRender();
    });
    return () => { el.value = getter() ?? ''; };
  }

  function bindLines(id, getter, setter) {
    const el = document.getElementById(id);
    el.addEventListener('input', () => {
      const lines = el.value.split('\n').map(s => s.trim()).filter(Boolean);
      setter(lines);
      scheduleRender();
    });
    return () => { el.value = (getter() || []).join('\n'); };
  }

  function bindRange(id, labelId, formatter, getter, setter) {
    const el = document.getElementById(id);
    const lbl = document.getElementById(labelId);
    el.addEventListener('input', () => {
      const val = parseFloat(el.value);
      setter(val);
      if (lbl) lbl.textContent = formatter(val);
      scheduleRender();
    });
    return () => {
      const val = getter();
      el.value = val;
      if (lbl) lbl.textContent = formatter(val);
    };
  }

  function bindCheckbox(id, getter, setter) {
    const el = document.getElementById(id);
    el.addEventListener('change', () => {
      setter(el.checked);
      scheduleRender();
    });
    return () => { el.checked = Boolean(getter()); };
  }

  const syncers = [
    bindText('inPlayerName', () => state.header.playerName, v => state.header.playerName = v),
    bindText('inRank', () => state.header.rank, v => state.header.rank = v),
    bindText('inRealName', () => state.header.realName, v => state.header.realName = v),
    bindText('inAge', () => state.header.age, v => state.header.age = v),
    bindText('inTeam', () => state.header.team, v => state.header.team = v),
    bindText('inFlag', () => state.header.flag, v => state.header.flag = v),
    bindText('inBrandLeft', () => state.header.brandLeft, v => state.header.brandLeft = v),
    bindText('inBrandRight', () => state.header.brandRight, v => state.header.brandRight = v),
    bindText('inFooterText', () => state.header.footerText, v => state.header.footerText = v),

    bindText('inAccent', () => state.theme.accent, v => state.theme.accent = v),
    bindText('inAccentBright', () => state.theme.accentBright, v => state.theme.accentBright = v),
    bindText('inPanelBg', () => state.theme.panelBg, v => state.theme.panelBg = v),
    bindRange('inPanelOpacity', 'valPanelOpacity', v => `${Math.round(v * 100)}%`, () => state.theme.panelOpacity, v => state.theme.panelOpacity = v),

    bindRange('inPortraitX', 'valPortraitX', v => `${Math.round(v)}`, () => state.media.portraitX, v => state.media.portraitX = v),
    bindRange('inPortraitY', 'valPortraitY', v => `${Math.round(v)}`, () => state.media.portraitY, v => state.media.portraitY = v),
    bindRange('inPortraitScale', 'valPortraitScale', v => `${Math.round(v * 100)}%`, () => state.media.portraitScale, v => state.media.portraitScale = v),
    bindCheckbox('inPortraitFlipX', () => state.media.portraitFlipX, v => state.media.portraitFlipX = v),
    bindCheckbox('inPortraitInFront', () => state.media.portraitInFront, v => state.media.portraitInFront = v),

    bindRange('inBgBlur', 'valBgBlur', v => `${Math.round(v)}px`, () => state.media.bgBlur, v => state.media.bgBlur = v),
    bindRange('inBgBrightness', 'valBgBrightness', v => `${Math.round(v * 100)}%`, () => state.media.bgBrightness, v => state.media.bgBrightness = v),
    bindRange('inTeamLogoOpacity', 'valTeamLogoOpacity', v => `${Math.round(v * 100)}%`, () => state.media.teamLogoOpacity, v => state.media.teamLogoOpacity = v),
    bindText('inWatermarkText', () => state.media.watermarkText, v => state.media.watermarkText = v),

    bindLines('inMvpAwards', () => state.mvpAwards, v => state.mvpAwards = v),
    bindLines('inEvpAwards', () => state.evpAwards, v => state.evpAwards = v),
    bindLines('inAchFirst', () => state.achievements.first, v => state.achievements.first = v),
    bindLines('inAchSecond', () => state.achievements.second, v => state.achievements.second = v),
    bindLines('inAchThird', () => state.achievements.third, v => state.achievements.third = v),

    bindRange('inAvgPos', 'valAvgPos', v => `${Math.round(v * 100)}%`, () => state.averagePosition, v => state.averagePosition = v),

    bindLines('inNotableLeft', () => state.notableStatsLeft, v => state.notableStatsLeft = v),
    bindLines('inNotableRight', () => state.notableStatsRight, v => state.notableStatsRight = v)
  ];

  // Dynamic Personal Stats editor
  const statsListEl = document.getElementById('statsList');

  function renderStatsEditor() {
    statsListEl.innerHTML = '';
    (state.personalStats || []).forEach((st, idx) => {
      const card = document.createElement('div');
      card.className = 'stat-row-card';
      card.innerHTML = `
        <div class="stat-row-top">
          <input type="text" class="st-label" value="${escapeAttr(st.label)}" placeholder="指标名称" />
          <input type="text" class="st-val" value="${escapeAttr(st.value)}" placeholder="数值" />
          <button type="button" class="btn-danger-icon st-del" title="删除">×</button>
        </div>
        <div class="stat-row-bottom">
          <input type="range" class="st-pct" min="5" max="100" value="${st.percent ?? 50}" />
          <span class="stat-pct">${st.percent ?? 50}%</span>
          <label class="checkbox-label">
            <input type="checkbox" class="st-hl" ${st.highlight ? 'checked' : ''} />
            <span>金色高亮</span>
          </label>
        </div>
      `;

      card.querySelector('.st-label').addEventListener('input', (e) => {
        st.label = e.target.value;
        scheduleRender();
      });
      card.querySelector('.st-val').addEventListener('input', (e) => {
        st.value = e.target.value;
        scheduleRender();
      });
      const pctInput = card.querySelector('.st-pct');
      const pctSpan = card.querySelector('.stat-pct');
      pctInput.addEventListener('input', (e) => {
        st.percent = Number(e.target.value);
        pctSpan.textContent = `${st.percent}%`;
        scheduleRender();
      });
      card.querySelector('.st-hl').addEventListener('change', (e) => {
        st.highlight = e.target.checked;
        scheduleRender();
      });
      card.querySelector('.st-del').addEventListener('click', () => {
        state.personalStats.splice(idx, 1);
        renderStatsEditor();
        scheduleRender();
      });

      statsListEl.appendChild(card);
    });
  }

  document.getElementById('btnAddStat').addEventListener('click', () => {
    state.personalStats.push({ label: 'NEW STAT', value: '1.00', percent: 60, highlight: false });
    renderStatsEditor();
    scheduleRender();
  });

  function escapeAttr(str) {
    return String(str ?? '').replace(/"/g, '&quot;');
  }

  // File Uploads
  function bindImageUpload(inputId, onDataUrl) {
    const input = document.getElementById(inputId);
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        onDataUrl(reader.result);
        scheduleRender();
      };
      reader.readAsDataURL(file);
      input.value = '';
    });
  }

  bindImageUpload('filePortrait', (url) => {
    state.media.portrait = url;
    syncPortraitPresetButtons();
  });
  bindImageUpload('fileBackground', (url) => {
    state.media.background = url;
    syncBgPresetButtons();
  });
  bindImageUpload('fileTeamLogo', (url) => {
    state.media.teamLogo = url;
    syncTeamLogoButtons();
  });

  // Built-in Portrait Presets Grids (Transparent Endfield + X HD Official/Fanart)
  const portraitPresetGrid = document.getElementById('portraitPresetGrid');
  const xHdPresetGrid = document.getElementById('xHdPresetGrid');
  const portraitCategoryTabs = document.getElementById('portraitCategoryTabs');

  if (portraitCategoryTabs) {
    portraitCategoryTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.subtab');
      if (!btn) return;
      const cat = btn.dataset.cat;
      portraitCategoryTabs.querySelectorAll('.subtab').forEach(b => b.classList.toggle('active', b === btn));
      if (portraitPresetGrid) portraitPresetGrid.style.display = cat === 'transparent' ? 'grid' : 'none';
      if (xHdPresetGrid) xHdPresetGrid.style.display = cat === 'xhd' ? 'grid' : 'none';
    });
  }

  function syncPortraitPresetButtons() {
    [portraitPresetGrid, xHdPresetGrid].forEach((grid) => {
      if (!grid) return;
      grid.querySelectorAll('.portrait-preset-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.file === state.media.portrait);
      });
    });
  }

  function populatePortraitGrid(grid, list) {
    if (!grid || !Array.isArray(list)) return;
    list.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'portrait-preset-btn';
      btn.dataset.file = p.file;
      btn.title = p.name;
      btn.innerHTML = `<img src="${p.file}" alt="${p.name}" loading="lazy" onerror="this.closest('button').style.display='none'" /><span>${p.name}</span>`;
      btn.addEventListener('click', () => {
        state.media.portrait = p.file;
        syncPortraitPresetButtons();
        scheduleRender();
      });
      grid.appendChild(btn);
    });
  }

  populatePortraitGrid(portraitPresetGrid, window.PORTRAIT_PRESETS);
  populatePortraitGrid(xHdPresetGrid, window.X_HD_PRESETS);

  // Built-in Background Presets Grid
  const bgPresetGrid = document.getElementById('bgPresetGrid');
  function syncBgPresetButtons() {
    if (!bgPresetGrid) return;
    bgPresetGrid.querySelectorAll('.bg-preset-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.file === state.media.background);
    });
  }
  if (bgPresetGrid && Array.isArray(window.BG_PRESETS)) {
    window.BG_PRESETS.forEach((bg) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bg-preset-btn';
      btn.dataset.file = bg.file;
      btn.innerHTML = `<img src="${bg.file}" alt="${bg.name}" onerror="this.closest('button').style.display='none'" /><span>${bg.name}</span>`;
      btn.addEventListener('click', () => {
        state.media.background = bg.file;
        syncBgPresetButtons();
        scheduleRender();
      });
      bgPresetGrid.appendChild(btn);
    });
  }

  // Built-in Team & Endfield Faction Logo Grids
  const teamLogoGrid = document.getElementById('teamLogoGrid');
  const factionLogoGrid = document.getElementById('factionLogoGrid');
  const logoCategoryTabs = document.getElementById('logoCategoryTabs');

  if (logoCategoryTabs) {
    logoCategoryTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.subtab');
      if (!btn) return;
      const cat = btn.dataset.cat;
      logoCategoryTabs.querySelectorAll('.subtab').forEach(b => b.classList.toggle('active', b === btn));
      if (factionLogoGrid) factionLogoGrid.style.display = cat === 'factions' ? 'grid' : 'none';
      if (teamLogoGrid) teamLogoGrid.style.display = cat === 'teams' ? 'grid' : 'none';
    });
  }

  function syncTeamLogoButtons() {
    [teamLogoGrid, factionLogoGrid].forEach((grid) => {
      if (!grid) return;
      grid.querySelectorAll('.team-logo-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.file === state.media.teamLogo);
      });
    });
  }

  function populateLogoGrid(grid, list) {
    if (!grid || !Array.isArray(list)) return;
    list.forEach((logo) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'team-logo-btn';
      btn.dataset.file = logo.file;
      btn.innerHTML = `<img src="${logo.file}" alt="${logo.name}" onerror="this.closest('button').style.display='none'" /><span>${logo.name}</span>`;
      btn.addEventListener('click', () => {
        state.media.teamLogo = logo.file;
        syncTeamLogoButtons();
        scheduleRender();
      });
      grid.appendChild(btn);
    });
  }

  populateLogoGrid(factionLogoGrid, window.FACTION_LOGOS);
  populateLogoGrid(teamLogoGrid, window.TEAM_LOGOS);

  document.getElementById('btnClearPortrait').addEventListener('click', () => {
    state.media.portrait = null;
    syncPortraitPresetButtons();
    scheduleRender();
  });
  document.getElementById('btnResetPortrait').addEventListener('click', () => {
    state.media.portraitX = 0;
    state.media.portraitY = 0;
    state.media.portraitScale = 1.0;
    syncFormFromState();
    scheduleRender();
  });
  document.getElementById('btnClearBackground').addEventListener('click', () => {
    state.media.background = null;
    syncBgPresetButtons();
    scheduleRender();
  });
  document.getElementById('btnClearTeamLogo').addEventListener('click', () => {
    state.media.teamLogo = null;
    syncTeamLogoButtons();
    scheduleRender();
  });

  // Canvas drag-to-move portrait & Shift+wheel to zoom
  let dragging = false;
  let lastMouse = { x: 0, y: 0 };

  canvas.addEventListener('mousedown', (e) => {
    if (!state.media.portrait) return;
    dragging = true;
    lastMouse = { x: e.clientX, y: e.clientY };
  });

  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = window.HLTVRenderer.CARD_W / rect.width;
    const scaleY = window.HLTVRenderer.CARD_H / rect.height;
    const dx = (e.clientX - lastMouse.x) * scaleX;
    const dy = (e.clientY - lastMouse.y) * scaleY;
    lastMouse = { x: e.clientX, y: e.clientY };

    state.media.portraitX = Math.max(-500, Math.min(500, Math.round((state.media.portraitX || 0) + dx)));
    state.media.portraitY = Math.max(-500, Math.min(500, Math.round((state.media.portraitY || 0) + dy)));
    syncFormFromState();
    scheduleRender();
  });

  window.addEventListener('mouseup', () => {
    dragging = false;
  });

  canvas.addEventListener('wheel', (e) => {
    if (!state.media.portrait || !e.shiftKey) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.04 : -0.04;
    state.media.portraitScale = Math.max(0.3, Math.min(2.4, Number(((state.media.portraitScale || 1) + delta).toFixed(2))));
    syncFormFromState();
    scheduleRender();
  }, { passive: false });

  // Export PNG (lossless Blob download, supports up to 4x 4320x5040)
  document.getElementById('btnExportPng').addEventListener('click', async () => {
    const scale = Number(document.getElementById('exportScale').value) || 4;
    const w = window.HLTVRenderer.CARD_W * scale;
    const h = window.HLTVRenderer.CARD_H * scale;
    statusText.textContent = `正在渲染 ${w}×${h} 无损 PNG...`;

    const offscreen = document.createElement('canvas');
    await window.HLTVRenderer.renderCard(offscreen, state, { scale, isExport: true });

    const safeName = (state.header.playerName || 'HLTV_TOP20').replace(/[^a-zA-Z0-9_\u4e00-\u9fa5-]/g, '_');
    const safeRank = (state.header.rank || '1').replace(/[^a-zA-Z0-9]/g, '');
    const fileName = `HLTV_2026_TOP${safeRank}_${safeName}_${w}x${h}.png`;

    offscreen.toBlob((blob) => {
      if (!blob) {
        statusText.textContent = '导出失败，请降低分辨率重试';
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = fileName;
      link.href = url;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);

      statusText.textContent = `已导出 ${w}×${h} (${(blob.size / 1024 / 1024).toFixed(1)} MB)`;
      setTimeout(() => {
        statusText.textContent = 'Retina 实时预览 · 最高支持 4K 导出';
      }, 4000);
    }, 'image/png');
  });

  // Export / Import JSON
  document.getElementById('btnExportJson').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = (state.header.playerName || 'player').replace(/[^a-zA-Z0-9_\u4e00-\u9fa5-]/g, '_');
    link.download = `hltv2026_${safeName}.json`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
  });

  const jsonInput = document.getElementById('jsonFileInput');
  document.getElementById('btnImportJson').addEventListener('click', () => jsonInput.click());
  jsonInput.addEventListener('change', () => {
    const file = jsonInput.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed.header || !parsed.theme) throw new Error('Invalid format');
        state = parsed;
        syncFormFromState();
        scheduleRender();
        statusText.textContent = '配置导入成功';
      } catch (err) {
        alert('JSON 配置文件格式无效');
      }
    };
    reader.readAsText(file);
    jsonInput.value = '';
  });

  // Reset
  document.getElementById('btnReset').addEventListener('click', () => {
    state = deepClone(window.HLTV_PRESETS.hltv2026_top1);
    presetSelect.value = 'hltv2026_top1';
    syncFormFromState();
    scheduleRender();
  });

  function syncFormFromState() {
    syncers.forEach(fn => fn());
    renderStatsEditor();
    syncTeamLogoButtons();
    syncBgPresetButtons();
    syncPortraitPresetButtons();
  }

  // Initial boot after fonts load
  syncFormFromState();
  scheduleRender();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      scheduleRender();
    });
  }
})();
