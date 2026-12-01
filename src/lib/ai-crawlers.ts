/** Owner decision GEO (b), 31.10: AI search and user-triggered agents may read the site;
    model-training crawlers may not. Googlebot and Bingbot follow the default `*` group.
    Owner decision 06.11: Google-Extended is allowed, because Google uses one token for both Gemini training
    and Gemini app grounding, so blocking it keeps the site out of Gemini answers.
    Tokens as published by each vendor (OpenAI, Anthropic, Perplexity, Google, Apple, Common Crawl, Meta, ByteDance). */
export const AI_SEARCH_AGENTS: readonly string[] = ["OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Perplexity-User", "Claude-SearchBot", "Claude-User", "Google-Extended"];
export const AI_TRAINING_AGENTS: readonly string[] = ["GPTBot", "ClaudeBot", "CCBot", "Applebot-Extended", "meta-externalagent", "Bytespider"];
