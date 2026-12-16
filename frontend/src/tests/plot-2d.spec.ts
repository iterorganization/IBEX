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
  findTextElementAndClickIt,
  openCustomization,
  resetAppState,
  saveCustomization,
  setupGrid,
  waitForValue,
  writeTextInCssElement,
} from './utils';
import '../config/bridge';

/**
 * UI Test Suite for the isolines and the log scale of 2D plots.
 *
 * Isolines are an option of the heatmap, off by default. Their number is
 * exact: IBEX gives Plotly explicit levels, since Plotly's own `ncontours` is
 * only an upper bound.
 */
describe('UI Tests for 2D plot isolines and log scale', function () {
  this.timeout(300000);

  const PROFILES_2D = 'equilibrium:0/time_slice[:]/profiles_2d[:]';
  const FOLDERS = [
    'equilibrium:0/',
    'equilibrium:0/time_slice[:]/',
    `${PROFILES_2D}/`,
  ];
  const PSI = `${PROFILES_2D}/psi`;
  // psi is <= 0 everywhere in the fixture, so it has no logarithm at all. The
  // positive part of b_field_r (about 1e-3 to 0.85) gives a log scale with
  // blank cells and values below 1, whose log10 is negative.
  const B_FIELD_R = `${PROFILES_2D}/b_field_r`;

  type Trace2D = {
    type?: string;
    autocontour?: boolean;
    contours?: {
      start?: number;
      end?: number;
      size?: number;
      coloring?: string;
      showlabels?: boolean;
    };
    colorbar?: {
      tickmode?: string;
      tickvals?: number[];
      ticktext?: string[];
    };
    hovertemplate?: string;
    hasCustomdata?: boolean;
  };

  /** The 2D trace as handed to Plotly. */
  const read2DTrace = async (): Promise<Trace2D> =>
    await getDriver().executeScript(() => {
      const graphDiv = document.querySelector('.js-plotly-plot') as unknown as {
        data?: (Trace2D & { customdata?: unknown })[];
      };
      const trace = graphDiv?.data?.[0];
      return trace
        ? {
            type: trace.type,
            autocontour: trace.autocontour,
            contours: { ...trace.contours },
            colorbar: { ...trace.colorbar },
            hovertemplate: trace.hovertemplate,
            hasCustomdata: Array.isArray(trace.customdata),
          }
        : null;
    });

  const waitForTraceType = (type: string) =>
    waitForValue(
      `2D trace drawn as ${type}`,
      async () => (await read2DTrace())?.type,
      type,
      (actual, expected) => actual === expected,
      100,
      300,
    );

  /** Clicks one option of the isolines segmented control. */
  const pickColoring = async (value: string) => {
    const label = await getDriver().findElement(
      By.xpath(
        `//*[@data-testid="customization-contour-coloring"]` +
          `//input[@value="${value}"]/following-sibling::label`,
      ),
    );
    await label.click();
  };

  const openHeatmapSection = () =>
    openCustomization(
      'visual-customization-access-button',
      'Heatmap',
      'customization-contour-coloring',
    );

  const levelCount = ({ start, end, size }: Trace2D['contours']) =>
    Math.round((end - start) / size) + 1;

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

  it('Should add exactly the requested isolines to the heatmap, and remove them', async () => {
    await setupGrid({
      configName: 'Isolines',
      folders: FOLDERS,
      leaves: [PSI],
    });

    // A plain heatmap by default
    await waitForTraceType('heatmap');

    await openHeatmapSection();
    await pickColoring('lines');
    await writeTextInCssElement('customization-contour-count', '10', true);
    await findTextElementAndClickIt('Show isoline labels');
    await saveCustomization();

    const preferences = (await getTestState()).active.dataPlot[0].plot[0]
      .customPreferences;
    expect(preferences?.contourColoring).to.equal('lines');
    expect(preferences?.contourCount).to.equal(10);
    expect(preferences?.contourLabels).to.equal(true);

    await waitForTraceType('contour');
    const trace = await read2DTrace();
    expect(trace.autocontour).to.equal(false);
    expect(levelCount(trace.contours)).to.equal(10);
    expect(trace.contours.showlabels).to.equal(true);
    expect(trace.contours.coloring).to.equal('lines');

    // "None" goes back to the plain heatmap
    await openHeatmapSection();
    await pickColoring('none');
    await saveCustomization();
    await waitForTraceType('heatmap');
  });

  it('Should colour the heatmap on a log scale and hover the values themselves', async () => {
    await setupGrid({
      configName: 'Log scale',
      folders: FOLDERS,
      leaves: [B_FIELD_R],
    });
    await waitForTraceType('heatmap');
    expect((await read2DTrace()).hasCustomdata).to.equal(false);

    await openHeatmapSection();
    await findTextElementAndClickIt('Log scale');
    await saveCustomization();

    expect(
      (await getTestState()).active.dataPlot[0].plot[0].customPreferences
        ?.logScale,
    ).to.equal(true);
    await waitForValue(
      'Hover reads the original values',
      async () => (await read2DTrace())?.hasCustomdata,
      true,
      (actual, expected) => actual === expected,
      100,
      300,
    );
    expect((await read2DTrace()).hovertemplate).to.contain('%{customdata');

    // Isoline labels are written from the colorbar ticks: these must sit on
    // the levels and read the values, never their (negative) log10
    await openHeatmapSection();
    await pickColoring('lines');
    await writeTextInCssElement('customization-contour-count', '13', true);
    await findTextElementAndClickIt('Show isoline labels');
    await saveCustomization();
    await waitForTraceType('contour');

    const { contours, colorbar } = await read2DTrace();
    expect(contours.showlabels).to.equal(true);
    expect(colorbar.tickmode).to.equal('array');
    expect(colorbar.tickvals).to.have.length(13);
    colorbar.tickvals.forEach((tick, i) =>
      expect(tick).to.be.closeTo(contours.start + i * contours.size, 1e-9),
    );
    colorbar.ticktext.forEach((text) => expect(text).not.to.match(/^-/));
  });
});
