import { invoke } from '@forge/bridge';

/** Typed resolver call. Without metadata, invoke() returns the body directly. */
export const call = <T>(key: string, payload?: Record<string, unknown>) =>
  invoke(key, payload as never) as Promise<T>;
