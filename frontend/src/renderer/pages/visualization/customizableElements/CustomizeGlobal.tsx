import {
  Group,
  SegmentedControl,
  Select,
  Stack,
  Switch,
  Text,
  TextInput,
} from '@mantine/core';
import { DataGridPlot } from '../../../types';
import { PlotBackgroundSetting } from '../../../utils/plotTheme';
import { axisVector, lineVector } from '../../../derive/vectors';

interface CustomizeGlobalProps {
  customizedDataGrid: DataGridPlot;
  setCustomizedDataGrid: React.Dispatch<React.SetStateAction<DataGridPlot>>;
}
export const CustomizeGlobal = ({
  customizedDataGrid,
  setCustomizedDataGrid,
}: CustomizeGlobalProps) => {
  // Which axis types are offered follows what is actually drawn, so the types
  // are read off the derived vectors rather than off the grid.
  const coordinates = customizedDataGrid.coordinates ?? [];
  const typeOfXData = typeof axisVector(coordinates, 0)?.[0] as
    | 'string'
    | 'number';
  const typeOfYData = typeof lineVector(
    customizedDataGrid.plot[0]?.yData,
    coordinates,
  )?.[0] as 'string' | 'number';
  const typeOfY2Data = typeof lineVector(
    customizedDataGrid.plot.find((p) => p.yaxis === 'y2')?.yData,
    coordinates,
  )?.[0] as 'string' | 'number';

  const checkTypesToDisable = (
    typeOfData: 'string' | 'number',
    selectableType: 'category' | 'linear' | 'log',
  ) => {
    if (typeOfData === 'string') {
      return selectableType === 'category' ? false : true;
    } else {
      return selectableType !== 'category' ? false : true;
    }
  };

  const getSelectableData = (typeOfAxisData: 'string' | 'number') => {
    return [
      {
        value: 'category',
        label: 'category',
        disabled: checkTypesToDisable(typeOfAxisData, 'category'),
      },
      {
        value: 'linear',
        label: 'linear',
        disabled: checkTypesToDisable(typeOfAxisData, 'linear'),
      },
      {
        value: 'log',
        label: 'log',
        disabled: checkTypesToDisable(typeOfAxisData, 'log'),
      },
    ];
  };
  return (
    <Stack>
      <TextInput
        label="Title"
        description="Customize the title"
        placeholder="Enter the title"
        value={customizedDataGrid?.title || ''}
        onChange={(form) =>
          setCustomizedDataGrid({
            ...customizedDataGrid,
            title: form.currentTarget.value,
          })
        }
      />

      <Group>
        <Select
          label="Type of x axis"
          description="Customize the type of x axis"
          placeholder="Customize the type of x axis"
          data={getSelectableData(typeOfXData)}
          value={
            customizedDataGrid?.xAxisData?.type ||
            getSelectableData(typeOfXData).find((el) => el.disabled === false)
              .value
          }
          onChange={(value) =>
            value &&
            setCustomizedDataGrid({
              ...customizedDataGrid,
              xAxisData: { ...customizedDataGrid.xAxisData, type: value },
            })
          }
          maw={200}
        />
        <Select
          label="Type of y axis"
          description="Customize the type of y axis"
          placeholder="Customize the type of y axis"
          data={getSelectableData(typeOfYData)}
          value={
            customizedDataGrid?.yAxisData?.type ||
            getSelectableData(typeOfYData).find((el) => el.disabled === false)
              .value
          }
          onChange={(value) =>
            value &&
            setCustomizedDataGrid({
              ...customizedDataGrid,
              yAxisData: { ...customizedDataGrid.yAxisData, type: value },
            })
          }
          maw={200}
        />
        {customizedDataGrid?.y2AxisData && (
          <Select
            label="Type of y2 axis"
            description="Customize the type of y2 axis"
            placeholder="Customize the type of y2 axis"
            data={getSelectableData(typeOfY2Data)}
            value={
              customizedDataGrid?.y2AxisData?.type ||
              getSelectableData(typeOfY2Data).find(
                (el) => el.disabled === false,
              ).value
            }
            onChange={(value) =>
              value &&
              setCustomizedDataGrid({
                ...customizedDataGrid,
                y2AxisData: { ...customizedDataGrid.y2AxisData, type: value },
              })
            }
            maw={200}
          />
        )}
      </Group>

      <Switch
        label="Display the grid"
        checked={customizedDataGrid.displayGrid}
        onChange={(event) =>
          setCustomizedDataGrid({
            ...customizedDataGrid,
            displayGrid: event.currentTarget.checked,
          })
        }
      />

      <Stack gap={4}>
        <Text fw={500} size="sm">
          Background
        </Text>
        <SegmentedControl
          data-testid="customization-plot-background"
          data={[
            { label: 'Default', value: 'default' },
            { label: 'White', value: 'white' },
            { label: 'Grey', value: 'grey' },
            { label: 'Dark', value: 'dark' },
          ]}
          value={customizedDataGrid.plotBackground ?? 'default'}
          onChange={(value) =>
            setCustomizedDataGrid({
              ...customizedDataGrid,
              plotBackground:
                value === 'default'
                  ? undefined
                  : (value as PlotBackgroundSetting),
            })
          }
          maw={340}
        />
        <Text size="xs" c="dimmed">
          Default follows the plot background chosen in Appearance.
        </Text>
      </Stack>
    </Stack>
  );
};
