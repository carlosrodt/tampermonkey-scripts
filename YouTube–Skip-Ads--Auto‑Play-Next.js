// ==UserScript==
// @name         YouTube – Skip Ads + Auto‑Play Next
// @namespace    https://github.com/carlosrodt/tampermonkey-scripts
// @version      1.2.1
// @description  Salta automáticamente los anuncios en YouTube y reproduce el siguiente video sin intervención del usuario.
// @author       carlosrodt
// @match        *://www.youtube.com/*
// @grant        GM_registerMenuCommand
// @grant        GM_setValue
// @grant        GM_getValue
// @run-at       document-start
// @license      MIT
// ==/UserScript==

/* ------------------------------------------------------------------
   1️⃣  CONFIGURACIÓN DE USUARIO
   ------------------------------------------------------------------ */
const DEFAULTS = {
    skipBumper   : true,
    skipMidRoll  : true,
    autoPlayNext : true,
    muteDuringAds: false,
    skipDelay    : 300
};

function getOption(key) {
    return GM_getValue(key, DEFAULTS[key]);
}
function setOption(key, value) {
    GM_setValue(key, value);
}

/* ---- Menú de configuración rápido (aparece al pulsar el icono de Tampermonkey) ---- */
function buildMenu() {
    GM_registerMenuCommand(
        `${getOption('skipBumper') ? '✔' : '✖'} Saltear Bumper`,
        () => toggle('skipBumper')
    );
    GM_registerMenuCommand(
        `${getOption('skipMidRoll') ? '✔' : '✖'} Saltear Mid‑Roll`,
        () => toggle('skipMidRoll')
    );
    GM_registerMenuCommand(
        `${getOption('autoPlayNext') ? '✔' : '✖'} Auto‑Play Next`,
        () => toggle('autoPlayNext')
    );
    GM_registerMenuCommand(
        `${getOption('muteDuringAds') ? '✔' : '✖'} Silenciar durante Ads`,
        () => toggle('muteDuringAds')
    );
}
function toggle(key) {
    const newVal = !getOption(key);
    setOption(key, newVal);
    alert(`${key} → ${newVal ? 'ON' : 'OFF'}`);
    location.reload();
}
buildMenu();

/* ------------------------------------------------------------------
   2️⃣  FUNCIÓN DE SALTO DE ANUNCIOS
   ------------------------------------------------------------------ */
function clickButton(selector) {
    const btn = document.querySelector(selector);
    if (btn) {
        btn.click();
        return true;
    }
    return false;
}

// Intenta cerrar/omitir cualquier anuncio visible
function trySkipAd() {
    // 1️⃣ Botón “Skip Ad” (bumper o mid‑roll)
    if (clickButton('.ytp-ad-skip-button.ytp-button')) {
        console.log('🟢 Anuncio saltado (botón Skip).');
        return true;
    }

    // 2️⃣ Overlay en la parte inferior del video
    if (clickButton('.ytp-ad-overlay-close-button')) {
        console.log('🟢 Overlay de anuncio cerrado.');
        return true;
    }

    // 3️⃣ Bloque “ad-showing” sin botón (eliminamos el nodo)
    const adNode = document.querySelector('.ad-showing, .ad-interrupting');
    if (adNode) {
        adNode.remove();
        console.log('🟢 Anuncio eliminado del DOM.');
        return true;
    }
    return false;
}

/* ------------------------------------------------------------------
   3️⃣  SILENCIAR DURANTE EL ANUNCIO (opcional)
   ------------------------------------------------------------------ */
function muteIfRequested() {
    if (!getOption('muteDuringAds')) return;

    const player = document.querySelector('#movie_player');
    if (!player) return;

    if (!player.isMuted()) {
        player.mute();
        console.log('🔇 Reproductor silenciado por anuncio.');

        // Volver a activar sonido cuando desaparezca el anuncio
        const obs = new MutationObserver(() => {
            if (!document.querySelector('.ad-showing')) {
                player.unMute();
                console.log('🔈 Anuncio finalizado – sonido restaurado.');
                obs.disconnect();
            }
        });
        obs.observe(document.body, { childList: true, subtree: true });
    }
}

/* ------------------------------------------------------------------
   4️⃣  OBSERVADOR GLOBAL PARA DETECTAR ANUNCIOS
   ------------------------------------------------------------------ */
let skipInterval = null;

function startSkipping() {
    if (skipInterval) clearInterval(skipInterval);

    skipInterval = setInterval(() => {
        const adPresent = !!document.querySelector('.ad-showing, .ytp-ad-player-overlay, .ad-interrupting');

        if (adPresent) {
            // Silenciar (si está activado)
            muteIfRequested();

            // Salto con retardo configurado
            setTimeout(() => {
                const shouldSkip = getOption('skipBumper') || getOption('skipMidRoll');
                if (shouldSkip) trySkipAd();
            }, getOption('skipDelay'));
        }
    }, 500);
}

/* Esperar a que el reproductor de YouTube exista y arrancar el observador */
function waitForPlayer() {
    const player = document.querySelector('#movie_player');
    if (player) {
        startSkipping();
    } else {
        setTimeout(waitForPlayer, 300);
    }
}
waitForPlayer();

/* ------------------------------------------------------------------
   5️⃣  AUTO‑PLAY DEL SIGUIENTE VIDEO
   ------------------------------------------------------------------ */
function autoPlayNext() {
    if (!getOption('autoPlayNext')) return;

    const player = document.querySelector('#movie_player');
    if (!player) return;

    // Cuando el video termina, buscamos la forma más fiable de ir al siguiente
    player.addEventListener('ended', () => {
        // 1️⃣ Botón “Siguiente” de la barra de control (lista de reproducción)
        const nextBtn = document.querySelector('.ytp-next-button');
        if (nextBtn && !nextBtn.disabled) {
            console.log('▶️ Botón “Siguiente” detectado → clickeado.');
            nextBtn.click();
            return;
        }

        // 2️⃣ Si no hay lista, buscamos la primera miniatura distinta a la actual
        const currentId = new URLSearchParams(location.search).get('v');
        const thumbnails = document.querySelectorAll(
            'ytd-compact-video-renderer, ytd-video-renderer, ytd-grid-video-renderer, ytd-rich-item-renderer'
        );

        for (const thumb of thumbnails) {
            const link = thumb.querySelector('a#thumbnail');
            if (!link) continue;
            const href = link.getAttribute('href');
            if (!href) continue;
            const vid = new URLSearchParams(href.split('?')[1] || '').get('v');
            if (vid && vid !== currentId) {
                console.log('▶️ Miniatura del siguiente video encontrada → clickeada.');
                link.click();
                break;
            }
        }
    });
}
autoPlayNext();

/* ------------------------------------------------------------------
   6️⃣  ESTILOS AUXILIARES (ocultar visualmente los restos de anuncios)
   ------------------------------------------------------------------ */
const style = document.createElement('style');
style.textContent = `
    .ytp-ad-skip-button.ytp-button,
    .ytp-ad-overlay-close-button,
    .ad-showing,
    .ad-interrupting,
    .ytp-ad-module,
    .ytp-ad-player-overlay {
        display: none !important;
    }
`;
document.head.appendChild(style);
