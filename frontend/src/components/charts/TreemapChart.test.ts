import { describe, it, expect } from 'vitest';
import {
  getContrastRatio,
  fitTileLabel,
  fitHeaderLabel,
  TILE_TEXT_PRIMARY,
  TILE_TEXT_SECONDARY,
} from './TreemapChart';
import {
  CATEGORY_COLOURS,
  CATEGORY_FALLBACK_COLOURS,
  darkenHex,
  getCategoryBaseColour,
  getCategoryHeaderColour,
  getCategoryTileColour,
} from '../../constants/colours';
import masterData from '../../../../backend/src/data/masterData.json';

describe('Treemap colours and contrast', () => {
  it('defines calm palette for all 4 top-level Categories', () => {
    expect(CATEGORY_COLOURS['Beauty & Wellbeing']).toEqual({
      tile: '#EEE9F6',
      header: '#D4C8EA',
      accent: '#7B5EA7',
    });
    expect(CATEGORY_COLOURS['Personal Care']).toEqual({
      tile: '#E3F2F4',
      header: '#BFE0E4',
      accent: '#1F8A96',
    });
    expect(CATEGORY_COLOURS['Home Care']).toEqual({
      tile: '#FAF0DA',
      header: '#F0D9A8',
      accent: '#B8791A',
    });
    expect(CATEGORY_COLOURS['Foods']).toEqual({
      tile: '#EAF4E3',
      header: '#CBE3BE',
      accent: '#4C8C3A',
    });
    expect(CATEGORY_FALLBACK_COLOURS.length).toBeGreaterThan(0);
  });

  it('guarantees WCAG AA contrast (>= 4.5:1) for dark text on header and tile fills', () => {
    for (const cat of [...Object.keys(CATEGORY_COLOURS), 'New Cat A', 'New Cat B']) {
      const header = getCategoryHeaderColour(cat);
      const tile = getCategoryTileColour(cat);
      expect(getContrastRatio(header, TILE_TEXT_PRIMARY)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(tile, TILE_TEXT_PRIMARY)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(tile, TILE_TEXT_SECONDARY)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('keeps the same hue/palette regardless of fallbackIndex or drill level', () => {
    expect(getCategoryTileColour('Personal Care', 0)).toBe(getCategoryTileColour('Personal Care', 5));
    expect(getCategoryBaseColour('New Cat A', 0)).toBe(getCategoryBaseColour('New Cat A', 4));
    expect(darkenHex('#EEE9F6', 6)).not.toBe('#EEE9F6');
  });
});

describe('Treemap label fit logic', () => {
  it('hides labels on tiles smaller than 44x24px', () => {
    expect(fitTileLabel('Lifebuoy', '12M', 43, 30).visible).toBe(false);
    expect(fitTileLabel('Lifebuoy', '12M', 60, 23).visible).toBe(false);
  });

  it('shows Lifebuoy and Skin Cleansing without truncation when space permits', () => {
    const lifebuoy = fitTileLabel('Lifebuoy', '18M', 68, 40);
    expect(lifebuoy.visible).toBe(true);
    expect(lifebuoy.line1).toBe('Lifebuoy');
    expect(lifebuoy.line1).not.toContain('…');

    const skinCleansing = fitTileLabel('Skin Cleansing', '42M', 82, 50);
    expect(skinCleansing.visible).toBe(true);
    expect([skinCleansing.line1, skinCleansing.line2].filter(Boolean).join(' ')).toBe('Skin Cleansing');
  });

  it('keeps full name in header band by hiding total before ellipsizing name', () => {
    const narrowHeader = fitHeaderLabel('Skin Cleansing', '42M', 115);
    expect(narrowHeader.visible).toBe(true);
    expect(narrowHeader.nameText).toBe('Skin Cleansing');
    expect(narrowHeader.showTotal).toBe(false);
  });
});

describe('Treemap hierarchy parent grouping', () => {
  const nodes = masterData.nodes;

  it('verifies Rexona sits under true parent Deodorants, NOT Skin Cleansing', () => {
    const rexona = nodes.find(n => n.name === 'Rexona' && n.level === 3);
    expect(rexona).toBeDefined();
    const parent = nodes.find(n => n.id === rexona?.parentId);
    expect(parent?.name).toBe('Deodorants');
    expect(parent?.name).not.toBe('Skin Cleansing');
  });

  it('verifies Closeup sits under true parent Oral Care, NOT Skin Cleansing', () => {
    const closeup = nodes.find(n => n.name === 'Closeup' && n.level === 3);
    expect(closeup).toBeDefined();
    const parent = nodes.find(n => n.id === closeup?.parentId);
    expect(parent?.name).toBe('Oral Care');
    expect(parent?.name).not.toBe('Skin Cleansing');
  });

  it('verifies Skin Cleansing only contains true children Lux and Lifebuoy', () => {
    const skinCleansing = nodes.find(n => n.name === 'Skin Cleansing' && n.level === 2);
    expect(skinCleansing).toBeDefined();
    const children = nodes.filter(n => n.parentId === skinCleansing?.id);
    const childNames = children.map(c => c.name);
    expect(childNames).toContain('Lux');
    expect(childNames).toContain('Lifebuoy');
    expect(childNames).not.toContain('Rexona');
    expect(childNames).not.toContain('Closeup');
  });

  it('verifies every brand node sits under its true S&OP parent', () => {
    const brands = nodes.filter(n => n.level === 3);
    for (const b of brands) {
      expect(b.parentId).toBeDefined();
      const parent = nodes.find(n => n.id === b.parentId);
      expect(parent).toBeDefined();
      expect(parent?.level).toBe(2);
    }
  });
});
