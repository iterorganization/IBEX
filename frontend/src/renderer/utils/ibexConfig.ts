import type { IbexConfig } from '../types/userPreferences';

/**
 * The preferences with `changes` applied over what is stored. Keys not in
 * `changes` keep their stored value, so saving one preference never drops
 * another; missing keys take their defaults.
 */
export const mergeIbexConfig = (
  stored: Partial<IbexConfig> | null,
  changes: Partial<IbexConfig>,
): IbexConfig => ({
  defaultConfigPath: '',
  templateFolders: [],
  ...stored,
  ...changes,
});
