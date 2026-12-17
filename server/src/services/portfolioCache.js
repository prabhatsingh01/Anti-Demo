import crypto from 'node:crypto';

let publicPortfolioCache = null;
const projectsByCategoryCache = new Map();

function computeEtag(data) {
  const hash = crypto.createHash('sha1').update(JSON.stringify(data)).digest('hex');
  return `"${hash}"`;
}

export function getCachedPortfolio() {
  return publicPortfolioCache;
}

export function setCachedPortfolio(payload) {
  const etag = computeEtag(payload);
  publicPortfolioCache = { payload, etag };
  return publicPortfolioCache;
}

export function getCachedProjects(categoryKey = 'all') {
  return projectsByCategoryCache.get(categoryKey) || null;
}

export function setCachedProjects(categoryKey = 'all', payload) {
  const etag = computeEtag(payload);
  const entry = { payload, etag };
  projectsByCategoryCache.set(categoryKey, entry);
  return entry;
}

export function invalidatePortfolioCache() {
  publicPortfolioCache = null;
  projectsByCategoryCache.clear();
}
