const CACHE = "kinetra-v2-9-photo-mapping-fix-20261230";
const ASSETS = ["./", "./index.html", "./app.js", "./firebase-sync.js", "./firebase-config.js", "./manifest.webmanifest", "./icon.svg", "./assets/back-squat.jpg", "./assets/bench-press.jpg", "./assets/cable-lateral-raise.jpg", "./assets/chest-supported-row.jpg", "./assets/curl.jpg", "./assets/dead-bug.jpg", "./assets/dumbbell-curl.jpg", "./assets/dumbbell-shoulder-press.jpg", "./assets/hinge.jpg", "./assets/lat-pulldown.jpg", "./assets/leg-curl.jpg", "./assets/leg-press.jpg", "./assets/legpress.jpg", "./assets/pallof-press.jpg", "./assets/press.jpg", "./assets/pull.jpg", "./assets/pulldown.jpg", "./assets/romanian-deadlift.jpg", "./assets/shoulder.jpg", "./assets/side-plank.jpg", "./assets/squat.jpg", "./assets/standing-calf-raise.jpg", "./assets/treadmill-walk.jpg", "./assets/triceps-pressdown.jpg", "./assets/steps/back-squat-step1.jpg", "./assets/steps/back-squat-step2.jpg", "./assets/steps/back-squat-step3.jpg", "./assets/steps/bench-press-step1.jpg", "./assets/steps/bench-press-step2.jpg", "./assets/steps/bench-press-step3.jpg", "./assets/steps/cable-lateral-raise-step1.jpg", "./assets/steps/cable-lateral-raise-step2.jpg", "./assets/steps/cable-lateral-raise-step3.jpg", "./assets/steps/chest-press-machine-step1.jpg", "./assets/steps/chest-press-machine-step2.jpg", "./assets/steps/chest-press-machine-step3.jpg", "./assets/steps/chest-supported-row-step1.jpg", "./assets/steps/chest-supported-row-step2.jpg", "./assets/steps/chest-supported-row-step3.jpg", "./assets/steps/dumbbell-curl-step1.jpg", "./assets/steps/dumbbell-curl-step2.jpg", "./assets/steps/dumbbell-curl-step3.jpg", "./assets/steps/dumbbell-shoulder-press-step1.jpg", "./assets/steps/dumbbell-shoulder-press-step2.jpg", "./assets/steps/dumbbell-shoulder-press-step3.jpg", "./assets/steps/lat-pulldown-step1.jpg", "./assets/steps/lat-pulldown-step2.jpg", "./assets/steps/lat-pulldown-step3.jpg", "./assets/steps/leg-curl-step1.jpg", "./assets/steps/leg-curl-step2.jpg", "./assets/steps/leg-curl-step3.jpg", "./assets/steps/leg-press-step1.jpg", "./assets/steps/leg-press-step2.jpg", "./assets/steps/leg-press-step3.jpg", "./assets/steps/romanian-deadlift-step1.jpg", "./assets/steps/romanian-deadlift-step2.jpg", "./assets/steps/romanian-deadlift-step3.jpg", "./assets/steps/standing-calf-raise-step1.jpg", "./assets/steps/standing-calf-raise-step2.jpg", "./assets/steps/standing-calf-raise-step3.jpg", "./assets/steps/triceps-pressdown-step1.jpg", "./assets/steps/triceps-pressdown-step2.jpg", "./assets/steps/triceps-pressdown-step3.jpg", "./assets/steps/dumbbell-step-up-step1.jpg", "./assets/steps/dumbbell-step-up-step2.jpg", "./assets/steps/dumbbell-step-up-step3.jpg", "./assets/steps/dumbbell-reverse-lunge-step1.jpg", "./assets/steps/dumbbell-reverse-lunge-step2.jpg", "./assets/steps/dumbbell-reverse-lunge-step3.jpg", "./assets/steps/barbell-hip-thrust-step1.jpg", "./assets/steps/barbell-hip-thrust-step2.jpg", "./assets/steps/barbell-hip-thrust-step3.jpg", "./assets/steps/dumbbell-walking-lunge-step1.jpg", "./assets/steps/dumbbell-walking-lunge-step2.jpg", "./assets/steps/dumbbell-walking-lunge-step3.jpg"];

self.addEventListener("install", event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("kinetra-") && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Always check the network first for the app shell and JS so deployments update.
  if (request.mode === "navigate" || /\/(index\.html|app\.js|firebase-sync\.js|firebase-config\.js|manifest\.webmanifest)$/.test(url.pathname)) {
    event.respondWith(fetch(request, { cache: "no-store" }).then(response => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(() => caches.match(request).then(cached => cached || caches.match("./index.html"))));
    return;
  }

  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response && response.ok) {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(request, copy));
    }
    return response;
  })));
});
