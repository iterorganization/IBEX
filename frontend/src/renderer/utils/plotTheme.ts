import type { Layout } from 'plotly.js';

/** The colour scheme of the whole app (Mantine). */
export type AppColorScheme = 'light' | 'dark';

/** The backgrounds a plot can be drawn on. */
export type PlotBackground = 'white' | 'grey' | 'dark';

/** The user's default plot background: 'auto' follows the app colour scheme. */
export type DefaultPlotBackground = PlotBackground | 'auto';

/** A plot's own choice; unset or 'default' takes the user's default. */
export type PlotBackgroundSetting = PlotBackground | 'default';

/** The appearance the user chose in Preferences, kept in `~/.ibexConfig`. */
export interface Appearance {
  colorScheme: AppColorScheme;
  defaultPlotBackground: DefaultPlotBackground;
}

export const DEFAULT_APPEARANCE: Appearance = {
  colorScheme: 'light',
  defaultPlotBackground: 'auto',
};

export interface PlotThemeColors {
  /** Around the plot area: title, axes, legend, colorbar. */
  paper: string;
  /** The plot area itself. */
  plot: string;
  /** Text: title, ticks, legend, colorbar. */
  font: string;
  /** Axis titles, a little lighter than the text. */
  axisTitle: string;
  grid: string;
  /** Axis lines and the zero line. */
  line: string;
  /** Geometry outlines drawn in black, the default colour of outlines. */
  outline: string;
  /** Mode bar icons. */
  modebar: string;
  modebarActive: string;
}

export const PLOT_THEMES: Record<PlotBackground, PlotThemeColors> = {
  white: {
    paper: '#ffffff',
    plot: '#ffffff',
    font: 'rgb(68, 68, 68)',
    axisTitle: '#7f7f7f',
    grid: '#e5e5e5',
    line: '#444444',
    outline: 'black',
    modebar: 'rgba(68, 68, 68, 0.3)',
    modebarActive: 'rgba(68, 68, 68, 0.7)',
  },
  // The plot area of 1-D plots before backgrounds could be chosen
  grey: {
    paper: '#ffffff',
    plot: '#c7c7c7',
    font: 'rgb(68, 68, 68)',
    axisTitle: '#7f7f7f',
    grid: '#ffffff',
    line: '#444444',
    outline: 'black',
    modebar: 'rgba(68, 68, 68, 0.3)',
    modebarActive: 'rgba(68, 68, 68, 0.7)',
  },
  // The paper is Mantine's dark body colour (dark-7), so that a panel blends
  // into the app in its dark scheme.
  dark: {
    paper: '#242424',
    plot: '#2e2e2e',
    font: 'rgb(201, 201, 201)',
    axisTitle: '#a0a0a0',
    grid: '#454545',
    line: '#c9c9c9',
    outline: '#e0e0e0',
    modebar: 'rgba(201, 201, 201, 0.4)',
    modebarActive: 'rgba(201, 201, 201, 0.9)',
  },
};

/** The background a plot is drawn on, from its own choice and the user's. */
export function resolvePlotBackground(
  perPlot: PlotBackgroundSetting | undefined,
  appearance: Appearance,
): PlotBackground {
  if (perPlot && perPlot !== 'default') return perPlot;
  const fallback = appearance.defaultPlotBackground;
  if (fallback !== 'auto') return fallback;
  return appearance.colorScheme === 'dark' ? 'dark' : 'white';
}

/** The colours of an axis on `theme`, to merge into each axis' layout. */
export function plotThemeAxis(
  theme: PlotThemeColors,
): Partial<Layout['xaxis']> {
  return {
    gridcolor: theme.grid,
    linecolor: theme.line,
    zerolinecolor: theme.line,
  };
}

/** The top-level layout colours of a plot on `theme`. */
export function plotThemeLayout(theme: PlotThemeColors): Partial<Layout> {
  return {
    paper_bgcolor: theme.paper,
    plot_bgcolor: theme.plot,
    font: { color: theme.font },
  };
}

/** The mode bar colours on `theme`, to merge into `layout.modebar`. */
export function plotThemeModebar(
  theme: PlotThemeColors,
): Partial<Layout['modebar']> {
  return {
    bgcolor: 'rgba(0, 0, 0, 0)',
    color: theme.modebar,
    activecolor: theme.modebarActive,
  };
}

/**
 * Geometry outlines on `theme`: the default black ones take the theme's
 * outline colour, those the user coloured keep theirs. The geometries given
 * are returned as they are when nothing changes.
 */
export function themedGeometries<G extends { line?: { color?: string } }>(
  geometries: G[],
  theme: PlotThemeColors,
): G[] {
  if (theme.outline === 'black') return geometries;
  return geometries.map((geometry) =>
    geometry.line?.color === 'black'
      ? { ...geometry, line: { ...geometry.line, color: theme.outline } }
      : geometry,
  );
}
