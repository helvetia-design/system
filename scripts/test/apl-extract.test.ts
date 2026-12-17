import { describe, expect, it } from 'vitest'

const { demoText, findComponents, keysOf, objectAt } =
  await import('../../.claude/skills/ds-apl-gap/scripts/apl-extract.mjs')

// Shape of the APL demo app's compiled Angular bundle (main.js), trimmed.
const js = [
  'static{this.ɵcmp=e.VBU({type:y,selectors:[["ux-ng-bottom-sheet-content"]],',
  'inputs:{title:"title",closeButton:[1,"closeButton"],cfg:{a:"x"}},outputs:{closeEvent:"closeEvent"},',
  'decls:9,template:function(A,L){e.EFF(1,"inner")},inputs:{leak:"leak"}})}',
  'static{this.ɵcmp=e.VBU({type:s,selectors:[["ux-ng-snappable-bottom-sheet"]],viewQuery:function(z){},',
  'inputs:{contentTemplate:"contentTemplate",template:"template"},decls:11,template:function(z){}})}',
  'static{this.ɵcmp=e.VBU({type:s,selectors:[["ux-ng-snappable-bottom-sheet"]],',
  'inputs:{contentTemplate:"contentTemplate",template:"template"},decls:11,template:function(z){}})}',
  'static{this.ɵcmp=e.VBU({type:f,selectors:[["demo-ux-ng-material-theme-bottom-sheet"]],decls:2,',
  'template:function(A,L){e.EFF(0,"Bottom Sheet"),e.EFF(2," title "),e.EFF(3,"Optional. The title.")}})}',
  'static{this.ɵcmp=e.VBU({type:g,selectors:[["demo-ux-ng-material-theme-button"]],',
  'template:function(A,L){e.EFF(0,"Buttons")}})}',
].join('')

describe('apl-extract', () => {
  it('reads top-level keys only, across string, array and nested object values', () => {
    expect(keysOf('{title:"title",closeButton:[1,"closeButton"],cfg:{a:"x"}}')).toEqual(['title', 'closeButton', 'cfg'])
  })

  it('balances braces and skips braces inside strings', () => {
    expect(objectAt('x:{a:"}",b:{c:1}}rest', 2)).toBe('{a:"}",b:{c:1}}')
  })

  it("finds a component's inputs and outputs, not the next block's", () => {
    const [content] = findComponents(js, 'bottom-sheet')
    expect(content).toEqual({
      selector: 'ux-ng-bottom-sheet-content',
      inputs: ['title', 'closeButton', 'cfg'],
      outputs: ['closeEvent'],
    })
  })

  it('reads an input named `template`, and lists a repeated component once', () => {
    const snappable = findComponents(js, 'snappable')
    expect(snappable).toEqual([
      { selector: 'ux-ng-snappable-bottom-sheet', inputs: ['contentTemplate', 'template'], outputs: [] },
    ])
  })

  it("reads a demo page's text up to the next demo page", () => {
    expect(demoText(js, 'demo-ux-ng-material-theme-bottom-sheet')).toEqual([
      'Bottom Sheet',
      'title',
      'Optional. The title.',
    ])
    expect(demoText(js, 'demo-missing')).toEqual([])
  })
})
