"use client";

import { useMemo, useState } from "react";
import { DndContext, DragEndEvent, DragOverlay, DragStartEvent, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useDroppable } from "@dnd-kit/core";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/cn";

export type DealData = {
  id: string;
  title: string;
  value: number;
  currency: string;
  stageId: string;
  personName: string | null;
  companyName: string | null;
};

export type StageData = {
  id: string;
  name: string;
  order: number;
  deals: DealData[];
};

export type PipelineData = {
  id: string;
  name: string;
  stages: StageData[];
};

function formatMoney(value: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

function findDeal(stages: StageData[], dealId: string | null) {
  if (!dealId) return null;
  for (const s of stages) {
    const d = s.deals.find((x) => x.id === dealId);
    if (d) return d;
  }
  return null;
}

function buildDealToStageMap(stages: StageData[]) {
  const map = new Map<string, string>();
  for (const s of stages) {
    for (const d of s.deals) map.set(d.id, s.id);
  }
  return map;
}

function isStageId(stages: StageData[], id: string) {
  return stages.some((s) => s.id === id);
}

export function PipelineBoard({ initialData }: { initialData: PipelineData }) {
  const [data, setData] = useState<PipelineData>(initialData);
  const [activeDealId, setActiveDealId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const dealToStage = useMemo(() => buildDealToStageMap(data.stages), [data.stages]);

  async function persist(next: PipelineData) {
    setSaving(true);
    setSaveError(null);

    const payload = {
      pipelineId: next.id,
      stages: next.stages.map((s) => ({
        stageId: s.id,
        dealIds: s.deals.map((d) => d.id),
      })),
    };

    const res = await fetch("/api/pipeline/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setSaveError(j?.error ?? "Could not save changes.");
    }

    setSaving(false);
  }

  function onDragStart(event: DragStartEvent) {
    setActiveDealId(String(event.active.id));
  }

  async function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveDealId(null);

    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    if (activeId === overId) return;

    const activeStageId = dealToStage.get(activeId);
    if (!activeStageId) return;

    // Determine which stage we dropped into.
    const overStageId = isStageId(data.stages, overId)
      ? overId
      : dealToStage.get(overId) ?? null;

    if (!overStageId) return;

    // Clone stages so we can edit immutably
    const stages = data.stages.map((s) => ({ ...s, deals: [...s.deals] }));

    const fromStage = stages.find((s) => s.id === activeStageId)!;
    const toStage = stages.find((s) => s.id === overStageId)!;

    const fromIndex = fromStage.deals.findIndex((d) => d.id === activeId);
    if (fromIndex < 0) return;

    const [moved] = fromStage.deals.splice(fromIndex, 1);

    // Insert position: before the "over" deal if dropping on a deal, otherwise at end
    let insertIndex = toStage.deals.length;
    if (!isStageId(stages, overId)) {
      const overIndex = toStage.deals.findIndex((d) => d.id === overId);
      if (overIndex >= 0) insertIndex = overIndex;
    }

    // If moving within the same stage and we removed earlier, adjust insert index
    if (fromStage.id === toStage.id && insertIndex > fromIndex) {
      insertIndex = Math.max(0, insertIndex - 1);
    }

    toStage.deals.splice(insertIndex, 0, { ...moved, stageId: toStage.id });

    // If within same stage, ensure order matches the final positions (no-op, but keeps intent clear)
    const next: PipelineData = {
      ...data,
      stages: stages.map((s) => ({
        ...s,
        deals: s.deals.map((d, idx) => ({ ...d, stageId: s.id })), // stageId normalization
      })),
    };

    setData(next);
    await persist(next);
  }

  const activeDeal = findDeal(data.stages, activeDealId);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <NewDealInline
          stages={data.stages}
          onCreated={(deal) => {
            setData((prev) => {
              const stages = prev.stages.map((s) => ({ ...s, deals: [...s.deals] }));
              const stage = stages.find((s) => s.id === deal.stageId);
              if (stage) stage.deals.push(deal);
              return { ...prev, stages };
            });
          }}
        />

        <div className="flex items-center gap-2">
          {saving ? (
            <span className="text-xs text-zinc-500">Saving…</span>
          ) : (
            <span className="text-xs text-zinc-500">Saved</span>
          )}
          {saveError ? (
            <span className="text-xs text-red-600">{saveError}</span>
          ) : null}
        </div>
      </div>

      <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd}>
        <div className="flex gap-4 overflow-x-auto pb-2">
          {data.stages.map((stage) => (
            <StageColumn key={stage.id} stage={stage} />
          ))}
        </div>

        <DragOverlay>
          {activeDeal ? (
            <DealCard deal={activeDeal} overlay />
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}

function StageColumn({ stage }: { stage: StageData }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.id });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "w-[320px] shrink-0 rounded-xl border border-zinc-200 bg-white",
        isOver ? "ring-2 ring-zinc-900/10" : ""
      )}
    >
      <div className="p-3 border-b border-zinc-200 flex items-center justify-between">
        <div className="font-medium">{stage.name}</div>
        <div className="text-xs text-zinc-500">{stage.deals.length}</div>
      </div>

      <div className="p-3">
        <SortableContext items={stage.deals.map((d) => d.id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-2 min-h-[40px]">
            {stage.deals.length === 0 ? (
              <div className="text-xs text-zinc-500">Drop a deal here</div>
            ) : null}
            {stage.deals.map((deal) => (
              <DealCard key={deal.id} deal={deal} />
            ))}
          </div>
        </SortableContext>
      </div>
    </div>
  );
}

function DealCard({ deal, overlay }: { deal: DealData; overlay?: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: deal.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "rounded-lg border border-zinc-200 bg-white p-3 shadow-sm",
        isDragging ? "opacity-50" : "",
        overlay ? "shadow-lg" : ""
      )}
      {...attributes}
      {...listeners}
    >
      <div className="text-sm font-semibold leading-snug">{deal.title}</div>

      <div className="mt-1 text-xs text-zinc-600">
        {deal.companyName ? <span className="font-medium">{deal.companyName}</span> : "—"}
        {deal.personName ? <span> · {deal.personName}</span> : null}
      </div>

      <div className="mt-2 text-sm font-medium">
        {formatMoney(deal.value, deal.currency)}
      </div>

      <div className="mt-2 text-[11px] text-zinc-400">
        Drag to move
      </div>
    </div>
  );
}

function NewDealInline({
  stages,
  onCreated,
}: {
  stages: StageData[];
  onCreated: (deal: DealData) => void;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [value, setValue] = useState<string>("0");
  const [stageId, setStageId] = useState(stages[0]?.id ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setLoading(true);
    setError(null);

    const numeric = Number(value);
    if (Number.isNaN(numeric) || numeric < 0) {
      setLoading(false);
      setError("Value must be a number ≥ 0.");
      return;
    }

    const res = await fetch("/api/deals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        value: Math.round(numeric),
        stageId,
      }),
    });

    const data = await res.json().catch(() => ({}));
    setLoading(false);

    if (!res.ok) {
      setError(data?.error ?? "Could not create deal.");
      return;
    }

    onCreated(data.deal as DealData);
    setTitle("");
    setValue("0");
    setOpen(false);
  }

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)}>
        New deal
      </Button>
    );
  }

  return (
    <div className="bg-white border border-zinc-200 rounded-xl p-4 flex items-end gap-2">
      <div className="flex-1">
        <div className="text-xs font-medium text-zinc-600">Title</div>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Deal title" />
      </div>

      <div className="w-32">
        <div className="text-xs font-medium text-zinc-600">Value</div>
        <Input value={value} onChange={(e) => setValue(e.target.value)} inputMode="numeric" />
      </div>

      <div className="w-48">
        <div className="text-xs font-medium text-zinc-600">Stage</div>
        <select
          className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-300"
          value={stageId}
          onChange={(e) => setStageId(e.target.value)}
        >
          {stages.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <Button onClick={create} disabled={loading || title.trim().length === 0}>
        {loading ? "Saving…" : "Create"}
      </Button>

      <Button variant="secondary" onClick={() => setOpen(false)}>
        Cancel
      </Button>

      {error ? (
        <div className="ml-2 text-xs text-red-600">
          {error}
        </div>
      ) : null}
    </div>
  );
}
