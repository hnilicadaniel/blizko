// Presná cesta /api/game-api pre Cloudflare Pages Functions
// (POST herných akcií aj media GET ?media=...).
// Podcesty /api/game-api/* (napr. .../sprava/...) obsluhuje
// catch-all [[path]].js vedľa — ten je generovaný pri builde
// (scripts/build-cloudflare-function.mjs) a [[path]] podľa
// dokumentácie Pages chytá segmenty až za základnou cestou,
// preto presnú cestu poisťuje tento index.js. Handler si cestu
// číta sám z request.url, takže stačí re-export.
export { onRequest } from './[[path]].js'
