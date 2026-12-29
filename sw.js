// Service worker DMP Spa. Halaman sentiasa diambil dari internet dahulu (supaya kemas kini cepat sampai);
// salinan simpanan hanya digunakan bila tiada talian. Permintaan ke Google (tempahan/staf) TIDAK disentuh.
var V = "dmp-v6";
var SHELL = ["./", "./index.html", "./staf.html", "./loyalty.html", "./manifest.webmanifest", "./staf.webmanifest", "./ahli.webmanifest",
             "./ikon/icon-192.png", "./ikon/staf-icon-192.png", "./ikon/ahli-icon-192.png", "./ikon/logo.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(V)
      .then(function (c) { return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () {}); })); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); })); })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;   // biarkan Google Script, WhatsApp dll.
  if (url.searchParams.has("cekversi")) return;                              // semakan versi: terus ke internet, tidak disimpan
  var isPage = req.mode === "navigate" || /\.(html)$/.test(url.pathname) || url.pathname.slice(-1) === "/";
  if (isPage) {
    e.respondWith(
      // no-cache: sentiasa semak dengan GitHub supaya versi baharu terus muncul (tidak guna salinan lama pelayar)
      fetch(url.href, { cache: "no-cache", credentials: "same-origin" }).then(function (res) {
        if (res && res.ok) { var cp = res.clone(); caches.open(V).then(function (c) { c.put(req, cp); }); }
        return res;
      }).catch(function () {
        return caches.match(req).then(function (m) { return m || caches.match("./index.html"); });
      })
    );
    return;
  }
  e.respondWith(
    caches.match(req).then(function (m) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) { var cp = res.clone(); caches.open(V).then(function (c) { c.put(req, cp); }); }
        return res;
      }).catch(function () { return m; });
      return m || net;
    })
  );
});
