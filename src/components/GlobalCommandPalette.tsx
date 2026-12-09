import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  X,
  FolderKanban,
  FileText,
  Film,
  Camera,
  MapPin,
  CheckSquare,
  Image as ImageIcon,
  MessageSquare,
  Compass,
  CornerDownLeft,
  Hash,
} from 'lucide-react';
import {
  GlobalCommandPaletteCategory,
  GlobalCommandPaletteItem,
  GlobalCommandPaletteKind,
  filterGlobalCommandPaletteItems,
} from '../utils/studioLogic';

interface GlobalCommandPaletteProps {
  open: boolean;
  onClose: () => void;
  items: GlobalCommandPaletteItem[];
  onSelectItem: (item: GlobalCommandPaletteItem) => void;
  darkMode: boolean;
}

const CATEGORY_TABS: {
  id: GlobalCommandPaletteCategory;
  label: string;
}[] = [
  { id: 'all', label: 'All' },
  { id: 'projects', label: 'Projects' },
  { id: 'scenes_shots', label: 'Scenes & Shots' },
  { id: 'chats', label: 'Chats' },
  { id: 'locations', label: 'Locations' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'media_docs', label: 'Media & Docs' },
  { id: 'views', label: 'Views' },
];

const KIND_STYLE: Record<
  GlobalCommandPaletteKind,
  {
    icon: React.ComponentType<{ className?: string }>;
    lightBadge: string;
    darkBadge: string;
    lightIcon: string;
    darkIcon: string;
  }
> = {
  view: {
    icon: Compass,
    lightBadge: 'bg-[#DEEBFF] text-[#0052CC]',
    darkBadge: 'bg-[#1E3A8A]/55 text-[#79B8FF]',
    lightIcon: 'text-[#0052CC]',
    darkIcon: 'text-[#58A6FF]',
  },
  project: {
    icon: FolderKanban,
    lightBadge: 'bg-[#DEEBFF] text-[#0052CC]',
    darkBadge: 'bg-[#1E3A8A]/55 text-[#79B8FF]',
    lightIcon: 'text-[#0052CC]',
    darkIcon: 'text-[#58A6FF]',
  },
  screenplay: {
    icon: FileText,
    lightBadge: 'bg-[#EAE6FF] text-[#403294]',
    darkBadge: 'bg-[#3B2F63]/70 text-[#C0B6F2]',
    lightIcon: 'text-[#5243AA]',
    darkIcon: 'text-[#C0B6F2]',
  },
  scene: {
    icon: Film,
    lightBadge: 'bg-[#E6FCFF] text-[#006B7D]',
    darkBadge: 'bg-[#0D3B46]/70 text-[#79E2F2]',
    lightIcon: 'text-[#008DA6]',
    darkIcon: 'text-[#79E2F2]',
  },
  shot: {
    icon: Camera,
    lightBadge: 'bg-[#FFF0B3] text-[#974F0C]',
    darkBadge: 'bg-[#4A3500]/75 text-[#FFE380]',
    lightIcon: 'text-[#D97706]',
    darkIcon: 'text-[#FFE380]',
  },
  location: {
    icon: MapPin,
    lightBadge: 'bg-[#E3FCEF] text-[#006644]',
    darkBadge: 'bg-[#0F3D2E]/75 text-[#79F2C0]',
    lightIcon: 'text-[#00875A]',
    darkIcon: 'text-[#79F2C0]',
  },
  task: {
    icon: CheckSquare,
    lightBadge: 'bg-[#FFEBE6] text-[#BF2600]',
    darkBadge: 'bg-[#4A1C16]/75 text-[#FF8F73]',
    lightIcon: 'text-[#DE350B]',
    darkIcon: 'text-[#FF8F73]',
  },
  media: {
    icon: ImageIcon,
    lightBadge: 'bg-[#EAE6FF] text-[#403294]',
    darkBadge: 'bg-[#3B2F63]/70 text-[#C0B6F2]',
    lightIcon: 'text-[#6554C0]',
    darkIcon: 'text-[#C0B6F2]',
  },
  doc: {
    icon: FileText,
    lightBadge: 'bg-[#EBECF0] text-[#42526E]',
    darkBadge: 'bg-[#21262D] text-[#C9D1D9]',
    lightIcon: 'text-[#5E6C84]',
    darkIcon: 'text-[#8B949E]',
  },
  channel: {
    icon: MessageSquare,
    lightBadge: 'bg-[#E3FCEF] text-[#006644]',
    darkBadge: 'bg-[#0F3D2E]/75 text-[#79F2C0]',
    lightIcon: 'text-[#00875A]',
    darkIcon: 'text-[#79F2C0]',
  },
};

export const GlobalCommandPalette: React.FC<GlobalCommandPaletteProps> = ({
  open,
  onClose,
  items,
  onSelectItem,
  darkMode,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<GlobalCommandPaletteCategory>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const filteredItems = useMemo(
    () =>
      filterGlobalCommandPaletteItems(items, query, {
        category,
        limit: 40,
      }),
    [items, query, category]
  );

  // Reset state & autofocus when opened
  useEffect(() => {
    if (!open) return;
    setQuery('');
    setCategory('all');
    setActiveIndex(0);
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 10);
    return () => window.clearTimeout(timer);
  }, [open]);

  // Clamp active highlight index when results change
  useEffect(() => {
    setActiveIndex(0);
  }, [query, category]);

  // Scroll highlighted row cleanly into view
  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(
      `[data-cmd-index="${activeIndex}"]`
    );
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, open]);

  if (!open || typeof document === 'undefined') return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filteredItems.length === 0) return;
      setActiveIndex((prev) => (prev + 1) % filteredItems.length);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filteredItems.length === 0) return;
      setActiveIndex((prev) =>
        prev - 1 < 0 ? filteredItems.length - 1 : prev - 1
      );
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = filteredItems[activeIndex];
      if (chosen) {
        onSelectItem(chosen);
        onClose();
      }
    }
  };

  const modalContent = (
    <div
      data-testid="global-command-palette-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={handleKeyDown}
      className={`fixed inset-0 z-[1200] flex items-start justify-center pt-[10vh] px-4 backdrop-blur-[2px] ${
        darkMode ? 'bg-black/65' : 'bg-[#091E42]/40'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Workspace Quick Jump"
    >
      <div
        data-testid="global-command-palette"
        className={`w-full max-w-[660px] rounded-2xl border shadow-2xl overflow-hidden flex flex-col fs-anim-modal ${
          darkMode
            ? 'bg-[#161B22] border-[#30363D] text-[#F0F6FC]'
            : 'bg-white border-[#DFE1E6] text-[#172B4D]'
        }`}
      >
        {/* Top Search Input */}
        <div
          className={`flex items-center gap-2.5 px-4 py-3 border-b ${
            darkMode ? 'border-[#30363D]' : 'border-[#EBECF0]'
          }`}
        >
          <Search
            className={`w-4 h-4 shrink-0 ${
              darkMode ? 'text-[#58A6FF]' : 'text-[#0052CC]'
            }`}
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to project, screenplay, scene, shot, location, task, media, or chat channel…"
            aria-label="Search workspace"
            data-testid="global-command-palette-input"
            className={`flex-1 bg-transparent border-none outline-none text-[13.5px] font-medium ${
              darkMode
                ? 'text-[#F0F6FC] placeholder:text-[#8B949E]'
                : 'text-[#172B4D] placeholder:text-[#6B778C]'
            }`}
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search query"
              className={`p-1 rounded-md cursor-pointer ${
                darkMode
                  ? 'text-[#8B949E] hover:text-[#F0F6FC] hover:bg-[#21262D]'
                  : 'text-[#6B778C] hover:text-[#172B4D] hover:bg-[#F4F5F7]'
              }`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Quick Jump"
            className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border cursor-pointer ${
              darkMode
                ? 'bg-[#0D1117] border-[#30363D] text-[#8B949E] hover:text-[#F0F6FC]'
                : 'bg-[#F4F5F7] border-[#DFE1E6] text-[#5E6C84] hover:text-[#172B4D]'
            }`}
          >
            ESC
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div
          className={`flex items-center gap-1 px-3 py-2 border-b overflow-x-auto ${
            darkMode
              ? 'border-[#30363D] bg-[#0D1117]/60'
              : 'border-[#EBECF0] bg-[#FAFBFC]'
          }`}
        >
          {CATEGORY_TABS.map((tab) => {
            const isSelected = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`cmd-cat-${tab.id}`}
                onClick={() => {
                  setCategory(tab.id);
                  inputRef.current?.focus();
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#0052CC] text-white shadow-2xs'
                    : darkMode
                    ? 'text-[#8B949E] hover:text-[#F0F6FC] hover:bg-[#21262D]'
                    : 'text-[#5E6C84] hover:text-[#172B4D] hover:bg-[#EBECF0]/70'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Results List */}
        <div
          ref={listRef}
          data-testid="global-command-palette-results"
          className="max-h-[54vh] overflow-y-auto p-2 space-y-0.5"
        >
          {filteredItems.length === 0 ? (
            <div className="py-10 px-4 text-center">
              <Hash
                className={`w-7 h-7 mx-auto mb-2 opacity-40 ${
                  darkMode ? 'text-[#8B949E]' : 'text-[#5E6C84]'
                }`}
              />
              <div className="text-xs font-bold">
                No workspace matches for &ldquo;{query}&rdquo;
              </div>
              <div
                className={`text-[11px] mt-0.5 ${
                  darkMode ? 'text-[#8B949E]' : 'text-[#6B778C]'
                }`}
              >
                Try searching by project name, scene number, shot ID, location, or channel.
              </div>
            </div>
          ) : (
            filteredItems.map((item, idx) => {
              const isActive = idx === activeIndex;
              const styleMeta = KIND_STYLE[item.kind] || KIND_STYLE.view;
              const Icon = styleMeta.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-cmd-index={idx}
                  data-testid={`cmd-item-${item.id}`}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    onSelectItem(item);
                    onClose();
                  }}
                  className={`w-full px-3 py-2 rounded-xl flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                    isActive
                      ? darkMode
                        ? 'bg-[#1F6FEB]/22 border border-[#388BFD]/50 text-[#F0F6FC]'
                        : 'bg-[#DEEBFF]/80 border border-[#B3D4FF] text-[#091E42]'
                      : darkMode
                      ? 'border border-transparent text-[#F0F6FC] hover:bg-[#21262D]/80'
                      : 'border border-transparent text-[#172B4D] hover:bg-[#F4F5F7]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                        darkMode
                          ? 'bg-[#0D1117] border-[#30363D]'
                          : isActive
                          ? 'bg-white border-[#B3D4FF]'
                          : 'bg-[#F4F5F7] border-[#EBECF0]'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 ${
                          darkMode ? styleMeta.darkIcon : styleMeta.lightIcon
                        }`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[12.5px] font-bold truncate ${
                            darkMode ? 'text-[#F0F6FC]' : 'text-[#091E42]'
                          }`}
                        >
                          {item.title}
                        </span>
                        <span
                          className={`px-1.5 py-0.2 rounded text-[9.5px] font-extrabold uppercase tracking-wider shrink-0 ${
                            darkMode ? styleMeta.darkBadge : styleMeta.lightBadge
                          }`}
                        >
                          {item.badge}
                        </span>
                      </div>
                      <div
                        className={`text-[11px] truncate mt-0.5 ${
                          darkMode ? 'text-[#8B949E]' : 'text-[#5E6C84]'
                        }`}
                      >
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  {isActive && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0052CC] text-white text-[10px] font-bold shrink-0">
                      <span>Open</span>
                      <CornerDownLeft className="w-3 h-3" />
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Footer Keyboard Legend */}
        <div
          className={`px-4 py-2 border-t flex items-center justify-between text-[10.5px] ${
            darkMode
              ? 'border-[#30363D] bg-[#0D1117]/80 text-[#8B949E]'
              : 'border-[#EBECF0] bg-[#FAFBFC] text-[#5E6C84]'
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1 py-0.5 rounded border border-current/25 font-mono text-[9.5px]">
                ↑↓
              </kbd>
              Navigate
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1 py-0.5 rounded border border-current/25 font-mono text-[9.5px]">
                ↵
              </kbd>
              Jump
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1 py-0.5 rounded border border-current/25 font-mono text-[9.5px]">
                Esc
              </kbd>
              Close
            </span>
          </div>
          <span className="font-semibold tabular-nums">
            {filteredItems.length} of {items.length} items
          </span>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
