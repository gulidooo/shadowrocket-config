# shadowrocket-config

Personal proxy override configurations for **OpenClash (GL-MT6000 router)** and **Clash Mi / Clash Verge Rev (iPhone & macOS)** — no node credentials or subscription tokens are stored in this repository.

## Active Files

| File | Target Client | Purpose |
|---|---|---|
| `openclash/00_OpenClash_AllInOne.conf` | Router OpenClash (Meta / Mihomo) | Single-file self-contained YAML overwrite module |
| `clashmi/ClashMi_AllInOne.js` | iPhone Clash Mi / macOS Clash Verge Rev / Mihomo Party | Standard Mihomo `function main(config)` JS override script |
| `Shadowrocket.conf` | iOS Shadowrocket | Legacy Shadowrocket ruleset |
| `archive/` | — | Historical superseded OpenClash configs kept for reference |

## Key Design Highlights

- **Dynamic Regex Regional Pools**: All 8 regional `url-test` groups (`🇭🇰 香港节点`, `🇹🇼 台湾节点`, `🇯🇵 日本节点`, `🇺🇸 美国节点` + 4 `家宽` residential pools) use dynamic regex matching (`include-all` + `filter` + `exclude-filter`), automatically excluding info banners, dead fallback lines, Starlink, and direct-relay test nodes.
- **HK AI-Unlocked vs HK Residential Separation**: `🇭🇰 香港节点` strictly excludes `🏠 [家宽]` (kept separate in `🇭🇰 香港家宽`) so AI services never drift onto HK residential IPs.
- **HK Banks & Brokers on Fixed HK Residential**: `🏦 汇丰香港`, `🏦 香港银行`, and `📈 香港券商` default to `🇭🇰 香港家宽` (single fixed native HK residential IP) to avoid multi-IP datacenter risk controls.
- **Dedicated `🚀 Antigravity` Group**: Defaults to `🎞️ 1.0x 🇯🇵 日本 JP - o3` (single fixed exit IP, `1.0x`, fast DL/UL, JP natively supported by Google) to preserve WebRTC STUN/TURN consistency, with non-residential HK/JP fallbacks.
- **Crypto**: `🪙 OKX` defaults to `🇺🇸 美国节点`; `🎯 Polymarket US` defaults to `🇺🇸 美国家宽`.
- **Stability & Performance**:
  - `url-test` interval relaxed to `1800s` (30 min), `tolerance: 150`, `lazy: true`.
  - Pure CN DNS (`223.5.5.5`, `119.29.29.29`, AliDNS DoH, DNSPod DoH) to prevent `respect-rules` health-check cancellation storms.
  - `find-process-mode: off` on router OpenClash to avoid wasted per-connection `/proc` scans; `unified-delay` & `tcp-concurrent` enabled; IPv6 disabled.
  - Scoped UDP 443 (QUIC) `REJECT` for X/Twitter media domains in Clash Mi so cellular 5G falls back cleanly to HTTP/2 without impacting domestic QUIC.
