import { ChevronDown, Download, Filter, Search, SlidersHorizontal } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { Button, EmptyState } from './ui';
import { DensitySwitcher } from './Glass';

export interface Column<T> {
    key: string;
    header: string;
    render: (row: T) => ReactNode;
    /** value used for sorting + filtering (string/number) */
    value?: (row: T) => string | number;
    sortable?: boolean;
    className?: string;
    hideOnMobile?: boolean;
}

interface Props<T> {
    columns: Column<T>[];
    rows: T[];
    rowKey: (row: T) => string | number;
    searchPlaceholder?: string;
    emptyIcon?: ReactNode;
    emptyTitle?: string;
    emptyDescription?: string;
    emptyPrimary?: { label: string; onClick: () => void };
    emptySecondary?: { label: string; onClick: () => void };
    bulkActions?: (selected: T[], clear: () => void) => ReactNode;
    exportName?: string;
    loading?: boolean;
    savedViews?: { id: string; label: string; apply: (rows: T[]) => T[] }[];
    filterKeys?: string[];
}

/**
 * High-speed data table: sticky header, multi-column filter, saved views,
 * density toggle (compact/comfortable), bulk action bar, and export.
 */
export default function DataTable<T>({
    columns,
    rows,
    rowKey,
    searchPlaceholder = 'Cari...',
    emptyIcon,
    emptyTitle = 'Belum ada data',
    emptyDescription = 'Data akan tampil di sini setelah Anda menambahkannya.',
    emptyPrimary,
    emptySecondary,
    bulkActions,
    exportName = 'data',
    loading = false,
    savedViews = [],
    filterKeys,
}: Props<T>) {
    const [query, setQuery] = useState('');
    const [density, setDensity] = useState<'compact' | 'comfortable'>('comfortable');
    const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null);
    const [selected, setSelected] = useState<Set<string | number>>(new Set());
    const [activeView, setActiveView] = useState<string | null>(null);
    const [showFilters, setShowFilters] = useState(false);
    const [columnFilters, setColumnFilters] = useState<Record<string, string>>({});

    const filterable = filterKeys ?? columns.filter((c) => c.value).map((c) => c.key);

    const filtered = useMemo(() => {
        let out = rows;

        if (query.trim()) {
            const q = query.toLowerCase();
            out = out.filter((row) =>
                columns.some((c) => {
                    const v = c.value ? c.value(row) : '';
                    return String(v).toLowerCase().includes(q);
                }),
            );
        }

        for (const [key, val] of Object.entries(columnFilters)) {
            if (!val.trim()) continue;
            const col = columns.find((c) => c.key === key);
            if (!col?.value) continue;
            out = out.filter((row) => String(col.value!(row)).toLowerCase().includes(val.toLowerCase()));
        }

        if (activeView) {
            const view = savedViews.find((v) => v.id === activeView);
            if (view) out = view.apply(out);
        }

        if (sort) {
            const col = columns.find((c) => c.key === sort.key);
            if (col?.value) {
                out = [...out].sort((a, b) => {
                    const va = col.value!(a);
                    const vb = col.value!(b);
                    const cmp =
                        typeof va === 'number' && typeof vb === 'number'
                            ? va - vb
                            : String(va).localeCompare(String(vb));
                    return sort.dir === 'asc' ? cmp : -cmp;
                });
            }
        }

        return out;
    }, [rows, query, columnFilters, activeView, sort, columns, savedViews]);

    const toggleSelect = (id: string | number) => {
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const allSelected = filtered.length > 0 && filtered.every((r) => selected.has(rowKey(r)));
    const toggleAll = () => {
        if (allSelected) setSelected(new Set());
        else setSelected(new Set(filtered.map(rowKey)));
    };

    const selectedRows = filtered.filter((r) => selected.has(rowKey(r)));

    const exportCsv = () => {
        const header = columns.map((c) => `"${c.header}"`).join(',');
        const body = filtered
            .map((row) => columns.map((c) => `"${String(c.value ? c.value(row) : '').replace(/"/g, '""')}"`).join(','))
            .join('\n');
        const blob = new Blob([`\uFEFF${header}\n${body}`], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${exportName}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const rowPad = density === 'compact' ? 'py-1.5' : 'py-3';

    return (
        <div className="sims-glass-table overflow-hidden">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center gap-2 border-b border-subtle px-4 py-3">
                <div className="relative min-w-[180px] flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" />
                    <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={searchPlaceholder}
                        className="sims-input py-1.5 pl-9 text-sm"
                    />
                </div>

                {savedViews.length > 0 && (
                    <div className="sims-glass-pill flex items-center gap-1 p-1">
                        {savedViews.map((v) => (
                            <button
                                key={v.id}
                                onClick={() => setActiveView(activeView === v.id ? null : v.id)}
                                className={`rounded-lg px-2 py-1 text-xs font-semibold transition ${
                                    activeView === v.id
                                        ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                                        : 'text-muted hover:text-strong'
                                }`}
                            >
                                {v.label}
                            </button>
                        ))}
                    </div>
                )}

                {filterable.length > 0 && (
                    <button
                        onClick={() => setShowFilters((v) => !v)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border border-subtle px-2.5 py-1.5 text-xs font-semibold transition ${
                            showFilters ? 'bg-[var(--surface-muted)] text-strong' : 'text-muted hover:text-strong'
                        }`}
                    >
                        <Filter className="size-3.5" /> Filter
                    </button>
                )}

                <DensitySwitcher
                    groupId="datatable-density"
                    value={density}
                    onChange={(v) => setDensity(v as 'compact' | 'comfortable')}
                    options={[
                        { value: 'compact', label: 'Rapat' },
                        { value: 'comfortable', label: 'Nyaman' },
                    ]}
                />

                <Button type="button" size="sm" variant="secondary" onClick={exportCsv}>
                    <Download className="size-3.5" /> Ekspor
                </Button>
            </div>

            {/* Column filters */}
            {showFilters && filterable.length > 0 && (
                <div className="flex flex-wrap gap-2 border-b border-subtle bg-[var(--surface-subtle)] px-4 py-2.5">
                    {filterable.map((key) => {
                        const col = columns.find((c) => c.key === key);
                        return (
                            <div key={key} className="flex items-center gap-1.5">
                                <SlidersHorizontal className="size-3 text-faint" />
                                <input
                                    value={columnFilters[key] ?? ''}
                                    onChange={(e) => setColumnFilters((prev) => ({ ...prev, [key]: e.target.value }))}
                                    placeholder={col?.header ?? key}
                                    className="sims-input w-36 py-1 text-xs"
                                />
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Bulk action bar */}
            {selected.size > 0 && bulkActions && (
                <div className="sims-animate-in flex items-center gap-2 border-b border-subtle bg-[var(--accent-soft)] px-4 py-2.5">
                    <span className="text-xs font-semibold text-strong">{selected.size} dipilih</span>
                    <div className="ml-auto flex items-center gap-2">
                        {bulkActions(selectedRows, () => setSelected(new Set()))}
                    </div>
                </div>
            )}

            {/* Table */}
            {loading ? (
                <div className="space-y-2 p-4">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <div key={i} className="sims-skeleton h-8" />
                    ))}
                </div>
            ) : rows.length === 0 ? (
                <div className="p-4">
                    <EmptyState
                        icon={emptyIcon}
                        title={emptyTitle}
                        description={emptyDescription}
                        primary={emptyPrimary}
                        secondary={emptySecondary}
                    />
                </div>
            ) : filtered.length === 0 ? (
                <div className="px-4 py-10 text-center text-sm text-muted">
                    Tidak ada data yang cocok dengan filter.
                </div>
            ) : (
                <div className="sims-scroll max-h-[60vh] overflow-auto">
                    <table className="w-full min-w-[640px] text-sm">
                        <thead className="sticky top-0 z-10 bg-[var(--surface-card)]">
                            <tr className="border-b border-subtle text-left text-[11px] uppercase tracking-wider text-muted">
                                {bulkActions && (
                                    <th className="w-10 px-4 py-2.5">
                                        <input
                                            type="checkbox"
                                            checked={allSelected}
                                            onChange={toggleAll}
                                            aria-label="Pilih semua"
                                            className="size-4 rounded border-strong"
                                        />
                                    </th>
                                )}
                                {columns.map((col) => (
                                    <th
                                        key={col.key}
                                        className={`px-4 py-2.5 font-semibold ${col.sortable ? 'cursor-pointer select-none hover:text-strong' : ''} ${col.hideOnMobile ? 'hidden sm:table-cell' : ''}`}
                                        onClick={() => {
                                            if (!col.sortable) return;
                                            setSort((s) =>
                                                s?.key === col.key
                                                    ? { key: col.key, dir: s.dir === 'asc' ? 'desc' : 'asc' }
                                                    : { key: col.key, dir: 'asc' },
                                            );
                                        }}
                                    >
                                        <span className="inline-flex items-center gap-1">
                                            {col.header}
                                            {col.sortable && sort?.key === col.key && (
                                                <ChevronDown
                                                    className={`size-3 ${sort.dir === 'desc' ? 'rotate-180' : ''}`}
                                                />
                                            )}
                                        </span>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((row) => {
                                const id = rowKey(row);
                                const checked = selected.has(id);
                                return (
                                    <tr
                                        key={id}
                                        className={`border-b border-subtle last:border-0 hover:bg-[var(--surface-subtle)] ${checked ? 'bg-[var(--accent-soft)]/40' : ''}`}
                                    >
                                        {bulkActions && (
                                            <td className={`px-4 ${rowPad}`}>
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={() => toggleSelect(id)}
                                                    aria-label="Pilih baris"
                                                    className="size-4 rounded border-strong"
                                                />
                                            </td>
                                        )}
                                        {columns.map((col) => (
                                            <td
                                                key={col.key}
                                                className={`px-4 text-body ${rowPad} ${col.hideOnMobile ? 'hidden sm:table-cell' : ''} ${col.className ?? ''}`}
                                            >
                                                {col.render(row)}
                                            </td>
                                        ))}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            <div className="flex items-center justify-between border-t border-subtle px-4 py-2 text-[11px] text-faint">
                <span>
                    {filtered.length} dari {rows.length} baris
                </span>
                <span>{savedViews.length > 0 ? 'Saved views aktif' : 'Klik header untuk mengurutkan'}</span>
            </div>
        </div>
    );
}
