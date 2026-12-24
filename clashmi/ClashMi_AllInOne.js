// Clash Mi All-in-One override (Grok + Antigravity + Twitter/DNS optimizations)
// Mirrors the OpenClash All-in-One policy model while preserving the
// subscription's proxies and original rules. No proxy credentials are stored here.
//
// Highlights:
// - All 8 regional url-test groups use dynamic regex matching (immune to future airport node renames) with preferred o3/0 nodes prioritized first.
// - 🇭🇰 香港节点 and 🇺🇸 美国节点 strictly exclude 🏠 [家宽] (kept separate in 🇭🇰 香港家宽 / 🇺🇸 美国家宽) so datacenter and residential IPs never mix.
// - HK banks & brokers (🏦 汇丰香港 / 🏦 香港银行 / 📈 香港券商) default to 🇭🇰 香港家宽 (single fixed native HK residential IP) to avoid multi-IP datacenter risk controls.
// - Dedicated 🚀 Antigravity group defaults to 🎞️ 1.0x 🇯🇵 日本 JP - o3 (single fixed exit IP, 1.0x rate, ~3 MB/s DL & ~2 MB/s UL, JP natively supported by Google).
//   Reason: Xeno's 🎞️ HK/TW nodes use rotating multi-IP SNAT pools (different public IP per TCP/UDP flow), which breaks Antigravity mobile remote WebRTC STUN/TURN (rt.turns.goog).
// - ✨ Gemini and 🔍 Google both default to 🇺🇸 美国节点 (all 5 🎞️ 1.0x US nodes verified as clean "United States" by Google; Xeno's 🇺🇸 美国家宽 IPs are currently geolocated to China/"送中" by Google). 📺 YouTube stays on fast local nodes and Google ad-blocking stays intact.
// - Regional url-test groups use 30-minute intervals (1800s), tolerance 150, lazy: true, and exclude dead/Starlink/direct-relay nodes.
// - Strips 168.95.x.x from subscription DNS to prevent respect-rules cancellation storms; enables unified-delay & tcp-concurrent.
// - Scoped UDP 443 (QUIC) REJECT for X/Twitter media domains so iOS cellular falls back cleanly to HTTP/2 without breaking domestic QUIC.

const REGION_GROUP_NAMES = [
  "🇭🇰 香港节点",
  "🇹🇼 台湾家宽",
  "🇯🇵 日本家宽",
  "🇺🇸 美国家宽",
  "🇭🇰 香港家宽",
  "🇯🇵 日本节点",
  "🇺🇸 美国节点",
  "🇹🇼 台湾节点",
];

const REGION_GROUP_NAMES_NO_HK_HOME = [
  "🇹🇼 台湾家宽",
  "🇹🇼 台湾节点",
  "🇯🇵 日本家宽",
  "🇺🇸 美国家宽",
  "🇯🇵 日本节点",
  "🇺🇸 美国节点",
  "🇭🇰 香港节点",
];

const DIRECT_FIRST_ORIGINAL_GROUPS = new Set([
  "🇨🇳 国内媒体",
  "🎮 Steam",
  "🎮📥 Steam下载",
  "📺 BiliBili",
  "Ⓜ️ 微软服务",
  "🍎 苹果服务",
]);

const AI_ORIGINAL_GROUPS = new Set([
  "🤖 ChatGPT",
  "🤖 Claude.Ai",
]);

const EXCLUDE_RE = /(剩余流量|距离下次|套餐到期|Telegram|公告|官网|更新订阅|无法更新|重新前往|其他不能用|星链|直连)/;
const HOME_RE = /(家宽|🏠)/;

const REGION_FILTERS = {
  "🇭🇰 香港节点": { include: /(🇭🇰|香港|\bHK\b)/, exclude: new RegExp(`${EXCLUDE_RE.source}|${HOME_RE.source}`) },
  "🇹🇼 台湾节点": { include: /(🇹🇼|台湾|\bTW\b)/, exclude: EXCLUDE_RE },
  "🇯🇵 日本节点": { include: /(🇯🇵|日本|\bJP\b)/, exclude: EXCLUDE_RE },
  "🇺🇸 美国节点": { include: /(🇺🇸|美国|\bUS\b)/, exclude: new RegExp(`${EXCLUDE_RE.source}|${HOME_RE.source}`) },
  "🇭🇰 香港家宽": { include: /(家宽|🏠).*(🇭🇰|香港|\bHK\b)|(🇭🇰|香港|\bHK\b).*(家宽|🏠)/, exclude: EXCLUDE_RE },
  "🇹🇼 台湾家宽": { include: /(家宽|🏠).*(🇹🇼|台湾|\bTW\b)|(🇹🇼|台湾|\bTW\b).*(家宽|🏠)/, exclude: EXCLUDE_RE },
  "🇯🇵 日本家宽": { include: /(家宽|🏠).*(🇯🇵|日本|\bJP\b)|(🇯🇵|日本|\bJP\b).*(家宽|🏠)/, exclude: EXCLUDE_RE },
  "🇺🇸 美国家宽": { include: /(家宽|🏠).*(🇺🇸|美国|\bUS\b)|(🇺🇸|美国|\bUS\b).*(家宽|🏠)/, exclude: EXCLUDE_RE },
};

const CUSTOM_POLICY_NAMES = new Set([
  "🔗 Tailscale",
  "🚀 Antigravity",
  "✨ Gemini",
  "🔍 Google",
  "📺 YouTube",
  "🪙 OKX",
  "🎯 Polymarket US",
  "📈 香港券商",
  "🏦 汇丰香港",
  "🏦 香港银行",
  "🤖 Grok",
]);

const SPECIAL_REBUILT_NAMES = new Set([
  ...Object.keys(REGION_FILTERS),
  ...CUSTOM_POLICY_NAMES,
  "♻️ 自动选择",
  "🎯 直接连接",
  "🛑 阻挡连接",
]);

const PREPEND_RULES = [
  // Tailscale virtual CGNAT subnet & MagicDNS must always stay local/DIRECT.
  "IP-CIDR,100.64.0.0/10,DIRECT,no-resolve",
  "DOMAIN-SUFFIX,ts.net,DIRECT",

  // Scoped QUIC (UDP 443) reject for X/Twitter media so iOS cellular falls back cleanly to HTTP/2 without breaking domestic QUIC.
  "AND,((NETWORK,udp),(DST-PORT,443),(DOMAIN-SUFFIX,twimg.com)),REJECT",
  "AND,((NETWORK,udp),(DST-PORT,443),(DOMAIN-SUFFIX,x.com)),REJECT",
  "AND,((NETWORK,udp),(DST-PORT,443),(DOMAIN-SUFFIX,twitter.com)),REJECT",

  // Antigravity (defaults to non-residential 🇭🇰 香港节点).
  "DOMAIN-SUFFIX,antigravity.google,🚀 Antigravity",
  "DOMAIN-SUFFIX,antigravity.google.com,🚀 Antigravity",
  "DOMAIN-SUFFIX,antigravity.static.usercontent.goog,🚀 Antigravity",
  "DOMAIN,antigravity-unleash.goog,🚀 Antigravity",
  "DOMAIN-SUFFIX,antigravity-pa.googleapis.com,🚀 Antigravity",
  "DOMAIN-SUFFIX,cloudcode-pa.googleapis.com,🚀 Antigravity",
  "DOMAIN-SUFFIX,daily-cloudcode-pa.googleapis.com,🚀 Antigravity",
  "DOMAIN-SUFFIX,daily-cloudcode-pa.sandbox.googleapis.com,🚀 Antigravity",
  "DOMAIN-SUFFIX,autopush-cloudcode-pa.sandbox.googleapis.com,🚀 Antigravity",
  "DOMAIN-SUFFIX,jetski-webchannel.googleapis.com,🚀 Antigravity",
  "DOMAIN-SUFFIX,cloudaicompanion.googleapis.com,🚀 Antigravity",
  "DOMAIN,aicode.googleapis.com,🚀 Antigravity",
  "DOMAIN,aicode.clients6.google.com,🚀 Antigravity",
  "DOMAIN,aiplatform.googleapis.com,🚀 Antigravity",
  "DOMAIN,flexagon-pa.googleapis.com,🚀 Antigravity",
  "DOMAIN-SUFFIX,turns.goog,🚀 Antigravity",
  "DOMAIN-SUFFIX,stun.l.google.com,🚀 Antigravity",
  "IP-CIDR,74.125.247.0/24,🚀 Antigravity,no-resolve",

  // Tailscale control/DERP/STUN/WireGuard (defaults to 🎞️ 1.0x 🇯🇵 日本 JP - o3 to meet office Mac A in Tokyo;
  // placed after 🚀 Antigravity so Antigravity's turns.goog/74.125.247.0/24 match first).
  "DOMAIN-SUFFIX,tailscale.com,🔗 Tailscale",
  "DOMAIN-SUFFIX,tailscale.io,🔗 Tailscale",
  "AND,((NETWORK,udp),(DST-PORT,3478)),🔗 Tailscale",
  "AND,((NETWORK,udp),(DST-PORT,41641)),🔗 Tailscale",

  // Grok & Cursor.
  "DOMAIN-SUFFIX,x.ai,🤖 Grok",
  "DOMAIN-SUFFIX,grok.com,🤖 Grok",
  "DOMAIN-SUFFIX,cursor.sh,🤖 Grok",
  "DOMAIN-SUFFIX,cursor.com,🤖 Grok",
  "DOMAIN-SUFFIX,cursor.so,🤖 Grok",
  "DOMAIN-SUFFIX,cursorapi.com,🤖 Grok",
  "DOMAIN-SUFFIX,cursorvm.com,🤖 Grok",
  "DOMAIN-SUFFIX,braze.com,🤖 Grok",
  "DOMAIN-SUFFIX,braze.eu,🤖 Grok",
  "DOMAIN-KEYWORD,grok,🤖 Grok",

  // ChatGPT.
  "DOMAIN-SUFFIX,chatgpt.com,🤖 ChatGPT",
  "DOMAIN-SUFFIX,openai.com,🤖 ChatGPT",
  "DOMAIN-SUFFIX,oaistatic.com,🤖 ChatGPT",
  "DOMAIN-SUFFIX,oaiusercontent.com,🤖 ChatGPT",
  "DOMAIN-SUFFIX,chat.sentry.io,🤖 ChatGPT",

  // Claude.
  "DOMAIN-SUFFIX,claude.ai,🤖 Claude.Ai",
  "DOMAIN-SUFFIX,anthropic.com,🤖 Claude.Ai",
  "DOMAIN,servd-anthropic-website.b-cdn.net,🤖 Claude.Ai",

  // Gemini & AI Studio (defaults to 🇺🇸 美国节点 — verified clean US geolocation by Google).
  "DOMAIN-SUFFIX,gemini.google,✨ Gemini",
  "DOMAIN-SUFFIX,gemini.google.com,✨ Gemini",
  "DOMAIN-SUFFIX,bard.google.com,✨ Gemini",
  "DOMAIN,optimizationguide-pa.googleapis.com,✨ Gemini",
  "DOMAIN,robinfrontend-pa.googleapis.com,✨ Gemini",
  "DOMAIN,webchannel-robinfrontend-pa.googleapis.com,✨ Gemini",
  "DOMAIN,generativelanguage.googleapis.com,✨ Gemini",
  "DOMAIN-SUFFIX,ai.google.dev,✨ Gemini",
  "DOMAIN-SUFFIX,aistudio.google.com,✨ Gemini",
  "DOMAIN-SUFFIX,makersuite.google.com,✨ Gemini",
  "DOMAIN,alkalimakersuite-pa.clients6.google.com,✨ Gemini",
  "DOMAIN,proactivebackend-pa.googleapis.com,✨ Gemini",
  "DOMAIN,geller-pa.googleapis.com,✨ Gemini",
  "DOMAIN,aisandbox-pa.googleapis.com,✨ Gemini",
  "DOMAIN,waa-pa.clients6.google.com,✨ Gemini",
  "DOMAIN,signaler-pa.googleapis.com,✨ Gemini",
  "DOMAIN-SUFFIX,labs.google,✨ Gemini",
  "DOMAIN-SUFFIX,notebooklm.google,✨ Gemini",
  "DOMAIN-SUFFIX,notebooklm.google.com,✨ Gemini",
  "DOMAIN-SUFFIX,deepmind.google,✨ Gemini",
  "DOMAIN-SUFFIX,jules.google.com,✨ Gemini",
  "DOMAIN-SUFFIX,opal.withgoogle.com,✨ Gemini",

  // YouTube (must precede 🔍 Google so video traffic stays on fast local nodes).
  "DOMAIN-SUFFIX,youtube.com,📺 YouTube",
  "DOMAIN-SUFFIX,youtu.be,📺 YouTube",
  "DOMAIN-SUFFIX,ytimg.com,📺 YouTube",
  "DOMAIN-SUFFIX,googlevideo.com,📺 YouTube",
  "DOMAIN-SUFFIX,youtube-nocookie.com,📺 YouTube",
  "DOMAIN,youtubei.googleapis.com,📺 YouTube",
  "DOMAIN,translate.googleapis.com,📺 YouTube",
  "DOMAIN,translate-pa.googleapis.com,📺 YouTube",

  // Preserve Google direct fast-path & ad-blocking before catch-all 🔍 Google rules.
  "DOMAIN,dl.google.com,🎯 直接连接",
  "DOMAIN-SUFFIX,googletraveladservices.com,🎯 直接连接",
  "DOMAIN-SUFFIX,googleadservices.com,💬 广告",
  "DOMAIN-SUFFIX,googleadsserving.cn,💬 广告",
  "DOMAIN-SUFFIX,googlesyndication.com,💬 广告",
  "DOMAIN-SUFFIX,googletagmanager.com,💬 广告",
  "DOMAIN-SUFFIX,googletagservices.com,💬 广告",
  "DOMAIN-SUFFIX,google-analytics.com,💬 广告",
  "DOMAIN-SUFFIX,pagead.google.com,💬 广告",
  "DOMAIN-SUFFIX,pagead.l.google.com,💬 广告",
  "DOMAIN-SUFFIX,pagead-tpc.l.google.com,💬 广告",
  "DOMAIN-SUFFIX,mobileads.google.com,💬 广告",
  "DOMAIN-SUFFIX,afd.l.google.com,💬 广告",
  "DOMAIN-SUFFIX,googlecommerce.com,💬 广告",
  "DOMAIN-SUFFIX,csi.gstatic.com,💬 广告",
  "DOMAIN-SUFFIX,badad.googleplex.com,💬 广告",

  // Google services (defaults to 🇺🇸 美国节点 for consistent clean US region with ✨ Gemini).
  "DOMAIN-SUFFIX,google.com,🔍 Google",
  "DOMAIN-SUFFIX,google.cn,🔍 Google",
  "DOMAIN-SUFFIX,google.co.jp,🔍 Google",
  "DOMAIN-SUFFIX,google.co.uk,🔍 Google",
  "DOMAIN-SUFFIX,google.com.hk,🔍 Google",
  "DOMAIN-SUFFIX,google.com.tw,🔍 Google",
  "DOMAIN-SUFFIX,google.com.sg,🔍 Google",
  "DOMAIN-SUFFIX,googleapis.com,🔍 Google",
  "DOMAIN-SUFFIX,googleusercontent.com,🔍 Google",
  "DOMAIN-SUFFIX,gstatic.com,🔍 Google",
  "DOMAIN-SUFFIX,ggpht.com,🔍 Google",
  "DOMAIN-SUFFIX,gmail.com,🔍 Google",
  "DOMAIN-SUFFIX,googlemail.com,🔍 Google",
  "DOMAIN-SUFFIX,withgoogle.com,🔍 Google",
  "DOMAIN-SUFFIX,goog,🔍 Google",
  "DOMAIN-SUFFIX,google,🔍 Google",
  "DOMAIN-SUFFIX,recaptcha.net,🔍 Google",
  "DOMAIN-SUFFIX,chrome.com,🔍 Google",
  "DOMAIN-SUFFIX,chromium.org,🔍 Google",
  "DOMAIN-SUFFIX,android.com,🔍 Google",
  "DOMAIN-SUFFIX,firebaseio.com,🔍 Google",
  "DOMAIN-SUFFIX,firebaseapp.com,🔍 Google",
  "DOMAIN-SUFFIX,web.app,🔍 Google",
  "DOMAIN-SUFFIX,app-analytics-services.com,🔍 Google",
  "DOMAIN-SUFFIX,app-measurement.com,🔍 Google",
  "DOMAIN-SUFFIX,gvt0.com,🔍 Google",
  "DOMAIN-SUFFIX,gvt1.com,🔍 Google",
  "DOMAIN-SUFFIX,gvt2.com,🔍 Google",
  "DOMAIN-SUFFIX,gvt3.com,🔍 Google",
  "DOMAIN-SUFFIX,1e100.net,🔍 Google",
  "DOMAIN-SUFFIX,g.co,🔍 Google",
  "DOMAIN-SUFFIX,goo.gl,🔍 Google",
  "DOMAIN-KEYWORD,google,🔍 Google",

  // Crypto / Prediction.
  "DOMAIN-SUFFIX,okx.com,🪙 OKX",
  "DOMAIN-SUFFIX,okex.com,🪙 OKX",
  "DOMAIN-SUFFIX,oklink.com,🪙 OKX",
  "DOMAIN-SUFFIX,polymarket.us,🎯 Polymarket US",

  // X / Twitter.
  "DOMAIN-SUFFIX,x.com,🐦 推特",
  "DOMAIN-SUFFIX,periscope.tv,🐦 推特",
  "DOMAIN-SUFFIX,pscp.tv,🐦 推特",
  "DOMAIN-SUFFIX,t.co,🐦 推特",
  "DOMAIN-SUFFIX,tellapart.com,🐦 推特",
  "DOMAIN-SUFFIX,tweetdeck.com,🐦 推特",
  "DOMAIN-SUFFIX,twimg.com,🐦 推特",
  "DOMAIN-SUFFIX,twimg.co,🐦 推特",
  "DOMAIN-SUFFIX,twitpic.com,🐦 推特",
  "DOMAIN-SUFFIX,twitter.com,🐦 推特",
  "DOMAIN-SUFFIX,twitter.jp,🐦 推特",
  "DOMAIN-SUFFIX,twitterinc.com,🐦 推特",
  "DOMAIN-SUFFIX,twitteroauth.com,🐦 推特",
  "DOMAIN-SUFFIX,twitterstat.us,🐦 推特",
  "DOMAIN-SUFFIX,twtrdns.net,🐦 推特",
  "DOMAIN-SUFFIX,twttr.com,🐦 推特",
  "DOMAIN-SUFFIX,vine.co,🐦 推特",

  // HK Banks & Brokers.
  "DOMAIN-SUFFIX,hsbc.com.hk,🏦 汇丰香港",
  "DOMAIN,mobile.eum-appdynamics.com,🏦 汇丰香港",

  "DOMAIN,api.sc.com,🏦 香港银行",
  "DOMAIN-SUFFIX,standardchartered.com.hk,🏦 香港银行",
  "DOMAIN-KEYWORD,standardchartered-hk,🏦 香港银行",
  "DOMAIN-SUFFIX,ccb.com.hk,🏦 香港银行",
  "DOMAIN,asia.ccb.com,🏦 香港银行",
  "DOMAIN-SUFFIX,bochk.com,🏦 香港银行",
  "DOMAIN-SUFFIX,bankofchina.com.hk,🏦 香港银行",
  "DOMAIN-SUFFIX,bocpay.com.hk,🏦 香港银行",
  "DOMAIN-SUFFIX,hkbea.com,🏦 香港银行",
  "DOMAIN-SUFFIX,dbs.com.hk,🏦 香港银行",
  "DOMAIN-SUFFIX,cncbinternational.com,🏦 香港银行",
  "DOMAIN-SUFFIX,cmbwinglungbank.com,🏦 香港银行",
  "DOMAIN-SUFFIX,winglungbank.com,🏦 香港银行",
  "DOMAIN-SUFFIX,hangseng.com,🏦 香港银行",
  "DOMAIN-SUFFIX,shacombank.com.hk,🏦 香港银行",
  "DOMAIN-SUFFIX,publicbank.com.hk,🏦 香港银行",
  "DOMAIN-SUFFIX,ocbc.com.hk,🏦 香港银行",
  "DOMAIN-SUFFIX,ocbcwhhk.com,🏦 香港银行",
  "DOMAIN-SUFFIX,tybhk.com.hk,🏦 香港银行",
  "DOMAIN-SUFFIX,chiyubank.com,🏦 香港银行",
  "DOMAIN-SUFFIX,dahsing.com,🏦 香港银行",
  "DOMAIN-SUFFIX,dahsing.com.hk,🏦 香港银行",
  "DOMAIN-SUFFIX,chbank.com,🏦 香港银行",
  "DOMAIN-SUFFIX,ncb.com.hk,🏦 香港银行",
  "DOMAIN-SUFFIX,icbcasia.com,🏦 香港银行",
  "DOMAIN-SUFFIX,fubonbank.com.hk,🏦 香港银行",
  "DOMAIN-SUFFIX,fubon.com,🏦 香港银行",
  "DOMAIN-SUFFIX,citi.com.hk,🏦 香港银行",
  "DOMAIN-SUFFIX,bankcomm.com.hk,🏦 香港银行",
  "DOMAIN-SUFFIX,bodintl.com,🏦 香港银行",
  "DOMAIN-SUFFIX,za.group,🏦 香港银行",
  "DOMAIN-SUFFIX,livibank.com,🏦 香港银行",
  "DOMAIN-SUFFIX,mox.com,🏦 香港银行",
  "DOMAIN-SUFFIX,welab.bank,🏦 香港银行",
  "DOMAIN-SUFFIX,fusionbank.com,🏦 香港银行",
  "DOMAIN-SUFFIX,paob.com.hk,🏦 香港银行",
  "DOMAIN-SUFFIX,antbank.hk,🏦 香港银行",
  "DOMAIN-SUFFIX,airstarbank.com,🏦 香港银行",

  "DOMAIN-SUFFIX,itiger.com,📈 香港券商",
  "DOMAIN-SUFFIX,tigerbrokers.com.hk,📈 香港券商",
  "DOMAIN-SUFFIX,longbridge.com,📈 香港券商",
  "DOMAIN-SUFFIX,longbridge.hk,📈 香港券商",
  "DOMAIN-SUFFIX,longbridge.global,📈 香港券商",
  "DOMAIN-SUFFIX,futuhk.com,📈 香港券商",
  "DOMAIN-SUFFIX,futu5.com,📈 香港券商",
  "DOMAIN-SUFFIX,futunn.com,📈 香港券商",
  "DOMAIN-SUFFIX,usmart.hk,📈 香港券商",
  "DOMAIN-SUFFIX,usmartsecurities.com,📈 香港券商",
  "DOMAIN-SUFFIX,fosunwealth.com,📈 香港券商",
  "DOMAIN-SUFFIX,chiefgroup.com.hk,📈 香港券商",

  // Domestic CDN / common China direct fast-path.
  "DOMAIN-SUFFIX,jd.com,DIRECT",
  "DOMAIN-SUFFIX,jdimg.com,DIRECT",
  "DOMAIN-SUFFIX,360buyimg.com,DIRECT",
  "DOMAIN-SUFFIX,jdcdn.com,DIRECT",
  "DOMAIN-SUFFIX,taobao.com,DIRECT",
  "DOMAIN-SUFFIX,alicdn.com,DIRECT",
  "DOMAIN-SUFFIX,alipay.com,DIRECT",
  "DOMAIN-SUFFIX,tmall.com,DIRECT",
  "DOMAIN-SUFFIX,qq.com,DIRECT",
  "DOMAIN-SUFFIX,qpic.cn,DIRECT",
  "DOMAIN-SUFFIX,weixin.qq.com,DIRECT",
  "DOMAIN-SUFFIX,gtimg.com,DIRECT",
  "DOMAIN-SUFFIX,bdstatic.com,DIRECT",
  "DOMAIN-SUFFIX,baidu.com,DIRECT",
];

function uniq(items) {
  const out = [];
  const seen = new Set();
  for (const item of items || []) {
    if (item == null || seen.has(item)) continue;
    seen.add(item);
    out.push(item);
  }
  return out;
}

function nodePriority(name) {
  if (/-\s*o3\b/i.test(name)) return 0;
  if (/-\s*0\b/i.test(name)) return 1;
  if (/-\s*o2\b/i.test(name)) return 2;
  if (/-\s*S1\b/i.test(name)) return 3;
  return 4;
}

function matchRegionNodes(allNames, rule) {
  return allNames
    .filter((n) => rule.include.test(n) && !rule.exclude.test(n))
    .sort((a, b) => {
      const aHome = HOME_RE.test(a) ? 1 : 0;
      const bHome = HOME_RE.test(b) ? 1 : 0;
      if (aHome !== bHome) return aHome - bHome;
      return nodePriority(a) - nodePriority(b);
    });
}

function makeRegionGroup(name, allNames) {
  const matched = matchRegionNodes(allNames, REGION_FILTERS[name]);
  return {
    name,
    type: "url-test",
    proxies: matched.length > 0 ? matched : ["REJECT"],
    url: "https://www.gstatic.com/generate_204",
    interval: 1800,
    tolerance: 150,
    lazy: true,
  };
}

function patchOriginalSelectGroup(group) {
  if (!group || group.type !== "select") return group;
  if (group.name === "🎯 直接连接" || group.name === "🛑 阻挡连接") return group;

  const existing = Array.isArray(group.proxies) ? group.proxies : [];

  if (group.name === "💬 广告") {
    group.proxies = uniq(["🛑 阻挡连接", "🎯 直接连接", "🔰 节点选择", ...REGION_GROUP_NAMES, ...existing]);
  } else if (group.name === "📺 巴哈姆特") {
    group.proxies = uniq(["🇹🇼 台湾家宽", "🇹🇼 台湾节点", ...REGION_GROUP_NAMES, ...existing]);
  } else if (DIRECT_FIRST_ORIGINAL_GROUPS.has(group.name)) {
    group.proxies = uniq(["🎯 直接连接", ...REGION_GROUP_NAMES, ...existing]);
  } else if (AI_ORIGINAL_GROUPS.has(group.name)) {
    group.proxies = uniq([
      ...REGION_GROUP_NAMES_NO_HK_HOME,
      ...existing.filter((p) => p !== "🇭🇰 香港家宽"),
    ]);
  } else if (group.name === "🐟 漏网之鱼") {
    group.proxies = uniq(["🔰 节点选择", ...REGION_GROUP_NAMES, ...existing]);
  } else {
    group.proxies = uniq([...REGION_GROUP_NAMES, ...existing]);
  }

  if (group.name === "🔰 节点选择") {
    group["include-all"] = true;
  }

  return group;
}

function patchDnsAndPerformance(config, isVerge) {
  if (!isVerge) {
    config.ipv6 = false;
  }
  config["unified-delay"] = true;
  config["tcp-concurrent"] = true;

  if (config.dns && typeof config.dns === "object") {
    config.dns.ipv6 = false;
    config.dns.nameserver = [
      "223.5.5.5",
      "119.29.29.29",
      "https://dns.alidns.com/dns-query",
      "https://doh.pub/dns-query",
    ];
    config.dns["proxy-server-nameserver"] = [
      "223.5.5.5",
      "119.29.29.29",
      "114.114.114.114",
    ];
    if (Array.isArray(config.dns["fake-ip-filter"])) {
      config.dns["fake-ip-filter"] = uniq([
        ...config.dns["fake-ip-filter"],
        "+.ts.net",
      ]);
    }
  }
}

function main(config, profileName) {
  config = config || {};

  patchDnsAndPerformance(config, typeof profileName === "string");

  const proxies = Array.isArray(config.proxies) ? config.proxies : [];
  const allProxyNames = uniq(proxies.map((proxy) => proxy && proxy.name).filter(Boolean));
  const availableProxyNames = new Set(allProxyNames);

  const regionGroups = Object.keys(REGION_FILTERS).map((name) =>
    makeRegionGroup(name, allProxyNames)
  );
  const hkDirectNodes = matchRegionNodes(allProxyNames, REGION_FILTERS["🇭🇰 香港节点"]);
  const jpDirectNodes = matchRegionNodes(allProxyNames, {
    include: /(🇯🇵|日本|\bJP\b)/,
    exclude: new RegExp(`${EXCLUDE_RE.source}|${HOME_RE.source}`),
  });

  const customPolicies = [
    // Tailscale defaults to 🎞️ 1.0x 🇯🇵 日本 JP - o3 (single fixed Tokyo IP) so home clients meet office Mac A in Tokyo.
    // Switch to DIRECT in dashboard if a domestic custom DERP/STUN is added later.
    {
      name: "🔗 Tailscale",
      type: "select",
      proxies: uniq([
        ...(availableProxyNames.has("🎞️ 1.0x 🇯🇵 日本 JP - o3") ? ["🎞️ 1.0x 🇯🇵 日本 JP - o3"] : []),
        "🇯🇵 日本节点",
        "🇭🇰 香港节点",
        "DIRECT",
        "🔰 节点选择",
        ...jpDirectNodes,
        ...hkDirectNodes,
      ]),
    },
    // Antigravity defaults to 🎞️ 1.0x 🇯🇵 日本 JP - o3 (single fixed exit IP, 1.0x, fast DL/UL, JP natively supported):
    // Xeno's 🎞️ HK/TW nodes rotate exit IPs per socket (multi-IP SNAT), breaking WebRTC STUN/TURN (rt.turns.goog) on mobile remote history sync.
    {
      name: "🚀 Antigravity",
      type: "select",
      proxies: uniq([
        ...jpDirectNodes,
        ...hkDirectNodes,
        "🇯🇵 日本节点",
        "🇭🇰 香港节点",
        "🇯🇵 日本家宽",
        "🇹🇼 台湾家宽",
        "🇹🇼 台湾节点",
        "🇺🇸 美国家宽",
        "🇺🇸 美国节点",
        "🔰 节点选择",
        "DIRECT",
        "REJECT",
      ]),
    },
    {
      name: "✨ Gemini",
      type: "select",
      proxies: [
        "🇺🇸 美国节点",
        "🇺🇸 美国家宽",
        "🇯🇵 日本家宽",
        "🇹🇼 台湾家宽",
        "🇯🇵 日本节点",
        "🇹🇼 台湾节点",
        "🇭🇰 香港节点",
        "🔰 节点选择",
        "DIRECT",
        "REJECT",
      ],
    },
    {
      name: "🔍 Google",
      type: "select",
      proxies: [
        "🇺🇸 美国节点",
        "🇺🇸 美国家宽",
        "🇯🇵 日本家宽",
        "🇹🇼 台湾家宽",
        "🇯🇵 日本节点",
        "🇹🇼 台湾节点",
        "🇭🇰 香港节点",
        "🇭🇰 香港家宽",
        "🔰 节点选择",
        "DIRECT",
        "REJECT",
      ],
    },
    {
      name: "📺 YouTube",
      type: "select",
      proxies: [...REGION_GROUP_NAMES, "🔰 节点选择", "DIRECT", "REJECT"],
    },
    {
      name: "🪙 OKX",
      type: "select",
      proxies: [
        "🇺🇸 美国节点",
        "🇺🇸 美国家宽",
        "🇹🇼 台湾家宽",
        "🇯🇵 日本家宽",
        "🇹🇼 台湾节点",
        "🇯🇵 日本节点",
        "🇭🇰 香港家宽",
        "🇭🇰 香港节点",
        "🔰 节点选择",
        "DIRECT",
        "REJECT",
      ],
    },
    {
      name: "🎯 Polymarket US",
      type: "select",
      proxies: ["🇺🇸 美国家宽", "🇺🇸 美国节点", "REJECT"],
    },
    {
      name: "📈 香港券商",
      type: "select",
      proxies: ["🇭🇰 香港家宽", "🇭🇰 香港节点", "🔰 节点选择", "DIRECT", "REJECT"],
    },
    {
      name: "🏦 汇丰香港",
      type: "select",
      proxies: ["🇭🇰 香港家宽", "🇭🇰 香港节点", "DIRECT", "🔰 节点选择", "REJECT"],
    },
    {
      name: "🏦 香港银行",
      type: "select",
      proxies: ["🇭🇰 香港家宽", "DIRECT", "🇭🇰 香港节点", "🔰 节点选择", "REJECT"],
    },
    {
      name: "🤖 Grok",
      type: "select",
      proxies: [...REGION_GROUP_NAMES_NO_HK_HOME, "🔰 节点选择", "DIRECT", "REJECT"],
    },
  ];

  const originalGroups = Array.isArray(config["proxy-groups"])
    ? config["proxy-groups"]
    : [];

  const patchedOriginalGroups = originalGroups
    .filter((group) => group && !SPECIAL_REBUILT_NAMES.has(group.name))
    .map((group) => patchOriginalSelectGroup({ ...group }));

  const autoGroup = {
    name: "♻️ 自动选择",
    type: "url-test",
    "include-all": true,
    "exclude-filter": "(剩余流量|距离下次|套餐到期|Telegram|公告|官网|更新订阅|无法更新|重新前往|其他不能用|星链|直连)",
    url: "https://www.gstatic.com/generate_204",
    interval: 1800,
    tolerance: 150,
    lazy: true,
  };

  const directGroup = {
    name: "🎯 直接连接",
    type: "select",
    proxies: ["DIRECT"],
  };

  const rejectGroup = {
    name: "🛑 阻挡连接",
    type: "select",
    proxies: ["REJECT"],
  };

  config["proxy-groups"] = [
    ...regionGroups,
    ...customPolicies,
    ...patchedOriginalGroups,
    autoGroup,
    directGroup,
    rejectGroup,
  ];

  const oldRules = Array.isArray(config.rules) ? config.rules : [];
  const prependSet = new Set(PREPEND_RULES);
  config.rules = PREPEND_RULES.concat(oldRules.filter((rule) => !prependSet.has(rule)));

  return config;
}
