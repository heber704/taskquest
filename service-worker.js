// ============================================================
// SERVICE WORKER — O "Assistente Offline" do TaskQuest
// ============================================================
//
// ANALOGIA: Pensa no Service Worker como um bibliotecário.
// Na primeira vez que você abre o app, ele "fotocopia" todos
// os arquivos (HTML, CSS, JS) e guarda numa pasta especial
// chamada "cache". Na próxima vez, mesmo sem internet, ele
// entrega as cópias guardadas. Assim o app funciona offline!
//
// FLUXO:
// 1. install  → guarda os arquivos no cache (primeira vez)
// 2. activate → limpa caches antigos (quando app atualiza)
// 3. fetch    → intercepta toda requisição e serve do cache
// ============================================================

// Nome e versão do cache — mude o número quando atualizar o app
const CACHE_NAME = 'taskquest-v1';

// Lista de arquivos que serão guardados offline
const FILES_TO_CACHE = [
  '/',
  '/index.html',
  '/css/style.css',
  '/js/storage.js',
  '/js/tasks.js',
  '/js/gamification.js',
  '/js/app.js',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/manifest.json'
];

// ─── EVENTO: install ─────────────────────────────────────────
// Disparado UMA VEZ quando o Service Worker é instalado.
// É aqui que fazemos o "download" de todos os arquivos.
self.addEventListener('install', (event) => {
  console.log('[SW] Instalando e guardando arquivos no cache...');

  // waitUntil garante que o SW só termina de instalar
  // depois que TODOS os arquivos forem salvos no cache
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Cache aberto. Salvando arquivos...');
      return cache.addAll(FILES_TO_CACHE);
    })
  );

  // Força o novo SW a assumir o controle imediatamente
  self.skipWaiting();
});

// ─── EVENTO: activate ────────────────────────────────────────
// Disparado quando o SW assume o controle da página.
// Usamos para limpar caches antigos (de versões anteriores).
self.addEventListener('activate', (event) => {
  console.log('[SW] Ativado! Limpando caches antigos...');

  event.waitUntil(
    // caches.keys() retorna uma lista com TODOS os caches salvos
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          // Filtra apenas os caches que NÃO são o atual
          .filter((name) => name !== CACHE_NAME)
          // Deleta cada cache antigo encontrado
          .map((name) => {
            console.log('[SW] Deletando cache antigo:', name);
            return caches.delete(name);
          })
      );
    })
  );

  // Assume o controle de todas as abas abertas imediatamente
  self.clients.claim();
});

// ─── EVENTO: fetch ───────────────────────────────────────────
// Disparado TODA VEZ que o app faz uma requisição (pede um arquivo).
// Aqui decidimos: "Pego do cache ou da internet?"
//
// ESTRATÉGIA: Cache First (Cache Primeiro)
// → Tenta buscar no cache primeiro (mais rápido)
// → Se não tiver no cache, busca na internet
// → Ideal para apps que precisam funcionar offline
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      // ✅ Encontrou no cache → devolve a versão salva
      if (cachedResponse) {
        return cachedResponse;
      }

      // ❌ Não encontrou no cache → busca na internet
      return fetch(event.request).catch(() => {
        // Se a internet também falhar e for uma página HTML,
        // retorna o index.html (fallback)
        if (event.request.destination === 'document') {
          return caches.match('/index.html');
        }
      });
    })
  );
});
