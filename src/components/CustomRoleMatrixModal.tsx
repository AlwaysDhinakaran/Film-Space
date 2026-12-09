import React, { useEffect, useMemo, useState } from 'react';
import { MobileSheetHandle } from './MotionPrimitives';
import {
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Lock,
  MessageSquare,
  Shield,
  Square,
  X,
} from 'lucide-react';
import {
  SUB_MODULE_ACTION_LABELS,
  SUB_MODULE_STAGE_CONFIG,
  StandardSubModuleId,
  SubModulePermissionAction,
  SubModulePermissionMatrix,
  countEnabledSubModules,
  createEmptySubModuleFlags,
  createFullSubModuleFlags,
  sanitizeSubModuleMatrix,
} from '../utils/studioLogic';

export interface CustomRoleMatrixModalProps {
  isOpen: boolean;
  isEditing: boolean;
  initialName: string;
  initialDescription: string;
  initialMatrix: SubModulePermissionMatrix;
  errorMessage?: string;
  onClose: () => void;
  onSave: (payload: {
    name: string;
    description: string;
    matrix: SubModulePermissionMatrix;
  }) => void;
}

export const CustomRoleMatrixModal: React.FC<CustomRoleMatrixModalProps> = ({
  isOpen,
  isEditing,
  initialName,
  initialDescription,
  initialMatrix,
  errorMessage,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  const [matrix, setMatrix] = useState<SubModulePermissionMatrix>(() =>
    sanitizeSubModuleMatrix(initialMatrix, false)
  );
  const [activeStage, setActiveStage] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName(initialName);
      setDescription(initialDescription);
      setMatrix(sanitizeSubModuleMatrix(initialMatrix, false));
      setActiveStage(1);
      setLocalError('');
    }
  }, [isOpen, initialName, initialDescription, initialMatrix]);

  const stageSpec = useMemo(
    () =>
      SUB_MODULE_STAGE_CONFIG.find((s) => s.stageNumber === activeStage) ||
      SUB_MODULE_STAGE_CONFIG[0],
    [activeStage]
  );

  const summary = useMemo(() => countEnabledSubModules(matrix), [matrix]);

  if (!isOpen) return null;

  const getStageEnabledCount = (stageNumber: 1 | 2 | 3 | 4 | 5) => {
    const spec = SUB_MODULE_STAGE_CONFIG.find((s) => s.stageNumber === stageNumber);
    if (!spec) return { enabled: 0, total: 0 };
    let enabled = spec.rows.filter((r) => matrix.modules[r.id]?.view).length;
    let total = spec.rows.length;
    if (spec.includesFiles) {
      total += 1;
      if (!matrix.mediaLibrary.noAccess && matrix.mediaLibrary.view) enabled += 1;
    }
    if (spec.includesChats) {
      total += 1;
      if (matrix.chats.access) enabled += 1;
    }
    return { enabled, total };
  };

  const toggleSubModuleCell = (
    moduleId: StandardSubModuleId,
    action: SubModulePermissionAction,
    checked: boolean
  ) => {
    setLocalError('');
    setMatrix((prev) => {
      const curr = prev.modules[moduleId] || createEmptySubModuleFlags();
      let nextRow = { ...curr };
      if (action === 'view') {
        if (!checked) {
          nextRow = createEmptySubModuleFlags();
        } else {
          nextRow.view = true;
        }
      } else {
        if (!curr.view) return prev;
        nextRow[action] = checked;
      }
      return {
        ...prev,
        modules: {
          ...prev.modules,
          [moduleId]: nextRow,
        },
      };
    });
  };

  const setRowAll = (
    moduleId: StandardSubModuleId,
    columns: SubModulePermissionAction[],
    enabled: boolean
  ) => {
    setLocalError('');
    setMatrix((prev) => ({
      ...prev,
      modules: {
        ...prev.modules,
        [moduleId]: enabled
          ? createFullSubModuleFlags(columns)
          : createEmptySubModuleFlags(),
      },
    }));
  };

  const setStageAll = (enabled: boolean) => {
    setLocalError('');
    setMatrix((prev) => {
      const nextModules = { ...prev.modules };
      stageSpec.rows.forEach((row) => {
        nextModules[row.id] = enabled
          ? createFullSubModuleFlags(stageSpec.columns)
          : createEmptySubModuleFlags();
      });
      let nextMedia = prev.mediaLibrary;
      if (stageSpec.includesFiles) {
        nextMedia = enabled
          ? {
              noAccess: false,
              view: true,
              upload: false, // Strictly Master Admin Only
              download: true,
              deleteTemp: true,
              deletePerm: true,
            }
          : {
              noAccess: true,
              view: false,
              upload: false,
              download: false,
              deleteTemp: false,
              deletePerm: false,
            };
      }
      let nextChats = prev.chats;
      if (stageSpec.includesChats) {
        nextChats = enabled
          ? { access: true, clipboardCopy: true }
          : { access: false, clipboardCopy: false };
      }
      return {
        modules: nextModules,
        mediaLibrary: nextMedia,
        chats: nextChats,
      };
    });
  };

  const toggleMediaNoAccess = (checked: boolean) => {
    setLocalError('');
    setMatrix((prev) => ({
      ...prev,
      mediaLibrary: checked
        ? {
            noAccess: true,
            view: false,
            upload: false,
            download: false,
            deleteTemp: false,
            deletePerm: false,
          }
        : {
            ...prev.mediaLibrary,
            noAccess: false,
            view: true,
            upload: false,
          },
    }));
  };

  const toggleMediaField = (
    field: 'view' | 'download' | 'deleteTemp' | 'deletePerm',
    checked: boolean
  ) => {
    setLocalError('');
    setMatrix((prev) => {
      const curr = prev.mediaLibrary;
      if (field === 'view') {
        if (!checked) {
          return {
            ...prev,
            mediaLibrary: {
              noAccess: true,
              view: false,
              upload: false,
              download: false,
              deleteTemp: false,
              deletePerm: false,
            },
          };
        }
        return {
          ...prev,
          mediaLibrary: {
            ...curr,
            noAccess: false,
            view: true,
            upload: false,
          },
        };
      }
      if (curr.noAccess || !curr.view) return prev;
      return {
        ...prev,
        mediaLibrary: {
          ...curr,
          upload: false,
          [field]: checked,
        },
      };
    });
  };

  const toggleChatsField = (field: 'access' | 'clipboardCopy', checked: boolean) => {
    setLocalError('');
    setMatrix((prev) => {
      if (field === 'access') {
        return {
          ...prev,
          chats: checked
            ? { ...prev.chats, access: true }
            : { access: false, clipboardCopy: false },
        };
      }
      if (!prev.chats.access) return prev;
      return {
        ...prev,
        chats: {
          ...prev.chats,
          clipboardCopy: checked,
        },
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setLocalError('Please enter a Custom Role Name.');
      return;
    }
    const cleanMatrix = sanitizeSubModuleMatrix(matrix, false);
    if (countEnabledSubModules(cleanMatrix).totalEnabled === 0) {
      setLocalError(
        'Please check at least one module View (or Media Library View / Chats Access) across the 5 stages.'
      );
      return;
    }
    setLocalError('');
    onSave({
      name: cleanName,
      description: description.trim(),
      matrix: cleanMatrix,
    });
  };

  const displayedError = localError || errorMessage;
  const mediaEnabled = !matrix.mediaLibrary.noAccess && matrix.mediaLibrary.view;

  return (
    <div
      className="fs-anim-backdrop fixed inset-0 bg-black/65 backdrop-blur-xs z-50 flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        data-testid="custom-role-5stage-modal"
        className="fs-sheet-mobile bg-[var(--bg-card)] border-t md:border border-[var(--border)] rounded-t-3xl md:rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden"
      >
        <MobileSheetHandle />
        {/* Top Header */}
        <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h4 className="font-display text-base font-extrabold text-[var(--txt)] truncate">
                {isEditing ? 'Edit Custom Permission Role' : 'Create Custom Permission Role'}
              </h4>
              <p className="text-xs text-[var(--txt-3)] truncate">
                5-Stage Checkbox Matrix · Checked works strictly on that sub-module, unchecked restricts it
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close permission modal"
            className="p-2 rounded-lg text-[var(--txt-3)] hover:text-[var(--txt)] hover:bg-[var(--bg-input)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          {/* Role Identity + 5-Stage Stepper */}
          <div className="px-5 pt-4 pb-3 border-b border-[var(--border)] space-y-3 bg-[var(--bg-subtle)] shrink-0">
            {displayedError && (
              <div
                role="alert"
                className="px-3 py-2 rounded-lg bg-[#FFEBE6] border border-[#FFBDAD] text-xs font-bold text-[#DE350B]"
              >
                {displayedError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="custom-role-name-input"
                  className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                >
                  Custom Role Name *
                </label>
                <input
                  id="custom-role-name-input"
                  type="text"
                  aria-label="Permission Role Name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setLocalError('');
                  }}
                  placeholder="e.g. Assistant Director · Stage Access"
                  maxLength={80}
                  required
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-xs font-bold text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
                />
              </div>

              <div>
                <label
                  htmlFor="custom-role-desc-input"
                  className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                >
                  Description
                </label>
                <input
                  id="custom-role-desc-input"
                  type="text"
                  aria-label="Permission Description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional summary of who should receive this role…"
                  maxLength={200}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-xs text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
                />
              </div>
            </div>

            {/* 5-Stage Stepper Tabs */}
            <div
              role="tablist"
              aria-label="Permission Configuration Stages"
              className="grid grid-cols-2 sm:grid-cols-5 gap-1.5"
            >
              {SUB_MODULE_STAGE_CONFIG.map((stg) => {
                const isActive = stg.stageNumber === activeStage;
                const counts = getStageEnabledCount(stg.stageNumber);
                return (
                  <button
                    key={stg.stageNumber}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    data-testid={`custom-role-stage-tab-${stg.stageNumber}`}
                    onClick={() => setActiveStage(stg.stageNumber)}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-[#0052CC] border-[#0052CC] text-white'
                        : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--txt-2)] hover:text-[var(--txt)] hover:border-[#2684FF]'
                    }`}
                  >
                    <span className="truncate">{stg.tabLabel}</span>
                    <span
                      className={`text-[11px] font-mono tabular-nums shrink-0 ${
                        isActive ? 'text-white/90' : 'text-[var(--txt-3)]'
                      }`}
                    >
                      {counts.enabled}/{counts.total}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Stage Matrix Body */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            {/* Stage Section Header + Quick Stage Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h5 className="font-display text-sm font-extrabold text-[var(--txt)]">
                  Stage {stageSpec.stageNumber} — {stageSpec.title}
                </h5>
                <p className="text-[11px] text-[var(--txt-3)]">
                  Check <strong className="text-[var(--txt-2)]">View</strong> on any sub-module to unlock its individual action checkboxes. Unchecked actions are strictly hidden and blocked.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setStageAll(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-[11px] font-bold text-[var(--txt)] cursor-pointer whitespace-nowrap"
                >
                  <CheckSquare className="w-3.5 h-3.5 text-[#0052CC]" />
                  <span>Check All Stage {stageSpec.stageNumber}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStageAll(false)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#DE350B] text-[11px] font-bold text-[var(--txt-2)] cursor-pointer whitespace-nowrap"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>Clear Stage</span>
                </button>
              </div>
            </div>

            {/* Primary Stage Sub-Module Matrix Table */}
            <div className="border border-[var(--border)] rounded-xl overflow-x-auto bg-[var(--bg-card)]">
              <table className="w-full border-collapse text-left min-w-[720px]">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--bg-subtle)]">
                    <th className="py-2.5 px-3 text-[11px] font-extrabold text-[var(--txt)] sticky left-0 bg-[var(--bg-subtle)] z-10 min-w-[170px] border-r border-[var(--border)]">
                      {stageSpec.stageId === 'plan'
                        ? 'Plan Sub-Module'
                        : stageSpec.stageId === 'shoot'
                        ? 'Shoot Sub-Module'
                        : `${stageSpec.title} Sub-Module`}
                    </th>
                    {stageSpec.columns.map((col) => (
                      <th
                        key={col}
                        className="py-2.5 px-2 text-center text-[10.5px] font-extrabold text-[var(--txt-2)] leading-tight align-middle"
                      >
                        {SUB_MODULE_ACTION_LABELS[col]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {stageSpec.rows.map((row) => {
                    const flags = matrix.modules[row.id] || createEmptySubModuleFlags();
                    const allChecked = stageSpec.columns.every((c) => Boolean(flags[c]));
                    return (
                      <tr
                        key={row.id}
                        data-testid={`matrix-row-${row.id}`}
                        className="hover:bg-[var(--bg-subtle)]/60 transition-colors"
                      >
                        <td className="py-2.5 px-3 sticky left-0 bg-[var(--bg-card)] z-10 border-r border-[var(--border)]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[var(--txt)] whitespace-nowrap">
                              {row.label}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setRowAll(row.id, stageSpec.columns, !allChecked)
                              }
                              className="text-[10px] font-bold text-[#0052CC] hover:underline cursor-pointer whitespace-nowrap"
                            >
                              {allChecked ? 'Clear' : 'All'}
                            </button>
                          </div>
                        </td>
                        {stageSpec.columns.map((col) => {
                          const isViewCol = col === 'view';
                          const disabled = !isViewCol && !flags.view;
                          const checked = Boolean(flags[col]);
                          return (
                            <td key={col} className="py-2.5 px-2 text-center align-middle">
                              <input
                                type="checkbox"
                                aria-label={`${row.label} — ${SUB_MODULE_ACTION_LABELS[col]}`}
                                data-testid={`matrix-chk-${row.id}-${col}`}
                                checked={checked}
                                disabled={disabled}
                                title={
                                  disabled
                                    ? `Check View for ${row.label} first`
                                    : `${row.label}: ${SUB_MODULE_ACTION_LABELS[col]}`
                                }
                                onChange={(e) =>
                                  toggleSubModuleCell(row.id, col, e.target.checked)
                                }
                                className={`w-4 h-4 rounded accent-[#0052CC] align-middle ${
                                  disabled ? 'opacity-35 cursor-not-allowed' : 'cursor-pointer'
                                }`}
                              />
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Stage 4 Extra Table: Files (Media Library — Upload Master Admin Only) */}
            {stageSpec.includesFiles && (
              <div className="space-y-2 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FolderOpen className="w-4 h-4 text-[#0052CC]" />
                    <h6 className="font-display text-xs font-extrabold text-[var(--txt)]">
                      Files — Media Library
                    </h6>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#974F0C]">
                    <Lock className="w-3 h-3" />
                    <span>Upload is strictly Master Admin Only</span>
                  </span>
                </div>

                <div className="border border-[var(--border)] rounded-xl overflow-x-auto bg-[var(--bg-card)]">
                  <table className="w-full border-collapse text-left min-w-[640px]">
                    <thead>
                      <tr className="border-b border-[var(--border)] bg-[var(--bg-subtle)]">
                        <th className="py-2.5 px-3 text-[11px] font-extrabold text-[var(--txt)] min-w-[170px] border-r border-[var(--border)]">
                          Files Module
                        </th>
                        <th className="py-2.5 px-2 text-center text-[10.5px] font-extrabold text-[var(--txt-2)]">
                          No Access
                        </th>
                        <th className="py-2.5 px-2 text-center text-[10.5px] font-extrabold text-[var(--txt-2)]">
                          View
                        </th>
                        <th className="py-2.5 px-2 text-center text-[10.5px] font-extrabold text-[#974F0C]">
                          Upload (Master Only)
                        </th>
                        <th className="py-2.5 px-2 text-center text-[10.5px] font-extrabold text-[var(--txt-2)]">
                          Download
                        </th>
                        <th className="py-2.5 px-2 text-center text-[10.5px] font-extrabold text-[var(--txt-2)]">
                          Delete (Temporary)
                        </th>
                        <th className="py-2.5 px-2 text-center text-[10.5px] font-extrabold text-[var(--txt-2)]">
                          Delete (Permanent)
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr data-testid="matrix-row-media_library">
                        <td className="py-3 px-3 border-r border-[var(--border)] text-xs font-bold text-[var(--txt)]">
                          Media Library
                        </td>
                        <td className="py-3 px-2 text-center">
                          <input
                            type="checkbox"
                            aria-label="Media Library — No Access"
                            data-testid="matrix-chk-media-noAccess"
                            checked={matrix.mediaLibrary.noAccess}
                            onChange={(e) => toggleMediaNoAccess(e.target.checked)}
                            className="w-4 h-4 rounded accent-[#DE350B] cursor-pointer align-middle"
                          />
                        </td>
                        <td className="py-3 px-2 text-center">
                          <input
                            type="checkbox"
                            aria-label="Media Library — View"
                            data-testid="matrix-chk-media-view"
                            checked={mediaEnabled}
                            onChange={(e) => toggleMediaField('view', e.target.checked)}
                            className="w-4 h-4 rounded accent-[#0052CC] cursor-pointer align-middle"
                          />
                        </td>
                        <td className="py-3 px-2 text-center">
                          <div
                            className="inline-flex items-center justify-center gap-1 text-[10px] font-bold text-[#974F0C]"
                            title="Media Library uploads can only be done by Master Admin"
                          >
                            <input
                              type="checkbox"
                              aria-label="Media Library — Upload (Master Admin Only)"
                              data-testid="matrix-chk-media-upload"
                              checked={false}
                              disabled
                              readOnly
                              className="w-4 h-4 rounded opacity-40 cursor-not-allowed align-middle"
                            />
                            <Lock className="w-3 h-3 shrink-0" />
                          </div>
                        </td>
                        <td className="py-3 px-2 text-center">
                          <input
                            type="checkbox"
                            aria-label="Media Library — Download"
                            data-testid="matrix-chk-media-download"
                            checked={mediaEnabled && matrix.mediaLibrary.download}
                            disabled={!mediaEnabled}
                            onChange={(e) => toggleMediaField('download', e.target.checked)}
                            className={`w-4 h-4 rounded accent-[#0052CC] align-middle ${
                              !mediaEnabled ? 'opacity-35 cursor-not-allowed' : 'cursor-pointer'
                            }`}
                          />
                        </td>
                        <td className="py-3 px-2 text-center">
                          <input
                            type="checkbox"
                            aria-label="Media Library — Delete (Temporary)"
                            data-testid="matrix-chk-media-deleteTemp"
                            checked={mediaEnabled && matrix.mediaLibrary.deleteTemp}
                            disabled={!mediaEnabled}
                            onChange={(e) =>
                              toggleMediaField('deleteTemp', e.target.checked)
                            }
                            className={`w-4 h-4 rounded accent-[#0052CC] align-middle ${
                              !mediaEnabled ? 'opacity-35 cursor-not-allowed' : 'cursor-pointer'
                            }`}
                          />
                        </td>
                        <td className="py-3 px-2 text-center">
                          <input
                            type="checkbox"
                            aria-label="Media Library — Delete (Permanent)"
                            data-testid="matrix-chk-media-deletePerm"
                            checked={mediaEnabled && matrix.mediaLibrary.deletePerm}
                            disabled={!mediaEnabled}
                            onChange={(e) =>
                              toggleMediaField('deletePerm', e.target.checked)
                            }
                            className={`w-4 h-4 rounded accent-[#0052CC] align-middle ${
                              !mediaEnabled ? 'opacity-35 cursor-not-allowed' : 'cursor-pointer'
                            }`}
                          />
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Stage 5 Extra Table: Chats */}
            {stageSpec.includesChats && (
              <div className="space-y-2 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[#0052CC]" />
                    <h6 className="font-display text-xs font-extrabold text-[var(--txt)]">
                      Chats
                    </h6>
                  </div>
                  <span className="text-[11px] text-[var(--txt-3)]">
                    Unchecked Chats Access completely hides Team Chats, history, notifications &amp; Share to Chat
                  </span>
                </div>

                <div className="border border-[var(--border)] rounded-xl overflow-x-auto bg-[var(--bg-card)]">
                  <table className="w-full border-collapse text-left max-w-xl">
                    <thead>
                      <tr className="border-b border-[var(--border)] bg-[var(--bg-subtle)]">
                        <th className="py-2.5 px-3 text-[11px] font-extrabold text-[var(--txt)] min-w-[170px] border-r border-[var(--border)]">
                          Chats Module
                        </th>
                        <th className="py-2.5 px-4 text-center text-[10.5px] font-extrabold text-[var(--txt-2)]">
                          Chats Access
                        </th>
                        <th className="py-2.5 px-4 text-center text-[10.5px] font-extrabold text-[var(--txt-2)]">
                          ClipBoard (Allow Copy)
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr data-testid="matrix-row-chats">
                        <td className="py-3 px-3 border-r border-[var(--border)] text-xs font-bold text-[var(--txt)]">
                          Team Chats
                        </td>
                        <td className="py-3 px-4 text-center">
                          <input
                            type="checkbox"
                            aria-label="Chats — Chats Access"
                            data-testid="matrix-chk-chats-access"
                            checked={matrix.chats.access}
                            onChange={(e) => toggleChatsField('access', e.target.checked)}
                            className="w-4 h-4 rounded accent-[#0052CC] cursor-pointer align-middle"
                          />
                        </td>
                        <td className="py-3 px-4 text-center">
                          <input
                            type="checkbox"
                            aria-label="Chats — ClipBoard (Allow Copy)"
                            data-testid="matrix-chk-chats-clipboardCopy"
                            checked={matrix.chats.access && matrix.chats.clipboardCopy}
                            disabled={!matrix.chats.access}
                            onChange={(e) =>
                              toggleChatsField('clipboardCopy', e.target.checked)
                            }
                            className={`w-4 h-4 rounded accent-[#0052CC] align-middle ${
                              !matrix.chats.access
                                ? 'opacity-35 cursor-not-allowed'
                                : 'cursor-pointer'
                            }`}
                          />
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Footer: Stage Prev/Next + Save */}
          <div className="px-5 py-3.5 border-t border-[var(--border)] bg-[var(--bg-subtle)] flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="text-xs text-[var(--txt-2)] font-medium tabular-nums">
              <strong className="text-[var(--txt)]">{summary.totalEnabled}</strong> of 19 modules enabled
              <span className="mx-1.5 text-[var(--txt-3)]">·</span>
              <span>
                Media Library:{' '}
                <strong className="text-[var(--txt)]">
                  {mediaEnabled ? 'Allowed (Upload Master-Only)' : 'No Access'}
                </strong>
              </span>
              <span className="mx-1.5 text-[var(--txt-3)]">·</span>
              <span>
                Chats:{' '}
                <strong className="text-[var(--txt)]">
                  {matrix.chats.access ? 'Allowed' : 'Hidden'}
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-xs font-bold text-[var(--txt-2)] hover:text-[var(--txt)] cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>

              {activeStage > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setActiveStage((prev) => Math.max(1, prev - 1) as 1 | 2 | 3 | 4 | 5)
                  }
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-xs font-bold text-[var(--txt)] hover:border-[#0052CC] cursor-pointer whitespace-nowrap"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>
              )}

              {activeStage < 5 && (
                <button
                  type="button"
                  data-testid="custom-role-next-stage-btn"
                  onClick={() =>
                    setActiveStage((prev) => Math.min(5, prev + 1) as 1 | 2 | 3 | 4 | 5)
                  }
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-[#091E42] hover:bg-[#172B4D] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  <span>Next Stage ({activeStage + 1}/5)</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="submit"
                data-testid="custom-role-save-btn"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>
                  {isEditing ? 'Save Custom Role' : 'Create Custom Role'}
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
