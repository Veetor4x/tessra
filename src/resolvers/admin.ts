import Resolver from '@forge/resolver';
import { getSettings } from '../storage/settings';

// MUST 1 (setup page). Skeleton: read settings only.
const resolver = new Resolver();

resolver.define('getSettings', async () => getSettings());

export const adminResolver = resolver.getDefinitions();
