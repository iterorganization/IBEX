import { useMantineColorScheme } from '@mantine/core';
import { useEffect, useState } from 'react';
import { useIbexStore } from '../../stores';
import { readIbexConfig } from '../../utils/userPreferences';
import { DEFAULT_APPEARANCE } from '../../utils/plotTheme';

/**
 * Loads the appearance from `~/.ibexConfig` into the store and keeps Mantine's
 * colour scheme on it. A component of its own, inside `MantineProvider`, so
 * that the root never subscribes to the store.
 *
 * Mantine also remembers the last scheme in localStorage, which it applies
 * before the first paint; the file, read a moment later, has the last word.
 */
export function ColorSchemeSync(): null {
  const colorScheme = useIbexStore((state) => state.appearance.colorScheme);
  const setAppearance = useIbexStore((state) => state.setAppearance);
  const { setColorScheme } = useMantineColorScheme();
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    readIbexConfig()
      .then((config) =>
        setAppearance({
          colorScheme: config.colorScheme ?? DEFAULT_APPEARANCE.colorScheme,
          defaultPlotBackground:
            config.defaultPlotBackground ??
            DEFAULT_APPEARANCE.defaultPlotBackground,
        }),
      )
      .finally(() => setLoaded(true));
  }, []);

  // Not before the file is read: the store's default would undo the scheme
  // Mantine restored from localStorage, flashing light on a dark setup.
  useEffect(() => {
    if (loaded) setColorScheme(colorScheme);
  }, [loaded, colorScheme]);

  return null;
}
