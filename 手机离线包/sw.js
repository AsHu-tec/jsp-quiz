// 离线缓存：安装时把页面和图标存进 Cache Storage，
// 之后断网、飞行模式下照样能打开。
// 下面这行缓存名里的哈希由 build.py 在构建时填入：内容一变缓存名就变，
// 旧缓存在 activate 时被清掉，用户刷新就能拿到新版本。
const CACHE = 'jsp-quiz-eef58128';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil((async function () {
    const c = await caches.open(CACHE);
    // 逐个 add 并各自吞掉失败：某个文件缺失不应让整个安装失败
    await Promise.all(ASSETS.map(function (u) {
      return c.add(u).catch(function () {});
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    const keys = await caches.keys();
    await Promise.all(keys.filter(function (k) { return k !== CACHE; })
                          .map(function (k) { return caches.delete(k); }));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  let same;
  try { same = new URL(req.url).origin === location.origin; } catch (err) { return; }
  if (!same) return;

  e.respondWith((async function () {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res && res.ok) {
        const c = await caches.open(CACHE);
        c.put(req, res.clone()).catch(function () {});
      }
      return res;
    } catch (err) {
      const fallback = await caches.match('./index.html');
      if (fallback) return fallback;
      throw err;
    }
  })());
});
