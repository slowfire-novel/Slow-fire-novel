// art_ui.js — the picture card and the taps (Gemini Neon, art round 1)
// art_ui.js — #artCard sheet & overview / room raycast tap handlers
(function () {
  'use strict';
  const LF = (window.LF = window.LF || {});

  let _el = null;
  let _imgFull = null;
  let _imgThumb = null;
  let _titleEl = null;
  let _capEl = null;
  let _activeId = null;

  function artUrlFull(id) {
    const base = LF.ART_BASE != null ? LF.ART_BASE : '../img/';
    return base + id + '.webp';
  }

  function artUrlThumb(id) {
    const base = LF.ART_BASE != null ? LF.ART_BASE : '../img/';
    return base + id + '_s.webp';
  }

  function ensureCard() {
    if (_el) return;

    const style = document.createElement('style');
    style.id = 'lf-art-card-css';
    style.textContent = [
      '#artCard{position:fixed;inset:0;z-index:950;display:none;flex-direction:column;',
      'justify-content:space-between;background:rgba(12,11,10,0.92);color:#f3efe6;',
      'padding:14px 14px env(safe-area-inset-bottom,16px);box-sizing:border-box;',
      'font-family:system-ui,-apple-system,"PingFang SC","Noto Sans SC",sans-serif;}',
      '#artCard.open{display:flex;}',
      '#artCardTop{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px;}',
      '#artCardMeta{font-size:14px;font-weight:600;letter-spacing:0.02em;opacity:0.92;',
      'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '#artCardClose{flex:0 0 44px;width:44px;height:44px;border:1px solid rgba(255,255,255,0.22);',
      'border-radius:999px;background:rgba(255,255,255,0.08);color:#fff;font-size:22px;',
      'line-height:1;cursor:pointer;display:grid;place-items:center;}',
      '#artCardStage{position:relative;flex:1 1 auto;min-height:0;display:flex;',
      'align-items:center;justify-content:center;margin:8px 0;overflow:hidden;}',
      '#artCardThumb,#artCardImg{max-width:100%;max-height:100%;object-fit:contain;border-radius:4px;}',
      '#artCardThumb{position:absolute;filter:blur(2px);opacity:0.65;}',
      '#artCardImg{position:relative;opacity:0;transition:opacity 0.16s ease;}',
      '#artCardImg.ready{opacity:1;}',
      '#artCardCap{max-height:24vh;overflow-y:auto;font-size:14px;line-height:1.55;',
      'color:rgba(243,239,230,0.9);padding:4px 2px;}'
    ].join('');
    document.head.appendChild(style);

    const wrap = document.createElement('div');
    wrap.id = 'artCard';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.innerHTML = [
      '<div id="artCardTop">',
      '  <div id="artCardMeta"></div>',
      '  <button id="artCardClose" type="button" aria-label="Close">&times;</button>',
      '</div>',
      '<div id="artCardStage">',
      '  <img id="artCardThumb" alt="" />',
      '  <img id="artCardImg" alt="" />',
      '</div>',
      '<div id="artCardCap"></div>'
    ].join('');
    document.body.appendChild(wrap);

    _el = wrap;
    _imgThumb = wrap.querySelector('#artCardThumb');
    _imgFull = wrap.querySelector('#artCardImg');
    _titleEl = wrap.querySelector('#artCardMeta');
    _capEl = wrap.querySelector('#artCardCap');

    _imgFull.addEventListener('load', function () {
      _imgFull.classList.add('ready');
      _imgThumb.style.opacity = '0';
    });
    _imgFull.addEventListener('error', function () {
      // Keep _s.webp visible if full-res file isn't present yet
      _imgThumb.style.opacity = '1';
    });

    wrap.querySelector('#artCardClose').addEventListener('click', closeCard);
    wrap.addEventListener('click', function (ev) {
      if (ev.target === wrap || ev.target === wrap.querySelector('#artCardStage')) {
        closeCard();
      }
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && _el && _el.classList.contains('open')) {
        closeCard();
      }
    });
  }

  function openCard(id) {
    const items = LF.ART_DATA && LF.ART_DATA.items;
    const meta = items && items[id];
    if (!meta) return;
    ensureCard();

    _activeId = id;
    const chPart = meta.ch ? ' · ' + meta.ch : '';
    _titleEl.textContent = meta.book + chPart;

    const rawCap = (meta.cap || '').trim();
    const isPlaceholder = !rawCap || rawCap.indexOf('(caption to come)') === 0;
    _capEl.textContent = isPlaceholder ? '' : rawCap;
    _capEl.style.display = isPlaceholder ? 'none' : 'block';

    _imgFull.classList.remove('ready');
    _imgThumb.style.opacity = '0.65';
    _imgThumb.src = artUrlThumb(id);
    _imgFull.alt = rawCap || meta.book;
    _imgFull.src = artUrlFull(id);

    _el.classList.add('open');
  }

  function closeCard() {
    if (!_el) return;
    _el.classList.remove('open');
    _activeId = null;
    _imgFull.removeAttribute('src');
  }

  function pickHit(raycaster, targets) {
    if (!raycaster || !Array.isArray(targets) || !targets.length) return null;
    const hits = raycaster.intersectObjects(targets, false);
    for (let i = 0; i < hits.length; i++) {
      const id = hits[i].object && hits[i].object.userData && hits[i].object.userData.artId;
      if (id && LF.ART_DATA && LF.ART_DATA.items[id]) return id;
    }
    return null;
  }

  function onOverviewTap(x, y, raycaster) {
    if (!LF.art || !raycaster) return false;
    const id = pickHit(raycaster, LF.art.getOutdoorHits());
    if (!id) return false;
    openCard(id);
    return true;
  }

  function tapRoom(x, y, raycaster) {
    if (!LF.art || !raycaster) return false;
    const roomId = LF.activeRoomId || ((LF.gym || LF.gymOn) ? 'gym' : null);
    if (!roomId) return false;
    const id = pickHit(raycaster, LF.art.getRoomHits(roomId));
    if (!id) return false;
    openCard(id);
    return true;
  }

  LF.tapHooks = LF.tapHooks || [];
  LF.tapHooks.push(onOverviewTap);

  LF.art = LF.art || {};
  LF.art.open = openCard;
  LF.art.close = closeCard;
  LF.art.tapRoom = tapRoom;
  LF.art.getActiveId = function () { return _activeId; };
})();
