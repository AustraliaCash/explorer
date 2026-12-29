# AustraliaCash Explorer

Static GitHub Pages explorer for AUS mainnet. Browser connects directly to AustraliaCash ElectrumX over secure WebSockets (WSS); no explorer backend, database, PHP or JSON-RPC proxy.

## Configure the server

Edit `config.js` and replace the provisional WSS URL with the actual public secure WebSocket listener:

```js
window.AUS_EXPLORER_CONFIG = {
  network: "mainnet",
  symbol: "AUS",
  decimals: 8,
  websocket: "wss://YOUR-ELECTRUM-HOST:WSS-PORT",
  reconnectMs: 4000,
  refreshMs: 30000
};
```

A browser cannot connect to a raw TCP/TLS Electrum socket. ElectrumX must expose a WSS service with a valid public TLS certificate. Allow the exact GitHub Pages origin in the WebSocket reverse proxy. Do not publish node RPC credentials.

## GitHub Pages

In repository Settings → Pages, choose **Deploy from a branch**, select `main` (or the release branch) and `/(root)`. No build step is required.

## Implemented Electrum methods

- `server.version`, `server.features`
- `blockchain.headers.subscribe`, `blockchain.block.headers`, `blockchain.block.header`
- `blockchain.scripthash.get_balance`, `blockchain.scripthash.get_history`, `blockchain.scripthash.listunspent`
- `blockchain.transaction.get`, `blockchain.transaction.get_height`

Address script conversion supports AustraliaCash Base58 P2PKH (version 23), P2SH (version 5) and Bech32 HRP `aus`.

## Known integration work

This is the first direct-Electrum frontend foundation, not yet a production-complete explorer. Full transaction decoding, transaction input/output detail, block transaction lists, AuxPoW display, and block-hash-to-height lookup need to be matched against the exact AustraliaCash ElectrumX extensions and verified against the live server before release. No JSON-RPC proxy fallback is included.

## Security

Use read-only Electrum access, WSS with a trusted certificate, origin restrictions and connection/rate limits. Never place wallet secrets or node RPC credentials in this public repository.