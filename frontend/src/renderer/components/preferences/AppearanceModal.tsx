import { SegmentedControl, Stack, Text } from '@mantine/core';
import { useEffect, useState } from 'react';
import { useIbexStore } from '../../stores';
import { updateIbexConfig } from '../../utils/userPreferences';
import {
  Appearance,
  AppColorScheme,
  DefaultPlotBackground,
} from '../../utils/plotTheme';
import { PreferenceModal } from './PreferenceModal';

interface AppearanceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * The app colour scheme and the background plots take unless they choose
 * their own. Nothing changes until Save, which also writes them to
 * `~/.ibexConfig`.
 */
export function AppearanceModal({ isOpen, onClose }: AppearanceModalProps) {
  const appearance = useIbexStore((state) => state.appearance);
  const setAppearance = useIbexStore((state) => state.setAppearance);
  const [draft, setDraft] = useState<Appearance>(appearance);

  // Each opening starts from what is applied, not from a cancelled draft
  useEffect(() => {
    if (isOpen) setDraft(appearance);
  }, [isOpen]);

  const save = () => {
    setAppearance(draft);
    updateIbexConfig({
      colorScheme: draft.colorScheme,
      defaultPlotBackground: draft.defaultPlotBackground,
    });
    onClose();
  };

  return (
    <PreferenceModal
      isOpen={isOpen}
      titleModal="Appearance"
      onClose={onClose}
      handleSavePreferences={save}
      contentComponent={
        <Stack miw={380}>
          <Stack gap={4}>
            <Text fw={500} size="sm">
              Theme
            </Text>
            <SegmentedControl
              data-testid="appearance-color-scheme"
              data={[
                { label: 'Light', value: 'light' },
                { label: 'Dark', value: 'dark' },
              ]}
              value={draft.colorScheme}
              onChange={(value) =>
                setDraft({ ...draft, colorScheme: value as AppColorScheme })
              }
            />
          </Stack>
          <Stack gap={4}>
            <Text fw={500} size="sm">
              Default plot background
            </Text>
            <SegmentedControl
              data-testid="appearance-plot-background"
              data={[
                { label: 'Follow theme', value: 'auto' },
                { label: 'White', value: 'white' },
                { label: 'Grey', value: 'grey' },
                { label: 'Dark', value: 'dark' },
              ]}
              value={draft.defaultPlotBackground}
              onChange={(value) =>
                setDraft({
                  ...draft,
                  defaultPlotBackground: value as DefaultPlotBackground,
                })
              }
            />
            <Text size="xs" c="dimmed">
              A plot can choose its own background in its customization.
            </Text>
          </Stack>
        </Stack>
      }
    />
  );
}
