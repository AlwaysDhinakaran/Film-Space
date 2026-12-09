import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  ListChecks,
  MessageSquare,
  Printer,
  Search,
  Send,
  Users,
  Check,
  Plus,
  RefreshCw,
} from 'lucide-react';
import type { Project } from '../utils/studioLogic';
import {
  BREAKDOWN_CATEGORIES,
  getBreakdownCategorySpec,
  formatPageEighths,
  formatShootMinutes,
  getStripColorSpec,
  aggregateMasterElements,
  computeDayOutOfDaysMatrix,
  computeShootDaySummary,
  buildDoodCsv,
  buildDepartmentSheetCsv,
  buildShootingScheduleCsv,
  buildDoodReportPdfHtml,
  buildDepartmentSheetPdfHtml,
  buildShootingSchedulePdfHtml,
  type AggregatedMasterElement,
  type BreakdownCategoryId,
  type BreakdownElementReadiness,
  type ProjectBreakdownDocument,
} from '../utils/breakdownLogic';
import { buildSidesDocxBytes, triggerBinaryDownload } from '../utils/exportDocuments';

/**
 * Helper to trigger iframe-safe printing (never uses window.open).
 */
export function printHtmlViaHiddenIframe(html: string) {
  try {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      return;
    }
    doc.open();
    doc.write(html);
    doc.close();
    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        // Ignore print dialog cancellation
      }
      setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 1500);
    }, 250);
  } catch {
    // Fallback ignored
  }
}

export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const READINESS_OPTIONS: BreakdownElementReadiness[] = [
  'Needed',
  'Sourcing',
  'Confirmed',
  'On Set',
];

function getReadinessBadgeClasses(status: BreakdownElementReadiness, darkMode: boolean): string {
  switch (status) {
    case 'On Set':
      return darkMode
        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
        : 'bg-[#E3FCEF] text-[#006644] border-[#ABF5D1]';
    case 'Confirmed':
      return darkMode
        ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
        : 'bg-[#DEEBFF] text-[#0052CC] border-[#B3D4FF]';
    case 'Sourcing':
      return darkMode
        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
        : 'bg-[#FFFAE6] text-[#974F0C] border-[#FFE380]';
    default:
      return darkMode
        ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
        : 'bg-[#FFEBE6] text-[#BF2600] border-[#FFBDAD]';
  }
}

/* ============================================================================
 * TAB 3: MASTER ELEMENTS DIRECTORY
 * ============================================================================ */
interface MasterElementsViewProps {
  doc: ProjectBreakdownDocument;
  darkMode: boolean;
  canEdit: boolean;
  onUpdateElementMeta: (
    category: BreakdownCategoryId,
    name: string,
    patch: { readiness?: BreakdownElementReadiness; owner?: string; note?: string }
  ) => void;
  onJumpToScene: (sceneId: string) => void;
  onCreateTaskFromElement?: (el: AggregatedMasterElement) => void;
  showToast: (msg: string) => void;
}

export const MasterElementsView: React.FC<MasterElementsViewProps> = ({
  doc,
  darkMode,
  canEdit,
  onUpdateElementMeta,
  onJumpToScene,
  onCreateTaskFromElement,
  showToast,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<BreakdownCategoryId | 'all'>('all');
  const [readinessFilter, setReadinessFilter] = useState<BreakdownElementReadiness | 'all'>('all');

  const allElements = useMemo(() => aggregateMasterElements(doc), [doc]);

  const countsByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    allElements.forEach((e) => {
      map[e.category] = (map[e.category] || 0) + 1;
    });
    return map;
  }, [allElements]);

  const readinessCounts = useMemo(() => {
    const c: Record<BreakdownElementReadiness, number> = {
      Needed: 0,
      Sourcing: 0,
      Confirmed: 0,
      'On Set': 0,
    };
    allElements.forEach((e) => {
      c[e.readiness] = (c[e.readiness] || 0) + 1;
    });
    return c;
  }, [allElements]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allElements.filter((el) => {
      if (categoryFilter !== 'all' && el.category !== categoryFilter) return false;
      if (readinessFilter !== 'all' && el.readiness !== readinessFilter) return false;
      if (!q) return true;
      return (
        el.name.toLowerCase().includes(q) ||
        (el.owner || '').toLowerCase().includes(q) ||
        (el.note || '').toLowerCase().includes(q) ||
        el.sceneNumbers.some((n) => `sc ${n}`.includes(q))
      );
    });
  }, [allElements, categoryFilter, readinessFilter, search]);

  const cycleReadiness = (el: AggregatedMasterElement) => {
    if (!canEdit) return;
    const idx = READINESS_OPTIONS.indexOf(el.readiness);
    const next = READINESS_OPTIONS[(idx + 1) % READINESS_OPTIONS.length];
    onUpdateElementMeta(el.category, el.name, { readiness: next });
    showToast(`${el.name} marked as "${next}"`);
  };

  return (
    <div data-testid="breakdown-elements-view" className="h-full overflow-y-auto p-3 md:p-5 space-y-3 md:space-y-4">
      {/* Mobile Compact Readiness Filter Strip (< 768px — replaces bloated 5-card grid) */}
      <div className="md:hidden flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          type="button"
          onClick={() => setReadinessFilter('all')}
          className={`px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 border transition-colors ${
            readinessFilter === 'all'
              ? 'bg-[#0052CC] text-white border-[#0052CC]'
              : darkMode
              ? 'bg-[#161B22] text-[#C9D1D9] border-[#30363D]'
              : 'bg-white text-[#42526E] border-[#DFE1E6]'
          }`}
        >
          All ({allElements.length})
        </button>
        {READINESS_OPTIONS.map((st) => {
          const active = readinessFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setReadinessFilter(active ? 'all' : st)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 border transition-colors ${
                active
                  ? 'bg-[#0052CC] text-white border-[#0052CC]'
                  : darkMode
                  ? 'bg-[#161B22] text-[#C9D1D9] border-[#30363D]'
                  : 'bg-white text-[#42526E] border-[#DFE1E6]'
              }`}
            >
              {st} ({readinessCounts[st]})
            </button>
          );
        })}
      </div>

      {/* Desktop Top KPI Summary Cards */}
      <div className="hidden md:grid md:grid-cols-5 gap-2.5">
        <button
          type="button"
          onClick={() => setReadinessFilter('all')}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
            readinessFilter === 'all'
              ? 'border-[#0052CC] ring-1 ring-[#0052CC]/30'
              : darkMode
              ? 'border-[#30363D] bg-[#161B22]'
              : 'border-[#DFE1E6] bg-white'
          }`}
        >
          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)]">
            Total Elements
          </div>
          <div className="text-xl font-extrabold text-[var(--txt)] mt-0.5">
            {allElements.length}
          </div>
        </button>
        {READINESS_OPTIONS.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setReadinessFilter(readinessFilter === st ? 'all' : st)}
            className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
              readinessFilter === st
                ? 'border-[#0052CC] ring-1 ring-[#0052CC]/30'
                : darkMode
                ? 'border-[#30363D] bg-[#161B22]'
                : 'border-[#DFE1E6] bg-white'
            }`}
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)]">
              {st}
            </div>
            <div className="text-xl font-extrabold text-[var(--txt)] mt-0.5">
              {readinessCounts[st]}
            </div>
          </button>
        ))}
      </div>

      {/* Search + Category Filter Strip */}
      <div
        className={`p-2.5 md:p-3 rounded-xl border space-y-2 ${
          darkMode ? 'bg-[#161B22] border-[#30363D]' : 'bg-white border-[#DFE1E6]'
        }`}
      >
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--txt-muted)]"
            />
            <input
              type="text"
              data-testid="input-elements-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search cast, props, scenes..."
              className={`w-full pl-9 pr-3 py-1.5 rounded-lg border text-xs focus:outline-none focus:border-[#0052CC] ${
                darkMode
                  ? 'bg-[#0D1117] border-[#30363D] text-[#F0F6FC]'
                  : 'bg-[#F4F5F7] border-[#DFE1E6] text-[#172B4D]'
              }`}
            />
          </div>
          {(categoryFilter !== 'all' || readinessFilter !== 'all' || search) && (
            <button
              type="button"
              onClick={() => {
                setCategoryFilter('all');
                setReadinessFilter('all');
                setSearch('');
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#0052CC] hover:bg-[#DEEBFF]/50 cursor-pointer shrink-0"
            >
              Reset
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 cursor-pointer border transition-colors ${
              categoryFilter === 'all'
                ? 'bg-[#0052CC] text-white border-[#0052CC]'
                : darkMode
                ? 'bg-[#0D1117] text-[#C9D1D9] border-[#30363D]'
                : 'bg-[#F4F5F7] text-[#42526E] border-[#DFE1E6]'
            }`}
          >
            All ({allElements.length})
          </button>
          {BREAKDOWN_CATEGORIES.map((cat) => {
            const count = countsByCategory[cat.id] || 0;
            if (count === 0 && categoryFilter !== cat.id) return null;
            const active = categoryFilter === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(active ? 'all' : cat.id)}
                className="px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 cursor-pointer border flex items-center gap-1.5 transition-all"
                style={{
                  backgroundColor: active
                    ? cat.hex
                    : darkMode
                    ? cat.bgDark
                    : cat.bgLight,
                  color: active ? '#FFFFFF' : darkMode ? cat.textDark : cat.textLight,
                  borderColor: active
                    ? cat.hex
                    : darkMode
                    ? cat.borderDark
                    : cat.borderLight,
                }}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: active ? '#FFFFFF' : cat.hex }}
                />
                {cat.shortLabel} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div
          className={`p-10 rounded-xl border text-center ${
            darkMode ? 'bg-[#161B22] border-[#30363D]' : 'bg-white border-[#DFE1E6]'
          }`}
        >
          <ListChecks size={28} className="mx-auto text-[var(--txt-muted)] mb-2" />
          <div className="text-sm font-bold text-[var(--txt)]">No matching elements found</div>
          <p className="text-xs text-[var(--txt-muted)] mt-1">
            Tag elements in the Script Breakdown tab or adjust your category filter.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div
            className={`hidden md:block rounded-xl border overflow-hidden ${
              darkMode ? 'bg-[#161B22] border-[#30363D]' : 'bg-white border-[#DFE1E6]'
            }`}
          >
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr
                  className={`border-b text-[10px] font-bold uppercase tracking-wider ${
                    darkMode
                      ? 'bg-[#0D1117] border-[#30363D] text-[#8B949E]'
                      : 'bg-[#F4F5F7] border-[#DFE1E6] text-[#5E6C84]'
                  }`}
                >
                  <th className="py-2.5 px-3">Element / Cast</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3 text-center">Qty</th>
                  <th className="py-2.5 px-3">Scenes Used</th>
                  <th className="py-2.5 px-3">Shoot Days</th>
                  <th className="py-2.5 px-3">Readiness</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filtered.map((el) => {
                  const spec = getBreakdownCategorySpec(el.category);
                  return (
                    <tr
                      key={el.key}
                      data-testid={`master-element-row-${el.key}`}
                      className={darkMode ? 'hover:bg-[#1F2937]/40' : 'hover:bg-[#F9FAFB]'}
                    >
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-[var(--txt)] flex items-center gap-1.5">
                          {el.castId && (
                            <span
                              className="px-1.5 py-0.5 rounded text-[10px] font-extrabold"
                              style={{
                                backgroundColor: darkMode ? spec.bgDark : spec.bgLight,
                                color: darkMode ? spec.textDark : spec.textLight,
                              }}
                            >
                              #{el.castId}
                            </span>
                          )}
                          {el.name}
                        </div>
                        {el.note && (
                          <div className="text-[11px] text-[var(--txt-muted)] truncate max-w-[260px]">
                            {el.note}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border"
                          style={{
                            backgroundColor: darkMode ? spec.bgDark : spec.bgLight,
                            color: darkMode ? spec.textDark : spec.textLight,
                            borderColor: darkMode ? spec.borderDark : spec.borderLight,
                          }}
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: spec.hex }}
                          />
                          {spec.shortLabel}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-[var(--txt)]">
                        {el.totalQuantity}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex flex-wrap gap-1">
                          {el.sceneIds.map((sid, idx) => (
                            <button
                              key={sid}
                              type="button"
                              onClick={() => onJumpToScene(sid)}
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                                darkMode
                                  ? 'bg-[#21262D] text-[#79C0FF] hover:bg-[#30363D]'
                                  : 'bg-[#DEEBFF] text-[#0052CC] hover:bg-[#B3D4FF]'
                              }`}
                            >
                              Sc {el.sceneNumbers[idx]}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        {el.shootDayNumbers.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {el.shootDayNumbers.map((dNum) => (
                              <span
                                key={dNum}
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  darkMode
                                    ? 'bg-[#30363D] text-[#F0F6FC]'
                                    : 'bg-[#EBECF0] text-[#172B4D]'
                                }`}
                              >
                                D{dNum}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[11px] text-[var(--txt-muted)]">Unscheduled</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          data-testid={`btn-element-readiness-${el.key}`}
                          disabled={!canEdit}
                          onClick={() => cycleReadiness(el)}
                          title={canEdit ? 'Click to cycle readiness status' : undefined}
                          className={`px-2 py-0.5 rounded-md border text-[11px] font-bold transition-transform active:scale-95 ${
                            canEdit ? 'cursor-pointer' : 'cursor-default opacity-80'
                          } ${getReadinessBadgeClasses(el.readiness, darkMode)}`}
                        >
                          {el.readiness}
                        </button>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {onCreateTaskFromElement && canEdit && (
                          <button
                            type="button"
                            data-testid={`btn-element-create-task-${el.key}`}
                            onClick={() => onCreateTaskFromElement(el)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                              el.linkedTaskId
                                ? darkMode
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                  : 'bg-[#E3FCEF] text-[#006644] border border-[#ABF5D1]'
                                : 'bg-[#0052CC] hover:bg-[#0747A6] text-white'
                            }`}
                          >
                            {el.linkedTaskId ? (
                              <>
                                <Check size={12} /> Task Linked
                              </>
                            ) : (
                              <>
                                <Plus size={12} /> Task
                              </>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List View */}
          <div className="md:hidden space-y-2">
            {filtered.map((el) => {
              const spec = getBreakdownCategorySpec(el.category);
              return (
                <div
                  key={el.key}
                  className={`p-3 rounded-xl border space-y-2 ${
                    darkMode ? 'bg-[#161B22] border-[#30363D]' : 'bg-white border-[#DFE1E6]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className="px-1.5 py-0.5 rounded text-[10px] font-bold border"
                          style={{
                            backgroundColor: darkMode ? spec.bgDark : spec.bgLight,
                            color: darkMode ? spec.textDark : spec.textLight,
                            borderColor: darkMode ? spec.borderDark : spec.borderLight,
                          }}
                        >
                          {spec.shortLabel}
                        </span>
                        {el.castId && (
                          <span className="text-[11px] font-extrabold text-[var(--txt-muted)]">
                            #{el.castId}
                          </span>
                        )}
                        <span className="text-xs font-extrabold text-[var(--txt)] truncate">
                          {el.name}
                        </span>
                        <span
                          className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                            darkMode
                              ? 'bg-[#21262D] text-[#8B949E]'
                              : 'bg-[#F4F5F7] text-[#5E6C84]'
                          }`}
                        >
                          Qty ×{el.totalQuantity}
                        </span>
                      </div>
                      {el.note && (
                        <p className="text-[11px] text-[var(--txt-muted)] mt-1">{el.note}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => cycleReadiness(el)}
                      title={canEdit ? 'Tap to cycle readiness status' : undefined}
                      className={`px-2 py-0.5 rounded-md border text-[10px] font-bold shrink-0 inline-flex items-center gap-1 active:scale-95 transition-transform ${getReadinessBadgeClasses(
                        el.readiness,
                        darkMode
                      )}`}
                    >
                      {el.readiness}
                      {canEdit && <RefreshCw size={9} className="opacity-70" />}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 flex-wrap pt-1.5 border-t border-[var(--border)]">
                    <div className="flex items-center gap-1 flex-wrap">
                      {el.sceneIds.map((sid, idx) => (
                        <button
                          key={sid}
                          type="button"
                          onClick={() => onJumpToScene(sid)}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            darkMode
                              ? 'bg-[#21262D] text-[#79C0FF]'
                              : 'bg-[#DEEBFF] text-[#0052CC]'
                          }`}
                        >
                          Sc {el.sceneNumbers[idx]}
                        </button>
                      ))}
                      {el.shootDayNumbers.map((dNum) => (
                        <span
                          key={dNum}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            darkMode
                              ? 'bg-[#30363D] text-[#F0F6FC]'
                              : 'bg-[#EBECF0] text-[#172B4D]'
                          }`}
                        >
                          D{dNum}
                        </span>
                      ))}
                    </div>
                    {onCreateTaskFromElement && canEdit && (
                      <button
                        type="button"
                        onClick={() => onCreateTaskFromElement(el)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 shrink-0 ${
                          el.linkedTaskId
                            ? darkMode
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'bg-[#E3FCEF] text-[#006644] border border-[#ABF5D1]'
                            : 'bg-[#0052CC] text-white'
                        }`}
                      >
                        {el.linkedTaskId ? (
                          <>
                            <Check size={11} /> Task Linked
                          </>
                        ) : (
                          <>
                            <Plus size={11} /> Create Task
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

/* ============================================================================
 * TAB 4: PRODUCTION REPORTS (DOOD MATRIX, DEPARTMENT SHEETS, SCHEDULE PDF)
 * ============================================================================ */
interface ProductionReportsViewProps {
  doc: ProjectBreakdownDocument;
  project: Project;
  darkMode: boolean;
  canExport?: boolean;
  onShareSummaryToChat?: (title: string, summaryText: string) => void;
  showToast: (msg: string) => void;
}

export const ProductionReportsView: React.FC<ProductionReportsViewProps> = ({
  doc,
  project,
  darkMode,
  canExport = true,
  onShareSummaryToChat,
  showToast,
}) => {
  const [reportSubTab, setReportSubTab] = useState<'dood' | 'department' | 'schedule'>('dood');
  const [doodCategory, setDoodCategory] = useState<BreakdownCategoryId | 'all'>('cast');
  const [deptCategory, setDeptCategory] = useState<BreakdownCategoryId | 'all'>('all');

  const doodRows = useMemo(
    () => computeDayOutOfDaysMatrix(doc, doodCategory),
    [doc, doodCategory]
  );

  const deptElements = useMemo(
    () =>
      aggregateMasterElements(doc).filter((e) =>
        deptCategory === 'all' ? true : e.category === deptCategory
      ),
    [doc, deptCategory]
  );

  const sceneMap = useMemo(() => new Map(doc.scenes.map((s) => [s.id, s])), [doc.scenes]);

  const handlePrintCurrentReport = () => {
    const html =
      reportSubTab === 'dood'
        ? buildDoodReportPdfHtml(doc, project, doodCategory)
        : reportSubTab === 'department'
        ? buildDepartmentSheetPdfHtml(doc, project, deptCategory)
        : buildShootingSchedulePdfHtml(doc, project);
    printHtmlViaHiddenIframe(html);
    showToast('Opened print preview for report.');
  };

  const handleExportCurrentCsv = () => {
    const slug =
      project.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'report';
    if (reportSubTab === 'dood') {
      const csv = buildDoodCsv(doc, doodCategory);
      downloadTextFile(`${slug}-dood-${doodCategory}.csv`, csv, 'text/csv;charset=utf-8');
      showToast('Exported Day Out of Days (DOOD) CSV.');
    } else if (reportSubTab === 'department') {
      const csv = buildDepartmentSheetCsv(doc, deptCategory);
      downloadTextFile(`${slug}-department-${deptCategory}.csv`, csv, 'text/csv;charset=utf-8');
      showToast('Exported Department Breakdown CSV.');
    } else {
      const csv = buildShootingScheduleCsv(doc);
      downloadTextFile(`${slug}-shooting-schedule.csv`, csv, 'text/csv;charset=utf-8');
      showToast('Exported Shooting Schedule CSV.');
    }
  };

  const handleShareScheduleToChat = () => {
    if (!onShareSummaryToChat) return;
    const lines = doc.shootDays.map((d) => {
      const st = computeShootDaySummary(doc, d);
      const scNums = d.sceneIds
        .map((id) => sceneMap.get(id)?.sceneNumber)
        .filter(Boolean)
        .map((n) => `Sc ${n}`)
        .join(', ');
      return `• ${d.label}${d.shootDate ? ` (${d.shootDate})` : ''}: ${st.sceneCount} scenes (${formatPageEighths(st.totalEighths)}) — ${scNums || 'TBD'}`;
    });
    onShareSummaryToChat(
      `${project.name} · Shooting Schedule Update`,
      `📋 Stripboard Schedule (${doc.shootDays.length} Shoot Days · ${doc.scenes.length} Scenes):\n${lines.join('\n')}`
    );
  };

  return (
    <div data-testid="breakdown-reports-view" className="h-full overflow-y-auto p-3 md:p-5 space-y-3 md:space-y-4">
      {/* Sub-tabs (Single 3-col segmented row on Mobile) + Clean Export Bar */}
      <div
        className={`p-2.5 md:p-3 rounded-xl border flex flex-col md:flex-row md:items-center md:justify-between gap-2 ${
          darkMode ? 'bg-[#161B22] border-[#30363D]' : 'bg-white border-[#DFE1E6]'
        }`}
      >
        <div
          className={`grid grid-cols-3 md:flex md:items-center gap-1 md:gap-1.5 p-1 md:p-0 rounded-lg ${
            darkMode ? 'bg-[#0D1117] md:bg-transparent' : 'bg-[#F4F5F7] md:bg-transparent'
          }`}
        >
          <button
            type="button"
            data-testid="report-tab-dood"
            onClick={() => setReportSubTab('dood')}
            className={`px-2 md:px-3 py-1.5 rounded-md md:rounded-lg text-[11px] md:text-xs font-bold flex items-center justify-center gap-1 md:gap-1.5 cursor-pointer transition-colors ${
              reportSubTab === 'dood'
                ? 'bg-[#0052CC] text-white shadow-xs'
                : darkMode
                ? 'text-[#C9D1D9] md:bg-[#0D1117] hover:bg-[#21262D]'
                : 'text-[#42526E] md:bg-[#F4F5F7] hover:bg-[#EBECF0]'
            }`}
          >
            <Users size={13} className="shrink-0" />
            <span className="md:hidden">DOOD</span>
            <span className="hidden md:inline">Day Out of Days (DOOD)</span>
          </button>
          <button
            type="button"
            data-testid="report-tab-department"
            onClick={() => setReportSubTab('department')}
            className={`px-2 md:px-3 py-1.5 rounded-md md:rounded-lg text-[11px] md:text-xs font-bold flex items-center justify-center gap-1 md:gap-1.5 cursor-pointer transition-colors ${
              reportSubTab === 'department'
                ? 'bg-[#0052CC] text-white shadow-xs'
                : darkMode
                ? 'text-[#C9D1D9] md:bg-[#0D1117] hover:bg-[#21262D]'
                : 'text-[#42526E] md:bg-[#F4F5F7] hover:bg-[#EBECF0]'
            }`}
          >
            <ClipboardList size={13} className="shrink-0" />
            <span className="md:hidden">Dept</span>
            <span className="hidden md:inline">Department Sheets</span>
          </button>
          <button
            type="button"
            data-testid="report-tab-schedule"
            onClick={() => setReportSubTab('schedule')}
            className={`px-2 md:px-3 py-1.5 rounded-md md:rounded-lg text-[11px] md:text-xs font-bold flex items-center justify-center gap-1 md:gap-1.5 cursor-pointer transition-colors ${
              reportSubTab === 'schedule'
                ? 'bg-[#0052CC] text-white shadow-xs'
                : darkMode
                ? 'text-[#C9D1D9] md:bg-[#0D1117] hover:bg-[#21262D]'
                : 'text-[#42526E] md:bg-[#F4F5F7] hover:bg-[#EBECF0]'
            }`}
          >
            <FileText size={13} className="shrink-0" />
            <span className="md:hidden">Schedule</span>
            <span className="hidden md:inline">Shooting Schedule</span>
          </button>
        </div>

        {/* Clean single-row Export actions (Export CSV + Print PDF only) */}
        {(canExport || (reportSubTab === 'schedule' && onShareSummaryToChat)) && (
          <div className="flex items-center gap-1.5 pt-2 md:pt-0 border-t md:border-t-0 border-[var(--border)]">
            {canExport && (
              <>
                <button
                  type="button"
                  data-testid="btn-export-report-csv"
                  onClick={handleExportCurrentCsv}
                  className={`flex-1 md:flex-none px-2 md:px-2.5 py-1.5 rounded-lg border text-[11px] md:text-xs font-bold flex items-center justify-center gap-1 md:gap-1.5 cursor-pointer ${
                    darkMode
                      ? 'border-[#30363D] bg-[#0D1117] text-[#C9D1D9] hover:bg-[#21262D]'
                      : 'border-[#DFE1E6] bg-white text-[#172B4D] hover:bg-[#F4F5F7]'
                  }`}
                >
                  <FileSpreadsheet size={13} className="shrink-0" />
                  <span className="md:hidden">CSV</span>
                  <span className="hidden md:inline">Export CSV</span>
                </button>
                <button
                  type="button"
                  data-testid="btn-print-report"
                  onClick={handlePrintCurrentReport}
                  className="flex-1 md:flex-none px-2 md:px-3 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-[11px] md:text-xs font-bold flex items-center justify-center gap-1 md:gap-1.5 cursor-pointer"
                >
                  <Printer size={13} className="shrink-0" />
                  <span className="md:hidden">Print PDF</span>
                  <span className="hidden md:inline">Print PDF</span>
                </button>
              </>
            )}
            {reportSubTab === 'schedule' && onShareSummaryToChat && (
              <button
                type="button"
                onClick={handleShareScheduleToChat}
                className="flex-1 md:flex-none px-2 md:px-3 py-1.5 rounded-lg bg-[#006644] hover:bg-[#004D33] text-white text-[11px] md:text-xs font-bold flex items-center justify-center gap-1 md:gap-1.5 cursor-pointer"
              >
                <MessageSquare size={13} className="shrink-0" />
                <span className="md:hidden">Share</span>
                <span className="hidden md:inline">Share to Chat</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* DOOD MATRIX */}
      {reportSubTab === 'dood' && (
        <div
          className={`rounded-xl border overflow-hidden ${
            darkMode ? 'bg-[#161B22] border-[#30363D]' : 'bg-white border-[#DFE1E6]'
          }`}
        >
          <div className="p-3 border-b border-[var(--border)] flex flex-col md:flex-row md:items-center md:justify-between gap-2.5">
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-[var(--txt)]">
                Day Out of Days (DOOD) Matrix
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pt-1 text-[10px] sm:text-[11px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                  SW Start
                </span>
                <span className="px-1.5 py-0.5 rounded bg-blue-500/15 font-bold text-blue-700 dark:text-blue-300 shrink-0">
                  W Work
                </span>
                <span className="px-1.5 py-0.5 rounded bg-amber-500/15 font-bold text-amber-700 dark:text-amber-300 shrink-0">
                  H Hold
                </span>
                <span className="px-1.5 py-0.5 rounded bg-rose-500/15 font-bold text-rose-700 dark:text-rose-300 shrink-0">
                  WF Finish
                </span>
                <span className="px-1.5 py-0.5 rounded bg-purple-500/15 font-bold text-purple-700 dark:text-purple-300 shrink-0">
                  SWF 1-Day
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 w-full md:w-auto">
              <Filter size={13} className="text-[var(--txt-muted)] shrink-0" />
              <select
                aria-label="Filter DOOD Category"
                value={doodCategory}
                onChange={(e) => setDoodCategory(e.target.value as BreakdownCategoryId | 'all')}
                className={`w-full md:w-auto px-2.5 py-1.5 rounded-lg border text-xs font-bold focus:outline-none ${
                  darkMode
                    ? 'bg-[#0D1117] border-[#30363D] text-[#F0F6FC]'
                    : 'bg-[#F4F5F7] border-[#DFE1E6] text-[#172B4D]'
                }`}
              >
                <option value="cast">Cast Members (Standard DOOD)</option>
                <option value="vehicles">Vehicles / Picture Cars</option>
                <option value="equipment">Special Equipment</option>
                <option value="stunts">Stunts</option>
                <option value="props">Props</option>
                <option value="all">All Categories</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table data-testid="dood-matrix-table" className="w-full text-left border-collapse text-xs">
              <thead>
                <tr
                  className={`border-b text-[10px] font-bold uppercase ${
                    darkMode
                      ? 'bg-[#0D1117] border-[#30363D] text-[#8B949E]'
                      : 'bg-[#F4F5F7] border-[#DFE1E6] text-[#5E6C84]'
                  }`}
                >
                  <th
                    className={`py-2.5 px-3 sticky left-0 z-10 min-w-[160px] ${
                      darkMode ? 'bg-[#0D1117]' : 'bg-[#F4F5F7]'
                    }`}
                  >
                    Name / Element
                  </th>
                  {doc.shootDays.map((d) => (
                    <th key={d.id} className="py-2.5 px-2 text-center min-w-[54px]">
                      <div>D{d.dayNumber}</div>
                      {d.shootDate && (
                        <div className="text-[9px] font-normal opacity-75">{d.shootDate.slice(5)}</div>
                      )}
                    </th>
                  ))}
                  <th className="py-2.5 px-2 text-center">Work</th>
                  <th className="py-2.5 px-2 text-center">Hold</th>
                  <th className="py-2.5 px-2 text-center">Span</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {doodRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={doc.shootDays.length + 4}
                      className="py-8 text-center text-[var(--txt-muted)]"
                    >
                      No elements tagged in this category yet.
                    </td>
                  </tr>
                ) : (
                  doodRows.map((row) => (
                    <tr key={row.key}>
                      <td
                        className={`py-2 px-3 font-bold text-[var(--txt)] sticky left-0 z-10 border-r border-[var(--border)] ${
                          darkMode ? 'bg-[#161B22]' : 'bg-white'
                        }`}
                      >
                        {row.castId ? `#${row.castId} ` : ''}
                        {row.name}
                      </td>
                      {doc.shootDays.map((d) => {
                        const code = row.cellsByDayId[d.id] || '';
                        const cellCls =
                          code === 'SW'
                            ? darkMode
                              ? 'bg-emerald-500/25 text-emerald-300'
                              : 'bg-[#DCFCE7] text-[#166534]'
                            : code === 'SWF'
                            ? darkMode
                              ? 'bg-purple-500/25 text-purple-300'
                              : 'bg-[#F3E8FF] text-[#6B21A8]'
                            : code === 'WF'
                            ? darkMode
                              ? 'bg-rose-500/25 text-rose-300'
                              : 'bg-[#FEE2E2] text-[#991B1B]'
                            : code === 'W'
                            ? darkMode
                              ? 'bg-blue-500/25 text-blue-300'
                              : 'bg-[#DBEAFE] text-[#1E40AF]'
                            : code === 'H'
                            ? darkMode
                              ? 'bg-amber-500/25 text-amber-300'
                              : 'bg-[#FEF9C3] text-[#854D0E]'
                            : 'text-[var(--txt-muted)]';
                        return (
                          <td
                            key={d.id}
                            className={`py-2 px-2 text-center font-extrabold border-r border-[var(--border)] ${cellCls}`}
                          >
                            {code || '·'}
                          </td>
                        );
                      })}
                      <td className="py-2 px-2 text-center font-extrabold text-[var(--txt)]">
                        {row.workDays}
                      </td>
                      <td className="py-2 px-2 text-center font-bold text-amber-600 dark:text-amber-400">
                        {row.holdDays}
                      </td>
                      <td className="py-2 px-2 text-center text-[var(--txt-muted)]">
                        {row.totalDaysSpan}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DEPARTMENT BREAKDOWN SHEETS */}
      {reportSubTab === 'department' && (
        <div
          className={`rounded-xl border overflow-hidden ${
            darkMode ? 'bg-[#161B22] border-[#30363D]' : 'bg-white border-[#DFE1E6]'
          }`}
        >
          <div className="p-3 border-b border-[var(--border)] flex flex-col md:flex-row md:items-center md:justify-between gap-2">
            <div>
              <div className="text-sm font-extrabold text-[var(--txt)]">
                Department Breakdown Checklist
              </div>
              <div className="text-[11px] text-[var(--txt-muted)]">
                Export focused checklists for Art, Props, Costume, Camera, Stunts, or VFX HODs.
              </div>
            </div>
            <select
              aria-label="Filter Department"
              value={deptCategory}
              onChange={(e) => setDeptCategory(e.target.value as BreakdownCategoryId | 'all')}
              className={`w-full md:w-auto px-2.5 py-1.5 rounded-lg border text-xs font-bold focus:outline-none ${
                darkMode
                  ? 'bg-[#0D1117] border-[#30363D] text-[#F0F6FC]'
                  : 'bg-[#F4F5F7] border-[#DFE1E6] text-[#172B4D]'
              }`}
            >
              <option value="all">All Departments ({aggregateMasterElements(doc).length})</option>
              {BREAKDOWN_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} — {c.department}
                </option>
              ))}
            </select>
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr
                  className={`border-b text-[10px] font-bold uppercase ${
                    darkMode
                      ? 'bg-[#0D1117] border-[#30363D] text-[#8B949E]'
                      : 'bg-[#F4F5F7] border-[#DFE1E6] text-[#5E6C84]'
                  }`}
                >
                  <th className="py-2.5 px-3">Element</th>
                  <th className="py-2.5 px-3">Department</th>
                  <th className="py-2.5 px-3 text-center">Qty</th>
                  <th className="py-2.5 px-3">Scenes</th>
                  <th className="py-2.5 px-3">Shoot Days</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {deptElements.map((el) => {
                  const spec = getBreakdownCategorySpec(el.category);
                  return (
                    <tr key={el.key}>
                      <td className="py-2 px-3 font-bold text-[var(--txt)]">{el.name}</td>
                      <td className="py-2 px-3 text-[var(--txt-muted)]">{spec.department}</td>
                      <td className="py-2 px-3 text-center font-bold text-[var(--txt)]">
                        {el.totalQuantity}
                      </td>
                      <td className="py-2 px-3 text-[var(--txt)]">
                        {el.sceneNumbers.map((n) => `Sc ${n}`).join(', ')}
                      </td>
                      <td className="py-2 px-3 text-[var(--txt)]">
                        {el.shootDayNumbers.map((d) => `Day ${d}`).join(', ') || 'Unscheduled'}
                      </td>
                      <td className="py-2 px-3">
                        <span
                          className={`px-2 py-0.5 rounded border text-[10px] font-bold ${getReadinessBadgeClasses(
                            el.readiness,
                            darkMode
                          )}`}
                        >
                          {el.readiness}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Department Checklist Cards (< 768px) */}
          <div className="md:hidden divide-y divide-[var(--border)]">
            {deptElements.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--txt-muted)]">
                No elements tagged in this department yet.
              </div>
            ) : (
              deptElements.map((el) => {
                const spec = getBreakdownCategorySpec(el.category);
                return (
                  <div key={el.key} className="p-3 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-[var(--txt)] truncate">
                          {el.name}
                        </div>
                        <div className="text-[10px] font-semibold text-[var(--txt-muted)]">
                          {spec.department} · Qty ×{el.totalQuantity}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded border text-[10px] font-bold shrink-0 ${getReadinessBadgeClasses(
                          el.readiness,
                          darkMode
                        )}`}
                      >
                        {el.readiness}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1 text-[10px]">
                      {el.sceneNumbers.map((n) => (
                        <span
                          key={n}
                          className={`px-1.5 py-0.5 rounded font-bold ${
                            darkMode
                              ? 'bg-[#21262D] text-[#79C0FF]'
                              : 'bg-[#DEEBFF] text-[#0052CC]'
                          }`}
                        >
                          Sc {n}
                        </span>
                      ))}
                      {el.shootDayNumbers.length > 0 ? (
                        el.shootDayNumbers.map((d) => (
                          <span
                            key={d}
                            className={`px-1.5 py-0.5 rounded font-bold ${
                              darkMode
                                ? 'bg-[#30363D] text-[#F0F6FC]'
                                : 'bg-[#EBECF0] text-[#172B4D]'
                            }`}
                          >
                            Day {d}
                          </span>
                        ))
                      ) : (
                        <span className="text-[var(--txt-muted)] font-semibold">Unscheduled</span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* SHOOTING SCHEDULE SUMMARY */}
      {reportSubTab === 'schedule' && (
        <div className="space-y-3">
          {doc.shootDays.map((day) => {
            const st = computeShootDaySummary(doc, day);
            return (
              <div
                key={day.id}
                className={`rounded-xl border overflow-hidden ${
                  darkMode ? 'bg-[#161B22] border-[#30363D]' : 'bg-white border-[#DFE1E6]'
                }`}
              >
                <div className="px-3 md:px-3.5 py-2 md:py-2.5 bg-[#172B4D] text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs">
                  <div className="font-extrabold">
                    {day.label}
                    {day.shootDate ? ` · ${day.shootDate}` : ''}
                    {day.locationHeader ? ` — ${day.locationHeader}` : ''}
                  </div>
                  <div className="text-[11px] font-semibold opacity-90">
                    {st.sceneCount} Scenes · {formatPageEighths(st.totalEighths)} · Est.{' '}
                    {formatShootMinutes(st.totalEstMinutes)}
                  </div>
                </div>
                <div className="divide-y divide-[var(--border)]">
                  {day.sceneIds.length === 0 ? (
                    <div className="p-3 text-xs text-[var(--txt-muted)]">
                      No scenes assigned to this shoot day.
                    </div>
                  ) : (
                    day.sceneIds.map((sid) => {
                      const sc = sceneMap.get(sid);
                      if (!sc) return null;
                      const col = getStripColorSpec(sc.intExt, sc.timeOfDay);
                      return (
                        <div
                          key={sid}
                          className="px-3 py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2 text-xs"
                          style={{
                            borderLeft: `4px solid ${col.accentBarHex}`,
                            backgroundColor: darkMode ? col.stripBgDark : col.stripBgLight,
                            color: darkMode ? col.stripTextDark : col.stripTextLight,
                          }}
                        >
                          <div className="flex items-center justify-between sm:justify-start gap-2 min-w-0">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="font-extrabold shrink-0">Sc {sc.sceneNumber}</span>
                              <span className="font-bold truncate">{sc.location}</span>
                            </div>
                            <span className="sm:hidden text-[10px] font-bold opacity-85 shrink-0">
                              {formatPageEighths(sc.pageEighths)} · {formatShootMinutes(sc.estShootMinutes)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between sm:justify-end gap-3 text-[10px] sm:text-[11px] font-semibold opacity-85">
                            <span>
                              {sc.intExt} · {sc.timeOfDay}
                            </span>
                            <span className="hidden sm:inline">{formatPageEighths(sc.pageEighths)}</span>
                            <span className="hidden sm:inline">{formatShootMinutes(sc.estShootMinutes)}</span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * TAB 5: PRINTABLE SHOOT-DAY & ACTOR SIDES
 * ============================================================================ */
interface PrintableSidesViewProps {
  doc: ProjectBreakdownDocument;
  project: Project;
  darkMode: boolean;
  canExport?: boolean;
  onShareSidesToChat?: (title: string, summaryText: string) => void;
  showToast: (msg: string) => void;
}

export const PrintableSidesView: React.FC<PrintableSidesViewProps> = ({
  doc,
  project,
  darkMode,
  canExport = true,
  onShareSidesToChat,
  showToast,
}) => {
  const [selectionMode, setSelectionMode] = useState<'day' | 'cast' | 'custom'>('day');
  const [selectedDayId, setSelectedDayId] = useState<string>(doc.shootDays[0]?.id || '');
  const [selectedCastName, setSelectedCastName] = useState<string>('');
  const [customSceneIds, setCustomSceneIds] = useState<string[]>(() =>
    doc.scenes.slice(0, 2).map((s) => s.id)
  );
  const [includeCoverSheet, setIncludeCoverSheet] = useState(true);
  const [halfPageFormat, setHalfPageFormat] = useState(true);

  const castList = useMemo(
    () => aggregateMasterElements(doc).filter((e) => e.category === 'cast'),
    [doc]
  );

  const activeCast = selectedCastName || castList[0]?.name || '';
  const activeDay =
    doc.shootDays.find((d) => d.id === selectedDayId) || doc.shootDays[0] || null;

  const selectedSceneIds = useMemo(() => {
    if (selectionMode === 'day') {
      return activeDay ? activeDay.sceneIds : [];
    }
    if (selectionMode === 'cast') {
      if (!activeCast) return [];
      return doc.scenes
        .filter((sc) =>
          sc.elements.some(
            (e) =>
              e.category === 'cast' &&
              e.name.trim().toLowerCase() === activeCast.trim().toLowerCase()
          )
        )
        .map((s) => s.id);
    }
    return customSceneIds;
  }, [selectionMode, activeDay, activeCast, doc.scenes, customSceneIds]);

  const sidesTitle =
    selectionMode === 'day'
      ? `${activeDay?.label || 'Shoot Day'} Sides${activeDay?.shootDate ? ` (${activeDay.shootDate})` : ''}`
      : selectionMode === 'cast'
      ? `Actor Sides — ${activeCast || 'Cast'}`
      : `Custom Production Sides (${selectedSceneIds.length} Scenes)`;

  const selectedScenes = useMemo(() => {
    const map = new Map(doc.scenes.map((s) => [s.id, s]));
    return selectedSceneIds
      .map((id) => map.get(id))
      .filter((s): s is (typeof doc.scenes)[number] => Boolean(s));
  }, [doc.scenes, selectedSceneIds]);

  const totalEighths = useMemo(
    () => selectedScenes.reduce((sum, s) => sum + s.pageEighths, 0),
    [selectedScenes]
  );

  const handleExportSidesDocx = async () => {
    try {
      const bytes = await buildSidesDocxBytes(doc, project, {
        title: sidesTitle,
        subtitle: `Script: ${doc.screenplayName}`,
        sceneIds: selectedSceneIds,
        includeCoverSheet,
        halfPageFormat,
      });
      const slug =
        sidesTitle
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'production-sides';
      triggerBinaryDownload(
        bytes,
        `${slug}.docx`,
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      showToast(`Exported ${sidesTitle} (.docx).`);
    } catch {
      showToast('Could not export Sides Word (.docx) document.');
    }
  };

  const handleShareSides = () => {
    if (!onShareSidesToChat) return;
    const scList = selectedScenes
      .map((s) => `• Sc ${s.sceneNumber}: ${s.heading} (${formatPageEighths(s.pageEighths)})`)
      .join('\n');
    onShareSidesToChat(
      `${project.name} · ${sidesTitle}`,
      `🎬 ${sidesTitle} (${selectedScenes.length} Scenes · ${formatPageEighths(totalEighths)}):\n${scList || 'No scenes selected.'}`
    );
  };

  return (
    <div data-testid="breakdown-sides-view" className="h-full overflow-y-auto p-3 md:p-5 space-y-3 md:space-y-4">
      {/* Compact Controls Card */}
      <div
        className={`p-2.5 md:p-3.5 rounded-xl border space-y-2.5 ${
          darkMode ? 'bg-[#161B22] border-[#30363D]' : 'bg-white border-[#DFE1E6]'
        }`}
      >
        {/* Row 1: 3-col Segmented Mode Switcher + Desktop Actions */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
          <div
            className={`grid grid-cols-3 md:flex md:items-center gap-1 md:gap-1.5 p-1 md:p-0 rounded-lg ${
              darkMode ? 'bg-[#0D1117] md:bg-transparent' : 'bg-[#F4F5F7] md:bg-transparent'
            }`}
          >
            {(['day', 'cast', 'custom'] as const).map((m) => (
              <button
                key={m}
                type="button"
                data-testid={`sides-mode-${m}`}
                onClick={() => setSelectionMode(m)}
                className={`px-2 md:px-3 py-1.5 rounded-md md:rounded-lg text-[11px] md:text-xs font-bold text-center cursor-pointer transition-colors ${
                  selectionMode === m
                    ? 'bg-[#0052CC] text-white shadow-xs'
                    : darkMode
                    ? 'text-[#C9D1D9] md:bg-[#0D1117] hover:bg-[#21262D]'
                    : 'text-[#42526E] md:bg-[#F4F5F7] hover:bg-[#EBECF0]'
                }`}
              >
                <span className="md:hidden">
                  {m === 'day' ? 'Shoot Day' : m === 'cast' ? 'Actor' : 'Custom'}
                </span>
                <span className="hidden md:inline">
                  {m === 'day'
                    ? 'By Shoot Day'
                    : m === 'cast'
                    ? 'By Actor / Cast'
                    : 'Custom Scenes'}
                </span>
              </button>
            ))}
          </div>

          {/* Desktop Action Buttons */}
          {(canExport || onShareSidesToChat) && (
            <div className="hidden md:flex items-center gap-1.5 flex-wrap">
              {canExport && (
                <button
                  type="button"
                  data-testid="btn-export-sides-docx"
                  disabled={selectedScenes.length === 0}
                  onClick={() => void handleExportSidesDocx()}
                  className="px-3 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                >
                  <Download size={13} /> Export DOCX
                </button>
              )}
              {onShareSidesToChat && (
                <button
                  type="button"
                  data-testid="btn-share-sides-chat"
                  disabled={selectedScenes.length === 0}
                  onClick={handleShareSides}
                  className="px-3 py-1.5 rounded-lg bg-[#006644] hover:bg-[#004D33] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                >
                  <Send size={13} /> Share to Chat
                </button>
              )}
            </div>
          )}
        </div>

        {/* Row 2: Full-width Picker + Compact Pill Toggles */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 pt-2 border-t border-[var(--border)]">
          <div className="w-full md:w-auto">
            {selectionMode === 'day' && (
              <select
                aria-label="Select Shoot Day for Sides"
                value={activeDay?.id || ''}
                onChange={(e) => setSelectedDayId(e.target.value)}
                className={`w-full md:w-auto px-3 py-1.5 rounded-lg border text-xs font-bold ${
                  darkMode
                    ? 'bg-[#0D1117] border-[#30363D] text-[#F0F6FC]'
                    : 'bg-[#F4F5F7] border-[#DFE1E6] text-[#172B4D]'
                }`}
              >
                {doc.shootDays.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label} ({d.sceneIds.length} scenes)
                  </option>
                ))}
              </select>
            )}

            {selectionMode === 'cast' && (
              <select
                aria-label="Select Actor for Sides"
                value={activeCast}
                onChange={(e) => setSelectedCastName(e.target.value)}
                className={`w-full md:w-auto px-3 py-1.5 rounded-lg border text-xs font-bold ${
                  darkMode
                    ? 'bg-[#0D1117] border-[#30363D] text-[#F0F6FC]'
                    : 'bg-[#F4F5F7] border-[#DFE1E6] text-[#172B4D]'
                }`}
              >
                {castList.length === 0 ? (
                  <option value="">No cast tagged yet</option>
                ) : (
                  castList.map((c) => (
                    <option key={c.key} value={c.name}>
                      {c.castId ? `#${c.castId} ` : ''}
                      {c.name} ({c.sceneIds.length} scenes)
                    </option>
                  ))
                )}
              </select>
            )}

            {selectionMode === 'custom' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-[var(--txt-muted)]">
                    Selected: {customSceneIds.length}/{doc.scenes.length} scenes
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCustomSceneIds(doc.scenes.map((s) => s.id))}
                      className="font-bold text-[#0052CC] hover:underline cursor-pointer"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() => setCustomSceneIds([])}
                      className="font-bold text-[var(--txt-muted)] hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {doc.scenes.map((sc) => {
                    const checked = customSceneIds.includes(sc.id);
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() =>
                          setCustomSceneIds((prev) =>
                            prev.includes(sc.id)
                              ? prev.filter((id) => id !== sc.id)
                              : [...prev, sc.id]
                          )
                        }
                        className={`px-2 py-1 rounded-md text-[11px] font-bold border cursor-pointer ${
                          checked
                            ? 'bg-[#0052CC] text-white border-[#0052CC]'
                            : darkMode
                            ? 'bg-[#0D1117] text-[#C9D1D9] border-[#30363D]'
                            : 'bg-[#F4F5F7] text-[#42526E] border-[#DFE1E6]'
                        }`}
                      >
                        Sc {sc.sceneNumber}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Compact Pill Toggles */}
          <div className="grid grid-cols-2 md:flex items-center gap-1.5 text-[11px] md:text-xs">
            <button
              type="button"
              onClick={() => setIncludeCoverSheet((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg border font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                includeCoverSheet
                  ? darkMode
                    ? 'bg-[#1F6FEB]/20 border-[#58A6FF] text-[#79C0FF]'
                    : 'bg-[#DEEBFF]/70 border-[#0052CC] text-[#0052CC]'
                  : darkMode
                  ? 'bg-[#0D1117] border-[#30363D] text-[#8B949E]'
                  : 'bg-[#F4F5F7] border-[#DFE1E6] text-[#5E6C84]'
              }`}
            >
              {includeCoverSheet && <Check size={12} className="shrink-0" />}
              Cover Sheet
            </button>
            <button
              type="button"
              onClick={() => setHalfPageFormat((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg border font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                halfPageFormat
                  ? darkMode
                    ? 'bg-[#1F6FEB]/20 border-[#58A6FF] text-[#79C0FF]'
                    : 'bg-[#DEEBFF]/70 border-[#0052CC] text-[#0052CC]'
                  : darkMode
                  ? 'bg-[#0D1117] border-[#30363D] text-[#8B949E]'
                  : 'bg-[#F4F5F7] border-[#DFE1E6] text-[#5E6C84]'
              }`}
            >
              {halfPageFormat && <Check size={12} className="shrink-0" />}
              Pocket Size
            </button>
          </div>
        </div>

        {/* Row 3 (Mobile Only): Export DOCX (+ Share) Action Bar */}
        {(canExport || onShareSidesToChat) && (
          <div
            className={`md:hidden grid ${
              canExport && onShareSidesToChat ? 'grid-cols-2' : 'grid-cols-1'
            } gap-1.5 pt-2 border-t border-[var(--border)]`}
          >
            {canExport && (
              <button
                type="button"
                data-testid="btn-export-sides-docx-mobile"
                disabled={selectedScenes.length === 0}
                onClick={() => void handleExportSidesDocx()}
                className="px-2 py-1.5 rounded-lg bg-[#0052CC] text-white text-[11px] font-bold flex items-center justify-center gap-1 disabled:opacity-40"
              >
                <Download size={13} /> Export DOCX
              </button>
            )}
            {onShareSidesToChat && (
              <button
                type="button"
                disabled={selectedScenes.length === 0}
                onClick={handleShareSides}
                className="px-2 py-1.5 rounded-lg bg-[#006644] text-white text-[11px] font-bold flex items-center justify-center gap-1 disabled:opacity-40"
              >
                <Send size={13} /> Share
              </button>
            )}
          </div>
        )}
      </div>

      {/* Live Formatted Sides Preview */}
      <div
        className={`mx-auto rounded-xl border shadow-sm p-3.5 md:p-7 ${
          halfPageFormat ? 'max-w-xl' : 'max-w-3xl'
        } ${
          darkMode
            ? 'bg-[#161B22] border-[#30363D] text-[#E6EDF3]'
            : 'bg-white border-[#DFE1E6] text-[#172B4D]'
        }`}
      >
        {includeCoverSheet && (
          <div className="pb-3 md:pb-4 mb-4 md:mb-5 border-b-2 border-[#0052CC]">
            <div className="text-[10px] font-extrabold uppercase tracking-widest text-[#0052CC]">
              Production Sides Cover Sheet
            </div>
            <h3 className="text-base md:text-lg font-extrabold mt-0.5 md:mt-1">{project.name}</h3>
            <div className="text-xs font-bold opacity-85">{sidesTitle}</div>
            <div className="flex flex-wrap gap-2.5 mt-1.5 text-[11px] font-semibold text-[var(--txt-muted)]">
              <span>{selectedScenes.length} Scenes</span>
              <span>·</span>
              <span>{formatPageEighths(totalEighths)}</span>
            </div>
          </div>
        )}

        {selectedScenes.length === 0 ? (
          <div className="py-10 text-center text-xs text-[var(--txt-muted)]">
            No scenes selected for sides. Pick a Shoot Day, Cast Member, or Custom Scenes above.
          </div>
        ) : (
          <div className="space-y-5 md:space-y-6 font-mono text-[12.5px] md:text-[13px] leading-relaxed">
            {selectedScenes.map((sc) => (
              <div
                key={sc.id}
                className={sc.omitted ? 'opacity-45 line-through' : ''}
              >
                {(sc.lines || []).map((line) => {
                  if (line.type === 'scene') {
                    return (
                      <div
                        key={line.id}
                        className="font-bold uppercase border-b border-[var(--border)] pb-1 mb-2 tracking-wide"
                      >
                        {sc.sceneNumber}. {line.text}
                      </div>
                    );
                  }
                  if (line.type === 'character') {
                    return (
                      <div key={line.id} className="text-center font-bold uppercase mt-2.5 md:mt-3">
                        {line.text}
                      </div>
                    );
                  }
                  if (line.type === 'parenthetical') {
                    return (
                      <div key={line.id} className="text-center italic opacity-85">
                        {line.text}
                      </div>
                    );
                  }
                  if (line.type === 'dialogue') {
                    return (
                      <div key={line.id} className="max-w-[92%] sm:max-w-[78%] mx-auto mb-2">
                        {line.text}
                      </div>
                    );
                  }
                  if (line.type === 'transition') {
                    return (
                      <div key={line.id} className="text-right font-bold uppercase my-2">
                        {line.text}
                      </div>
                    );
                  }
                  return (
                    <div key={line.id} className="mb-2">
                      {line.text}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
