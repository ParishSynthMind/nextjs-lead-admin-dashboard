import { applyQuery, leadsHref, parseQuery, reopenStatus, statusesFor } from "@/lib/query";
import { SEED_LEADS } from "@/lib/seed";

describe("parseQuery", () => {
  it("defaults to open leads, newest first, page 1", () => {
    expect(parseQuery({})).toEqual({ status: "open", temperature: "all", minScore: 0, q: "", sort: "newest", page: 1 });
  });
  it("drops unknown or hostile values instead of passing them on", () => {
    const q = parseQuery({ status: "drop table", temperature: "Boiling", sort: "x", minScore: "500", page: "-3" });
    expect(q).toMatchObject({ status: "open", temperature: "all", sort: "newest", minScore: 100, page: 1 });
  });
  it("takes the first value of a repeated param and trims search", () => {
    expect(parseQuery({ temperature: ["Hot", "Cold"], q: "  desks  " })).toMatchObject({ temperature: "Hot", q: "desks" });
  });
});

describe("statusesFor", () => {
  it("splits open and handled cleanly", () => {
    expect(statusesFor("open")).toEqual(["new", "classified"]);
    expect(statusesFor("handled")).toEqual(["contacted", "won", "lost", "spam"]);
    expect(statusesFor("won")).toEqual(["won"]);
  });
});

describe("applyQuery on the seeded leads", () => {
  const base = parseQuery({});

  it("shows only open leads by default, newest first", () => {
    const r = applyQuery(SEED_LEADS, { ...base }, 100);
    expect(r.leads.every((l) => l.status === "new" || l.status === "classified")).toBe(true);
    const dates = r.leads.map((l) => l.created_at);
    expect([...dates].sort().reverse()).toEqual(dates);
  });

  it("filters by temperature and minimum score", () => {
    const r = applyQuery(SEED_LEADS, { ...base, status: "all", temperature: "Hot", minScore: 85 }, 100);
    expect(r.leads.map((l) => l.name)).toEqual(["Maria Santos", "Daniel Okafor", "James Whitfield", "Kevin O'Brien"]);
  });

  it("searches name, email, company and message, case-insensitively", () => {
    expect(applyQuery(SEED_LEADS, { ...base, status: "all", q: "DUBAI" }).leads.map((l) => l.name)).toEqual([
      "Fatima Al-Sayed",
    ]);
    expect(applyQuery(SEED_LEADS, { ...base, status: "all", q: "harbour-schools" }).total).toBe(1);
  });

  it("sorts by score with unscored leads last in both directions", () => {
    const desc = applyQuery(SEED_LEADS, { ...base, sort: "score_desc" }, 100).leads;
    const asc = applyQuery(SEED_LEADS, { ...base, sort: "score_asc" }, 100).leads;
    expect(desc[0].score).toBe(95);
    expect(desc.at(-1)!.score).toBeNull();
    expect(asc.at(-1)!.score).toBeNull();
    const ascScores = asc.filter((l) => l.score !== null).map((l) => l.score!);
    expect([...ascScores].sort((a, b) => a - b)).toEqual(ascScores);
  });

  it("pages results and reports the full total", () => {
    const p1 = applyQuery(SEED_LEADS, { ...base, status: "all" }, 12);
    const p3 = applyQuery(SEED_LEADS, { ...base, status: "all", page: 3 }, 12);
    expect(p1.total).toBe(30);
    expect(p1.leads).toHaveLength(12);
    expect(p3.leads).toHaveLength(6);
  });
});

describe("leadsHref", () => {
  it("keeps the URL clean when everything is default", () => {
    expect(leadsHref(parseQuery({}))).toBe("/leads");
  });
  it("keeps current filters and applies changes", () => {
    const q = parseQuery({ temperature: "Hot", q: "desk" });
    expect(leadsHref(q, { page: 2 })).toBe("/leads?temperature=Hot&q=desk&page=2");
  });
});

describe("reopenStatus", () => {
  it("returns classified for scored leads and new for unscored ones", () => {
    expect(reopenStatus({ temperature: "Warm" })).toBe("classified");
    expect(reopenStatus({ temperature: null })).toBe("new");
  });
});
