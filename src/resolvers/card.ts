import Resolver from '@forge/resolver';

// MUST 3 (Tessra card). Skeleton: one ping resolver. Built Nov 25 - Dec 1.
const resolver = new Resolver();

resolver.define('ping', ({ context }) => {
  return { ok: true, issueKey: context.extension?.issue?.key ?? null };
});

export const cardResolver = resolver.getDefinitions();
