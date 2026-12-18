import { expect } from 'chai';
import { By } from 'selenium-webdriver';
import {
  getDriver,
  getTestState,
  startApp,
  stopApp,
  waitForApi,
} from './setup';
import {
  DISRUPTION_FOLDERS,
  findCssElementAndClickIt,
  findTextElementAndClickIt,
  openCustomization,
  POWER_OHM,
  resetAppState,
  saveCustomization,
  setupGrid,
  waitForValue,
} from './utils';
import '../config/bridge';

/**
 * UI Test Suite for the appearance options: reversed colour scales of 2D
 * plots, plot backgrounds (per plot and by default) and the app colour scheme.
 *
 * Colours are read from what Plotly was handed (`graphDiv.data/layout`) and
 * from the `data-mantine-color-scheme` Mantine sets on <html>.
 */
describe('UI Tests for appearance options', function () {
  this.timeout(300000);

  const PROFILES_2D = 'equilibrium:0/time_slice[:]/profiles_2d[:]';
  const FOLDERS_2D = [
    'equilibrium:0/',
    'equilibrium:0/time_slice[:]/',
    `${PROFILES_2D}/`,
  ];
  const PSI = `${PROFILES_2D}/psi`;

  /** `PLOT_THEMES` of `src/renderer/utils/plotTheme.ts` */
  const WHITE = '#ffffff';
  const DARK_PAPER = '#242424';
  const DARK_PLOT = '#2e2e2e';

  /** The colour stops of the 2D trace, as handed to Plotly. */
  const readColorscale = async (): Promise<[number, string][] | null> =>
    await getDriver().executeScript(() => {
      const graphDiv = document.querySelector('.js-plotly-plot') as unknown as {
        data?: { colorscale?: [number, string][] }[];
      };
      const scale = graphDiv?.data?.[0]?.colorscale;
      return Array.isArray(scale) ? scale.map((stop) => [...stop]) : null;
    });

  /** The background colours of the (only) plot, as handed to Plotly. */
  const readBackground = async (): Promise<{ paper: string; plot: string }> =>
    await getDriver().executeScript(() => {
      const graphDiv = document.querySelector('.js-plotly-plot') as unknown as {
        layout?: { paper_bgcolor?: string; plot_bgcolor?: string };
      };
      return {
        paper: graphDiv?.layout?.paper_bgcolor,
        plot: graphDiv?.layout?.plot_bgcolor,
      };
    });

  const waitForBackground = (expected: { paper: string; plot: string }) =>
    waitForValue(
      `plot background ${JSON.stringify(expected)}`,
      readBackground,
      expected,
      (actual, wanted) =>
        actual?.paper === wanted.paper && actual?.plot === wanted.plot,
      100,
      300,
    );

  const readColorScheme = async (): Promise<string> =>
    await getDriver().executeScript(() =>
      document.documentElement.getAttribute('data-mantine-color-scheme'),
    );

  /** Clicks one option of a segmented control, by its value. */
  const pickSegment = async (testId: string, value: string) => {
    const label = await getDriver().findElement(
      By.xpath(
        `//*[@data-testid="${testId}"]` +
          `//input[@value="${value}"]/following-sibling::label`,
      ),
    );
    await label.click();
  };

  /** Chooses the app appearance in its modal, from the header menu. */
  const setAppearance = async (colorScheme: string, background: string) => {
    await findCssElementAndClickIt('header-app-menu');
    await findCssElementAndClickIt('header-app-menu-appearance');
    await pickSegment('appearance-color-scheme', colorScheme);
    await pickSegment('appearance-plot-background', background);
    await findCssElementAndClickIt('preference-modal-save');
    await waitForValue(
      `color scheme ${colorScheme}`,
      readColorScheme,
      colorScheme,
      (actual, expected) => actual === expected,
      100,
      100,
    );
  };

  const openGlobalSection = () =>
    openCustomization(
      'visual-customization-access-button',
      'Global',
      'customization-plot-background',
    );

  before(async () => {
    await startApp();
    await waitForApi();
  });

  after(async () => {
    await stopApp();
  });

  beforeEach(async () => {
    await resetAppState();
  });

  afterEach(async () => {
    await resetAppState();
  });

  it('Should reverse the colour scale of a heatmap', async () => {
    await setupGrid({
      configName: 'Reverse',
      folders: FOLDERS_2D,
      leaves: [PSI],
    });
    await waitForValue(
      'colour scale drawn',
      readColorscale,
      null,
      (actual) => Array.isArray(actual) && actual.length > 1,
      100,
      300,
    );
    const scale = await readColorscale();

    await openCustomization(
      'visual-customization-access-button',
      'Heatmap',
      'customization-heatmap-reverse',
    );
    await findTextElementAndClickIt('Reverse');
    await saveCustomization();

    expect(
      (await getTestState()).active.dataPlot[0].plot[0].customPreferences
        ?.reverseColorscale,
    ).to.equal(true);
    await waitForValue(
      'colour scale reversed',
      async () => (await readColorscale())?.[0]?.[1],
      scale[scale.length - 1][1],
      (actual, expected) => actual === expected,
      100,
      300,
    );
    const reversed = await readColorscale();
    expect(reversed[reversed.length - 1][1]).to.equal(scale[0][1]);
  });

  it('Should draw 1D plots on white, and on the background a plot chooses', async () => {
    await setupGrid({
      configName: 'Background',
      folders: DISRUPTION_FOLDERS,
      leaves: [POWER_OHM],
    });
    await waitForBackground({ paper: WHITE, plot: WHITE });

    await openGlobalSection();
    await pickSegment('customization-plot-background', 'dark');
    await saveCustomization();

    expect((await getTestState()).active.dataPlot[0].plotBackground).to.equal(
      'dark',
    );
    await waitForBackground({ paper: DARK_PAPER, plot: DARK_PLOT });

    // Back to the user's default
    await openGlobalSection();
    await pickSegment('customization-plot-background', 'default');
    await saveCustomization();
    expect((await getTestState()).active.dataPlot[0].plotBackground).to.equal(
      undefined,
    );
    await waitForBackground({ paper: WHITE, plot: WHITE });
  });

  it('Should switch the app to dark, plots following, and save it', async () => {
    await setupGrid({
      configName: 'Dark',
      folders: DISRUPTION_FOLDERS,
      leaves: [POWER_OHM],
    });
    await waitForBackground({ paper: WHITE, plot: WHITE });

    try {
      await setAppearance('dark', 'auto');
      await waitForBackground({ paper: DARK_PAPER, plot: DARK_PLOT });

      const written: { path?: string; content?: string } =
        await getDriver().executeScript(() => {
          // Exposed by the preload script in E2E mode
          const stub = (
            window as unknown as {
              stubDataStorage?: {
                lastWrittenFilePath?: string;
                lastWrittenFileContent?: string;
              };
            }
          ).stubDataStorage;
          return {
            path: stub?.lastWrittenFilePath,
            content: stub?.lastWrittenFileContent,
          };
        });
      expect(written.path).to.match(/\/\.ibexConfig$/);
      expect(JSON.parse(written.content)).to.include({
        colorScheme: 'dark',
        defaultPlotBackground: 'auto',
      });

      // A default background of its own wins over the theme
      await setAppearance('dark', 'grey');
      await waitForBackground({ paper: WHITE, plot: '#c7c7c7' });
    } finally {
      await setAppearance('light', 'auto');
    }
    await waitForBackground({ paper: WHITE, plot: WHITE });
  });
});
