// オフラインでも開けるようにするための仕組み（PWA）。
// ファイルを直したら VERSION を1つ上げる（古いものが残らないように）。
const VERSION = "tutor-fee-note-v3"; // 名前は「アプリ名-v番号」。同じサイトに置いたほかのアプリの保存を消さないため
const FILES = ["./", "./index.html", "./logic.js", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/apple-touch-icon.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION && (k.startsWith("tutor-fee-note-") || ["v1", "v2"].includes(k))).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// まずネットから取り、つながらないときは保存しておいたものを使う
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request).then((res) => {
      // 正常な応答（200番台・同じサイト）だけ保存する。エラーのページで上書きしないため
      if (res.ok && res.type === "basic") {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(e.request, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(e.request).then((r) => r || (e.request.mode === "navigate" ? caches.match("./index.html") : Response.error())))
  );
});
