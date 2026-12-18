import type { AppColorScheme, DefaultPlotBackground } from '../utils/plotTheme';

/** The user's preferences, kept in `~/.ibexConfig`. */
export interface IbexConfig {
  defaultConfigPath: string;
  templateFolders: string[];
  /** Unset is 'light'. */
  colorScheme?: AppColorScheme;
  /** Unset is 'auto': white on the light scheme, dark on the dark one. */
  defaultPlotBackground?: DefaultPlotBackground;
}
