import type { PlotBackgroundSetting } from '../utils/plotTheme';
import { Data } from 'plotly.js';
import { Layout } from 'react-grid-layout';
import { NodeInfoTypeEnum } from './nodes';

export interface Axis {
  name: string;
  unit: string;
  path?: string;
  type?: string;
}

export type Complex = {
  r: number;
  i: number;
};

export type AxisData =
  | (number | string | Complex)[][][][]
  | (number | string | Complex)[][][]
  | (number | string | Complex)[][]
  | (number | string | Complex)[];

export interface BaseCoordinates {
  axeIndex: number;
  path: string;
  target: string;
  valueIndex: number;
  range?: [number, number];
  rangeValues?: [number, number] | [string, string];
}

export interface Coordinates extends BaseCoordinates {
  name: string;
  shape: number[] | 'irregular';
  coord_dependencies: string[];
  data: AxisData;
  /** Registry key for `data`. See `stores/payloadRegistry.ts`. */
  dataRef?: string;
  unit?: string;
}

export type OperationKind = 'unary' | 'signal';

/**
 * Scalar operation: the value is a constant applied to every data point.
 * `kind` is optional because configurations saved before the "Data operations"
 * panel store unary rows without it.
 */
export type UnaryOperation = {
  kind?: 'unary';
  type: string | null;
  value: number;
};

/**
 * Signal operation: the value is the nodeUri of another plot of the same grid,
 * combined point by point with the edited plot.
 */
export type SignalOperation = {
  kind: 'signal';
  type: string | null;
  value: string | null;
};

export type DataOperation = UnaryOperation | SignalOperation;

export type SmoothingParams = {
  smoothing_method: string;
  gaussian_smoothing_sigma?: number;
  savgol_smoothing_window_length?: number;
  savgol_smoothing_polyorder?: number;
  savgol_smoothing_deriv?: number;
  savgol_smoothing_delta?: number;
  savgol_smoothing_mode?: string;
  savgol_smoothing_cval?: number;
};

export interface BaseDataPlotly {
  nodeUri: string;
  labelUri: string;
  yaxis?: string;
  customPreferences?: CustomPreferences;
  line?: PlotLine;
  mode?: string;
  smoothing?: SmoothingParams;
  operations?: DataOperation[];
}

export type Geometry = {
  type: 'scatter';
  mode: 'lines';
  x: number[];
  y: number[];
  line: GeometryLine;
  geometry_node: string;
  nodeUris: string[];
  name: string;
  legendgroup: string;
  showlegend: boolean;
  fill?: 'toself';
};

type GeometryLine = {
  color: string;
  width: number;
};

export type DataPlotly = BaseDataPlotly &
  Data & {
    /**
     * The drawn vectors. Derived from `yData` and the grid's cursor, never
     * stored: see `derive/vectors.ts`. They are declared here because the
     * render path and the e2e projection both build trace objects that carry
     * them - a grid in the store does not.
     */
    x?: (string | number)[];
    y?: (string | number)[];
    yData: AxisData;
    /** Registry key for `yData`. See `stores/payloadRegistry.ts`. */
    yDataRef?: string;
    unit: string;
    error_bands?: ErrorBandData[];
    path?: string;
    dimensions?: number;
    shape?: number[];
    description?: string;
    hovertemplate?: string;
    customdata?: Datum[] | Datum[][];
    connectgaps?: boolean;
  };

export type Datum = string | number | Date;

export type ErrorBandData = {
  path: string;
  yData: AxisData;
  /** Registry key for `yData`. See `stores/payloadRegistry.ts`. */
  yDataRef?: string;
  /** Derived, like `DataPlotly.y`. Not stored. */
  array?: Datum[];
};

/** How isolines are drawn over a 2D plot; 'none' is a plain heatmap. */
export type ContourColoring = 'none' | 'lines' | 'fill' | 'heatmap';

/**
 * What the colours (and isoline levels) of a 2D plot span: the slice shown,
 * every slice of the payload, or bounds typed by the user.
 */
export type ColorRangeMode = 'slice' | 'all' | 'manual';

export type CustomPreferences = {
  colorscale?: string;
  /** Run the colour scale the other way (high values take its first colour). */
  reverseColorscale?: boolean;
  /** Colour the values on a log10 scale; values <= 0 are left blank. */
  logScale?: boolean;
  /** Unset is 'none': a plain heatmap without isolines. */
  contourColoring?: ContourColoring;
  /** Exact number of isolines; unset lets Plotly choose its levels. */
  contourCount?: number;
  /** Write each isoline's value on it. */
  contourLabels?: boolean;
  contourLineWidth?: number;
  /** Unset is 'slice': colours rescale to each slice the sliders show. */
  colorRange?: ColorRangeMode;
  /** Bounds of the 'manual' range, in data units; unset uses all slices. */
  colorMin?: number;
  colorMax?: number;
};

export type PlotLine = {
  color?: string;
  shape?: string;
};

export interface BaseDataGridPlot {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  isTitleOverwritten: boolean;
  displayErrorBand: boolean;
  displayGrid: boolean;
  forceXyRatio: boolean;
  /** What the plot is drawn on; unset takes the user's default background. */
  plotBackground?: PlotBackgroundSetting;
  synchronizedGrids: synchronizedList;
  downsampled_method?: string;
  downsampled_size?: number;
  interpolated_method?: string;
  xAxisData?: Axis;
  yAxisData?: Axis;
  y2AxisData?: Axis;
}

export interface DataGridPlot extends Layout, BaseDataGridPlot {
  plot: DataPlotly[];
  dataType?: NodeInfoTypeEnum;
  coordinates?: Coordinates[];
  downsampled_method?: string;
  downsampled_size?: number;
  selectedPlotMode?: PlotType;
  geometries: Geometry[];
  is_geometry_node: boolean;
}

export interface DataGridPlotToSave extends BaseDataGridPlot {
  dataType: NodeInfoTypeEnum;
  plot: BaseDataPlotly[];
  coordinates: BaseCoordinates[];
  is_geometry_node: boolean;
  geometries: Partial<Geometry>[];
}

export type synchronizedList = {
  color: string;
  list: string[];
};

export type PlotType = '1D' | 'Heatmap';

export type GeometryInfos = {
  geometry_node: string;
  parameters: string[];
};

export type GeometryInfosResponse = {
  outline_nodes: GeometryInfos[];
};
