import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { ArrowLeft, Crown, UsersRound, Search, Filter, Plus, Download, Upload, Pencil, MoreVertical, Trash2, Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { SAMPLE_GROUPS, toCsv, fromCsv, type Group } from "@/lib/groups";

export const Route = createFileRoute("/groups")({
  head: () => ({
    meta: [
      { title: "Groups Manager — Yonic Forward Pro" },
      { name: "description", content: "Search, add, edit, import and export your Telegram groups." },
      { property: "og:title", content: "Groups Manager — Yonic Forward Pro" },
      { property: "og:description", content: "Search, add, edit, import and export your Telegram groups." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GroupsPage,
});

const PER_PAGE = 6;
type Tab = "all" | "active" | "inactive";

function GroupsPage() {
  const [groups, setGroups] = useState<Group[]>(SAMPLE_GROUPS);
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<Tab>("all");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [menu, setMenu] = useState<string | null>(null);
  const [editing, setEditing] = useState<Group | null>(null);
  const [isNew, setIsNew] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const counts = { all: groups.length, active: groups.filter((g) => g.active).length, inactive: groups.filter((g) => !g.active).length };
  const filtered = useMemo(() => groups.filter((g) =>
    (tab === "all" || (tab === "active") === g.active) &&
    (g.name.toLowerCase().includes(q.toLowerCase()) || g.id.includes(q))), [groups, q, tab]);
  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const cur = Math.min(page, pages);
  const rows = filtered.slice((cur - 1) * PER_PAGE, cur * PER_PAGE);
  const allSel = filtered.length > 0 && filtered.every((g) => selected.has(g.id));

  const toggle = (id: string) => { const s = new Set(selected); s.has(id) ? s.delete(id) : s.add(id); setSelected(s); };
  const toggleAll = () => setSelected(allSel ? new Set() : new Set(filtered.map((g) => g.id)));
  const remove = (ids: string[]) => { setGroups(groups.filter((g) => !ids.includes(g.id))); const s = new Set(selected); ids.forEach((i) => s.delete(i)); setSelected(s); setMenu(null); };
  const save = (g: Group) => { setGroups(isNew ? [g, ...groups] : groups.map((x) => x.id === g.id ? g : x)); setEditing(null); };

  const exportCsv = () => {
    const url = URL.createObjectURL(new Blob([toCsv(groups)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "groups.csv"; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };
  const importCsv = async (f: File) => {
    const items = fromCsv(await f.text());
    const ids = new Set(groups.map((g) => g.id));
    setGroups([...items.filter((g) => !ids.has(g.id)), ...groups]);
  };

  return (
    <main className="min-h-screen bg-app px-3 py-4 text-foreground">
      <div className="mx-auto max-w-md space-y-4">
        <header className="flex items-center gap-3">
          <Link to="/" aria-label="Back" className="glass grid size-11 place-items-center rounded-full"><ArrowLeft className="size-5" /></Link>
          <div className="min-w-0 flex-1"><p className="truncate font-semibold">Yonic Forward Pro</p><p className="text-xs text-muted-foreground">Mini App</p></div>
          <span className="flex items-center gap-1 rounded-full border border-gold px-3 py-1 text-sm font-bold"><Crown className="size-4 text-gold" /> PRO</span>
        </header>

        <div className="flex items-center justify-center gap-3 py-1">
          <UsersRound className="size-12 shrink-0 text-primary" />
          <div><h1 className="text-2xl font-bold">Groups Manager</h1><p className="text-sm text-muted-foreground">Manage, Add and Organize All Groups</p></div>
        </div>

        <div className="flex gap-2">
          <label className="glass flex flex-1 items-center gap-2 rounded-xl px-3">
            <Search className="size-4 text-muted-foreground" />
            <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search groups by name or ID..." className="w-full bg-transparent py-3 text-sm outline-hidden" />
          </label>
          <button aria-label="Filter" className="glass grid size-12 place-items-center rounded-xl"><Filter className="size-5" /></button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(["all", "active", "inactive"] as Tab[]).map((t) => (
            <button key={t} onClick={() => { setTab(t); setPage(1); }} className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-sm capitalize ${tab === t ? "btn-glow" : "glass"}`}>
              {t !== "all" && <span className={`size-2 rounded-full ${t === "active" ? "bg-success" : "bg-muted-foreground"}`} />}
              {t} ({counts[t].toLocaleString()})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button onClick={toggleAll} className="mr-auto flex items-center gap-2 text-sm"><Box on={allSel} /> Select All</button>
          {selected.size > 0 && <button onClick={() => remove([...selected])} className="glass flex items-center gap-1 rounded-xl px-3 py-2 text-xs text-destructive"><Trash2 className="size-4" />{selected.size}</button>}
          <button onClick={() => { setIsNew(true); setEditing({ id: "", name: "", members: 0, active: true }); }} className="btn-glow flex items-center gap-1 rounded-xl px-3 py-2 text-xs"><Plus className="size-4" /> Add Group</button>
          <button onClick={() => fileRef.current?.click()} className="glass flex items-center gap-1 rounded-xl px-3 py-2 text-xs"><Download className="size-4" /> Import</button>
          <button onClick={exportCsv} className="glass flex items-center gap-1 rounded-xl px-3 py-2 text-xs"><Upload className="size-4" /> Export</button>
          <input ref={fileRef} type="file" accept=".csv" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void importCsv(f); e.target.value = ""; }} />
        </div>

        <section className="space-y-2">
          {rows.length === 0 && <p className="glass rounded-xl p-6 text-center text-sm text-muted-foreground">No groups found</p>}
          {rows.map((g) => (
            <div key={g.id} className="glass relative flex items-center gap-3 rounded-xl p-3">
              <button aria-label={`Select ${g.name}`} onClick={() => toggle(g.id)}><Box on={selected.has(g.id)} /></button>
              <div className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/40 font-bold">{g.name[0]}</div>
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{g.name}</p><p className="text-xs text-muted-foreground">{g.members.toLocaleString()} members</p></div>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${g.active ? "bg-success text-success-foreground" : "bg-muted text-muted-foreground"}`}>{g.active ? "Active" : "Inactive"}</span>
              <button aria-label={`Edit ${g.name}`} onClick={() => { setIsNew(false); setEditing(g); }}><Pencil className="size-4" /></button>
              <button aria-label={`More for ${g.name}`} onClick={() => setMenu(menu === g.id ? null : g.id)}><MoreVertical className="size-4" /></button>
              {menu === g.id && (
                <div className="absolute right-3 top-12 z-10 w-40 rounded-xl border border-border bg-popover p-1 text-sm shadow-lg">
                  <button onClick={() => { setGroups(groups.map((x) => x.id === g.id ? { ...x, active: !x.active } : x)); setMenu(null); }} className="w-full rounded-lg px-3 py-2 text-left hover:bg-accent">Mark {g.active ? "Inactive" : "Active"}</button>
                  <button onClick={() => remove([g.id])} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-destructive hover:bg-accent"><Trash2 className="size-4" /> Delete</button>
                </div>
              )}
            </div>
          ))}
        </section>

        <div className="flex items-center justify-between gap-2">
          <button disabled={cur <= 1} onClick={() => setPage(cur - 1)} className="glass flex items-center gap-1 rounded-xl px-4 py-2.5 text-sm disabled:opacity-40"><ChevronLeft className="size-4" /> Previous</button>
          <span className="text-sm">Page {cur} of {pages.toLocaleString()}</span>
          <button disabled={cur >= pages} onClick={() => setPage(cur + 1)} className="btn-glow flex items-center gap-1 rounded-xl px-4 py-2.5 text-sm disabled:opacity-40">Next <ChevronRight className="size-4" /></button>
        </div>
      </div>

      {editing && <EditDialog group={editing} isNew={isNew} onClose={() => setEditing(null)} onSave={save} />}
    </main>
  );
}

function EditDialog({ group, isNew, onClose, onSave }: { group: Group; isNew: boolean; onClose: () => void; onSave: (g: Group) => void }) {
  const [g, setG] = useState(group);
  const valid = g.name.trim() && g.id.trim();
  return (
    <div className="fixed inset-0 z-20 grid place-items-center bg-black/60 p-4" onClick={onClose}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); if (valid) onSave({ ...g, name: g.name.trim(), id: g.id.trim() }); }}
        className="w-full max-w-sm space-y-3 rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center justify-between"><h2 className="font-semibold">{isNew ? "Add Group" : "Edit Group"}</h2><button type="button" aria-label="Close" onClick={onClose}><X className="size-5" /></button></div>
        <label className="block text-sm">Group name<input value={g.name} onChange={(e) => setG({ ...g, name: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-input/40 p-2 outline-hidden" /></label>
        <label className="block text-sm">Group ID / @username<input value={g.id} disabled={!isNew} onChange={(e) => setG({ ...g, id: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-input/40 p-2 outline-hidden disabled:opacity-60" /></label>
        <label className="block text-sm">Members<input type="number" min={0} value={g.members} onChange={(e) => setG({ ...g, members: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-border bg-input/40 p-2 outline-hidden" /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={g.active} onChange={(e) => setG({ ...g, active: e.target.checked })} /> Active</label>
        <button disabled={!valid} className="btn-glow w-full rounded-xl py-2.5 font-medium disabled:opacity-50">Save</button>
      </form>
    </div>
  );
}

function Box({ on }: { on: boolean }) {
  return <span className={`grid size-6 shrink-0 place-items-center rounded-md border-2 ${on ? "border-primary bg-primary" : "border-muted-foreground"}`}>{on && <Check className="size-4 text-primary-foreground" />}</span>;
}
