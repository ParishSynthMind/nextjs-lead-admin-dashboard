import { DemoRepository, parseOverrides, serializeOverrides, type DemoOverrides } from "@/lib/repo/demo";
import { SupabaseRepository, buildListParams, sanitizeSearch } from "@/lib/repo/supabase";
import { DataSourceError } from "@/lib/repo/types";
import { parseQuery } from "@/lib/query";
import { SEED_LEADS } from "@/lib/seed";

function memoryStore(initial: DemoOverrides = {}) {
  let state = initial;
  return { read: () => ({ ...state }), write: (o: DemoOverrides) => (state = o), peek: () => state };
}

describe("DemoRepository", () => {
  const maria = SEED_LEADS[0].id;

  it("marks a lead handled and reopens it, keeping the change in the visitor's own store", async () => {
    const store = memoryStore();
    const repo = new DemoRepository(store, () => new Date("2026-11-03T10:00:00Z"));
    const handled = await repo.setStatus(maria, "contacted");
    expect(handled?.status).toBe("contacted");
    expect((await repo.get(maria))?.status).toBe("contacted");
    expect((await repo.list(parseQuery({}))).leads.find((l) => l.id === maria)).toBeUndefined();

    await repo.setStatus(maria, "classified");
    expect(store.peek()).toEqual({}); // back to the seed state, nothing stored
  });

  it("does not leak one visitor's changes to another", async () => {
    const a = new DemoRepository(memoryStore());
    const b = new DemoRepository(memoryStore());
    await a.setStatus(maria, "won");
    expect((await b.get(maria))?.status).toBe("classified");
  });

  it("returns null for an unknown id", async () => {
    const repo = new DemoRepository(memoryStore());
    expect(await repo.get("nope")).toBeNull();
    expect(await repo.setStatus("nope", "won")).toBeNull();
  });

  it("parses the cookie defensively", () => {
    const good = serializeOverrides({ [maria]: { status: "won", updated_at: "2026-11-03T00:00:00Z" } });
    expect(parseOverrides(good)[maria].status).toBe("won");
    expect(parseOverrides("not json")).toEqual({});
    expect(parseOverrides(JSON.stringify({ [maria]: { s: "deleted", u: "x" }, other: { s: "won", u: "x" } }))).toEqual({});
  });
});

describe("Supabase query building", () => {
  it("maps filters onto PostgREST parameters", () => {
    const p = buildListParams(parseQuery({ temperature: "Hot", minScore: "75", sort: "score_desc", page: "2" }), 12);
    expect(p.get("status")).toBe("in.(new,classified)");
    expect(p.get("temperature")).toBe("eq.Hot");
    expect(p.get("score")).toBe("gte.75");
    expect(p.get("order")).toBe("score.desc.nullslast,created_at.desc");
    expect(p.get("limit")).toBe("12");
    expect(p.get("offset")).toBe("12");
  });

  it("leaves status unfiltered for 'all'", () => {
    expect(buildListParams(parseQuery({ status: "all" })).has("status")).toBe(false);
  });

  it("searches four columns and strips characters that could break out of the filter", () => {
    expect(sanitizeSearch("a,b)(c*d%e\\f\"g")).toBe("a b c d e f g");
    expect(sanitizeSearch("Kevin O'Brien")).toBe("Kevin O'Brien");
    const p = buildListParams(parseQuery({ q: "acme), id.eq.(1" }));
    expect(p.get("or")).toBe("(name.ilike.*acme id.eq. 1*,email.ilike.*acme id.eq. 1*,company.ilike.*acme id.eq. 1*,message.ilike.*acme id.eq. 1*)");
  });
});

describe("SupabaseRepository", () => {
  const ok = (body: unknown, headers: Record<string, string> = {}) =>
    new Response(JSON.stringify(body), { status: 200, headers });

  it("sends the service key server-side and reads the total from Content-Range", async () => {
    const fetchMock = vi.fn().mockResolvedValue(ok(SEED_LEADS.slice(0, 2), { "content-range": "0-1/17" }));
    const repo = new SupabaseRepository("http://db.local", "svc-key", fetchMock);
    const page = await repo.list(parseQuery({}));
    expect(page.total).toBe(17);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/^http:\/\/db\.local\/rest\/v1\/leads\?select=\*/);
    expect(init.headers).toMatchObject({ apikey: "svc-key", Authorization: "Bearer svc-key", Prefer: "count=exact" });
  });

  it("updates status with PATCH and returns the row", async () => {
    const fetchMock = vi.fn().mockResolvedValue(ok([{ ...SEED_LEADS[0], status: "contacted" }]));
    const repo = new SupabaseRepository("http://db.local/", "k", fetchMock);
    const row = await repo.setStatus(SEED_LEADS[0].id, "contacted");
    expect(row?.status).toBe("contacted");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`http://db.local/rest/v1/leads?id=eq.${SEED_LEADS[0].id}`);
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(init.body)).toEqual({ status: "contacted" });
  });

  it("never sends a non-UUID id to the database", async () => {
    const fetchMock = vi.fn();
    const repo = new SupabaseRepository("http://db.local", "k", fetchMock);
    expect(await repo.get("1 or 1=1")).toBeNull();
    expect(await repo.setStatus("../x", "won")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("turns HTTP errors and network failures into DataSourceError without leaking details", async () => {
    const repo500 = new SupabaseRepository("http://db.local", "k", vi.fn().mockResolvedValue(new Response("boom", { status: 500 })));
    await expect(repo500.list(parseQuery({}))).rejects.toThrow(new DataSourceError("Supabase returned 500"));
    const repoDown = new SupabaseRepository("http://db.local", "k", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    await expect(repoDown.list(parseQuery({}))).rejects.toThrow(/Could not reach Supabase/);
  });

  it("refuses to start without config", () => {
    expect(() => new SupabaseRepository("", "")).toThrow(DataSourceError);
  });
});
