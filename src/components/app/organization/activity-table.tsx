"use client";

import { Activity as ActivityIcon } from "lucide-react";
import { adminApi, type Activity } from "@/lib/admin-api";
import { DataTable, Notice, Pagination, SearchBox, Toolbar, fmtDateTime, usePaged, type Column } from "../kit";

const verb = (a: string) => a.replace(/[._]/g, " ").replace(/^\w/, (c) => c.toUpperCase());

/** Audit log for one organization, or the whole platform when no orgId is given (super administrators). */
export function ActivityTable({ orgId, limit = 20 }: { orgId?: string; limit?: number }) {
  const list = usePaged((p) => (orgId ? adminApi.activity(orgId, p) : adminApi.platformActivity(p)), { sort: "-time", limit, deps: [orgId] });
  const cols: Column<Activity>[] = [
    { key: "time", label: "When", sort: "time", render: (a) => <span className="whitespace-nowrap text-xs text-muted">{fmtDateTime(a.createdAt)}</span> },
    { key: "who", label: "Who", render: (a) => <span className="font-semibold">{a.actorName ?? "System"}</span> },
    { key: "what", label: "Action", render: (a) => <span className="inline-flex items-center gap-1.5"><ActivityIcon className="size-3.5 text-brand" /> {verb(a.action)}</span> },
    { key: "target", label: "Details", render: (a) => <span className="block max-w-md truncate text-sm text-muted">{[a.target, a.detail].filter(Boolean).join(" · ") || "—"}</span> },
  ];
  return (
    <div>
      {list.error && <Notice kind="error">{list.error}</Notice>}
      <Toolbar>
        <SearchBox value={list.search} onChange={list.setSearch} placeholder="Search person, action or target" />
      </Toolbar>
      <DataTable cols={cols} rows={list.rows} rowKey={(a) => a.id} sort={list.sort} onSort={list.setSort} loading={list.loading} minWidth={720} empty={list.search ? "No activity matches." : "No activity yet."} />
      {list.data && <Pagination page={list.page} pages={list.data.pages} total={list.data.total} limit={list.limit} onPage={list.setPage} onLimit={list.setLimit} />}
    </div>
  );
}
