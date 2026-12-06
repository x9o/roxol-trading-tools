import { z } from "zod";
import { copyHistory, findItems, history, itemStatsBatch, sourceIndex, tradeProofs } from "./data.mjs";
import { currentRap, getItemProfile } from "./item-profile.mjs";
import { day, iso, salePriceSample, trackedCoversAll } from "./market-metrics.mjs";
import { proofOrigin, tradeRobuxAfterFee } from "./proofs.mjs";
import { comparableOverpay } from "./comparable-overpay.mjs";
import { buildCopyRisk, canCheckReports, ownershipSampleLimit, readCopyReports } from "./copy-risk.mjs";
import market from "../../extension/background/public-market.js";
import targets from "../../extension/shared/market_targets.js";

const { idOf, copyIdOf, keyOf, rolimonsSalesUrl } = targets;
const id = z.string().regex(/^[1-9]\d{0,19}$/);
const kind = z.enum(["asset", "bundle"]);
const query = z.string().trim().min(1).max(100);
const instanceId = z.string().trim().refine((value) => copyIdOf(value) && !idOf(value),
  "Provide a collectible instance UUID.").transform((value) => value.toLowerCase());
const itemInput = z.strictObject({
  id: id.optional(), query: query.optional(), kind: kind.optional(),
  quantity: z.number().int().min(1).max(4).default(1),
  uaid: id.optional(), collectibleInstanceId: instanceId.optional(), serial: id.optional(),
}).refine(({ id, query, uaid, collectibleInstanceId, quantity }) =>
  !(id && query) && Boolean(id || query || uaid || collectibleInstanceId) &&
    (!(uaid || collectibleInstanceId) || quantity === 1),
"Provide an item ID, name/acronym, or copy ID. Each identified copy occupies one slot.");
const sideInput = z.strictObject({
  items: z.array(z.union([query, itemInput])).max(4).default([]),
  robux: z.number().int().min(0).max(1_000_000_000).default(0)
    .describe("Gross Robux offered by this side, before the trade fee."),
}).refine(({ items }) => items.reduce((n, item) => n + (item.quantity ?? 1), 0) <= 4,
  "A trade side may contain up to four copies.");

export const tradeContextInput = z.strictObject({
  give: sideInput.optional().describe("Your offer."),
  receive: sideInput.optional().describe("The other player's offer."),
  tradeId: id.optional(),
  excludePostId: id.optional().describe("Discord proof post ID for the trade being evaluated."),
  compact: z.boolean().default(true).describe("Bound displayed evidence and omit detailed market data by default."),
  includeSalesHistory: z.boolean().optional().describe("Include sales, resale and Value-change rows."),
  includeResellerListings: z.boolean().optional().describe("Include Roblox reseller depth and listings."),
  proofLimit: z.number().int().min(0).max(10).default(3)
    .describe("Maximum proof posts displayed across a compact response, or per item in full context. Zero skips proofs."),
  discussionLimit: z.number().int().min(0).max(10).optional()
    .describe("Maximum discussion posts per item. Defaults to zero in compact mode and three otherwise."),
  ownershipLimit: z.number().int().min(0).max(20).default(0)
    .describe("Maximum ownership observations shown per known copy. Zero omits the history rows. Copy risk screening runs independently."),
}).refine(({ give, receive, tradeId }) => tradeId || give?.items.length || receive?.items.length || give?.robux || receive?.robux,
  "Provide a trade ID or at least one item or Robux amount.");

function copyIds({ uaid, collectibleInstanceId }) {
  return { ...(uaid ? { uaid } : {}), ...(collectibleInstanceId ? { collectibleInstanceId } : {}) };
}

async function resolveItem(input, lookUpCopy, ref) {
  const { id, query, kind, serial, quantity = 1, ...copy } = typeof input === "string"
    ? { query: input } : input;
  const hasCopy = Boolean(copy.uaid || copy.collectibleInstanceId);
  const numericId = id ?? idOf(query);
  const entry = { quantity, ...(serial ? { serial } : {}) };
  let target = numericId ? { kind: kind ?? "asset", id: numericId } : null;
  let lookup;
  if (query && !numericId) {
    const search = await findItems({ query, kind, serial, exact: true, suggestPartials: true, limit: 4 });
    if (search.total === 1) {
      const [match] = search.items;
      target = { kind: match.kind, id: match.id };
    } else {
      entry.query = query;
      entry.resolution = search.status === "unavailable" ? "unavailable" : search.total ? "ambiguous"
        : search.suggestions ? "partial_match" : "not_found";
      entry.searchSources = Object.values(search.sources).map(ref);
      const matches = search.suggestions ?? search.items;
      if (matches.length) entry.matches = matches.map(({ id, kind, name }) => ({ id, kind, name }));
    }
  }
  if (hasCopy) {
    entry.copy = copyIds(copy);
    lookup = await lookUpCopy(copy);
    entry.copySource = ref(lookup);
    if (lookup.status === "ok") {
      const tracked = lookup.copy;
      const mismatch = (kind && kind !== "asset") || (target && (target.kind !== "asset" || target.id !== tracked.assetId)) ||
        (copy.uaid && tracked.uaid && copy.uaid !== tracked.uaid) ||
        (copy.collectibleInstanceId && tracked.collectibleInstanceId && copy.collectibleInstanceId !== tracked.collectibleInstanceId);
      const unverifiedPair = copy.uaid && copy.collectibleInstanceId && (!tracked.uaid || !tracked.collectibleInstanceId);
      if (mismatch || unverifiedPair) {
        entry.copyStatus = mismatch ? "mismatch" : "unverified_copy_ids";
        lookup = undefined;
      } else {
        entry.copy = { ...entry.copy, ...copyIds(tracked), ...(tracked.serial ? { serial: tracked.serial } : {}) };
        if (!query) target ??= { kind: "asset", id: tracked.assetId };
      }
    } else {
      entry.copyStatus = lookup.status;
    }
  }
  if (target) entry.item = keyOf(target);
  else entry.resolution ??= "unresolved_copy";
  return { entry, target, lookup };
}

function compactOwnership(lookup, limit, source) {
  const distinct = new Map();
  for (const [index, row] of [lookup.currentOwner, ...lookup.records].entries()) {
    if (!row) continue;
    const key = JSON.stringify([row.at, row.ownerId ?? row.username]);
    const previous = distinct.get(key);
    distinct.set(key, { ...previous, ...row, ...(index === 0 ? { current: true } : {}) });
  }
  const ordered = [...distinct.values()].sort((a, b) => b.at.localeCompare(a.at));
  return { source, ...(lookup.hasMore || ordered.length > limit ? { hasMore: true } : {}), records: ordered.slice(0, limit) };
}

function itemSnapshot(stats, profile, ref) {
  const { rolimons, routility, roblox, robloxBestPrice, rolimonsDailySales } = stats;
  const roli = rolimons.data;
  const utility = routility.data;
  const sources = Object.fromEntries(Object.entries({
    rolimons, routility, roblox, robloxBestPrice, rolimonsDailySales,
  }).map(([name, metadata]) => [name, ref(metadata)]));
  const { amount: rap, provider: rapProvider } = profile.rap;
  const value = roli?.value ?? (utility?.value > 0 ? utility.value : null) ?? roli?.fallbackValue ?? rap;
  const valueBasis = roli?.value != null ? "rolimons_assigned" : utility?.value > 0 ? "routility_assigned"
    : roli?.fallbackValue != null && roli.fallbackValue !== rap ? "rolimons_fallback"
      : value != null ? "rap" : undefined;
  const details = Object.fromEntries(Object.entries({
    name: profile.name,
    acronym: (roli?.acronym ?? utility?.acronym)?.trim(),
    demand: roli?.demand ?? utility?.demand,
    trend: roli?.trend ?? utility?.trend,
    projected: roli?.projected ?? utility?.projected,
    rare: roli?.rare, hyped: utility?.hyped, copies: utility?.copies,
    bestPrice: robloxBestPrice.price ?? utility?.bestPrice,
    dailySales: rolimonsDailySales.average,
  }).filter(([, value]) => value != null));
  return {
    ...details, rap, rapProvider: rapProvider ?? undefined, value, valueBasis, sources,
    ...(roli?.demand == null && utility?.demand != null ? { demandProvider: "routility" } : {}),
    ...(roli?.trend == null && utility?.trend != null ? { trendProvider: "routility" } : {}),
    ...(robloxBestPrice.price == null && utility?.bestPrice != null ? { bestPriceProvider: "routility" } : {}),
  };
}

function marketSample({ records, total, hasMore, ...metadata }, ref) {
  return { source: ref(metadata), ...(records ? { records, ...(hasMore ? { hasMore } : {}) } : {}) };
}

function addProofDetails(row, proofs) {
  const post = proofs[row.postId] ??= { discordUrl: row.discordUrl };
  if (row.attachments && !post.discord) {
    const { postedAt, content, attachments, attachmentLinks } = row;
    post.discord = { postedAt, ...(content ? { content: content.slice(0, 1200) } : {}),
      ...(content?.length > 1200 ? { contentTruncated: true } : {}),
      ...(attachments.length ? { attachments } : {}),
      ...(attachmentLinks?.length ? { attachmentLinks } : {}) };
  }
  const review = row.reviewed ?? (row.baskets ? row : null);
  if (review && !post.reviewed) {
    const { postId, evidenceSha256, screenshots, ...reviewed } = review;
    post.reviewed = reviewed;
  }
  if (row.screenshots) post.screenshots = row.screenshots;
  if (row.transcripts) post.transcripts = row.transcripts;
}

function addProofs(result, proofs, proofRecords, ref, compact) {
  for (const row of result.benchmarkRecords ?? []) {
    const previous = proofRecords.get(row.postId);
    if (!previous || (!(previous.reviewed || previous.baskets) && (row.reviewed || row.baskets))) {
      proofRecords.set(row.postId, row);
    }
  }
  if (!compact) for (const row of result.records ?? []) addProofDetails(row, proofs);
  return {
    source: ref(result),
    ...(result.discord ? { discord: ref(result.discord) } : {}),
    ...(result.records ? { postIds: result.records.map(({ postId }) => postId), hasMore: result.hasMore } : {}),
  };
}

function compactProof(row, attachments, limit) {
  const review = row.reviewed ?? row;
  const links = row.attachmentLinks ?? (review.attachment && review.imageUrl
    ? [{ attachment: review.attachment, imageUrl: review.imageUrl }] : []);
  const selected = links.filter(({ attachment }) => attachments.has(attachment));
  const attachmentLinks = selected.length ? selected.slice(0, limit) : links.slice(0, 2);
  return { discordUrl: row.discordUrl, discord: {
    postedAt: row.postedAt, content: row.content?.slice(0, 240),
    attachments: attachmentLinks.length ? attachmentLinks.map(({ attachment }) => attachment) :
      row.attachments?.slice(0, 2) ?? (review.attachment ? [review.attachment] : []),
    attachmentLinks,
  } };
}

function sideTotals(entries, items, robux, effectiveRobux) {
  const tally = (field) => {
    let total = 0;
    let missingCopies = 0;
    for (const { item, quantity, resolution } of entries) {
      const metric = items[item]?.[field];
      if (resolution || metric == null) missingCopies += quantity;
      else total += metric * quantity;
    }
    return { subtotal: Number.isSafeInteger(total * 2) ? total : null, missingCopies };
  };
  const knownRap = tally("rap");
  const knownValue = tally("value");
  const knownExitPrice = tally("recentMedianSalePrice");
  const rap = knownRap.missingCopies ? null : knownRap.subtotal;
  const value = knownValue.missingCopies ? null : knownValue.subtotal;
  const exitPrice = knownExitPrice.missingCopies ? null : knownExitPrice.subtotal;
  const withRobux = (amount) => amount != null && effectiveRobux != null && Number.isSafeInteger((amount + effectiveRobux) * 2)
    ? amount + effectiveRobux : null;
  return { items: entries, robux, ...(robux !== effectiveRobux ? { effectiveRobux } : {}),
    itemRap: rap, itemValue: value, totalRap: withRobux(rap), totalValue: withRobux(value),
    itemExitPrice: exitPrice, totalExitPrice: withRobux(exitPrice),
    ...(knownRap.missingCopies || knownValue.missingCopies || knownExitPrice.missingCopies ? { knownTotals: {
      itemRap: knownRap.subtotal, itemValue: knownValue.subtotal,
      totalRap: withRobux(knownRap.subtotal), totalValue: withRobux(knownValue.subtotal),
      missingRapCopies: knownRap.missingCopies, missingValueCopies: knownValue.missingCopies,
      itemExitPrice: knownExitPrice.subtotal, totalExitPrice: withRobux(knownExitPrice.subtotal),
      missingExitPriceCopies: knownExitPrice.missingCopies,
    } } : {}),
  };
}

export async function tradeContext(args, reviewed, readLiveProofs, proofOptions, readDiscussions) {
  const { give, receive, tradeId, excludePostId, proofLimit, ownershipLimit, compact = true,
    includeSalesHistory = !compact, includeResellerListings = !compact, discussionLimit = compact ? 0 : 3 } = args;
  const { sources, ref } = sourceIndex();
  const copyReads = new Map();
  async function lookUpCopy(copy) {
    const lookup = copy.uaid ? { uaid: copy.uaid } : { collectibleInstanceId: copy.collectibleInstanceId };
    const key = lookup.uaid ?? lookup.collectibleInstanceId;
    if (!copyReads.has(key)) copyReads.set(key, copyHistory({ ...lookup, page: 1, limit: ownershipSampleLimit }));
    return copyReads.get(key);
  }

  const sides = [give, receive];
  const input = sides.flatMap((side) => side?.items ?? []);
  const resolved = await Promise.all(input.map((entry) => resolveItem(entry, lookUpCopy, ref)));
  const registry = resolved.some(({ entry, lookup }) => lookup && canCheckReports(entry.copy.uaid)) ? readCopyReports() : null;
  const targetsByKey = new Map();
  const ownership = {};
  const uniqueCopies = new Set();
  for (const { entry, target, lookup } of resolved) {
    if (target) targetsByKey.set(entry.item, target);
    if (!entry.copy) continue;
    const ids = [entry.copy.uaid, entry.copy.collectibleInstanceId].filter(Boolean);
    if (ids.some((id) => uniqueCopies.has(id))) entry.resolution = "duplicate_copy";
    for (const id of ids) uniqueCopies.add(id);
    if (ownershipLimit && lookup?.status === "ok") {
      const key = ids[0];
      ownership[key] ??= compactOwnership(lookup, ownershipLimit, ref(lookup));
      entry.copy.history = key;
      delete entry.copySource;
    }
  }

  const proofs = {};
  const proofRecords = new Map();
  const displayedRecords = new Map();
  const now = Date.now();
  const exitWindowStart = now - 30 * day;
  const marketStats = itemStatsBatch([...targetsByKey.values()], { includeResellerDepth: includeResellerListings });
  const discussion = discussionLimit && readDiscussions ? Promise.all(marketStats).then(async (stats) => {
    const requests = stats.flatMap(({ rolimons, routility, roblox }, index) => {
      const acronym = rolimons.data?.acronym ?? routility.data?.acronym;
      const names = [rolimons.data?.name, roblox.data?.name, routility.data?.name].filter(Boolean);
      const [name = acronym, ...aliases] = names;
      return name ? [{ index, name, acronym, aliases }] : [];
    });
    if (!requests.length) return null;
    const { items, ...evidence } = await readDiscussions({ items: requests, limit: discussionLimit });
    const keys = [...targetsByKey.keys()];
    return { ...evidence, items: Object.fromEntries(items.map((group, index) => [keys[requests[index].index], group])) };
  }) : null;

  const items = Object.fromEntries(await Promise.all([...targetsByKey].map(async ([key, item], index) => {
    const page = 1;
    const [stats, rap, profile, tracked, sales, resale, changes, evidence] = await Promise.all([
      marketStats[index],
      compact ? Promise.all([marketStats[index], market.readResale(item)]).then(([stats, resale]) => currentRap(stats, resale)) : null,
      compact ? null : getItemProfile(item, marketStats[index], proofOptions?.readAliases),
      market.readTrackedSales(item),
      includeSalesHistory ? history(item, { series: "rolimons_sales", page, limit: 3 }) : null,
      includeSalesHistory ? history(item, { series: "roblox_resale", page, limit: 7 }) : null,
      includeSalesHistory ? history(item, { series: "rolimons_value_changes", page, limit: 1 }) : null,
      proofLimit ? tradeProofs(reviewed, item, { page, limit: proofLimit, includeBenchmarkRecords: Boolean(give && receive) },
        readLiveProofs, proofOptions) : null,
    ]);
    for (const row of evidence?.records ?? []) displayedRecords.set(row.postId, row);
    const trackedSales = tracked.sales?.filter(({ time }) => time <= now) ?? [];
    const { medianSalePrice, pricedSalesInWindow } = salePriceSample(trackedSales.filter(({ time }) => time >= exitWindowStart));
    const snapshot = itemSnapshot(stats, profile ?? { rap, name: (stats.rolimons.data?.name ?? stats.roblox.data?.name ??
      stats.routility.data?.name)?.trim() }, ref);
    const { name, acronym, demand, demandProvider, value, valueBasis, rap: itemRap, rapProvider } = snapshot;
    return [key, {
      ...(compact ? { name, acronym, demand, demandProvider, value, valueBasis, rap: itemRap, rapProvider,
        rolimonsValue: stats.rolimons.data?.value ?? null, routilityValue: stats.routility.data?.value || null } : snapshot),
      recentMedianSalePrice: medianSalePrice,
      exitPriceEvidence: { pricedSalesInWindow, windowCovered: tracked.status === "ok" &&
        (trackedSales.at(-1)?.time <= exitWindowStart || trackedCoversAll(tracked)),
      source: ref({ source: rolimonsSalesUrl(item), status: tracked.status,
        checkedAt: tracked.checkedAt ? iso(tracked.checkedAt) : null }) },
      ...(profile ? { profile: includeResellerListings ? profile : { ...profile, robloxResellerDepth: undefined } } : {}),
      ...(includeResellerListings ? { robloxResellerDepth: stats.robloxResellerDepth } : {}),
      ...(sales ? { sales: marketSample(sales, ref), robloxResale: marketSample(resale, ref), valueChanges: marketSample(changes, ref) } : {}),
      ...(evidence ? { proofs: addProofs(evidence, proofs, proofRecords, ref, compact) } : {}),
    }];
  })));

  const reports = await registry;
  for (const { entry, lookup } of resolved) {
    if (!entry.copy) continue;
    if (!lookup) {
      entry.copyRisk = { ownership: { status: entry.copyStatus, source: entry.copySource },
        reports: { status: "copy_identity_unverified" }, flags: [] };
      continue;
    }
    const item = lookup.status === "ok" ? `asset:${lookup.copy.assetId}` : entry.item;
    entry.copyRisk = buildCopyRisk(lookup, entry.copy, item, reports, ref);
  }

  const entries = resolved.map(({ entry }) => entry);
  const haveOffers = Boolean(give && receive);
  const givenCount = give?.items.length ?? 0;
  const given = give ? sideTotals(entries.slice(0, givenCount), items, give.robux, give.robux) : null;
  const received = receive ? sideTotals(entries.slice(givenCount), items, receive.robux, tradeRobuxAfterFee(receive.robux)) : null;
  const difference = (field) => haveOffers && given[field] != null && received[field] != null
    ? received[field] - given[field] : null;
  const comparables = proofLimit && haveOffers ? await comparableOverpay({
    given, received, proofRecords, tradeId, excludePostId, now, feed: resolved.length ? await market.readItemFeed() : null,
  }) : null;
  if (compact && proofLimit) {
    const prioritized = comparables ? [
      ...comparables.samples.toSorted((a, b) => Number(b.match === "exact_baskets") - Number(a.match === "exact_baskets")),
      ...comparables.nearby.samples, ...comparables.historicalOverpay.samples,
    ] : [];
    const excluded = new Set(comparables?.selfMatches?.map(({ postId }) => postId));
    if (excludePostId) excluded.add(excludePostId);
    const postIds = [...new Set([...prioritized.map(({ postId }) => postId), ...displayedRecords.keys()])]
      .filter((postId) => !excluded.has(postId)).slice(0, proofLimit);
    const included = new Set(postIds);
    for (const postId of postIds) {
      const attachments = new Set(prioritized.filter((sample) => sample.postId === postId).map(({ attachment }) => attachment));
      proofs[postId] = compactProof(proofRecords.get(postId) ?? displayedRecords.get(postId), attachments, proofLimit * 3);
    }
    for (const stats of [comparables, comparables?.nearby, comparables?.historicalOverpay].filter(Boolean)) {
      const samples = stats.samples.filter(({ postId }) => included.has(postId)).slice(0, proofLimit);
      stats.omittedSamples = stats.samples.length - samples.length;
      stats.samples = samples;
    }
    for (const item of Object.values(items)) if (item.proofs?.postIds) {
      item.proofs.hasMore ||= item.proofs.postIds.some((postId) => !included.has(postId));
      item.proofs.postIds = item.proofs.postIds.filter((postId) => included.has(postId));
    }
    if (comparables) delete comparables.historicalOverpay.sources;
  } else if (comparables) {
    const cited = [...comparables.samples, ...comparables.nearby.samples, ...comparables.historicalOverpay.samples];
    for (const { postId } of cited) addProofDetails(proofRecords.get(postId), proofs);
    for (const match of comparables.selfMatches ?? []) if (proofs[match.postId]) Object.assign(proofs[match.postId], match);
  }
  return {
    ...(tradeId ? { tradeId, tradeLookup: ref({ source: `https://trades.roblox.com/v2/trades/${tradeId}`,
      status: "unavailable", reason: "requires_authorized_roblox_session" }) } : {}),
    side: "you", give: given, receive: received,
    nominalWL: { perspective: "received_minus_given_after_robux_fee",
      rap: difference("totalRap"), value: difference("totalValue"), exitPrice: difference("totalExitPrice") },
    exitPriceBasis: { method: "median_rolimons_tracked_sale_price", from: iso(exitWindowStart), through: iso(now) },
    ...(comparables ? { comparableOverpay: comparables } : {}),
    ...(discussion ? { communityDiscussions: await discussion } : {}),
    items, ...(proofLimit ? { proofOrigin, proofs } : {}), ...(ownershipLimit ? { ownership } : {}), sources,
  };
}
