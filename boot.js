/*
 * boot.js: shared by every page. Loaded in <head> so the theme is correct before first paint.
 *
 * Exposes window.Nomad:
 *   user          GitHub username used for every data request
 *   settings      get(name) / set(name, value) / reset(), persisted in localStorage
 *   cache         read(key, ttl) / write(key, data) / clear(), for fetched GitHub data
 *   fetchJSON     fetch + timeout + JSON, rejects on any failure
 *   calm, lite    booleans mirrored by the "calm" and "lite" classes on <html>
 *   ready         set to true by the page script; if it never happens, <html> gets "fail"
 *
 * Written in ES5 on purpose: it must run even in browsers too old for the rest of the site.
 */
(function (win, doc) {
  'use strict';

  var root = doc.documentElement;
  var memory = {};

  // localStorage with an in-memory fallback (blocked storage, file:// and content:// pages).
  var store = {
    get: function (key) {
      try {
        return win.localStorage.getItem(key);
      } catch (error) {
        return key in memory ? memory[key] : null;
      }
    },
    set: function (key, value) {
      try {
        win.localStorage.setItem(key, String(value));
      } catch (error) {
        memory[key] = String(value);
      }
    },
    remove: function (key) {
      try {
        win.localStorage.removeItem(key);
      } catch (error) {
        delete memory[key];
      }
    },
  };

  // Every setting is read by real code; see "Settings" in README.md.
  var SETTINGS = {
    theme: { options: ['system', 'light', 'dark'], fallback: 'system' },
    tap: { options: ['on', 'off'], fallback: 'on' },
    blur: { options: ['on', 'off'], fallback: 'on' },
    motion: { options: ['system', 'full', 'reduced'], fallback: 'system' },
    perf: { options: ['auto', 'on', 'off'], fallback: 'auto' },
  };
  var LEGACY_VALUES = { 1: 'on', 0: 'off' }; // "nomad-tap" used to be stored as 1 / 0

  function media(query) {
    return win.matchMedia ? win.matchMedia(query) : { matches: false };
  }

  var prefersDark = media('(prefers-color-scheme: dark)');
  var prefersReducedMotion = media('(prefers-reduced-motion: reduce)');

  function isLowPower() {
    var nav = win.navigator;
    return (
      (nav.hardwareConcurrency || 8) <= 2 ||
      (nav.deviceMemory || 4) <= 1 ||
      !!(nav.connection && nav.connection.saveData)
    );
  }

  var settings = {
    get: function (name) {
      var value = store.get('nomad-' + name);
      value = LEGACY_VALUES[value] || value;
      return SETTINGS[name].options.indexOf(value) > -1 ? value : SETTINGS[name].fallback;
    },
    set: function (name, value) {
      var setting = SETTINGS[name];
      if (!setting || setting.options.indexOf(value) < 0) return;

      if (value === setting.fallback) store.remove('nomad-' + name);
      else store.set('nomad-' + name, value);
      apply();
    },
    reset: function () {
      Object.keys(SETTINGS).forEach(function (name) {
        store.remove('nomad-' + name);
      });
      apply();
    },
  };

  var CACHE_KEYS = ['nomad-gh', 'nomad-pinned'];
  var cache = {
    read: function (key, maxAge) {
      try {
        var entry = JSON.parse(store.get(key));
        return entry && entry.data !== undefined && Date.now() - entry.time < maxAge
          ? entry.data
          : null;
      } catch (error) {
        return null;
      }
    },
    write: function (key, data) {
      store.set(key, JSON.stringify({ time: Date.now(), data: data }));
    },
    clear: function () {
      CACHE_KEYS.forEach(store.remove);
    },
  };

  function fetchJSON(url, timeout) {
    return new Promise(function (resolve, reject) {
      var controller = win.AbortController ? new win.AbortController() : null;
      var timer = setTimeout(function () {
        if (controller) controller.abort();
        reject(new Error('timeout'));
      }, timeout || 6000);

      win
        .fetch(url, controller ? { signal: controller.signal } : {})
        .then(function (response) {
          if (!response.ok) throw new Error('HTTP ' + response.status);
          return response.json();
        })
        .then(
          function (data) {
            clearTimeout(timer);
            resolve(data);
          },
          function (error) {
            clearTimeout(timer);
            reject(error);
          },
        );
    });
  }

  var Nomad = (win.Nomad = {
    user: 'nomadx3dg',
    settings: settings,
    cache: cache,
    fetchJSON: fetchJSON,
    ready: false,
    calm: false,
    lite: false,
  });

  // Turns the stored settings and device capabilities into classes on <html>.
  function apply() {
    var theme = settings.get('theme');
    var motion = settings.get('motion');
    var perf = settings.get('perf');
    var dark = theme === 'dark' || (theme === 'system' && prefersDark.matches);
    var themeColor = doc.querySelector('meta[name="theme-color"]');

    Nomad.calm = motion === 'reduced' || (motion === 'system' && prefersReducedMotion.matches);
    Nomad.lite = perf === 'on' || (perf === 'auto' && isLowPower());

    root.classList.toggle('dark', dark);
    root.classList.toggle('light', !dark);
    root.classList.toggle('calm', Nomad.calm);
    root.classList.toggle('lite', Nomad.lite);
    if (themeColor) themeColor.content = dark ? '#111115' : '#fcfcfc';

    if (typeof win.Event === 'function') win.dispatchEvent(new win.Event('nomad:settings'));
  }

  var modern = !!(
    win.CSS &&
    win.CSS.supports &&
    win.CSS.supports('--a', '0') &&
    win.Promise &&
    'noModule' in win.HTMLScriptElement.prototype
  );

  root.classList.add('js');
  if (!modern) root.classList.add('legacy');

  apply();
  [prefersDark, prefersReducedMotion].forEach(function (query) {
    if (query.addEventListener) query.addEventListener('change', apply);
  });

  // If the page script never reports in, show the content without animations plus a notice.
  setTimeout(function () {
    if (!Nomad.ready) root.classList.add('fail');
  }, 4000);
})(window, document);
