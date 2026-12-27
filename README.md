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
- **Datacenter vs Residential Separation & Clean Suffix Filtering**: All 4 datacenter regional groups (`🇭🇰 香港节点`, `🇹🇼 台湾节点`, `🇯🇵 日本节点`, `🇺🇸 美国节点`) strictly exclude `🏠 [家宽]` (kept separate in the 4 `家宽` groups), and all 8 regional groups plus `♻️ 自动选择` exclude non-digit-ending lines (e.g. `- OC`) via `[^0-9]$` AND exclude private cloud nodes (`GCP|☁️`) so bulk traffic never hits cloud egress billing.
- **Optional Private Cloud Node Auto-Fallback (Zero Secrets in Repo)**: If private cloud nodes matching `☁️ GCP 东京` or `☁️ GCP 美国` are injected locally (via OpenClash local overwrite, Clash Verge `proxies:` prepend, or local Clash Mi import), `🚀 Antigravity 自动` automatically prefers `☁️ GCP 东京` with seamless fallback to `🇹🇼 台湾家宽`, and `🇺🇸 美区精选` automatically prefers `☁️ GCP 美国` (for `✨ Gemini`, `🔍 Google`, `🪙 OKX`, `🎯 Polymarket US`) with seamless fallback to `🇺🇸 美国节点`. Users without private GCP nodes fall back automatically with zero config edits.
- **HK Banks & Brokers on Fixed HK Residential**: `🏦 汇丰香港`, `🏦 香港银行`, and `📈 香港券商` default to `🇭🇰 香港家宽` (single fixed native HK residential IP) to avoid multi-IP datacenter risk controls.
- **Google-Family 4-Tier Split**:
  1. `🚀 Antigravity` defaults to `🇹🇼 台湾家宽` (all 5 entries share one single fixed native TW residential IP, `1.0x`, ~155ms UDP STUN, TW natively supported by Google) to preserve WebRTC STUN/TURN consistency.
  2. `✨ Gemini` and `🔍 Google` both default to `🇺🇸 美国节点` (`1.0x` verified clean US IP; required for Gemini Agent, Search AI Mode, and US-only Google Labs — switching to `🇯🇵 日本节点` drops Gemini Agent in the iOS app; `🇯🇵 日本节点` kept at #2) so Gemini, Google account auth, and Workspace stay region-consistent.
  3. `📺 YouTube` sits above `🔍 Google` so 4K video stays on fast local nodes, and Google ad-blocking (`💬 广告`) plus `dl.google.com` / `mtalk.google.com` (`DIRECT`) are preserved right above `🔍 Google`.
- **Crypto**: `🪙 OKX` (OKX US) and `🎯 Polymarket US` both default to `🇺🇸 美国节点` (`1.0x`, verified clean US IP, avoiding slow/flaky `🇺🇸 美国家宽`).
- **Stability & Performance**:
  - `url-test` interval relaxed to `1800s` (30 min), `tolerance: 150`, `lazy: true`.
  - Pure CN DNS (`223.5.5.5`, `119.29.29.29`, AliDNS DoH, DNSPod DoH) to prevent `respect-rules` health-check cancellation storms.
  - `find-process-mode: off` on router OpenClash to avoid wasted per-connection `/proc` scans; `unified-delay` & `tcp-concurrent` enabled; IPv6 disabled.
  - `profile.store-selected: false` across OpenClash, Clash Mi, and Clash Verge so every reload/sync strictly follows each group's `#1` git default without stale `cache.db` overrides.
  - Scoped UDP 443 (QUIC) `REJECT` for X/Twitter media domains in Clash Mi so cellular 5G falls back cleanly to HTTP/2 without impacting domestic QUIC.

## Policy Group Selection Rationale & Field Notes

| Group | Default | Why |
|---|---|---|
| `🚀 Antigravity` | `🇹🇼 台湾家宽` (fallback `🎞️ 1.0x 🇯🇵 JP - o3`) | Mobile Remote Control relies on WebRTC (`rt.turns.goog`, `stun.l.google.com`, `74.125.247.0/24`), which breaks when UDP packets rotate across multi-IP SNAT pools. All 5 TW residential entries share a single fixed native residential IP (`1.0x`, ~155ms UDP STUN, Google-supported), so `url-test` can fail over relays without changing egress IP. Datacenter JP/HK/TW nodes rotate UDP exit IPs per flow, forcing slow TCP TURN fallback. |
| `✨ Gemini` & `🔍 Google` | `🇺🇸 美国节点` (fallback `🇯🇵 日本节点`) | Required for **Gemini Agent** (verified 2026-12-26 on iOS Gemini app: switching to `🇯🇵 日本节点` makes Agent disappear), Search AI Mode, and US-first Google Labs. Uses `1.0x` datacenter `🇺🇸 美国节点` (verified clean US) rather than `🇺🇸 美国家宽` (slow/8s timeout & previously mis-geolocated to CN). |
| `📺 YouTube` & `🌍 国外媒体` | `🇭🇰 香港节点` | Placed ahead of `🔍 Google` so 4K streaming uses fast `1.0x` nearby nodes (~35ms) instead of `2.0x` JP residential, while keeping Google ad-blocking and `dl.google.com`/`mtalk.google.com` `DIRECT`. |
| `🤖 Claude.Ai` & `🤖 ChatGPT` | `🇹🇼 台湾家宽` (fallback `🇯🇵 日本节点` / `🇺🇸 美国节点`) | Both services officially support Taiwan & Japan (and block HK). `🇹🇼 台湾家宽` is `1.0x` with a single fixed native residential IP (~318–1360ms vs `2.0x` `🇯🇵 日本家宽` at 5–8s), minimizing datacenter IP risk controls. |
| `🏦 汇丰香港` / `🏦 香港银行` / `📈 香港券商` | `🇭🇰 香港家宽` | Single fixed native HK residential IP to avoid datacenter multi-IP risk controls. |
| `🪙 OKX` / `🎯 Polymarket US` | `🇺🇸 美国节点` | OKX US (`okx.com/en-us`) and `polymarket.us` both require clean US IPs; `🇺🇸 美国节点` (`1.0x`) avoids the 8s timeout/packet-loss observed on `🇺🇸 美国家宽`. |

### Operational Notes
- **Switch-node clean flush**: After changing `🚀 Antigravity` live on a router, flush existing `jetski-webchannel.googleapis.com`, `aicode.googleapis.com`, `rt.turns.goog`, and `74.125.247.0/24` connections together to avoid signaling/TURN split-brain.
- **Keep Tailscale out of brittle proxy overrides**: Avoid forcing Tailscale STUN/DERP through airport proxy groups (multi-IP UDP relays flatten global DERP RTTs and break nearest-DERP selection).
