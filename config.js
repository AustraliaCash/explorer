// Public settings only. Replace the endpoint after DNS and the WSS bridge are deployed.
window.AUS_EXPLORER_CONFIG = {
  network: "mainnet",
  symbol: "AUS",
  decimals: 8,
  websocket: "wss://YOUR-ELECTRUM-HOST/electrum",
  reconnectMs: 4000,
  refreshMs: 30000
};