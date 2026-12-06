<p align="center">
  <img src="extension/assets/roxol-128.png" alt="Roxol icon" width="96" height="96">
</p>

<h1 align="center">Roxol</h1>

Roxol helps you research Roblox Limiteds, assess trades, and find new offers. The Chrome and Edge extension adds market data, trade alerts, and avatar tools to Roblox. The Roxol MCP connector brings market research into ChatGPT for the Trade Analysis and Outbound Trading skills. A separate Edge deal watcher tracks discounted listings.

[Install the extension](#install-the-extension) · [Marketplace](#marketplace) · [Avatar Editor](#avatar-editor) · [Trades](#trades) · [Connect Roxol MCP](#connect-roxol-mcp) · [Trade Analysis](#roxol-trade-analysis-skill) · [Outbound Trading](#roxol-outbound-trading-skill) · [Deal watcher](#deal-watcher)

## Install the extension

1. Download or clone this repository. If you download the ZIP from GitHub, extract it first.
2. Open `chrome://extensions` in Chrome or `edge://extensions` in Edge and turn on **Developer mode**.
3. Select **Load unpacked** and choose the repository's `extension` folder, the one containing `manifest.json`.
4. Open or refresh a Roblox Marketplace listing. Sign in to Roblox for **Trades**, or open Roxol from the browser toolbar and select **Open Trades**.

The toolbar popup lets you toggle item stats, sales history, trade comparisons, and other enhancements. Settings are saved in your browser profile and apply to open Roblox tabs as you change them.

The browser toolbar and popup display Roxol's circular logo. If you update an existing unpacked installation, select **Reload** on the browser's Extensions page to pick up the new icon.

![Roxol extension popup with Open Trades and feature switches](docs/screenshots/extension-popup.png)

### Roblox account access

You use Roblox’s own controls to buy items, change account settings, or send, accept, decline, and cancel trades. In the Avatar Editor, Roblox saves outfit changes made with Roxol’s multi-equip feature.

Your browser attaches your Roblox session cookie when Roxol asks Roblox for the account ID to tell which side of a trade is yours, reads trade details, or checks whether you can trade with another user. Roxol has no permission to access cookies through the extension API and never reads, copies, stores, or forwards the cookie itself. Public market lookups omit cookies. [Account and trade reads](extension/background/background.js) · [Trade eligibility check](extension/background/market.js) · [Public market requests](extension/background/public-market.js)

## Marketplace

Open a Limited in Roblox Marketplace to check its price, recent sales, and observed trades.

- **Item metrics.** Supported Marketplace cards and item or bundle pages show **RAP** (Recent Average Price), Rolimon's assigned **Value** or a labeled fallback, and demand or average daily sales where available. Look for trend, rare, and projected indicators. **Might raise** and **Might drop** are Roxol estimates based on current RAP thresholds. On the listing, compare Roblox's **Best Price** with RAP and assigned Value when available. Marketplace listings label the first value **Rolimon Value**. Limited asset listings show **RoUtility Value** immediately below it when the live feed returns a positive value, with the official RoUtility icon. Use **RoUtility on item listings** in the popup to hide or show that line while **Item value** is enabled.
- **Sales history.** Hover over or focus **Sales history** for a preview, or select it to open the full viewer. Inspect tracked sale dates, estimated sale prices, and RAP before and after each sale. The viewer compares medians for the last 10 and 30 tracked sales with Value and Best Price, and shows Roblox daily resale prices and volume where available.
- **3D previews and try-on.** In the toolbar popup under **Marketplace previews**, use **Custom 3D renderer** to enable the item-page 3D controls. Turn on **Hover try-on preview** to try on a supported item by resting the pointer on its thumbnail. The renderer supports rotation and animation previews where available.

![Silver King of the Night Marketplace listing with Best Price comparisons, Value, demand, and the recent sales preview](docs/screenshots/marketplace-sales-preview.png)

- **View trades.** On supported Limited asset listings, select **View trades** to browse RoUtility's observed exchanges. Compare both sides at current Rolimon's Value, with RAP as a fallback. Expand **Valuation details** for the values, quantities, serials, and observation times RoUtility recorded where available. **Export viewed trades** saves the pages you've opened as JSON.

> **Screenshot placeholder — Observed trades.** Show the **View trades** dialog with two item baskets and expanded **Valuation details**.

- **Trade overpay.** Enter a Discord credential with access to Rolimon’s `value-requests` channel in **Roxol → Item pages → Discord proof token**, then refresh the Limited’s listing. Use the same credential as `ROXOL_DISCORD_TOKEN` if you already configured MCP. The extension saves the credential locally in your browser profile and sends it only to Discord search. **Median OP** and **Mean OP** summarize the same positive, fee-adjusted overpays from downgrade proofs. Expand **Qualifying proofs** to see the trades behind both figures. Select a date to view the screenshot or open the original Discord post. [Calculation details](tools/overpay/README.md#historical-overpay-statistics)

The Black Iron Antlers listing shows the median and mean overpay from five qualifying trades.

![Black Iron Antlers Marketplace listing with a median overpay of 1,400 and a mean overpay of 1,624.2](docs/screenshots/marketplace-trade-overpay.png)

Expand **Qualifying proofs** to see each trade’s date, items given and received, and overpay amount.

![Expanded Qualifying proofs list for Black Iron Antlers showing all five trades](docs/screenshots/marketplace-qualifying-proofs.png)

The demand badge in the top-left corner of a Limited item card displays its rating in white on a black background at every demand level.

Supported Roblox profiles and inventories also show RAP and Value totals for loaded copies, a paginated item breakdown, serials where available, and RoliBadges.

![Roblox profile Collections with Roxol Value, demand badges, and sales history buttons on Limited cards](docs/screenshots/profile-collections.png)

## Avatar Editor

Open Roblox’s Avatar Editor and use **Search avatar items** to find items in the active category. Select accessories or layered clothing with regular clicks to equip multiple items in the same category within the supported limits. Roblox handles outfit saving and updates the avatar preview.

## Trades

Sign in and open Roblox **Trades**. Roxol adds comparisons to the trade lists, the selected trade, and the send and counter forms.

- **Scan the trade list.** In **Inbound**, **Outbound**, **Completed**, and **Closed** or **Inactive**, each trade preview puts what you give on top and what you receive below. The Robux icon marks RAP and the Rolimon's icon marks Value. Green and red indicators show gains and losses. Hover over either pair to read its totals.
- **Cached trade previews.** Trade tabs load previews as their rows appear. Roxol shares recent trade details across verified tabs for the same Roblox account and reuses them for up to one minute. If Roblox rate-limits a signed-in read, Roxol pauses signed-in requests across tabs for the `Retry-After` interval, or one minute if Roblox gives no usable interval. Cached previews can still display. Trade previews still on screen resume loading after the cooldown.
- **Compare both offers.** Open a trade or build an offer to see separate rows for Total Value (RAP), Rolimon's Value, RoUtility Value, and average Demand across rated copies. Each row follows Roblox's trade layout with the label on the left and the figure on the right. The badges between the offers show the signed RAP, Rolimon's Value, and RoUtility Value differences. RoUtility totals use its published values and fall back to Roblox RAP for items without a RoUtility value when the feed is available. Roxol counts outgoing Robux in full and incoming Robux after the trade fee. Use **RoUtility offer comparisons** in the popup to control the RoUtility totals and comparison badge.
- **Inspect individual items.** Trade and inventory-picker cards show RAP, Value or a labeled fallback, demand or average daily sales, and projected warnings where available. Selected trade cards expand to fit both values, including when an item name wraps. Open an item's sales history or follow the arrow beside either value to open the provider's listing. Tracked items without an assigned RoUtility value show a labeled Roblox RAP fallback when available. Use **RoUtility item cards** in the popup to control the RoUtility line independently of the offer totals.

![Completed Roblox trade showing both offers, Robux after fees, demand, and gains in RAP, Rolimon’s Value, and RoUtility Value](docs/screenshots/roblox-trades.png)

### Trade notifications

In the toolbar popup, enable desktop alerts for **Inbound trades**, **Declined outbound trades**, or **Completed trades** under **Trade notifications**. Click an alert to open the relevant Roblox Trades tab. Roxol selects the trade when its row loads.

- **Discord.** Save a Discord webhook URL in **Inbound webhook** to receive new inbound trade embeds with Rolimon’s Value, RoUtility Value, and RAP gains or losses. **Send test notification** also sends a sample embed when a webhook URL is saved.
- **Grok Bot.** Select **Configure Grok Bot webhook** to open Roxol settings, save your routine’s HTTPS POST URL and key, and allow access to its host. Roxol sends new inbound trade baskets to the configured routine.

## Connect Roxol MCP

Roxol's Model Context Protocol (MCP) server gives ChatGPT live market lookups from Roblox, Rolimon's, and RoUtility. It also searches the `value-requests` channel in Rolimon's official Discord directly for proofed trades. It runs separately from the browser extension. For trade comparisons, give it both offers and any Robux on each side. A private Roblox trade ID alone is insufficient.

Whole-trade context includes reseller depth for every distinct item. It shows up to 20 cheapest active asking prices, counts of all listings and those below assigned Rolimon's Value or RAP, and how far the lowest observed ask is above or below each benchmark. You can also request reseller depth for a single item. [Item stats and reseller depth](tools/mcp/README.md#item-stats-and-reseller-depth)

Use `search_trade_ads` to search Rolimon’s and RoUtility by offered or requested item, upgrade or downgrade tag, basket Value, ad age, and compatibility with a supplied inventory. Results include the advertiser’s username and a direct Roblox trade-page link where available. [Trade ad search](tools/mcp/README.md#search-trade-ads)

| What you can ask for | What Roxol can retrieve |
| --- | --- |
| “Look up Black Iron Antlers.” | Find a Limited by name, acronym, or ID and look up RAP, Value, demand, supply, and Best Price where available. |
| “How easy is this Limited to trade or resell?” | The shared item profile includes separate provider Values, a trade-demand rating based on observed swaps where coverage supports it, and 7- and 30-day sales and price trends, reseller depth, volatility, and available supply figures. |
| “Show the 10 most liquid Limiteds at 100k–250k Value with High or Amazing demand.” | Rank Limiteds by sales volume, price, Value or RAP change, or discount to Value. Compare each item's ranking metric with recent sales and the current lowest resale ask. |
| “Show recent resale activity for this item.” | Rolimon's tracked sales and Value changes, plus Roblox daily resale prices and volume. |
| “Compare these two offers.” | A trade summary with fee-adjusted RAP and Value differences, recent market activity, and related proof posts where available. |
| “Show me up to 30 trade proofs for BIA.” | Proofed trades from Rolimon’s `value-requests` channel, with original screenshot links and saved transcripts where available. Roxol deduplicates comparable trades before summarizing overpay. |
| “What are traders saying about this item?” | Grouped conversations from Rolimon’s `value-discussion` and `value-contributions` channels, with original message links and sample coverage. |
| “Check this copy's ownership history.” | RoUtility’s tracked ownership changes for a UAID or collectible instance UUID, plus exact-UAID matches in Rotility’s active or disputed stolen-item reports where available. |
| “Find owners of this item or look up this trader’s Limiteds.” | Public RoUtility owner records and Rolimon’s inventories by exact Roblox username or user ID, with copy IDs and reported holds where available. |

Roxol refreshes cached Discord proof searches for recently used items and reuses saved text from reviewed screenshots. When the connector exposes `record_reviewed_proof`, the skills can save new reviews as text for later lookups. [Trade proof setup](tools/mcp/README.md#trade-proofs)

### Get started on Windows

1. Install **Node.js 22 or later**. From the repository folder, run `npm.cmd ci --prefix tools/mcp`.
2. Set up Cloudflare Quick Tunnel or ngrok and double-click **start-roxol.bat**. Leave the launcher running and copy the HTTPS URL ending in `/mcp`. Closing the launcher stops both Roxol and the tunnel. A Cloudflare Quick Tunnel gets a new URL when restarted. [Windows launcher guide](tools/mcp/WINDOWS-LAUNCHER.md)
3. In a ChatGPT workspace with custom MCP support, add a custom MCP server named **Roxol**, use the printed URL, and choose **No authentication**. [Connection settings](tools/mcp/README.md#4-connect-in-chatgpt)
4. Select **@Roxol** in a chat and ask for the current stats for **Black Iron Antlers**. To retrieve live trade proofs, set `ROXOL_DISCORD_TOKEN` in the server's local `tools/mcp/.env` and restart Roxol. [MCP setup and tool reference](tools/mcp/README.md) · [Trade proof setup](tools/mcp/README.md#trade-proofs)

![Roxol in ChatGPT showing the Silver King of the Night market snapshot](docs/screenshots/mcp-item-snapshot.png)

![The same Roxol lookup showing tracked sales, Rolimon's Value changes, and source links](docs/screenshots/mcp-market-history.png)

In this example, `search_limiteds` found nine Limiteds under 50,000 Rolimon's Value that gained Value over seven days. All nine carried Rolimon's **Stable** trend tag at the time. ChatGPT ranked them by percentage gain and displayed demand, the lowest resale ask, and 30-day sales volume for comparison.

Ranked Value searches use Rolimon's shared asset and bundle changelog to compare all eligible items when it covers the requested window. Roxol reports any remaining history gaps and when to retry rate-limited requests. [Ranked search coverage and pagination](tools/mcp/README.md#search-and-rank-limiteds)

![Roxol in ChatGPT ranking nine Limiteds under 50,000 Value by seven-day percentage gain](docs/screenshots/mcp-search-limiteds.png)

## Roxol Trade Analysis skill

The bundled **Roxol Trade Analysis** skill assesses a trade screenshot or written offer from your perspective. It leads with **W**, **L**, or **FAIR**, the fee-adjusted overpay, and the reasons that drive the verdict. It compares Rolimon’s and RoUtility totals, trade demand, resale liquidity, and relevant completed trades. For a dated completed trade, it judges the exchange using evidence available by completion. If you share copy IDs, it can flag material ownership concerns alongside the verdict.

1. Download the [Roxol Trade Analysis skill ZIP](skills/roxol-trade-analysis.zip).
2. In a ChatGPT workspace with skill uploads enabled, open **Plugins → Skills → Add → Upload from your computer** and upload the ZIP.
3. Make **@Roxol** available in the chat. Attach a trade screenshot or describe what you give, what you receive, and how much Robux is on each side. Include the date for a completed trade if you know it.
4. Ask, “Was this trade a win, fair, or a loss?” [Skill source](skills/roxol-trade-analysis/SKILL.md)

![Roxol Trade Analysis example showing a Slight L verdict for a JJ-to-Fall Peri trade and a table of comparable deals](docs/screenshots/trade-analysis-verdict.png)

![Continuation of the same trade analysis, comparing sale frequency, RAP, and Value history for JJ and Fall Peri](docs/screenshots/trade-analysis-market-context.png)

## Roxol Outbound Trading skill

The bundled **Roxol Outbound Trading** skill finds and ranks upgrade or downgrade offers for manual review. Start with your Roblox username and a target item, a named trade partner, or a goal for your inventory. You can also give it a shortlist to compare. Specify any requested items, demand tiers, Robux terms, or maximum overpay. The default search looks for offers that can improve your trading position.

Roxol uses public inventories, owner records, and trade ads to find partners, then builds baskets and ranks them by market terms, item availability, and fit with the partner’s advertised preferences. You review and send the offer in Roblox.

1. Download the [Roxol Outbound Trading skill ZIP](skills/roxol-outbound-trading.zip) and upload it using the same **Plugins → Skills → Add → Upload from your computer** menu.
2. Make **@Roxol** available and ask for an offer. For example, “Find a downgrade from my inventory into High or Amazing demand. My Roblox username is …” [Skill source](skills/roxol-outbound-trading/SKILL.md)

## Deal watcher

The standalone Windows deal watcher monitors the Rolimon’s and RoUtility deals pages in Microsoft Edge for Limiteds listed below their displayed Value. Use its local dashboard to choose items and discount thresholds, preview matches, or send them to Discord. Each alert links to the listing for manual review and purchase. [Deal watcher setup](tools/roblox-limited-sniper/README.md)

## Project links

- [MCP server setup and tools](tools/mcp/README.md)
- [Roxol development plan](roxol-1.0-plan.md)
- [Headless Edge verification for contributors](AGENTS.md#browser-verification-and-screenshots)

## Credits

Developed by **xolo** ([@x9o on GitHub](https://github.com/x9o), **@xo1o** on Discord, and **@r8rar** on Roblox).

## Open-source policy

Roxol is free and open source. Anyone can use Roxol and reuse its original code for free. The vendored Nevos helpers and RoAvatar renderer have their own licenses. [Nevos license](extension/vendor/nevos/LICENSE) · [RoAvatar renderer notices](extension/vendor/roavatar/NOTICE.md)
