/* One-time move of browser data from the old app name (learn-chinese) to Learn Languages. ES5, UMD.
 * localStorage keys are copied (old ones kept as a backup); saved ChatGPT chats in IndexedDB are copied by chatgpt.js. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.LLMigrate = api; try { api.migrateLocal(root.localStorage); } catch (e) { /* private mode */ } }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var DONE_KEY = 'learn-languages-migrated-v1';
  var PAIRS = [
    ['learn-chinese-prefs-v1', 'learn-languages-prefs-v1'],
    ['learn-chinese-retention-v1', 'learn-languages-retention-v1'],
    ['learn-chinese-toc-v1', 'learn-languages-toc-v1'],
    ['learn-chinese-windows-v1', 'learn-languages-windows-v1'],
    ['weng-learning-hub-v1:learn-chinese', 'weng-learning-hub-v1:learn-languages']
  ];

  /* Returns how many keys were copied. */
  function migrateLocal(ls) {
    if (!ls) return 0;
    var n = 0;
    try {
      if (ls.getItem(DONE_KEY)) return 0;
      for (var i = 0; i < PAIRS.length; i++) {
        var old = ls.getItem(PAIRS[i][0]);
        if (old !== null && ls.getItem(PAIRS[i][1]) === null) { ls.setItem(PAIRS[i][1], old); n++; }
      }
      ls.setItem(DONE_KEY, '1');
    } catch (e) { return n; }
    return n;
  }

  return { DONE_KEY: DONE_KEY, PAIRS: PAIRS, OLD_DB: 'learn-chinese', NEW_DB: 'learn-languages', migrateLocal: migrateLocal };
});
