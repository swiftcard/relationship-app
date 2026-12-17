// A small in-memory Supabase for tests that RUN a route or a job rather than
// read its source. It understands only the calls the follow-up code makes, and
// anything it doesn't know throws, so a test can't pass on a query it ignored.

export type Row = Record<string, unknown>;
export const db: Record<string, Row[]> = {};
/** Tables whose calls answer with this error, like a database blip. */
export const failing = new Map<string, { code: string; message: string }>();
const hooks: { beforeUpdate: (() => void) | null } = { beforeUpdate: null };
/** Runs once, just before the next update lands: someone else writing first. */
export function beforeNextUpdate(fn: () => void) { hooks.beforeUpdate = fn; }

export function resetDb() {
  for (const k of Object.keys(db)) delete db[k];
  failing.clear();
  hooks.beforeUpdate = null;
}

/** Postgres text[] literal, as PostgREST compares it. */
const textArray = (v: unknown) =>
  Array.isArray(v) ? `{${v.map((t) => `"${String(t).replace(/(["\\])/g, "\\$1")}"`).join(",")}}` : null;

/** jsonb @> for an array of flat objects: every probe is contained by some element. */
const jsonContains = (v: unknown, probes: Row[]) =>
  Array.isArray(v) && probes.every((p) => v.some((el: Row) => Object.entries(p).every(([k, x]) => k in el && el[k] === x)));

export class Query {
  private filters: ((r: Row) => boolean)[] = [];
  private mode: "select" | "insert" | "update" | "delete" = "select";
  private patch: Row = {};
  private max: number | null = null;
  private sort: { col: string; asc: boolean } | null = null;
  constructor(private table: string) {}
  select() { return this; }
  insert(r: Row) { this.mode = "insert"; this.patch = r; return this; }
  upsert(r: Row) { return this.insert(r); }
  update(r: Row) { this.mode = "update"; this.patch = r; return this; }
  delete() { this.mode = "delete"; return this; }
  eq(c: string, v: unknown) { this.filters.push((r) => r[c] === v); return this; }
  in(c: string, vs: unknown[]) { this.filters.push((r) => vs.includes(r[c])); return this; }
  is(c: string, v: unknown) { this.filters.push((r) => (r[c] ?? null) === v); return this; }
  gt(c: string, v: string) { this.filters.push((r) => String(r[c]) > v); return this; }
  lte(c: string, v: string) { this.filters.push((r) => String(r[c]) <= v); return this; }
  not(c: string, op: string, v: unknown) {
    if (op === "is") this.filters.push((r) => (r[c] ?? null) !== v);
    // `tags not cs {a,b}`: a text[] without every one of them.
    else if (op === "cs") this.filters.push((r) => !String(v).slice(1, -1).split(",").every((t) => Array.isArray(r[c]) && (r[c] as unknown[]).includes(t)));
    else throw new Error(`fake-db: not.${op}`);
    return this;
  }
  /** The one `or` the sequence sender uses: statuses that stop a follow-up. */
  or(expr: string) {
    if (expr !== "status.is.null,and(status.neq.dissolved,status.neq.not_interested)") throw new Error(`fake-db: or(${expr})`);
    this.filters.push((r) => !["dissolved", "not_interested"].includes(String(r.status ?? "")));
    return this;
  }
  filter(c: string, op: string, v: string) {
    if (op === "eq") this.filters.push((r) => textArray(r[c]) === v);
    else if (op === "cs") this.filters.push((r) => jsonContains(r[c], JSON.parse(v) as Row[]));
    else throw new Error(`fake-db: filter ${op}`);
    return this;
  }
  ilike(c: string, pattern: string) {
    const re = new RegExp(`^${pattern.split("%").map((p) => p.replace(/[^\w]/g, "\\$&")).join(".*")}$`, "i");
    this.filters.push((r) => re.test(String(r[c] ?? "")));
    return this;
  }
  order(col: string, o?: { ascending?: boolean }) { this.sort = { col, asc: o?.ascending !== false }; return this; }
  limit(n: number) { this.max = n; return this; }
  async maybeSingle() { const { data, error } = await this.run(); return { data: (data as Row[] | null)?.[0] ?? null, error }; }
  single() { return this.maybeSingle(); }
  then<T>(ok: (v: { data: unknown; error: unknown }) => T, bad?: (e: unknown) => T) { return this.run().then(ok, bad); }

  private async run(): Promise<{ data: unknown; error: unknown }> {
    const fail = failing.get(this.table);
    if (fail) return { data: null, error: fail };
    const rows = (db[this.table] ??= []);
    if (this.mode === "insert") {
      const row = { id: `${this.table}-${rows.length + 1}`, ...structuredClone(this.patch) };
      rows.push(row);
      return { data: [row], error: null };
    }
    const match = () => rows.filter((r) => this.filters.every((f) => f(r)));
    if (this.mode === "delete") {
      const gone = match();
      db[this.table] = rows.filter((r) => !gone.includes(r));
      return { data: gone, error: null };
    }
    if (this.mode === "update") {
      const hook = hooks.beforeUpdate;
      hooks.beforeUpdate = null;
      hook?.();
      const hit = match();
      for (const r of hit) Object.assign(r, structuredClone(this.patch));
      return { data: hit.map((r) => ({ id: r.id })), error: null };
    }
    let hit = match();
    if (this.sort) {
      const { col, asc } = this.sort;
      hit = [...hit].sort((a, b) => String(a[col] ?? "").localeCompare(String(b[col] ?? "")) * (asc ? 1 : -1));
    }
    if (this.max != null) hit = hit.slice(0, this.max);
    return { data: hit.map((r) => structuredClone(r)), error: null };
  }
}

export const fakeAdmin = { from: (t: string) => new Query(t) };
