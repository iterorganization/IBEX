import { expect } from 'chai';
import {
  Appearance,
  PLOT_THEMES,
  plotThemeAxis,
  plotThemeLayout,
  resolvePlotBackground,
} from './plotTheme';

const appearance = (
  colorScheme: Appearance['colorScheme'],
  defaultPlotBackground: Appearance['defaultPlotBackground'],
): Appearance => ({ colorScheme, defaultPlotBackground });

describe('resolvePlotBackground', () => {
  it("takes the plot's own choice over the user's default", () => {
    expect(resolvePlotBackground('grey', appearance('dark', 'dark'))).to.equal(
      'grey',
    );
    expect(
      resolvePlotBackground('dark', appearance('light', 'white')),
    ).to.equal('dark');
  });

  it("takes the user's default when the plot has none", () => {
    for (const perPlot of [undefined, 'default'] as const) {
      expect(
        resolvePlotBackground(perPlot, appearance('light', 'grey')),
      ).to.equal('grey');
      expect(
        resolvePlotBackground(perPlot, appearance('light', 'dark')),
      ).to.equal('dark');
    }
  });

  it('follows the app colour scheme on auto', () => {
    expect(
      resolvePlotBackground(undefined, appearance('light', 'auto')),
    ).to.equal('white');
    expect(
      resolvePlotBackground('default', appearance('dark', 'auto')),
    ).to.equal('dark');
  });
});

describe('plot theme layout', () => {
  it('colours the paper, the plot area and the text', () => {
    const theme = PLOT_THEMES.grey;
    expect(plotThemeLayout(theme)).to.deep.equal({
      paper_bgcolor: theme.paper,
      plot_bgcolor: theme.plot,
      font: { color: theme.font },
    });
  });

  it('colours the grid and the axis lines', () => {
    const theme = PLOT_THEMES.dark;
    expect(plotThemeAxis(theme)).to.deep.equal({
      gridcolor: theme.grid,
      linecolor: theme.line,
      zerolinecolor: theme.line,
    });
  });

  it('draws 1-D and 2-D plots on white by default', () => {
    expect(PLOT_THEMES.white.plot).to.equal('#ffffff');
    expect(PLOT_THEMES.white.paper).to.equal('#ffffff');
  });
});
