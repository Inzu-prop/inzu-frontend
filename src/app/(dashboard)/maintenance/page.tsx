"use client";

import { useEffect, useState } from "react";
import { Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/base/buttons/button";
import { Chip } from "@/components/base/badges/chip";
import Container from "@/components/container";
import { ListError } from "@/components/list-error";
import { RequireOrganization } from "@/components/require-organization";
import { SkeletonList } from "@/components/inzu-skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useInzuApi } from "@/hooks/use-inzu-api";
import { useCurrentOrganizationId } from "@/hooks/use-current-organization-id";
import { ApiError } from "@/lib/api";

type Ticket = {
  id?: string;
  _id?: string;
  title?: string;
  description?: string;
  status?: string;
  priority?: string;
  propertyId?: string;
  propertyName?: string;
  unitNumber?: string;
  createdAt?: string;
  updatedAt?: string;
};

type Priority = "low" | "medium" | "high" | "urgent";

function normalizeTickets(res: unknown): Ticket[] {
  if (Array.isArray(res)) return res as Ticket[];
  if (res && typeof res === "object" && "tickets" in res && Array.isArray((res as { tickets: unknown }).tickets)) {
    return (res as { tickets: Ticket[] }).tickets;
  }
  return [];
}

function formatDate(dateStr?: string) {
  if (!dateStr) return null;
  return new Date(dateStr).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function MaintenancePage() {
  const api = useInzuApi();
  const { organizationId, isLoaded } = useCurrentOrganizationId();
  const [data, setData] = useState<Ticket[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [newOpen, setNewOpen] = useState(false);

  /* New ticket form */
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function fetchTickets() {
    if (!organizationId) return () => {};
    let cancelled = false;
    setLoading(true);
    setError(null);
    api.maintenance
      .list()
      .then((res) => { if (!cancelled) setData(normalizeTickets(res)); })
      .catch((err) => { if (!cancelled) setError(err instanceof ApiError ? err.message : String(err)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }

  useEffect(() => {
    if (!isLoaded || !organizationId) {
      setLoading(false);
      return;
    }
    const cancel = fetchTickets();
    return cancel;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, organizationId]);

  function handleSubmitTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) { setFormError("Title is required"); return; }
    setFormError(null);
    setSubmitting(true);
    api.maintenance
      .create({ title: title.trim(), description: description.trim() || undefined, priority })
      .then(() => {
        setNewOpen(false);
        setTitle(""); setDescription(""); setPriority("medium");
        fetchTickets();
      })
      .catch((err) => setFormError(err instanceof ApiError ? err.message : String(err)))
      .finally(() => setSubmitting(false));
  }

  const inputClass = "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

  return (
    <RequireOrganization>
      <Container className="py-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Maintenance</h1>
            {data && (
              <p className="mt-0.5 text-sm text-muted-foreground">
                {data.length} {data.length === 1 ? "ticket" : "tickets"}
              </p>
            )}
          </div>
          <Button size="sm" onClick={() => setNewOpen(true)}>New ticket</Button>
        </div>

        {loading && <SkeletonList rows={4} />}
        {error && <ListError message={error} onRetry={() => { fetchTickets(); }} />}

        {!loading && !error && data && data.length === 0 && (
          <div className="inzu-empty">
            <Wrench size={28} className="text-muted-foreground" style={{ opacity: 0.4 }} />
            <p className="text-sm text-muted-foreground">No maintenance tickets yet.</p>
            <Button size="sm" onClick={() => setNewOpen(true)}>Log your first ticket</Button>
          </div>
        )}

        {!loading && !error && data && data.length > 0 && (
          <ul style={{ borderRadius: 12, border: "1px solid rgba(144,180,148,0.10)", overflow: "hidden" }}>
            {data.map((ticket) => {
              const id = ticket._id ?? ticket.id;
              const priorityKey = (ticket.priority?.toLowerCase() ?? "medium") as Priority;
              const statusKey = ticket.status?.toLowerCase() ?? "open";

              return (
                <li key={id ?? ticket.title} className="inzu-row flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{ticket.title ?? "Untitled"}</span>
                      <Chip variant="caption" color={priorityKey === "high" || priorityKey === "urgent" ? "rose" : priorityKey === "medium" ? "yellow" : "neutral"}>{priorityKey}</Chip>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                      {ticket.propertyName && <span>{ticket.propertyName}</span>}
                      {ticket.unitNumber && <span>Unit {ticket.unitNumber}</span>}
                      {ticket.description && (
                        <span className="line-clamp-1 max-w-xs">{ticket.description}</span>
                      )}
                      {formatDate(ticket.createdAt) && (
                        <span>{formatDate(ticket.createdAt)}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Chip variant="caption" color={statusKey === "open" ? "lime" : statusKey === "in_progress" ? "yellow" : "neutral"}>{ticket.status ?? "open"}</Chip>
                    {id && <ButtonLink href={`/maintenance/${encodeURIComponent(id)}`} variant="secondary" size="small">View details</ButtonLink>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {/* New ticket dialog */}
        <Dialog open={newOpen} onOpenChange={(open) => { setNewOpen(open); if (!open) { setFormError(null); } }}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>New maintenance ticket</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmitTicket} className="mt-2 flex flex-col gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Title <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Leaking tap in Unit 4B"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={inputClass}
                  autoFocus
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Description</label>
                <textarea
                  placeholder="Describe the issue…"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className={`${inputClass} resize-none`}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as Priority)}
                  className={inputClass}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              {formError && <p className="text-sm text-destructive" role="alert">{formError}</p>}
              <Button type="submit" size="sm" className="w-full mt-1" disabled={submitting}>
                {submitting ? "Creating…" : "Create ticket"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </Container>
    </RequireOrganization>
  );
}
