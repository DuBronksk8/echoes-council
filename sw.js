const CACHE_NAME = "echoes-council-v1.4.2";

const FILES = [
  "/",
  "/index.html",
  "/manifest.json",
  "/icon.svg"
];

self.addEventListener("install", event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      // Arquivos são adicionados individualmente.
      // A falha de um arquivo opcional não impede a instalação.
      await Promise.all(
        FILES.map(async file => {
          try {
            await cache.add(file);
          } catch (error) {
            console.warn("Falha ao armazenar:", file, error);
          }
        })
      );

      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys
          .filter(key =>
            key.startsWith("echoes-council-") &&
            key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      );

      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // NAVEGAÇÃO: NETWORK FIRST
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);

          if (response.ok) {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(request, response.clone());

            if (url.pathname === "/") {
              await cache.put("/index.html", response.clone());
            }
          }

          return response;
        } catch (error) {
          return (
            await caches.match(request) ||
            await caches.match("/") ||
            await caches.match("/index.html") ||
            new Response(
              "Central indisponível offline.",
              {
                status: 503,
                headers: {
                  "Content-Type": "text/plain; charset=utf-8"
                }
              }
            )
          );
        }
      })()
    );

    return;
  }

  // OUTROS ARQUIVOS: STALE WHILE REVALIDATE
  event.respondWith(
    (async () => {
      const cached = await caches.match(request);

      const networkUpdate = fetch(request)
        .then(async response => {
          if (response.ok) {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(request, response.clone());
          }

          return response;
        });

      if (cached) {
        event.waitUntil(
          networkUpdate.catch(error => {
            console.warn("Atualização de cache falhou:", error);
          })
        );

        return cached;
      }

      return networkUpdate;
    })()
  );
});
