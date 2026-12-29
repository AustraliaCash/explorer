# AustraliaCash Explorer

Static GitHub Pages explorer for AUS mainnet. The browser talks Electrum JSON-RPC over WSS. ElectrumX remains the blockchain data source; a small read-only transport bridge forwards WebSocket frames to the existing Electrum TCP listener. The bridge does not provide a second API or index data.

## Current server facts

The tested ElectrumX 2.0.1 service is currently on `127.0.0.1:50001` (TCP), protocol 1.4, with genesis hash `aa43989047f144331fc6400859c691b11c0e111ead1977511d340860c1c5ad1f`. Address script-hash balance/history/listunspent, block headers and Core header-hash agreement were tested. WSS is **not yet deployed**. The public hostname is not assumed to exist.

## 1. Deploy the WebSocket bridge on the ElectrumX host

Install Node.js 18+ and run:

```sh
sudo mkdir -p /opt/aus-electrum-ws-bridge
sudo cp bridge/server.js bridge/package.json /opt/aus-electrum-ws-bridge/
cd /opt/aus-electrum-ws-bridge
sudo npm install --omit=dev
sudo install -m 600 bridge/aus-electrum-ws-bridge.env.example /etc/aus-electrum-ws-bridge.env
```

Edit `/etc/aus-electrum-ws-bridge.env`. Set `ALLOWED_ORIGINS` to the exact published Pages origin (for example `https://australiacash.github.io`, once the Pages URL is confirmed). Keep the bridge bound to loopback; do not expose port 8765 publicly.

Install `bridge/aus-electrum-ws-bridge.service` as `/etc/systemd/system/aus-electrum-ws-bridge.service`, then:

```sh
sudo systemctl daemon-reload
sudo systemctl enable --now aus-electrum-ws-bridge
sudo systemctl status aus-electrum-ws-bridge
```

The service account in the example is `electrumx`; change it to a dedicated unprivileged account if that is not appropriate on the host.

## 2. Expose WSS through the existing TLS reverse proxy

Add the contents of `bridge/nginx-electrum-location.conf` to the TLS virtual host for the Electrum hostname. The hostname must point to the Vultr host and have a valid certificate. The bridge itself remains on `127.0.0.1:8765`; only HTTPS/WSS port 443 is public.

The bridge allows only read-only Electrum methods and enforces an origin allowlist and connection limit. It forwards JSON-RPC lines to the existing TCP listener at `127.0.0.1:50001`.

## 3. Configure the frontend

Set `websocket` in `config.js` to the actual deployed endpoint, e.g. `wss://electrumx.example.org/electrum`. Do not leave the placeholder in production.

## 4. GitHub Pages

Repository Settings → Pages → Deploy from a branch → choose `main` (or the release branch) and `/(root)`. No build step is required.

## Implemented frontend methods

- `server.version`, `server.features`
- `blockchain.headers.subscribe`, `blockchain.block.headers`, `blockchain.block.header`
- `blockchain.scripthash.get_balance`, `blockchain.scripthash.get_history`, `blockchain.scripthash.listunspent`
- `blockchain.transaction.get`, `blockchain.transaction.get_height`

Address script conversion targets AUS Base58 P2PKH (23), P2SH (5), and Bech32 HRP `aus`.

## Known remaining work before production

The first frontend pass currently provides live height/recent headers and address balances/history/UTXOs. Full transaction decoding, full block transaction lists, AuxPoW display, block-hash-to-height search, Bech32 checksum verification and browser-side end-to-end tests remain to be completed. The Electrum transaction methods and WSS bridge must be tested against the running production service before enabling public Pages deployment.

## Security

No wallet secrets or node RPC credentials belong here. Keep Electrum TCP private, bridge loopback-only, use trusted TLS, exact origin allowlisting, and a firewall that exposes only the intended public TLS endpoint.