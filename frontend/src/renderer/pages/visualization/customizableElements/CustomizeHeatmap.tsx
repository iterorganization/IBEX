import {
  Checkbox,
  Group,
  NumberInput,
  SegmentedControl,
  Select,
  Stack,
  Switch,
  Text,
} from '@mantine/core';
import {
  ColorRangeMode,
  ContourColoring,
  CustomPreferences,
  DataGridPlot,
  DataPlotly,
} from '../../../types';
import { COLORSCALE_GROUPS } from '../../../utils/heatmap';

interface CustomizeHeatmapProps {
  customizedDataGrid: DataGridPlot;
  selectedPlot: DataPlotly | null;
  applyToAllHeatmap: boolean;
  setCustomizedDataGrid: React.Dispatch<React.SetStateAction<DataGridPlot>>;
  setApplyToAllHeatmap: React.Dispatch<React.SetStateAction<boolean>>;
}

const MAX_ISOLINES = 200;

export const CustomizeHeatmap = ({
  customizedDataGrid,
  selectedPlot,
  applyToAllHeatmap,
  setCustomizedDataGrid,
  setApplyToAllHeatmap,
}: CustomizeHeatmapProps) => {
  const preferences = selectedPlot?.customPreferences;
  const coloring: ContourColoring = preferences?.contourColoring ?? 'none';
  const showContours = coloring !== 'none';
  const rangeMode: ColorRangeMode = preferences?.colorRange ?? 'slice';

  const updatePreferences = (changes: Partial<CustomPreferences>) => {
    // New trace objects for the traces that change, and nothing deeper: the
    // payloads stay shared rather than deep-copied on every pick.
    setCustomizedDataGrid({
      ...customizedDataGrid,
      plot: customizedDataGrid.plot.map((plot) =>
        applyToAllHeatmap || plot.nodeUri === selectedPlot.nodeUri
          ? {
              ...plot,
              customPreferences: {
                ...plot.customPreferences,
                ...changes,
              },
            }
          : plot,
      ),
    });
  };

  return (
    <Stack>
      <Switch
        label="Force axis ratio (1:1)"
        checked={customizedDataGrid.forceXyRatio}
        onChange={(event) =>
          setCustomizedDataGrid({
            ...customizedDataGrid,
            forceXyRatio: event.currentTarget.checked,
          })
        }
      />
      <Checkbox
        checked={applyToAllHeatmap}
        onChange={(event) => setApplyToAllHeatmap(event.currentTarget.checked)}
        label="Apply to all plots"
      />
      <Group align="flex-end">
        <Select
          label="Colorscale"
          description="Customize the colorscale"
          placeholder="Customize the colorscale"
          data={COLORSCALE_GROUPS}
          value={preferences?.colorscale || 'Viridis'}
          onChange={(value) => updatePreferences({ colorscale: value })}
          maw={200}
        />
        <Switch
          mb={8}
          label="Reverse"
          data-testid="customization-heatmap-reverse"
          checked={preferences?.reverseColorscale ?? false}
          onChange={(event) =>
            updatePreferences({
              reverseColorscale: event.currentTarget.checked,
            })
          }
        />
        <Switch
          mb={8}
          label="Log scale"
          data-testid="customization-heatmap-log-scale"
          checked={preferences?.logScale ?? false}
          onChange={(event) =>
            updatePreferences({ logScale: event.currentTarget.checked })
          }
        />
      </Group>
      {preferences?.logScale && (
        <Text size="xs" c="dimmed" mt={-8}>
          Values of zero or below have no logarithm and are left blank.
        </Text>
      )}
      <Stack gap="xs">
        <Text fw={500} size="sm">
          Color range
        </Text>
        <SegmentedControl
          data-testid="customization-color-range"
          data={[
            { label: 'Slice', value: 'slice' },
            { label: 'All slices', value: 'all' },
            { label: 'Manual', value: 'manual' },
          ]}
          value={rangeMode}
          onChange={(value) =>
            updatePreferences({ colorRange: value as ColorRangeMode })
          }
          maw={340}
        />
        <Text size="xs" c="dimmed" mt={-4}>
          {rangeMode === 'slice'
            ? 'Colors and isolines rescale to each slice the sliders show.'
            : 'Colors and isolines keep their values while sliding; values ' +
              'outside the range take the color of its ends.'}
        </Text>
        <Group align="flex-end">
          {(
            [
              ['Min', 'colorMin', 'customization-color-min'],
              ['Max', 'colorMax', 'customization-color-max'],
            ] as const
          ).map(([label, key, testId]) => (
            <NumberInput
              key={key}
              label={label}
              placeholder="All slices"
              data-testid={testId}
              disabled={rangeMode !== 'manual'}
              value={preferences?.[key] ?? ''}
              onChange={(value) =>
                updatePreferences({
                  [key]: typeof value === 'number' ? value : undefined,
                })
              }
              maw={160}
            />
          ))}
        </Group>
        {rangeMode === 'manual' && (
          <Text size="xs" c="dimmed" mt={-4}>
            {preferences?.logScale
              ? 'Empty bounds, and bounds of zero or below, use the range of all slices.'
              : 'Empty bounds use the range of all slices.'}
          </Text>
        )}
      </Stack>
      <Stack gap="xs">
        <Text fw={500} size="sm">
          Isolines
        </Text>
        <SegmentedControl
          data-testid="customization-contour-coloring"
          data={[
            { label: 'None', value: 'none' },
            { label: 'Lines', value: 'lines' },
            { label: 'Fill', value: 'fill' },
            { label: 'Heatmap', value: 'heatmap' },
          ]}
          value={coloring}
          onChange={(value) =>
            updatePreferences({ contourColoring: value as ContourColoring })
          }
          maw={340}
        />
        <Group align="flex-end">
          <NumberInput
            label="Number of isolines"
            description="Empty: automatic"
            placeholder="Auto"
            data-testid="customization-contour-count"
            disabled={!showContours}
            min={1}
            max={MAX_ISOLINES}
            allowDecimal={false}
            allowNegative={false}
            clampBehavior="strict"
            value={preferences?.contourCount ?? ''}
            onChange={(value) =>
              updatePreferences({
                contourCount:
                  typeof value === 'number' && value >= 1 ? value : undefined,
              })
            }
            maw={200}
          />
          <NumberInput
            label="Line width"
            placeholder="0.5"
            data-testid="customization-contour-line-width"
            disabled={!showContours}
            min={0.5}
            max={5}
            step={0.5}
            decimalScale={1}
            allowNegative={false}
            clampBehavior="strict"
            value={preferences?.contourLineWidth ?? ''}
            onChange={(value) =>
              updatePreferences({
                contourLineWidth: typeof value === 'number' ? value : undefined,
              })
            }
            maw={120}
          />
        </Group>
        <Switch
          label="Show isoline labels"
          data-testid="customization-contour-labels"
          disabled={!showContours}
          checked={preferences?.contourLabels ?? false}
          onChange={(event) =>
            updatePreferences({ contourLabels: event.currentTarget.checked })
          }
        />
      </Stack>
    </Stack>
  );
};
