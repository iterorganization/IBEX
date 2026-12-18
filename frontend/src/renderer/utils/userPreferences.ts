import type { IbexConfig } from '../types/userPreferences';
import { mergeIbexConfig } from './ibexConfig';

const IBEX_CONF_FILE = '/.ibexConfig';

const ibexConfigPath = async () =>
  (await window.api.fs.getHomePath()) + IBEX_CONF_FILE;

/** What `~/.ibexConfig` holds, or null if it is missing, empty or unreadable. */
const readStoredIbexConfig = async (): Promise<Partial<IbexConfig> | null> => {
  const path = await ibexConfigPath();
  try {
    const data = await window.api.fs.readFile(path);
    return data ? (JSON.parse(data) as Partial<IbexConfig>) : null;
  } catch (error) {
    console.warn(`Error reading '${path}': ${error}`);
    return null;
  }
};

/** Writes `changes` into `~/.ibexConfig`, keeping the other preferences. */
export const updateIbexConfig = async (changes: Partial<IbexConfig> = {}) => {
  const updatedConfig = mergeIbexConfig(await readStoredIbexConfig(), changes);
  window.api.fs.writeFile(
    await ibexConfigPath(),
    JSON.stringify(updatedConfig, null, 2),
  );
  return updatedConfig;
};

/** The user's preferences; a missing or unreadable file is reset to defaults. */
export const readIbexConfig = async function (): Promise<IbexConfig> {
  const stored = await readStoredIbexConfig();
  if (stored) return mergeIbexConfig(stored, {});
  return updateIbexConfig();
};
