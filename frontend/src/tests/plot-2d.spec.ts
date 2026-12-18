import { expect } from 'chai';
import { By, Key } from 'selenium-webdriver';
import {
  getDriver,
  getTestState,
  setTestState,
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
  // blank cells and values below 1, whose log10 is negative. Its maximum also
  // differs on each of the 3 time slices (0.813, 0.823, 0.847), while psi's
  // range hardly moves.
  const B_FIELD_R = `${PROFILES_2D}/b_field_r`;
  // b_field_r over all 3 time slices
  const B_FIELD_R_RANGE = { min: -0.891418, max: 0.846817 };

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
    zauto?: boolean;
    zmin?: number;
    zmax?: number;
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
            zauto: trace.zauto,
            zmin: trace.zmin,
            zmax: trace.zmax,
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

  /** Clicks one option of a segmented control of the Heatmap section. */
  const pickSegment = async (testId: string, value: string) => {
    const label = await getDriver().findElement(
      By.xpath(
        `//*[@data-testid="${testId}"]` +
          `//input[@value="${value}"]/following-sibling::label`,
      ),
    );
    await label.click();
  };
  const pickColoring = (value: string) =>
    pickSegment('customization-contour-coloring', value);
  const pickColorRange = (value: string) =>
    pickSegment('customization-color-range', value);

  /** The time cursor of the first grid. */
  const timeCursor = async () =>
    (await getTestState()).active.dataPlot[0].coordinates.find(
      (coord) => coord.name === 'time',
    ).valueIndex;

  /**
   * Steps the time slider of the first grid the way a user does, and returns
   * where its cursor ended up: focusing the control is itself a pointer event,
   * so the step it lands on is the browser's to decide, not the spec's.
   */
  const stepTimeSlider = async (key: string) => {
    const gridId = (await getTestState()).active.dataPlot[0].i;
    // Sliders are operable only while their grid is being edited
    await setTestState({ editingGridId: gridId } as never);
    await waitForValue(
      'grid in edit mode',
      async () => (await getTestState()).editingGridId,
      gridId,
    );
    const slider = await getDriver().findElement(
      By.css(`[data-testid="grid-${gridId}"] [data-testid="slider-time"]`),
    );
    await slider.sendKeys(key);
    await getDriver().sleep(600);
    return timeCursor();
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

  it('Should keep the colours and isolines of all slices while sliding', async () => {
    await setupGrid({
      configName: 'Color range',
      folders: FOLDERS,
      leaves: [B_FIELD_R],
    });
    await waitForTraceType('heatmap');

    await openHeatmapSection();
    await pickColoring('lines');
    await writeTextInCssElement('customization-contour-count', '9', true);
    await saveCustomization();
    await waitForTraceType('contour');

    // By default the colours and levels follow the slice shown
    const perSlice = await read2DTrace();
    expect(perSlice.zauto).to.not.equal(false);
    const startCursor = await timeCursor();
    const moved = await stepTimeSlider(Key.ARROW_UP);
    expect(moved, 'the slider must have somewhere to go').to.not.equal(
      startCursor,
    );
    await waitForValue(
      'isolines rebuilt for the new slice',
      async () => (await read2DTrace()).contours.size,
      perSlice.contours.size,
      (actual, expected) => actual !== expected,
      100,
      300,
    );

    // "All slices" fixes the range of every slice of the payload
    await openHeatmapSection();
    await pickColorRange('all');
    await saveCustomization();
    expect(
      (await getTestState()).active.dataPlot[0].plot[0].customPreferences
        ?.colorRange,
    ).to.equal('all');
    await waitForValue(
      'colour range fixed',
      async () => (await read2DTrace()).zauto,
      false,
    );
    const fixed = await read2DTrace();
    expect(fixed.zmin).to.be.closeTo(B_FIELD_R_RANGE.min, 1e-5);
    expect(fixed.zmax).to.be.closeTo(B_FIELD_R_RANGE.max, 1e-5);
    expect(levelCount(fixed.contours)).to.equal(9);
    expect(fixed.contours.size).to.be.closeTo(
      (fixed.zmax - fixed.zmin) / 10,
      1e-12,
    );

    // ... which no slider position changes
    const before = await timeCursor();
    const after = await stepTimeSlider(
      before === 0 ? Key.ARROW_UP : Key.ARROW_DOWN,
    );
    expect(after, 'the slider must have moved').to.not.equal(before);
    const slid = await read2DTrace();
    expect(slid.zmin).to.equal(fixed.zmin);
    expect(slid.zmax).to.equal(fixed.zmax);
    expect(slid.contours.start).to.equal(fixed.contours.start);
    expect(slid.contours.size).to.equal(fixed.contours.size);

    // "Manual" takes the bounds typed, the levels spread between them
    await openHeatmapSection();
    await pickColorRange('manual');
    await writeTextInCssElement('customization-color-min', '-0.5', true);
    await writeTextInCssElement('customization-color-max', '0.5', true);
    await saveCustomization();
    await waitForValue(
      'manual colour range',
      async () => (await read2DTrace()).zmax,
      0.5,
    );
    const manual = await read2DTrace();
    expect(manual.zmin).to.equal(-0.5);
    expect(manual.contours.start).to.be.closeTo(-0.4, 1e-12);
    expect(manual.contours.size).to.be.closeTo(0.1, 1e-12);

    // "Slice" lets the colours follow the slice again
    await openHeatmapSection();
    await pickColorRange('slice');
    await saveCustomization();
    await waitForValue(
      'colour range follows the slice',
      async () => (await read2DTrace()).zauto,
      undefined,
      // WebDriver returns an unset value as null
      (actual) => actual == null,
    );
  });
});
