<!-- Canonical source: roxol-trade-analysis/references/math.md. Edit there, then run scripts/sync-shared-refs.sh. -->
# OP and Robux math

- Calculate received minus given from the user's perspective. Sum quantity × unit price across each basket on the chosen Value or RAP basis.
- When the difference is positive, write “You receive X OP.” When it is negative, write “You pay X OP,” using the magnitude. For zero, write “You receive 0 OP.”
- The outbound builder's `overpay` uses the opposite sign. A positive `overpay` means the user pays. Multiply `overpay` by −1 to convert it to received minus given.
- Add the full gross outgoing Robux to given. For gross incoming Robux, apply the 30% trade fee and round the resulting 70% to the nearest whole Robux, with ties rounded up. Add any amount explicitly labeled net to the item-only total once. Use the same conversion to show what the other trader would receive from the user's outgoing Robux.
- Submit gross Robux to `get_trade_context`. If only net incoming Robux is shown, omit that amount from the request and add it to item-only totals yourself. Keep the gross amount unconfirmed.
- Use the same fee treatment for the offer and its comps. Apply the calculation after orienting both baskets, since changing perspective changes which Robux is incoming.
- If a displayed total or OP disagrees, recompute from visible line items and labels. State the discrepancy and any unresolved basis. Include the recomputed amount in a comparable range only when the basis is supported.

## Example

You give 100k item Value and receive 90k item Value plus 14k Robux labeled after fee. You receive 4k OP because 90k + 14k = 104k. A display that implies 110k received and 10k OP overstates the difference by 6k. Treating 20k as both gross and spendable would explain the gap, but the visible terms establish only the net amount. If a gross amount of 20k were explicitly shown, its fee-adjusted amount would be 14k.
