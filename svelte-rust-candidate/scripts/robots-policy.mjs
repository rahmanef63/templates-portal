// Single source of truth for the portal robots.txt contract.
export const AI_BOTS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'Google-Extended',
  'CCBot',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'anthropic-ai',
  'PerplexityBot',
  'Perplexity-User',
  'Applebot-Extended',
  'Bytespider',
  'FacebookBot',
  'Meta-ExternalAgent',
  'Amazonbot'
];
export const SITE_ORIGIN = 'https://free-template.rahmanef.com';
export const PRIVATE_PATHS = ['/dashboard/', '/api/'];
const SITEMAP = `Sitemap: ${SITE_ORIGIN}/sitemap.xml`;

function policy(rules) {
  const groups = [...AI_BOTS, '*'].map(bot => `User-agent: ${bot}\n${rules}`);
  return groups.join('\n\n') + '\n\n' + SITEMAP + '\n\n';
}

// Staging build: static file stays open, indexing is blocked by headers/meta.
export function stagingRobots() {
  return policy('Allow: /');
}

// Public catalog: keep the AI-bot allow groups and exclude private routes for every bot.
export function publicRobots() {
  const rules = ['Allow: /', ...PRIVATE_PATHS.map(path => `Disallow: ${path}`)].join('\n');
  return policy(rules);
}
