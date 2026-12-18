import {
  ActionIcon,
  Box,
  Button,
  Center,
  ComboboxData,
  Container,
  Divider,
  Group,
  Image,
  Loader,
  Menu,
  Select,
  Title,
  Tooltip,
} from '@mantine/core';
import logoPath from '../../assets/imas_extra.png';
import { Configuration } from 'src/renderer/types';
import {
  IconChevronDown,
  IconPlus,
  IconCircleFilled,
  IconMenu2,
  IconPencil,
  IconStar,
  IconStarFilled,
} from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import { LaunchDirectoryMenu } from '../launchDirectory';
import { updateIbexConfig, fetchInfoVersion, useIsBusy } from '../../utils';

/**
 * Spins while the app is waiting on something - a request, a configuration
 * being loaded, a plot being built. Its box keeps its width when empty so the
 * header does not shift as it comes and goes.
 */
function BusyIndicator() {
  const busy = useIsBusy();
  return (
    <Box w={24} mt="lg">
      {busy && (
        <Loader size="sm" data-testid="busy-indicator" aria-label="Loading" />
      )}
    </Box>
  );
}

interface HeaderProps {
  active: Configuration;
  configurations: ComboboxData;
  handleAddConfiguration: () => void;
  handleRemoveConfiguration: () => void;
  handleRenameConfiguration: () => void;
  handleSaveConfiguration: () => void;
  handleSaveConfigurationAs: () => void;
  handleLoadConfiguration: (path?: string) => void;
  handleSelectConfiguration: (value: string) => void;
  handleAddTree: () => void;
  handleOpenTemplateFolders: () => void;
  handleOpenAppearance: () => void;
  defaultConfigPath: string;
  setDefaultConfigPath: (value: string) => void;
}

export const Header = ({
  active,
  configurations,
  handleAddConfiguration,
  handleRemoveConfiguration,
  handleRenameConfiguration,
  handleSaveConfiguration,
  handleSaveConfigurationAs,
  handleLoadConfiguration,
  handleSelectConfiguration,
  handleAddTree,
  handleOpenTemplateFolders,
  handleOpenAppearance,
  defaultConfigPath,
  setDefaultConfigPath,
}: HeaderProps) => {
  const [isServerResponding, setIsServerResponding] = useState(true);
  const [appVersion, setAppVersion] = useState('');

  const configurationButtons = (
    <Group>
      <Button
        onClick={handleAddConfiguration}
        data-testid="header-add-configuration"
        variant="outline"
      >
        Add
      </Button>
      <LaunchDirectoryMenu
        kind="configs"
        onSelect={handleLoadConfiguration}
        testId="header-load-menu"
        target={
          <Button
            data-testid="header-load-configuration"
            variant="outline"
            rightSection={<IconChevronDown size={16} />}
          >
            Load
          </Button>
        }
      >
        <Menu.Item
          onClick={() => handleLoadConfiguration()}
          data-testid="header-load-browse"
        >
          Browse…
        </Menu.Item>
      </LaunchDirectoryMenu>
      <Button
        onClick={handleSaveConfiguration}
        disabled={configurations.length === 0 || active?.saved}
        data-testid="header-save-configuration"
      >
        Save
      </Button>
      <Button
        onClick={handleSaveConfigurationAs}
        disabled={!active}
        variant="outline"
        data-testid="header-save-as-configuration"
      >
        Save as…
      </Button>
      <Button
        onClick={handleRemoveConfiguration}
        disabled={configurations.length === 0}
        variant="outline"
        color="red"
        data-testid="header-delete-configuration"
      >
        Delete
      </Button>
    </Group>
  );

  const visualisationButtons = (
    <Group justify="flex-end">
      <Button
        onClick={handleAddTree}
        leftSection={<IconPlus size={20} />}
        disabled={!active}
      >
        Select URIs
      </Button>
    </Group>
  );

  const serverStatus = (
    <Group>
      <Tooltip openDelay={300} label="Server status">
        <IconCircleFilled
          size={20}
          color={isServerResponding ? 'green' : 'red'}
        />
      </Tooltip>
    </Group>
  );

  const appMenu = (
    <Menu position="bottom-end" withinPortal>
      <Menu.Target>
        <ActionIcon
          variant="subtle"
          aria-label="Menu"
          data-testid="header-app-menu"
        >
          <IconMenu2 size={20} />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item
          onClick={handleOpenTemplateFolders}
          data-testid="header-app-menu-template-folders"
        >
          Template folders…
        </Menu.Item>
        <Menu.Item
          onClick={handleOpenAppearance}
          data-testid="header-app-menu-appearance"
        >
          Appearance…
        </Menu.Item>
        <Menu.Divider />
        <Menu.Item onClick={() => window.api.openHelpLink('docs')}>
          Documentation
        </Menu.Item>
        <Menu.Item onClick={() => window.api.openHelpLink('issues')}>
          Report an issue
        </Menu.Item>
        <Menu.Divider />
        <Menu.Label data-testid="header-app-menu-version">
          IBEX {appVersion}
        </Menu.Label>
      </Menu.Dropdown>
    </Menu>
  );

  useEffect(() => {
    window.api.getAppVersion().then(setAppVersion);
  }, []);

  useEffect(() => {
    const fetchVersion = async () => {
      try {
        const timeoutId = window.setTimeout(() => {
          setIsServerResponding(false); // Timeout of 5 seconds
        }, 5000);
        await fetchInfoVersion();
        clearTimeout(timeoutId);
        setIsServerResponding(true);
      } catch (error) {
        console.error('Error checking server status:', error);
        setIsServerResponding(false);
      }
    };
    const interval = window.setInterval(fetchVersion, 10000); // Check server status each 10 seconds
    return () => clearInterval(interval);
  }, []);

  const updateDefaultConfiguration = async () => {
    const path = defaultConfigPath === active?.path ? '' : (active?.path ?? '');
    updateIbexConfig({ defaultConfigPath: path });
    setDefaultConfigPath(path);
  };

  return (
    <Container fluid p={5}>
      <Group justify="space-between">
        <Group>
          <Center px={10}>
            <Image src={logoPath} alt="logo" width={35} height={35} />
            <Title order={2} fw="bold" ml={2}>
              Ibex Tool
            </Title>
          </Center>
          <Select
            w="15vw"
            maw="195px"
            data-testid="header-select-configuration"
            size="xs"
            key={active?.name || 'default'}
            placeholder="Configuration"
            data={configurations}
            value={active?.name}
            disabled={configurations?.length <= 0}
            label="Configurations"
            onChange={handleSelectConfiguration}
            leftSection={
              active?.path && (
                <Tooltip
                  openDelay={300}
                  label={
                    defaultConfigPath === active?.path
                      ? 'No longer set as default configuration.'
                      : 'Set as default configuration.'
                  }
                  position="top-start"
                  disabled={!active?.path}
                >
                  <ActionIcon
                    variant="transparent"
                    onClick={updateDefaultConfiguration}
                    disabled={!active?.path}
                  >
                    {defaultConfigPath === active?.path ? (
                      <IconStarFilled size={16} />
                    ) : (
                      <IconStar size={16} />
                    )}
                  </ActionIcon>
                </Tooltip>
              )
            }
            inputContainer={(children) => (
              <Tooltip
                openDelay={300}
                label="Select configuration to set as current configuration."
                position="top-start"
                disabled={configurations?.length <= 0}
              >
                {children}
              </Tooltip>
            )}
          />
          <Tooltip openDelay={300} label="Rename configuration">
            <ActionIcon
              mt="lg"
              variant="subtle"
              onClick={handleRenameConfiguration}
              disabled={!active}
              aria-label="Rename configuration"
              data-testid="header-rename-configuration"
            >
              <IconPencil size={18} />
            </ActionIcon>
          </Tooltip>
          <BusyIndicator />
        </Group>
        <Group p={12}>
          {configurationButtons}
          <Divider orientation="vertical" />
          {visualisationButtons}
          <Divider orientation="vertical" />
          {serverStatus}
          {appMenu}
        </Group>
      </Group>
    </Container>
  );
};
