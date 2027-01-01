/* midnox Einkaufszettel Service Worker */
var CACHE = "einkauf-v1";
var SHELL = ["./", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL).catch(function(){}); }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.map(function (k) { if (k !== CACHE) return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  // never cache sync/login/user endpoints
  if (/\.(php)(\?|$)/.test(url.pathname) && !/index\.php$/.test(url.pathname)) return;
  // navigations: network first, fall back to cached shell (offline)
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(function () { return caches.match("./").then(function(r){return r||caches.match("index.php");}); }));
    return;
  }
  // static assets: cache first
  e.respondWith(caches.match(req).then(function (r) {
    return r || fetch(req).then(function (resp) {
      if (resp && resp.status === 200 && resp.type === "basic") { var cp = resp.clone(); caches.open(CACHE).then(function (c) { c.put(req, cp); }); }
      return resp;
    });
  }));
});
