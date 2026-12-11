// The Graph tab: what graphify-out/graph.json holds, how fresh it is, and how often sessions used it
// (the usage log is written by board.mjs `hook`, one JSON line per search/read tool call).
import { closeSync, fstatSync, openSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export type GraphStats = {
  nodes: number
  edges: number
  communities: number
  /** Share of edges graphify read straight from code/docs (0..1); the rest it inferred. */
  extracted: number
  /** The files the rest of the repo leans on most: linked to the most other files. */
  files: { file: string; links: number; symbols: number }[]
  builtAt: number
  builtAtCommit: string | null
}

export type Usage = {
  /** Tool calls by kind: graphify lookup, code search the graph could have answered (`sym`: of them, for a
   *  name), file read. */
  total: { graph: number; raw: number; read: number; sym: number }
  /** The last 7 days, oldest first: lookups and code searches per local day. */
  days: { day: string; graph: number; raw: number }[]
  /** Graphify answers measured against the files they name; sizes in characters (about 4 per token). */
  saved: { answers: number; answered: number; files: number; sourceChars: number }
  /** The files graphify answers pointed at most often. */
  pointed: { file: string; count: number }[]
  /** graphify lookup subcommands, most used first. */
  commands: { name: string; count: number }[]
  /** Sessions that ran at least one search; `graphFirst` of them started with graphify. */
  sessions: number
  graphFirst: number
}

type Node = { id?: string; label?: string; source_file?: string; file_type?: string; community_name?: string }
type Link = { source: string; target: string; confidence?: string }

let cache: { file: string; mtime: number; stats: GraphStats } | null = null

/** Parses graph.json (16 MB here), cached by file and mtime; null when it is missing or broken. */
export function readGraph(root: string): GraphStats | null {
  const file = join(root, 'graphify-out', 'graph.json')
  let fd: number | undefined
  try {
    // One descriptor for stat and read, so both see the same file (CodeQL js/file-system-race).
    fd = openSync(file, 'r')
    const mtime = fstatSync(fd).mtimeMs
    if (cache?.file === file && cache.mtime === mtime) return cache.stats
    const g = JSON.parse(readFileSync(fd, 'utf8')) as { nodes: Node[]; links: Link[]; built_at_commit?: string }
    const fileOf = new Map(g.nodes.map(n => [n.id, n.source_file]))
    const neighbours = new Map<string, Set<string>>()
    const symbols = new Map<string, number>()
    let extracted = 0
    const clusters = new Set<string>()
    for (const n of g.nodes) {
      if (n.community_name) clusters.add(n.community_name)
      if (n.source_file) symbols.set(n.source_file, (symbols.get(n.source_file) ?? 0) + 1)
    }
    for (const l of g.links) {
      if (l.confidence === 'EXTRACTED') extracted++
      const a = fileOf.get(l.source)
      const b = fileOf.get(l.target)
      if (!a || !b || a === b) continue
      for (const [x, y] of [
        [a, b],
        [b, a],
      ])
        (neighbours.get(x) ?? neighbours.set(x, new Set()).get(x)!).add(y)
    }
    const stats: GraphStats = {
      nodes: g.nodes.length,
      edges: g.links.length,
      communities: clusters.size,
      extracted: g.links.length ? extracted / g.links.length : 0,
      files: [...neighbours]
        // Generated and vendored files link to everything and say nothing.
        .filter(([f]) => !/\.(d\.ts|json|lock)$|lock\.yaml$|^graphify-out\/|node_modules\//.test(f))
        .sort((x, y) => y[1].size - x[1].size)
        .slice(0, 10)
        .map(([file, set]) => ({ file, links: set.size, symbols: symbols.get(file) ?? 0 })),
      builtAt: mtime,
      builtAtCommit: g.built_at_commit ?? null,
    }
    cache = { file, mtime, stats }
    return stats
  } catch {
    return null
  } finally {
    if (fd !== undefined) closeSync(fd)
  }
}

type Line = {
  t: number
  s?: string
  k: 'graph' | 'raw' | 'read' | 'saved'
  /** 2: logged by the classifier that counts only lookups and code searches; older lines are skipped. */
  v?: number
  sym?: string
  c?: string
  out?: number
  src?: number
  f?: string[]
}

/** Folds the usage log (JSON lines) into counts; bad lines are skipped. */
export function summarize(log: string, now = Date.now()): Usage {
  const dayOf = (t: number) => new Date(t).toLocaleDateString('en-CA')
  const days = Array.from({ length: 7 }, (_, n) => ({ day: dayOf(now - (6 - n) * 864e5), graph: 0, raw: 0 }))
  const usage: Usage = {
    total: { graph: 0, raw: 0, read: 0, sym: 0 },
    days,
    saved: { answers: 0, answered: 0, files: 0, sourceChars: 0 },
    pointed: [],
    commands: [],
    sessions: 0,
    graphFirst: 0,
  }
  const commands = new Map<string, number>()
  const pointed = new Map<string, number>()
  const first = new Map<string, boolean>()
  for (const text of log.split('\n')) {
    let l: Line
    try {
      l = JSON.parse(text)
    } catch {
      continue
    }
    if (l.k === 'saved') {
      usage.saved.answers++
      usage.saved.answered += l.out ?? 0
      usage.saved.sourceChars += l.src ?? 0
      usage.saved.files += l.f?.length ?? 0
      for (const f of l.f ?? []) pointed.set(f, (pointed.get(f) ?? 0) + 1)
      continue
    }
    if (!['graph', 'raw', 'read'].includes(l.k) || l.v !== 2) continue
    usage.total[l.k as 'graph' | 'raw' | 'read']++
    if (l.sym) usage.total.sym++
    const day = l.k !== 'read' && days.find(d => d.day === dayOf(l.t))
    if (day) day[l.k as 'graph' | 'raw']++
    if (l.k === 'graph' && l.c) commands.set(l.c, (commands.get(l.c) ?? 0) + 1)
    // "Graph first": the session's first search (not a plain read) was a graphify call.
    if (l.s && l.k !== 'read' && !first.has(l.s)) first.set(l.s, l.k === 'graph')
  }
  usage.commands = [...commands].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count }))
  usage.pointed = [...pointed]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([file, count]) => ({ file, count }))
  usage.sessions = first.size
  usage.graphFirst = [...first.values()].filter(Boolean).length
  return usage
}

/** The usage summary of <root>/.playbook/graphify-usage.jsonl. */
export function readUsage(root: string): Usage {
  try {
    return summarize(readFileSync(join(root, '.playbook', 'graphify-usage.jsonl'), 'utf8'))
  } catch {
    return summarize('')
  }
}
