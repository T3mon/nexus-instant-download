// ==UserScript==
// @name         Nexus Mods Instant Download
// @namespace    t3mon
// @version      1.0
// @description  Skip the slow download screen and the 5 second countdown on Nexus Mods
// @match        https://www.nexusmods.com/*
// @run-at       document-idle
// @grant        none
// @downloadURL  https://raw.githubusercontent.com/T3mon/nexus-instant-download/main/nexus-instant-download.user.js
// @updateURL    https://raw.githubusercontent.com/T3mon/nexus-instant-download/main/nexus-instant-download.user.js
// ==/UserScript==

(() => {
  const ENDPOINT = '/Core/Libs/Common/Managers/Downloads?GenerateDownloadUrl';
  let lastFid = null;

  const getGameId = () => {
    const el = document.querySelector('[data-game-id]');
    if (el?.dataset.gameId) return el.dataset.gameId;
    if (window.current_game_id) return window.current_game_id;
    const m = document.documentElement.innerHTML.match(/game_?id["']?\s*[:=]\s*["']?(\d+)/i);
    return m && m[1];
  };

  const fileIdFrom = (href) => {
    try {
      const u = new URL(href, location.origin);
      if (u.searchParams.get('nmm') === '1') return null;
      return u.searchParams.get('file_id') || u.searchParams.get('id');
    } catch { return null; }
  };

  async function download(fid) {
    if (!fid || fid === lastFid) return;
    lastFid = fid;
    const gid = getGameId();
    if (!gid) throw new Error('game id not found');
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: `fid=${encodeURIComponent(fid)}&game_id=${encodeURIComponent(gid)}`,
    });
    const data = await res.json();
    if (!data?.url) throw new Error('no download url');
    location.href = data.url;
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href*="file_id="]');
    if (!a) return;
    const fid = fileIdFrom(a.href);
    if (!fid) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    download(fid).catch((err) => {
      console.warn('[Nexus Instant]', err);
      lastFid = null;
      location.href = a.href;
    });
  }, true);

  let lastUrl = '';
  const checkUrl = () => {
    if (location.href === lastUrl) return;
    lastUrl = location.href;
    const u = new URL(location.href);
    if (u.searchParams.get('tab') === 'files' && u.searchParams.get('file_id')) {
      download(fileIdFrom(location.href)).catch((err) => {
        console.warn('[Nexus Instant]', err);
        lastFid = null;
      });
    }
  };
  checkUrl();
  setInterval(checkUrl, 500);
})();
