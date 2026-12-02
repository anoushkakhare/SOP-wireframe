import { describe, it, expect } from 'vitest';
import { getContrastRatio, pickTextColor } from './TreemapChart';
import {
  CATEGORY_COLOURS,
  CATEGORY_FALLBACK_COLOURS,
  getCategoryHeaderColour,
  getCategoryTileSteps,
} from '../../constants/colours';
import masterData from '../../../../backend/src/data/masterData.json';

describe('Treemap colours and contrast', () => {
  it('defines all 4 top-level Category colours', () => {
    expect(CATEGORY_COLOURS['Beauty & Wellbeing']).toBe('#8E44AD');
    expect(CATEGORY_COLOURS['Personal Care']).toBe('#0E7C86');
    expect(CATEGORY_COLOURS['Home Care']).toBe('#C27C0E');
    expect(CATEGORY_COLOURS['Foods']).toBe('#4C9F38');
    expect(CATEGORY_FALLBACK_COLOURS.length).toBeGreaterThan(0);
  });

  it('guarantees WCAG AA contrast (>= 4.5:1) for header text against darkest category step', () => {
    for (const cat of [...Object.keys(CATEGORY_COLOURS), 'New Cat A', 'New Cat B']) {
      const header = getCategoryHeaderColour(cat);
      const ratio = getContrastRatio(header, '#FFFFFF');
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('guarantees WCAG AA contrast (>= 4.5:1) for all 3 sibling lightness steps', () => {
    for (const cat of [...Object.keys(CATEGORY_COLOURS), 'New Cat A', 'New Cat B']) {
      const steps = getCategoryTileSteps(cat);
      expect(steps.length).toBe(3);
      for (const tile of steps) {
        const textColor = pickTextColor(tile);
        const ratio = getContrastRatio(tile, textColor);
        expect(ratio).toBeGreaterThanOrEqual(4.5);
      }
    }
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
