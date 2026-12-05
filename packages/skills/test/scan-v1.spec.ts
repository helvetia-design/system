import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { run, scanV1 } from '../skills/ds-migrate-to-v1/scripts/scan-v1.mjs'

const scratches: string[] = []

afterEach(() => {
  for (const dir of scratches) rmSync(dir, { recursive: true, force: true })
  scratches.length = 0
})

function createScratchDir() {
  const dir = mkdtempSync(join(tmpdir(), 'ds-migrate-v1-'))
  scratches.push(dir)
  return dir
}

function write(root: string, rel: string, contents: string) {
  const file = join(root, rel)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, contents)
}

const lines = (result: ReturnType<typeof scanV1>, file: string) =>
  result.files.find((entry: { file: string }) => entry.file === file)?.findings.map((f: { line: number }) => f.line)

describe('scanV1 tag, status label and badge', () => {
  it('finds badges with slotted content or position, and skips value badges', () => {
    const root = createScratchDir()
    write(
      root,
      'a.html',
      [
        '<ds-badge color="danger">3</ds-badge>',
        '<ds-badge value="3" label="3 new"></ds-badge>',
        '<ds-badge></ds-badge>',
        '<ds-badge position="card" value="1"></ds-badge>',
        '<ds-badge [position]="pos" value="1" />',
        '<!-- <ds-badge>9</ds-badge> -->',
      ].join('\n'),
    )

    const result = scanV1(root)

    expect(lines(result, 'a.html')).toEqual([1, 4, 5])
    expect(result.total).toBe(3)
  })

  it('finds tags with alert colors, mid tones, md and position in HTML, Angular and React', () => {
    const root = createScratchDir()
    write(
      root,
      'a.html',
      [
        '<ds-tag color="success">Paid</ds-tag>',
        '<ds-tag color="purple-light">ok</ds-tag>',
        '<ds-tag color="purple">Auto</ds-tag>',
        '<ds-tag size="md">Auto</ds-tag>',
        '<ds-tag position="right">x</ds-tag>',
        '<ds-tag [color]="\'danger\'">x</ds-tag>',
        '<ds-tag color="grey" size="base">ok</ds-tag>',
        '<ds-tag-group><ds-tag color="disabled">x</ds-tag></ds-tag-group>',
      ].join('\n'),
    )
    write(
      root,
      'App.tsx',
      [
        'export const App = () => (',
        '  <>',
        '    <DsTag color="warning">Pending</DsTag>',
        '    <DsTag color={"info"}>Info</DsTag>',
        '    <DsBadge color="danger">{count}</DsBadge>',
        '    <DsBadge value={count} label="x" />',
        '    <DsTag color="primary" />',
        '  </>',
        ')',
      ].join('\n'),
    )

    const result = scanV1(root)

    expect(lines(result, 'a.html')).toEqual([1, 3, 4, 5, 6, 8])
    expect(lines(result, 'App.tsx')).toEqual([3, 4, 5])
  })

  it('finds removed tag tokens in styles and code, but not the current ones', () => {
    const root = createScratchDir()
    write(
      root,
      'a.scss',
      [
        '.a { --ds-tag-radius: 4px; }',
        '.b { --ds-tag-default-color-background: red; }',
        '.c { --ds-tag-close-gap: 2px; --ds-tag-size-md-gap: 1px; }',
        '.d { --ds-tag-size-base-padding-y: 1px; }',
        '.e { --ds-tag-red-color-background: red; }',
        '.f { --ds-tag-red-light-color-background: red; --ds-tag-size-base-height: 1px; --ds-tag-disabled-color-text: red; }',
        '.g { --ds-tabs-tab-badge-size: 1px; }',
        '/* --ds-tag-radius */',
      ].join('\n'),
    )
    write(root, 'a.ts', "el.style.setProperty('--ds-tag-success-color-text', 'red')")

    const result = scanV1(root)

    expect(lines(result, 'a.scss')).toEqual([1, 2, 3, 4, 5, 7])
    expect(lines(result, 'a.ts')).toEqual([1])
  })
})

describe('scanV1 list accordion', () => {
  it('finds accordion props, variants, events, slots, parts and the token', () => {
    const root = createScratchDir()
    write(
      root,
      'a.html',
      [
        '<ds-item variant="accordion" label="A"><p slot="accordion-content">x</p></ds-item>',
        '<ds-item label="B" accordion-group="g" accordion-marker="plus"></ds-item>',
        '<ds-item variant="link" href="/x" label="C"></ds-item>',
        '<ds-list variant="nested-accordion"></ds-list>',
        '<ds-item (dsAccordionToggle)="onToggle($event)" [accordionOpen]="open"></ds-item>',
      ].join('\n'),
    )
    write(root, 'App.tsx', 'const x = <DsItem variant="accordion" onDsAccordionOpened={f} />')
    write(root, 'a.ts', "el.addEventListener('dsAccordionClosed', f)")
    write(
      root,
      'a.css',
      ['ds-item::part(accordion-content) { color: red }', ':root { --ds-list-item-accordion-padding-y: 1px }'].join(
        '\n',
      ),
    )

    const result = scanV1(root)

    expect(lines(result, 'a.html')).toEqual([1, 2, 4, 5])
    expect(lines(result, 'App.tsx')).toEqual([1])
    expect(lines(result, 'a.ts')).toEqual([1])
    expect(lines(result, 'a.css')).toEqual([1, 2])
  })

  it('finds details in ul.ds-list, including after a nested ul, and ignores other lists', () => {
    const root = createScratchDir()
    write(
      root,
      'a.html',
      [
        '<ul class="ds-list">',
        '  <li><ul><li>x</li></ul></li>',
        '  <li><details><summary>S</summary>x</details></li>',
        '</ul>',
        '<ul class="menu"><li><details>y</details></li></ul>',
      ].join('\n'),
    )
    write(root, 'b.css', 'ul.ds-list li details { padding: 0 }')

    const result = scanV1(root)

    expect(lines(result, 'a.html')).toEqual([3])
    expect(lines(result, 'b.css')).toEqual([1])
  })
})

describe('scanV1 output', () => {
  it('prints flat JSON and skips node_modules and dist', () => {
    const root = createScratchDir()
    write(root, 'src/a.html', '<ds-tag color="danger">x</ds-tag>')
    write(root, 'node_modules/p/a.html', '<ds-tag color="danger">x</ds-tag>')
    write(root, 'dist/a.html', '<ds-tag color="danger">x</ds-tag>')
    let out = ''

    expect(run(root, { write: (chunk: string) => (out += chunk) })).toBe(0)

    expect(JSON.parse(out)).toEqual({
      total: 1,
      files: [{ file: 'src/a.html', findings: [{ line: 1, snippet: '<ds-tag color="danger">' }] }],
    })
  })

  it('returns zero findings for a clean project', () => {
    const root = createScratchDir()
    write(root, 'a.html', '<ds-status-label color="success" icon="check">Paid</ds-status-label>')

    expect(scanV1(root)).toEqual({ total: 0, files: [] })
  })
})
