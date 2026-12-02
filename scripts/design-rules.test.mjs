import { expect, test } from 'vitest';

import { designFindings, newDesignFindings } from './design-rules.mjs';

const rules = (findings) => findings.map(({ rule }) => rule);

test('checks color, primitive, spacing, stacking, and unknown token literals', () => {
  const findings = designFindings(
    'Control.tsx',
    `
    const style = { color: '#ffffff', zIndex: 22 };
    const ui = <div className="bg-neutral-100 gap-4 z-[9]" style={style} />;
    const colors = ['var(--neutral-100)', 'var(--missing)'];
  `,
    new Set(['--neutral-100'])
  );
  expect(new Set(rules(findings))).toEqual(
    new Set([
      'raw-color',
      'primitive-token',
      'spacing-scale',
      'z-index',
      'unknown-token',
    ])
  );
});

test('checks template branches and allows semantic references and zero spacing', () => {
  expect(
    designFindings(
      'Control.tsx',
      'const ui = <div className={`gap-space-4 p-0 ${active ? "bg-elevated" : "bg-popover"}`} />;'
    )
  ).toEqual([]);
  expect(
    designFindings(
      'Control.tsx',
      'const classes = `gap-2 ${active ? "p-4" : "p-space-4"}`;'
    )
      .map(({ value }) => value)
      .sort()
  ).toEqual(['gap-2', 'p-4']);
});

test('CSS definitions may bind primitives; declarations must use known roles', () => {
  expect(
    designFindings(
      'base.css',
      ':root { --private: #ffffff; } .control { color: var(--text-primary); gap: var(--space-4); }',
      new Set(['--text-primary', '--space-4'])
    )
  ).toEqual([]);
  expect(
    rules(
      designFindings(
        'base.css',
        '.control { color: #ffffff; background: var(--neutral-100); }'
      )
    )
  ).toEqual(['raw-color', 'primitive-token']);
});

test('baseline allowances cannot pay for a different literal, rule, file, or added occurrence', () => {
  const allowed = { file: 'Control.tsx', rule: 'raw-color', value: '#ffffff' };
  const baseline = [{ ...allowed, count: 1 }];
  expect(newDesignFindings([allowed], baseline)).toEqual([]);
  for (const changed of [
    { ...allowed, value: '#000000' },
    { ...allowed, file: 'Other.tsx' },
    { ...allowed, rule: 'primitive-token' },
  ]) {
    expect(newDesignFindings([changed], baseline)).toEqual([changed]);
  }
  expect(newDesignFindings([allowed, allowed], baseline)).toHaveLength(1);
});

test('semantic color channels and external Radix variables remain usable', () => {
  expect(
    designFindings(
      'Control.tsx',
      'const styles = ["hsl(var(--background))", "var(--radix-popover-trigger-width)"];',
      new Set(['--background'])
    )
  ).toEqual([]);
});

test('does not flag issue or order numbers in prose as hex colors', () => {
  expect(
    designFindings(
      'Demo.stories.tsx',
      `const copy = ['Where is my order #4512?', 'Issue #12345', 'Ticket #4512'];`
    )
  ).toEqual([]);
  expect(
    designFindings(
      'Demo.stories.tsx',
      `const bad = ['#fff', '#4f7cff', '#11223344', 'bg-[#0008]'];`
    ).map(({ value }) => value)
  ).toEqual(['#fff', '#4f7cff', '#11223344', '#0008']);
});

test.each([
  ["const style = { color: '#0008' };", '#0008'],
  ['const ui = <div style={{ background: "#abcd" }} />;', '#abcd'],
  ['const ui = <path fill="#fffa" />;', '#fffa'],
  ['const color = `#ABCD`;', '#ABCD'],
  ['const color = "  #0008  ";', '#0008'],
  ['const classes = "border-[#0008]";', '#0008'],
  ['const css = "color: #abcd;";', '#abcd'],
])('flags four-digit hex colors in TSX: %s', (source, value) => {
  expect(designFindings('Control.tsx', source)).toEqual([
    expect.objectContaining({ rule: 'raw-color', value }),
  ]);
});

test('flags four-digit hex colors in CSS declarations and compound values', () => {
  expect(
    designFindings(
      'Control.css',
      '.control { color: #abcd; border: 1px solid #0008; background: linear-gradient(#fffa, #ABCD); }'
    ).map(({ value }) => value)
  ).toEqual(['#abcd', '#0008', '#fffa', '#ABCD']);
});

test('does not match partial hex values or longer identifiers', () => {
  expect(
    designFindings(
      'Demo.stories.tsx',
      `const copy = ['#12', '#12345', '#1234567', '#123456789', '#fffxyz', 'Ticket #4512'];`
    )
  ).toEqual([]);
});

test('invalid source cannot silently pass', () => {
  expect(() => designFindings('Control.tsx', 'const = ;')).toThrow(
    /invalid source/
  );
});
