# AustraliaCash Explorer

A static, read-only AUS mainnet explorer. The browser connects directly to AustraliaCash ElectrumX using JSON-RPC over secure WebSockets. GitHub Pages hosts the frontend; the VPS runs a small WSS-to-TCP transport bridge. ElectrumX remains the sole blockchain data source.

## Live endpoints

- Explorer WSS: `wss://207.148.87.64/electrum`
- WSS bridge: `127.0.0.1:8765` (loopback only)
- ElectrumX TCP: `127.0.0.1:50001` (loopback only)
- Native ElectrumX TLS: `207.148.87.64:50002` (used by native clients such as Nexus)
- ElectrumX version: `ElectrumX 2.0.1`
- Negotiated protocol: `1.4`; server maximum: `1.7.0`
- AUS genesis hash: `aa43989047f144331fc6400859c691b11c0e111ead1977511d340860c1c5ad1f`

The WSS handshake and `server.version` response have been verified against the live VPS.

## Frontend features

- Live mainnet height and recent block headers.
- Header hash calculation and block header details (previous hash, Merkle root, timestamp, version, bits and nonce).
- AUS Base58Check P2PKH (version 23) and P2SH (version 5) address validation.
- AUS Bech32 / Bech32m witness address checksum and witness-program validation.
- Address confirmed/unconfirmed balance, transaction history and unspent outputs.
- Transaction decoding for legacy and SegWit transactions, including inputs, outputs, output addresses/scripts, calculated txid and fee when previous outputs can be retrieved.
- Responsive, static frontend; no wallet keys, node RPC credentials, application framework or external font dependency.

## Deployment

The bridge runs under the existing unprivileged `oem:users` account and connects only to the local ElectrumX TCP listener. It is managed by `aus-electrum-ws-bridge.service`.

The bridge environment file is `/etc/aus-electrum-ws-bridge.env`. It binds to `127.0.0.1:8765`, forwards to `127.0.0.1:50001`, and allows the GitHub Pages origin `https://australiacash.github.io`. Keep both TCP ports private.

Nginx terminates TLS on port 443 using the production IP certificate at `/etc/electrumx/tls/fullchain.pem` and `privkey.pem`, and proxies only `/electrum` to the loopback bridge. The deployed endpoint is set in `config.js`.

### Certificate renewal

The IP certificate is also used by Nginx. The Certbot deploy hook must copy the renewed certificate into `/etc/electrumx/tls/`, restart ElectrumX, and reload Nginx. For the existing Certbot lineage, install this hook:

```sh
sudo tee /etc/letsencrypt/renewal-hooks/deploy/electrumx-tls.sh >/dev/null <<'HOOK'
#!/bin/bash
set -euo pipefail
EXPECTED_LINEAGE="/etc/letsencrypt/live/207.148.87.64-prod"
TLS_DIR="/etc/electrumx/tls"
if [[ "${RENEWED_LINEAGE:-}" != "$EXPECTED_LINEAGE" ]]; then exit 0; fi
install -d -o root -g users -m 0750 "$TLS_DIR"
install -o root -g users -m 0640 "$RENEWED_LINEAGE/fullchain.pem" "$TLS_DIR/fullchain.pem"
install -o root -g users -m 0640 "$RENEWED_LINEAGE/privkey.pem" "$TLS_DIR/privkey.pem"
systemctl restart electrumx
systemctl reload nginx
HOOK
sudo chmod 0750 /etc/letsencrypt/renewal-hooks/deploy/electrumx-tls.sh
```

Confirm the lineage path with `sudo /snap/bin/certbot certificates` before installing the hook. The hook should run only for the production IP certificate.

## Publish with GitHub Pages

In the repository settings, open **Pages** and set:

- Source: **Deploy from a branch**
- Branch: **electrum-explorer**
- Folder: **/(root)**

Save the setting. The expected project site is `https://australiacash.github.io/simple-explorer/`. The browser origin sent to the bridge is `https://australiacash.github.io`, which is already the configured allowlist entry. Do not point Pages at `main` until this branch has been accepted as the production explorer.

After Pages finishes deploying, open the site, confirm the status reads **Electrum connected**, and test one known AUS address and transaction. Browser developer tools should show a successful WebSocket connection to `wss://207.148.87.64/electrum`.

### Live transport smoke test

From the VPS, the bridge can be tested with:

```sh
wscat -c wss://207.148.87.64/electrum -o https://australiacash.github.io
```

Then send one JSON-RPC request per line:

```json
{"id":1,"method":"server.version","params":["AustraliaCash Explorer","1.4"]}
{"id":2,"method":"server.features","params":[]}
{"id":3,"method":"blockchain.headers.subscribe","params":[]}
{"id":4,"method":"server.ping","params":[]}
```

The version response and WebSocket handshake have been confirmed. Check the other responses before publishing.

## Electrum methods used

- `server.version`, `server.features`
- `blockchain.headers.subscribe`, `blockchain.block.headers`, `blockchain.block.header`
- `blockchain.scripthash.get_balance`, `blockchain.scripthash.get_history`, `blockchain.scripthash.listunspent`
- `blockchain.transaction.get`, `blockchain.transaction.get_height`

## Protocol limitations / future server work

Standard ElectrumX exposes headers and individual transactions, not complete raw blocks. Consequently, full block transaction lists, block-hash-to-height lookup and AustraliaCash AuxPoW payload display require a server-side ElectrumX extension or a separate read-only block-data service. The explorer deliberately does not fabricate these fields.

Before calling the explorer fully production-ready, complete browser end-to-end testing against the live WSS endpoint, confirm Pages publishing, and validate representative AUS legacy, P2SH and Bech32 addresses and transactions against Core.

## Security

The bridge is read-only and has an explicit method allowlist, an origin allowlist and a connection limit. It does not expose wallet signing, broadcast, node RPC credentials or private keys. Keep ports 50001 and 8765 bound to loopback. Expose only HTTPS/WSS port 443 and the separately required native Electrum TLS port 50002.