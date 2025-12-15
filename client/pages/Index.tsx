import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { LoginActivity, PageResponse, UserRef } from "@shared/api";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";

const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || ""; // e.g. https://your-spring-backend.com

function buildQuery(params: Record<string, string | number | undefined | null>) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).length > 0) q.set(k, String(v));
  });
  const s = q.toString();
  return s.length ? `?${s}` : "";
}

async function fetchLoginActivities(opts: {
  page: number; // 1-based for UI, convert to 0-based for Spring
  size: number;
  status?: string;
  userId?: string;
  from?: string; // yyyy-MM-dd
  to?: string; // yyyy-MM-dd
  sort?: string; // e.g. timestamp,desc
}) {
  const { page, size, status, userId, from, to, sort } = opts;
  const statusParam = !status ? undefined : status;
  const query = buildQuery({
    page: Math.max(0, page - 1),
    size,
    status: statusParam,
    userId,
    from,
    to,
    sort,
  });
  const base = API_BASE_URL || "";
  const url = `${base}/api/login-activities${query}`;
  const res = await fetch(url, { headers: { "Accept": "application/json" } });
  if (!res.ok) throw new Error(`Failed to fetch: ${res.status}`);
  const json = await res.json();

  // Support both paged and simple array responses
  if (Array.isArray(json)) {
    const arr = json as LoginActivity[];
    return {
      content: arr,
      totalElements: arr.length,
      totalPages: 1,
      number: 0,
      size: arr.length,
    } as PageResponse<LoginActivity>;
  }
  return json as PageResponse<LoginActivity>;
}

function getUserId(user: LoginActivity["user"]): number | null {
  if (user == null) return null;
  if (typeof user === "number") return user;
  if (typeof (user as UserRef).id === "number") return (user as UserRef).id;
  return null;
}

function getUserLabel(user: LoginActivity["user"]): string {
  if (user == null) return "-";
  if (typeof user === "number") return `#${user}`;
  const u = user as UserRef;
  if (u.username) return `${u.username} (#${u.id})`;
  if (u.email) return `${u.email} (#${u.id})`;
  return `#${u.id}`;
}

export default function Index() {
  const [status, setStatus] = useState<string>("ALL");
  const [userId, setUserId] = useState<string>("");
  const [from, setFrom] = useState<string>("");
  const [to, setTo] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [size, setSize] = useState<number>(10);
  const [sort, setSort] = useState<string>("timestamp,desc");

  useEffect(() => {
    setPage(1);
  }, [status, userId, from, to, size, sort]);

  const queryKey = useMemo(
    () => ["login-activities", { page, size, status, userId, from, to, sort }],
    [page, size, status, userId, from, to, sort],
  );

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey,
    queryFn: () => fetchLoginActivities({ page, size, status: status === "ALL" ? "" : status, userId, from, to, sort }),
    refetchOnWindowFocus: false,
  });

  const content = data?.content ?? [];
  const total = data?.totalElements ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Login Activity</h1>
          <p className="text-sm text-muted-foreground">Monitor user sign-ins from your Spring Boot backend.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={() => refetch()} disabled={isFetching}>
            {isFetching ? "Refreshing..." : "Refresh"}
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div className="lg:col-span-2">
              <label className="mb-1 block text-xs font-medium text-muted-foreground">User ID</label>
              <Input
                inputMode="numeric"
                placeholder="e.g. 42"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Status</label>
              <Select value={status} onValueChange={(v) => setStatus(v)}>
                <SelectTrigger>
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All</SelectItem>
                  <SelectItem value="SUCCESS">SUCCESS</SelectItem>
                  <SelectItem value="FAILURE">FAILURE</SelectItem>
                  <SelectItem value="LOCKED">LOCKED</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">From</label>
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">To</label>
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Sort</label>
              <Select value={sort} onValueChange={(v) => setSort(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="timestamp,desc">Newest</SelectItem>
                  <SelectItem value="timestamp,asc">Oldest</SelectItem>
                  <SelectItem value="status,asc">Status A-Z</SelectItem>
                  <SelectItem value="status,desc">Status Z-A</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button size="sm" variant="default" onClick={() => refetch()} disabled={isFetching || isLoading}>
              Apply
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setStatus("ALL");
                setUserId("");
                setFrom("");
                setTo("");
                setSort("timestamp,desc");
                setSize(10);
                setPage(1);
              }}
            >
              Reset
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableCaption>
                {isLoading ? "Loading..." : total === 0 ? "No login activity found" : `${total} records`}
              </TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[90px]">ID</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead className="w-[140px]">Status</TableHead>
                  <TableHead className="w-[220px]">Timestamp</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!isLoading && content.map((row) => {
                  const userLabel = getUserLabel(row.user);
                  const dt = (() => {
                    try {
                      return format(new Date(row.timestamp), "yyyy-MM-dd HH:mm:ss");
                    } catch {
                      return row.timestamp;
                    }
                  })();
                  const statusClass =
                    row.status === "SUCCESS"
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                      : row.status === "FAILURE"
                      ? "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                      : "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300";
                  return (
                    <TableRow key={`${row.id}-${row.timestamp}`}>
                      <TableCell className="font-medium">{row.id}</TableCell>
                      <TableCell>{userLabel}</TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${statusClass}`}>
                          {row.status}
                        </span>
                      </TableCell>
                      <TableCell>{dt}</TableCell>
                    </TableRow>
                  );
                })}
                {isLoading && (
                  <TableRow>
                    <TableCell colSpan={4}>
                      <div className="flex h-24 items-center justify-center text-sm text-muted-foreground">Loading login activity...</div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <div className="flex flex-col items-center justify-between gap-3 border-t p-4 sm:flex-row">
            <div className="text-xs text-muted-foreground">
              Page {page} of {totalPages}
            </div>
            <div className="flex items-center gap-2">
              <Select value={String(size)} onValueChange={(v) => setSize(Number(v))}>
                <SelectTrigger className="h-8 w-[120px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[10, 20, 50, 100].map((s) => (
                    <SelectItem key={s} value={String(s)}>
                      {s} / page
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>
                  Prev
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                >
                  Next
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {!API_BASE_URL && (
        <div className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
          Set VITE_API_BASE_URL to your Spring Boot server to load real data. For now, this page will call "/api/login-activities" relative to this domain.
        </div>
      )}
    </div>
  );
}
