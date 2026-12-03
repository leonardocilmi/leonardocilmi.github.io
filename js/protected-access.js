(function () {
  'use strict';
  var databaseName = 'portfolio-protected-access';
  var duration = 15 * 24 * 60 * 60 * 1000;

  function withStore(mode, action) {
    return new Promise(function (resolve, reject) {
      var request = indexedDB.open(databaseName, 1);
      request.onupgradeneeded = function () {
        request.result.createObjectStore('access');
      };
      request.onerror = function () { reject(request.error); };
      request.onblocked = function () { reject(new Error('Storage unavailable')); };
      request.onsuccess = function () {
        var db = request.result;
        var transaction = db.transaction('access', mode);
        var result = action(transaction.objectStore('access'));
        transaction.oncomplete = function () { db.close(); resolve(result.result); };
        transaction.onabort = transaction.onerror = function () {
          db.close(); reject(transaction.error);
        };
      };
    });
  }

  window.PortfolioAccess = {
    read: async function () {
      try {
        var record = await withStore('readonly', function (store) { return store.get('shared'); });
        if (!record) return null;
        if (!record.key || !Number.isFinite(record.expiresAt) || Date.now() >= record.expiresAt) {
          await this.forget();
          return null;
        }
        return record.key;
      } catch (_) { return null; }
    },
    remember: async function (key) {
      try {
        await withStore('readwrite', function (store) {
          return store.put({ key: key, expiresAt: Date.now() + duration }, 'shared');
        });
      } catch (_) { /* Unlocking still works when persistent storage is unavailable. */ }
    },
    forget: async function () {
      try {
        await withStore('readwrite', function (store) { return store.delete('shared'); });
      } catch (_) {}
    }
  };
})();
