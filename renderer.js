// High-resolution Canvas renderer for HLTV Top 20 Card Generator
// Base logical resolution: 1080 x 1260

(function (global) {
  const CARD_W = 1080;
  const CARD_H = 1260;

  // Image cache so dataURLs don't flicker on re-render
  const imageCache = new Map();

  function loadImage(src) {
    if (!src) return Promise.resolve(null);
    if (imageCache.has(src)) {
      const cached = imageCache.get(src);
      if (cached.complete) return Promise.resolve(cached);
    }
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        imageCache.set(src, img);
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function hexToRgba(hex, alpha) {
    if (!hex) return `rgba(28, 25, 16, ${alpha})`;
    let c = hex.replace('#', '').trim();
    if (c.length === 3) c = c.split('').map(ch => ch + ch).join('');
    const num = parseInt(c, 16);
    if (Number.isNaN(num)) return `rgba(28, 25, 16, ${alpha})`;
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function rightRoundRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
  }

  function drawPanel(ctx, x, y, w, h, theme) {
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, hexToRgba(theme.panelBg, theme.panelOpacity));
    grad.addColorStop(0.65, hexToRgba(theme.panelBgSecondary, theme.panelOpacity * 0.92));
    grad.addColorStop(1, hexToRgba(theme.panelBg, theme.panelOpacity * 0.88));

    ctx.save();
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    // Subtle inner bevel border
    ctx.strokeStyle = hexToRgba(theme.accent, 0.22);
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

    // Crisp top accent line
    const topGrad = ctx.createLinearGradient(x, y, x + w, y);
    topGrad.addColorStop(0, hexToRgba(theme.accentBright, 0.95));
    topGrad.addColorStop(0.55, hexToRgba(theme.accent, 0.85));
    topGrad.addColorStop(1, hexToRgba(theme.accent, 0.35));
    ctx.fillStyle = topGrad;
    ctx.fillRect(x, y, w, 2.5);
    ctx.restore();
  }

  function drawSectionTab(ctx, x, y, title, theme) {
    ctx.save();
    ctx.font = '700 20px "Orbitron", "Chakra Petch", "Eurostile", "PingFang SC", sans-serif';
    const textW = ctx.measureText(title).width;
    const padX = 16;
    const tabW = textW + padX * 2;
    const tabH = 30;
    const tabY = y - tabH / 2;

    // Tab shadow
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;

    ctx.fillStyle = '#0d0c09';
    ctx.fillRect(x, tabY, tabW, tabH);

    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Gold border
    ctx.strokeStyle = hexToRgba(theme.accent, 0.9);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.75, tabY + 0.75, tabW - 1.5, tabH - 1.5);

    // Text
    ctx.fillStyle = theme.accentBright || '#fff0c8';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + padX, tabY + tabH / 2 + 1);
    ctx.restore();
  }

  function drawTextTruncated(ctx, text, x, y, maxWidth) {
    if (!text) return;
    if (ctx.measureText(text).width <= maxWidth) {
      ctx.fillText(text, x, y);
      return;
    }
    let str = text;
    while (str.length > 1 && ctx.measureText(str + '…').width > maxWidth) {
      str = str.slice(0, -1);
    }
    ctx.fillText(str + '…', x, y);
  }

  function drawBackground(ctx, bgImg, state) {
    const { theme, media } = state;

    // Base rich gradient
    const baseGrad = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
    baseGrad.addColorStop(0, theme.bgTint || '#14110a');
    baseGrad.addColorStop(0.5, theme.panelBgSecondary || '#2d2615');
    baseGrad.addColorStop(1, '#090806');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, CARD_W, CARD_H);

    if (bgImg) {
      ctx.save();
      if (media.bgBlur > 0) {
        ctx.filter = `blur(${media.bgBlur}px) brightness(${media.bgBrightness})`;
      } else {
        ctx.filter = `brightness(${media.bgBrightness})`;
      }
      const scale = Math.max(CARD_W / bgImg.width, CARD_H / bgImg.height) * 1.06;
      const drawW = bgImg.width * scale;
      const drawH = bgImg.height * scale;
      const dx = (CARD_W - drawW) / 2;
      const dy = (CARD_H - drawH) / 2;
      ctx.drawImage(bgImg, dx, dy, drawW, drawH);
      ctx.restore();

      // Subtle theme tint overlay
      ctx.fillStyle = hexToRgba(theme.bgTint, 0.35);
      ctx.fillRect(0, 0, CARD_W, CARD_H);
    } else {
      // Stylized geometric esports light beams when no background is set
      ctx.save();
      const rad = ctx.createRadialGradient(CARD_W * 0.78, CARD_H * 0.32, 40, CARD_W * 0.78, CARD_H * 0.32, 680);
      rad.addColorStop(0, hexToRgba(theme.accent, 0.32));
      rad.addColorStop(0.45, hexToRgba(theme.accentDim, 0.14));
      rad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, CARD_W, CARD_H);

      // Diagonal subtle slash graphics
      ctx.strokeStyle = hexToRgba(theme.accent, 0.08);
      ctx.lineWidth = 2;
      for (let i = -2; i < 8; i++) {
        ctx.beginPath();
        ctx.moveTo(CARD_W * 0.45 + i * 90, 0);
        ctx.lineTo(CARD_W * 0.15 + i * 90, CARD_H);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawPortrait(ctx, portraitImg, state, isExport) {
    const { media, theme } = state;

    if (!portraitImg) {
      // Draw sleek stylized tactical silhouette / reticle placeholder on right side
      ctx.save();
      const cx = 885;
      const cy = 500;

      // Outer tactical ring
      ctx.strokeStyle = hexToRgba(theme.accent, 0.18);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 170, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.arc(cx, cy, 140, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Crosshair lines
      ctx.strokeStyle = hexToRgba(theme.accent, 0.14);
      ctx.beginPath();
      ctx.moveTo(cx - 210, cy);
      ctx.lineTo(cx + 210, cy);
      ctx.moveTo(cx, cy - 210);
      ctx.lineTo(cx, cy + 210);
      ctx.stroke();

      if (!isExport) {
        ctx.fillStyle = hexToRgba(theme.accentBright, 0.55);
        ctx.font = '600 20px "Chakra Petch", "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('上传选手照 / 角色立绘', cx, cy - 12);
        ctx.font = '400 15px "Inter", "PingFang SC", sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.fillText('支持透明 PNG · 可在画布上拖拽缩放', cx, cy + 18);
      }
      ctx.restore();
      return;
    }

    ctx.save();
    // Fit height to ~1120px by default, centered cleanly in right column (above #1, right of cards)
    const baseHeight = CARD_H * 0.90;
    const fitScale = baseHeight / portraitImg.height;
    const scale = fitScale * (media.portraitScale || 1);
    const drawW = portraitImg.width * scale;
    const drawH = portraitImg.height * scale;

    const anchorX = 885 + (media.portraitX || 0);
    const anchorY = 560 + (media.portraitY || 0);

    ctx.translate(anchorX, anchorY);
    if (media.portraitFlipX) {
      ctx.scale(-1, 1);
    }
    ctx.drawImage(portraitImg, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }

  function drawHeader(ctx, teamLogoImg, state) {
    const { header, theme, media } = state;
    const x = 14;
    const y = 10;
    const w = 674;
    const h = 164;

    ctx.save();
    // Header main background
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, hexToRgba(theme.panelBg, 0.94));
    grad.addColorStop(0.6, hexToRgba(theme.panelBgSecondary, 0.9));
    grad.addColorStop(1, hexToRgba(theme.accentDim, 0.45));
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    // Clip inside header for team logo watermark
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    if (teamLogoImg) {
      ctx.globalAlpha = media.teamLogoOpacity ?? 0.28;
      const logoH = h * 1.15;
      const logoW = (teamLogoImg.width / teamLogoImg.height) * logoH;
      ctx.drawImage(teamLogoImg, x + w - logoW * 0.92, y + (h - logoH) / 2, logoW, logoH);
      ctx.globalAlpha = 1;
    } else {
      // Subtle geometric emblem watermark on right side of header
      ctx.fillStyle = hexToRgba(theme.accent, 0.16);
      ctx.beginPath();
      ctx.moveTo(x + w - 210, y + h);
      ctx.lineTo(x + w - 110, y + 12);
      ctx.lineTo(x + w - 40, y + 12);
      ctx.lineTo(x + w - 140, y + h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = hexToRgba(theme.accentBright, 0.12);
      ctx.beginPath();
      ctx.moveTo(x + w - 110, y + h);
      ctx.lineTo(x + w - 25, y + 36);
      ctx.lineTo(x + w + 20, y + 36);
      ctx.lineTo(x + w - 65, y + h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Top gold border
    ctx.fillStyle = theme.accentBright;
    ctx.fillRect(x, y, w, 3);

    // Subtle side/bottom border
    ctx.strokeStyle = hexToRgba(theme.accent, 0.3);
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

    // Player Name (auto-shrink if long)
    const playerName = (header.playerName || 'PLAYER').toUpperCase();
    let fontSize = 82;
    ctx.font = `800 ${fontSize}px "Orbitron", "Chakra Petch", "Eurostile", "PingFang SC", sans-serif`;
    while (ctx.measureText(playerName).width > w - 44 && fontSize > 38) {
      fontSize -= 2;
      ctx.font = `800 ${fontSize}px "Orbitron", "Chakra Petch", "Eurostile", "PingFang SC", sans-serif`;
    }

    const nameGrad = ctx.createLinearGradient(x, y + 18, x, y + 108);
    nameGrad.addColorStop(0, theme.accentBright || '#fff4d4');
    nameGrad.addColorStop(0.55, theme.accent || '#e8d29c');
    nameGrad.addColorStop(1, theme.accentDim || '#b59a5d');

    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = nameGrad;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(playerName, x + 22, y + 66);

    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Sub-bar (Flag + Real Name + Age + Team)
    const subY = y + 116;
    const subH = 48;
    ctx.fillStyle = 'rgba(10, 9, 7, 0.52)';
    ctx.fillRect(x, subY, w, subH);

    // Subtle divider line above sub-bar
    ctx.fillStyle = hexToRgba(theme.accent, 0.25);
    ctx.fillRect(x, subY, w, 1);

    let cursorX = x + 24;
    const midY = subY + subH / 2 + 1;

    if (header.flag) {
      ctx.font = '24px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText(header.flag, cursorX, midY);
      cursorX += 42;
    }

    const metaParts = [];
    if (header.realName) metaParts.push({ text: header.realName, color: '#ffffff', weight: '600' });
    if (header.age) metaParts.push({ text: header.age, color: '#e2e2e2', weight: '500' });
    if (header.team) metaParts.push({ text: '•', color: theme.accent, weight: '700' });
    if (header.team) metaParts.push({ text: header.team, color: '#ffffff', weight: '700' });

    for (let i = 0; i < metaParts.length; i++) {
      const p = metaParts[i];
      ctx.font = `${p.weight} 23px "Rajdhani", "Barlow", "Inter", "PingFang SC", sans-serif`;
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, cursorX, midY);
      cursorX += ctx.measureText(p.text).width + (p.text === '•' ? 14 : 20);
    }

    ctx.restore();
    return y + h;
  }

  function drawAwardsRow(ctx, startY, state) {
    const { mvpAwards, evpAwards, theme } = state;
    const x = 14;
    const totalW = 674;
    const gap = 12;
    const mvpW = 331;
    const evpW = totalW - mvpW - gap;

    const mvpList = (mvpAwards || []).filter(Boolean);
    const evpList = (evpAwards || []).filter(Boolean);

    const mvpRows = Math.max(1, Math.ceil(mvpList.length / 2));
    const evpRows = Math.max(1, Math.ceil(evpList.length / 2));
    const maxRows = Math.max(mvpRows, evpRows, 3);
    const rowH = 23;
    const cardH = Math.max(106, 30 + maxRows * rowH + 14);

    // Draw MVP card
    drawPanel(ctx, x, startY, mvpW, cardH, theme);
    drawSectionTab(ctx, x + 12, startY, 'MVP AWARDS', theme);
    drawAwardItems(ctx, mvpList, x + 14, startY + 26, mvpW - 24, rowH, theme);

    // Draw EVP card
    const evpX = x + mvpW + gap;
    drawPanel(ctx, evpX, startY, evpW, cardH, theme);
    drawSectionTab(ctx, evpX + 12, startY, 'EVP AWARDS', theme);
    drawAwardItems(ctx, evpList, evpX + 14, startY + 26, evpW - 24, rowH, theme);

    return startY + cardH;
  }

  function drawAwardItems(ctx, items, x, y, w, rowH, theme) {
    if (!items.length) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.font = '500 14px "Inter", "PingFang SC", sans-serif';
      ctx.fillText('—', x + 4, y + 14);
      ctx.restore();
      return;
    }
    const perCol = Math.ceil(items.length / 2);
    const colW = w / 2;

    ctx.save();
    ctx.font = '700 13px "Barlow", "Inter", "PingFang SC", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    items.forEach((item, idx) => {
      const col = idx < perCol ? 0 : 1;
      const row = idx < perCol ? idx : idx - perCol;
      const ix = x + col * colW;
      const iy = y + row * rowH + rowH / 2;

      // Vertical accent pill bar
      ctx.fillStyle = theme.accent;
      ctx.fillRect(ix, iy - 6.5, 3, 13);

      ctx.fillStyle = '#f5f5f5';
      drawTextTruncated(ctx, item, ix + 9, iy + 0.5, colW - 14);
    });
    ctx.restore();
  }

  function drawTeamAchievements(ctx, startY, state) {
    const { achievements, theme } = state;
    const x = 14;
    const w = 674;

    const first = (achievements?.first || []).filter(Boolean);
    const second = (achievements?.second || []).filter(Boolean);
    const third = (achievements?.third || []).filter(Boolean);

    const maxItems = Math.max(first.length, second.length, third.length, 3);
    const rowH = 22;
    const cardH = Math.max(150, 62 + maxItems * rowH + 14);

    drawPanel(ctx, x, startY, w, cardH, theme);
    drawSectionTab(ctx, x + 12, startY, 'NOTABLE TEAM ACHIEVEMENTS', theme);

    const cols = [
      { rank: '1', label: '1ST', items: first, color: theme.accentBright || '#f3dda6' },
      { rank: '2', label: '2ND', items: second, color: '#d8dee8' },
      { rank: '3', label: '3RD', items: third, color: '#d9a47c' }
    ];

    const colW = (w - 36) / 3;

    ctx.save();
    cols.forEach((col, cIdx) => {
      const cx = x + 18 + cIdx * colW;
      const headerY = startY + 26;

      // Badge square
      roundRectPath(ctx, cx, headerY, 24, 24, 5);
      ctx.strokeStyle = col.color;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = col.color;
      ctx.font = '800 15px "Orbitron", "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(col.rank, cx + 12, headerY + 13);

      // 1ST / 2ND / 3RD text
      ctx.textAlign = 'left';
      ctx.font = '700 18px "Orbitron", "Chakra Petch", sans-serif';
      ctx.fillText(col.label, cx + 32, headerY + 13);

      // List items
      ctx.font = '700 15px "Barlow", "Inter", "PingFang SC", sans-serif';
      ctx.fillStyle = '#f4f4f4';
      col.items.forEach((ev, rIdx) => {
        const ey = headerY + 40 + rIdx * rowH;
        drawTextTruncated(ctx, ev, cx, ey, colW - 14);
      });
    });
    ctx.restore();

    return startY + cardH;
  }

  function drawPersonalStats(ctx, startY, state) {
    const { personalStats, averagePosition, theme } = state;
    const stats = personalStats || [];
    const x = 14;
    const w = 674;

    const rowH = 34;
    const topPad = 42;
    const bottomPad = 14;
    const cardH = Math.max(120, topPad + stats.length * rowH + bottomPad);

    drawPanel(ctx, x, startY, w, cardH, theme);
    drawSectionTab(ctx, x + 12, startY, 'PERSONAL STATS', theme);

    const labelX = x + 16;
    const barStartX = x + 178;
    const barMaxW = 390;
    const avgRatio = Math.min(0.95, Math.max(0.05, averagePosition ?? 0.48));
    const avgX = barStartX + barMaxW * avgRatio;

    ctx.save();

    // AVERAGE header label
    ctx.font = '700 11.5px "Barlow", "Inter", sans-serif';
    ctx.fillStyle = hexToRgba(theme.accentBright, 0.9);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('AVERAGE', avgX, startY + topPad - 10);

    // Small downward triangle under AVERAGE
    ctx.beginPath();
    ctx.moveTo(avgX - 4, startY + topPad - 8);
    ctx.lineTo(avgX + 4, startY + topPad - 8);
    ctx.lineTo(avgX, startY + topPad - 3);
    ctx.closePath();
    ctx.fill();

    // Draw bars
    stats.forEach((st, idx) => {
      const ry = startY + topPad + idx * rowH;
      const barH = 22;
      const barY = ry + (rowH - barH) / 2;
      const pct = Math.min(100, Math.max(4, Number(st.percent) || 0)) / 100;
      const barW = Math.max(16, barMaxW * pct);

      // Stat label
      ctx.font = '700 18px "Rajdhani", "Barlow", "Inter", "PingFang SC", sans-serif';
      ctx.fillStyle = st.highlight ? (theme.accentBright || '#fff0c8') : '#f2f2f2';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      drawTextTruncated(ctx, (st.label || '').toUpperCase(), labelX, barY + barH / 2 + 1, 154);

      // Track background (subtle)
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      rightRoundRectPath(ctx, barStartX, barY, barMaxW, barH, 4);
      ctx.fill();

      // Bar fill gradient
      const barGrad = ctx.createLinearGradient(barStartX, barY, barStartX + barW, barY);
      if (st.highlight) {
        barGrad.addColorStop(0, theme.accentDim || '#b89f64');
        barGrad.addColorStop(0.5, theme.accent || '#e8d29c');
        barGrad.addColorStop(1, theme.accentBright || '#fff2cf');
        ctx.shadowColor = hexToRgba(theme.accent, 0.45);
        ctx.shadowBlur = 10;
      } else {
        barGrad.addColorStop(0, '#5a6068');
        barGrad.addColorStop(0.55, '#9ea5ae');
        barGrad.addColorStop(1, '#eceff3');
        ctx.shadowBlur = 0;
      }

      ctx.fillStyle = barGrad;
      rightRoundRectPath(ctx, barStartX, barY, barW, barH, 4);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Value text beside bar tip
      ctx.font = '700 19px "Barlow", "Inter", sans-serif';
      ctx.fillStyle = st.highlight ? (theme.accentBright || '#fff0c8') : '#ffffff';
      ctx.textAlign = 'left';
      ctx.fillText(st.value || '', barStartX + barW + 12, barY + barH / 2 + 1);
    });

    // Vertical AVERAGE line on top of bars
    ctx.strokeStyle = 'rgba(12, 12, 12, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(avgX, startY + topPad - 2);
    ctx.lineTo(avgX, startY + topPad + stats.length * rowH + 2);
    ctx.stroke();

    ctx.restore();
    return startY + cardH;
  }

  function drawNotableStats(ctx, startY, state) {
    const { notableStatsLeft, notableStatsRight, theme } = state;
    const x = 14;
    const w = 674;
    const bottomMargin = 14;
    const cardH = Math.max(180, CARD_H - startY - bottomMargin);

    drawPanel(ctx, x, startY, w, cardH, theme);
    drawSectionTab(ctx, x + 12, startY, 'NOTABLE STATS', theme);

    const leftList = (notableStatsLeft || []).filter(Boolean);
    const rightList = (notableStatsRight || []).filter(Boolean);
    const maxLines = Math.max(leftList.length, rightList.length, 1);

    const availH = cardH - 36;
    const rowH = Math.min(23.5, Math.max(16, availH / maxLines));
    const fontSize = rowH < 19 ? 13 : 14.5;

    const colW = (w - 36) / 2;

    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    const drawCol = (list, colX) => {
      list.forEach((line, idx) => {
        const ly = startY + 26 + idx * rowH + rowH / 2;
        if (ly > startY + cardH - 8) return;

        // Bullet dot
        ctx.fillStyle = theme.accent;
        ctx.beginPath();
        ctx.arc(colX + 4, ly, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Line text
        ctx.font = `600 ${fontSize}px "Barlow", "Inter", "PingFang SC", sans-serif`;
        ctx.fillStyle = '#f2f2f2';
        drawTextTruncated(ctx, line, colX + 14, ly + 0.5, colW - 22);
      });
    };

    drawCol(leftList, x + 16);
    drawCol(rightList, x + 16 + colW + 8);
    ctx.restore();
  }

  function drawBottomRightBadge(ctx, state) {
    const { header, theme } = state;
    const centerX = 890;

    ctx.save();
    // Dramatic dark vignette behind rank badge so it's always crisp
    const vig = ctx.createRadialGradient(centerX, 1100, 40, centerX, 1080, 340);
    vig.addColorStop(0, `rgba(0, 0, 0, ${theme.vignetteStrength ?? 0.85})`);
    vig.addColorStop(0.65, `rgba(0, 0, 0, ${(theme.vignetteStrength ?? 0.85) * 0.65})`);
    vig.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = vig;
    ctx.fillRect(580, 740, 500, 520);

    // Subtle bottom edge vignette across full width
    const btmVig = ctx.createLinearGradient(0, CARD_H - 180, 0, CARD_H);
    btmVig.addColorStop(0, 'rgba(0,0,0,0)');
    btmVig.addColorStop(1, 'rgba(0,0,0,0.65)');
    ctx.fillStyle = btmVig;
    ctx.fillRect(688, CARD_H - 180, CARD_W - 688, 180);

    // Huge Rank (#1)
    const rankText = header.rank || '#1';
    const rankFontSize = rankText.length > 2 ? 124 : 154;
    ctx.font = `900 ${rankFontSize}px "Orbitron", "Chakra Petch", "Barlow", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const rankGrad = ctx.createLinearGradient(centerX, 955, centerX, 1110);
    rankGrad.addColorStop(0, theme.accentBright || '#fff5d6');
    rankGrad.addColorStop(0.5, theme.accent || '#e8d29c');
    rankGrad.addColorStop(1, theme.accentDim || '#9c834c');

    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = rankGrad;
    ctx.fillText(rankText, centerX, 1045);

    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Brand row (HLTV + optional sponsor)
    const bLeft = (header.brandLeft || '').trim();
    const bRight = (header.brandRight || '').trim();
    const brandY = 1152;

    if (bLeft || bRight) {
      ctx.font = '800 30px "Orbitron", "Chakra Petch", sans-serif';
      const leftW = bLeft ? ctx.measureText(bLeft).width : 0;
      ctx.font = 'italic 900 28px "Barlow", "Inter", sans-serif';
      const rightW = bRight ? ctx.measureText(bRight).width : 0;

      const iconW = bLeft ? 28 : 0;
      const gap = (bLeft && bRight) ? 24 : 0;
      const totalBrandW = iconW + leftW + gap + rightW;
      let bx = centerX - totalBrandW / 2;

      if (bLeft) {
        // Minimal geometric esports badge icon
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(bx + 10, brandY - 14);
        ctx.lineTo(bx + 20, brandY - 6);
        ctx.lineTo(bx + 14, brandY + 14);
        ctx.lineTo(bx + 4, brandY + 6);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = theme.accent;
        ctx.beginPath();
        ctx.moveTo(bx + 2, brandY - 10);
        ctx.lineTo(bx + 9, brandY - 2);
        ctx.lineTo(bx + 4, brandY + 10);
        ctx.closePath();
        ctx.fill();

        bx += iconW;
        ctx.font = '800 30px "Orbitron", "Chakra Petch", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left';
        ctx.fillText(bLeft, bx, brandY);
        bx += leftW + gap;
      }

      if (bRight) {
        ctx.font = 'italic 900 28px "Barlow", "Inter", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left';
        ctx.fillText(bRight, bx, brandY + 1);
      }
    }

    // Footer subtitle (HLTV TOP 20 // 2026)
    const footer = (header.footerText || '').trim();
    if (footer) {
      ctx.font = '600 18px "Chakra Petch", "Orbitron", "Inter", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.textAlign = 'center';
      ctx.letterSpacing = '2px';
      ctx.fillText(footer, centerX, 1198);
    }

    ctx.restore();
  }

  function drawWatermark(ctx, state) {
    const wm = (state.media?.watermarkText || '').trim();
    if (!wm) return;
    ctx.save();
    ctx.font = '700 26px "Chakra Petch", "PingFang SC", sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 8;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(wm, CARD_W - 24, 22);
    ctx.restore();
  }

  async function renderCard(canvas, state, options = {}) {
    const scale = options.scale || 1;
    const isExport = Boolean(options.isExport);

    canvas.width = CARD_W * scale;
    canvas.height = CARD_H * scale;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.save();
    ctx.scale(scale, scale);

    // Load images in parallel
    const [bgImg, portraitImg, teamLogoImg] = await Promise.all([
      loadImage(state.media?.background),
      loadImage(state.media?.portrait),
      loadImage(state.media?.teamLogo)
    ]);

    // 1. Background
    drawBackground(ctx, bgImg, state);

    // 2. Portrait behind cards if selected
    if (!state.media?.portraitInFront) {
      drawPortrait(ctx, portraitImg, state, isExport);
    }

    // 3. Left column cards (dynamic vertical flow)
    const headerBottom = drawHeader(ctx, teamLogoImg, state);
    const awardsBottom = drawAwardsRow(ctx, headerBottom + 24, state);
    const teamBottom = drawTeamAchievements(ctx, awardsBottom + 24, state);
    const statsBottom = drawPersonalStats(ctx, teamBottom + 24, state);
    drawNotableStats(ctx, statsBottom + 24, state);

    // 4. Portrait in front of right edge if selected
    if (state.media?.portraitInFront) {
      drawPortrait(ctx, portraitImg, state, isExport);
    }

    // 5. Bottom-right Rank & Brand overlay
    drawBottomRightBadge(ctx, state);

    // 6. Optional top-right watermark
    drawWatermark(ctx, state);

    ctx.restore();
  }

  global.HLTVRenderer = {
    CARD_W,
    CARD_H,
    renderCard
  };
})(window);
