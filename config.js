// Public settings only. The explorer connects to the WSS reverse proxy on the VPS.
window.AUS_EXPLORER_CONFIG = {
  network: "mainnet",
  symbol: "AUS",
  decimals: 8,
  websocket: "wss://207.148.87.64/electrum",
  reconnectMs: 4000,
  refreshMs: 30000
};
