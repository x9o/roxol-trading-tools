# Roblox Limiteds trading strategies

Use this reference to choose how an outbound trade could make a gain or to explain a technique the user asks about. Keep the user's item constraints, direction, and Robux budget. Teach any of the techniques when asked. Include projected flips, Marketplace purchases, and Robux offers in active recommendations when the user's scope permits them.

## Read the trade from the user's side

- An **upgrade** receives fewer copies, usually by consolidating smalls into a larger item. A **downgrade** receives more copies, usually by splitting a larger item. An equal-count trade can improve demand or liquidity. These describe basket shape and quality.
- **Overpay (OP)** means offering above the comparison price. **Lowball (LB)** means offering below it. Identify who pays or receives the difference and the benchmark used. An opening lowball is a proposed price, while a completed lowball shows what a counterparty accepted. Start from recent comparable trades and the counterparty's actual wants. Use adds to close a price gap at their credible trade or resale value. [Rolimon's trading terms](https://www.rolimons.com/article/roblox-trading-terms-guide)
- Label listed Value, RAP, expected cashout in Robux, and completed gains separately. Use one pricing basis for both sides of a comparison. See [OP and Robux math](math.md) for the builder's sign convention and [comparable transactions](comparables.md) for reviewing deals.

## Receive more on the downgrade than you pay to upgrade

1. Split a tradeable larger item into smaller items and ask for OP supported by comparable downgrades. Check each small's likely exit, the partner's interest in the large item, and the time it may take before each piece can move.
2. Look for upgrade partners who want those exact smalls or will accept a similar basket. Estimate a realistic upgrade premium from current ads and completed comparable upgrades. Compare the expected upgrade cost with the OP earned on the split. Keep a usable fallback exit for the smalls if the upgrade does not happen.
3. Compare the starting and ending inventory on a common basis and include any retained adds and net Robux. Use [OP and Robux math](math.md) to calculate the overall difference. Reprice the two legs if values move while holding the smalls.

Example on one Value basis. Downgrade a 100k item into 110k of usable smalls. You receive 10k OP. Trade the 110k basket for a 105k larger item. You pay 5k OP. The cycle ends 5k ahead in Value. If the upgrade target only trades for the full 10k premium, the cycle breaks even before other costs. Report a proposed second leg as conditional until it completes.

## Other routes to a gain

| Technique | What to look for | What makes the margin credible |
| --- | --- | --- |
| **Lowballing and counters** | A partner who explicitly wants your items, wants to split, or has an ad whose terms fit a cheaper basket. Open below the benchmark when comparable deals or specific partner fit support it. | Show a defensible opening and a separate walk-away price. Read completed comps for both directions and judge the actual adds. |
| **Demand swap or consolidation** | A sideways swap into items traders move more often, or fewer pieces that make the next downgrade easier. | Show how completed swaps, sale volume, or a specific follow-up route could pay back any premium. Compare the realistic exit of the receive basket with the realistic exit of what you give. |
| **Robux fluke** | Community slang for getting a favorable item price from a trader who values receiving Robux and accepts less item Value in return. Check ads and terms for genuine Robux interest. | Apply [OP and Robux math](math.md). Confirm the trade cap and compare the effective cost against ordinary trade offers and a Marketplace purchase. |
| **Marketplace snipe and resale** | A substantially underpriced listing relative to repeat sales, or a shallow stack of cheap asks on an item with steady buyers. | Compare purchase cost with realistic net resale proceeds, accounting for fees, competing listings, sales frequency, and the holding period. Use a recent sale above the ask as one observation and look for repeatable prices. |
| **Projected flipping** | A Limited with inflated RAP that can be acquired below a defensible normal exit price. | Always disclose projected status in user-facing offer text and any suggested counterparty message. Never suggest wording that conceals it. Rank as profit only when pre-spike sales, current resale depth, and a downside exit price support the gain. Otherwise label it speculative and keep it out of ranked profit. |
| **Value or trend trade** | A possible repricing supported by several independent completed trades, recent sales, or improving demand. | Separate the current-price result from a future raise or recovery scenario. For rare or thin items, require real buyer or swap evidence and expect a wider exit range. |

Robux-fluke example. Comparable trades price the target at 10k. You give an item worth 8k Value and pay 1,000 gross Robux. The other trader receives 700 Robux after the trade fee. Your total cost is 9k on this basis, 1k below the comparable price. If your item has 6k RAP, the estimated cap applies to this Robux leg and the 700 net is within its 3k limit. Verify the platform amount. For resale, compare net Marketplace proceeds with what you could net on the item you gave up plus the full Robux you spent. Account for the holding period. [Roblox trade fee and cap](https://en.help.roblox.com/hc/en-us/articles/203313310-Trading-on-Roblox) · [Roblox Marketplace fees](https://create.roblox.com/docs/marketplace/marketplace-fees-and-commissions)

Use `search_trade_ads` to look for suitable partners and swaps, `get_trade_context` for premiums and comparable baskets, and `get_item_profile` and `get_market_history` for recent sales, resale depth, and price changes. `search_limiteds` can screen for Marketplace discounts and projected status. Compare unusual low or high sales with the surrounding history before using RAP as an exit estimate. [Rolimon's Limited Deals](https://www.rolimons.com/deals) · [Rolimon's projected items guide](https://www.rolimons.com/projecteditems)
