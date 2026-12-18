import { expect } from 'chai';
import { mergeIbexConfig } from './ibexConfig';

describe('mergeIbexConfig', () => {
  it('keeps the stored preferences that do not change', () => {
    const stored = {
      defaultConfigPath: '/a.json',
      templateFolders: ['/t'],
      colorScheme: 'dark' as const,
      defaultPlotBackground: 'grey' as const,
    };
    expect(
      mergeIbexConfig(stored, { defaultConfigPath: '/b.json' }),
    ).to.deep.equal({ ...stored, defaultConfigPath: '/b.json' });
    expect(mergeIbexConfig(stored, { templateFolders: [] })).to.deep.equal({
      ...stored,
      templateFolders: [],
    });
  });

  it('fills what nothing gives with the defaults', () => {
    expect(mergeIbexConfig(null, { colorScheme: 'dark' })).to.deep.equal({
      defaultConfigPath: '',
      templateFolders: [],
      colorScheme: 'dark',
    });
  });
});
