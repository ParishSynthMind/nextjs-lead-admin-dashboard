"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { leadsHref } from "@/lib/query";
import type { LeadQuery, SortKey, StatusFilter, Temperature } from "@/lib/types";

const STATUS_OPTIONS: [StatusFilter, string][] = [
  ["open", "Open (to do)"],
  ["handled", "Handled"],
  ["all", "All"],
  ["new", "New, not scored"],
  ["won", "Won"],
  ["lost", "Lost"],
  ["spam", "Spam"],
];
const SORT_OPTIONS: [SortKey, string][] = [
  ["newest", "Newest first"],
  ["oldest", "Oldest first"],
  ["score_desc", "Highest score"],
  ["score_asc", "Lowest score"],
];

/** Filters live in the URL, so a filtered view can be bookmarked or shared. Any change goes back to page 1. */
export function FilterBar({ query }: { query: LeadQuery }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(query.q);

  const go = (changes: Partial<LeadQuery>) =>
    startTransition(() => router.push(leadsHref(query, { ...changes, page: 1 })));

  return (
    <form
      className="filters"
      role="search"
      aria-busy={pending}
      onSubmit={(e) => {
        e.preventDefault();
        go({ q: q.trim() });
      }}
    >
      <label className="field field-grow">
        <span>Search</span>
        <input
          type="search"
          name="q"
          value={q}
          placeholder="Name, email, company or message"
          onChange={(e) => setQ(e.target.value)}
        />
      </label>
      <label className="field">
        <span>Status</span>
        <select value={query.status} onChange={(e) => go({ status: e.target.value as StatusFilter })}>
          {STATUS_OPTIONS.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Temperature</span>
        <select
          value={query.temperature}
          onChange={(e) => go({ temperature: e.target.value as Temperature | "all" })}
        >
          <option value="all">Any</option>
          <option value="Hot">Hot</option>
          <option value="Warm">Warm</option>
          <option value="Cold">Cold</option>
        </select>
      </label>
      <label className="field">
        <span>Min score</span>
        <select value={query.minScore} onChange={(e) => go({ minScore: Number(e.target.value) })}>
          {[0, 25, 50, 75, 90].map((n) => (
            <option key={n} value={n}>
              {n === 0 ? "Any" : `${n}+`}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Sort</span>
        <select value={query.sort} onChange={(e) => go({ sort: e.target.value as SortKey })}>
          {SORT_OPTIONS.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </label>
      <div className="field field-actions">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Loading..." : "Search"}
        </button>
      </div>
    </form>
  );
}
