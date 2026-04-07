// ==UserScript==
// @name         YouTube – Skip Ads + Auto‑Play Next
// @namespace    https://github.com/carlosrodt/tampermonkey-scripts
// @version      1.2.1
// @description  Salta automáticamente los anuncios en YouTube y reproduce el siguiente video sin intervención del usuario.
// @author       carlosrodt
// @downloadURL  https://raw.githubusercontent.com/carlosrodt/tampermonkey-scripts/refs/heads/main/YouTube%E2%80%93Skip-Ads--Auto%E2%80%91Play-Next.js
// @updateURL    https://raw.githubusercontent.com/carlosrodt/tampermonkey-scripts/refs/heads/main/YouTube%E2%80%93Skip-Ads--Auto%E2%80%91Play-Next.js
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
    skipDelay    : 300               // milisegundos
};

function getOption(key) { return GM_getValue(key, DEFAULTS[key]); }
function setOption(key, val) { GM_setValue(key, val); }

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
    // ✅  <- ¡corregido!  alert necesita paréntesis
    alert(`${key} → ${newVal ? 'ON' : 'OFF'}`);
    // recargar la página *después* de que el usuario cierre el alert
    location.reload();
}
buildMenu();

/* ------------------------------------------------------------------
   2️⃣  FUNCIÓN DE SALTO DE ANUNCIOS
   ------------------------------------------------------------------ */
function clickButton(selector) {
    const btn = document.querySelector(selector);
    if (btn) { btn.click(); return true; }
document.head.appendChild(style);
