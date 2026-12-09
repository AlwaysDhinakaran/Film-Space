import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Hash,
  MessageSquare,
  Search,
  Send,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import {
  type ShareToChatPersonOption,
  type TeamChatChannel,
  getInitials,
} from '../utils/studioLogic';
import { MobileBottomDrawer } from './MobileBottomDrawer';

export interface ShareToChatModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  summaryText: string;
  projectId?: string;
  projectName?: string;
  channels: TeamChatChannel[];
  people: ShareToChatPersonOption[];
  allowDirectMessages?: boolean;
  onConfirmSend: (selection: {
    channelIds: string[];
    personTargets: ShareToChatPersonOption[];
    optionalNote: string;
  }) => void;
}

export const ShareToChatModal: React.FC<ShareToChatModalProps> = ({
  open,
  onClose,
  title,
  summaryText,
  projectId,
  projectName,
  channels,
  people,
  allowDirectMessages = true,
  onConfirmSend,
}) => {
  const [activeTab, setActiveTab] = useState<'channels' | 'people'>('channels');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChannelIds, setSelectedChannelIds] = useState<string[]>([]);
  const [selectedPersonIds, setSelectedPersonIds] = useState<string[]>([]);
  const [optionalNote, setOptionalNote] = useState('');
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobileViewport(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  // Reset picker state each time a new share dialog opens
  useEffect(() => {
    if (!open) return;
    setActiveTab('channels');
    setSearchQuery('');
    setSelectedChannelIds([]);
    setSelectedPersonIds([]);
    setOptionalNote('');
  }, [open, title, summaryText]);

  // Escape key closes desktop modal
  useEffect(() => {
    if (!open || isMobileViewport) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, isMobileViewport, onClose]);

  const selectableChannels = useMemo(() => {
    const nonDm = (channels || []).filter((c) => c.type !== 'dm');
    return [...nonDm].sort((a, b) => {
      const aMatch = projectId && a.projectId === projectId ? 1 : 0;
      const bMatch = projectId && b.projectId === projectId ? 1 : 0;
      if (aMatch !== bMatch) return bMatch - aMatch;
      return (a.name || '').localeCompare(b.name || '');
    });
  }, [channels, projectId]);

  const filteredChannels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return selectableChannels;
    return selectableChannels.filter(
      (ch) =>
        (ch.name || '').toLowerCase().includes(q) ||
        (ch.description || '').toLowerCase().includes(q) ||
        (ch.projectName || '').toLowerCase().includes(q)
    );
  }, [selectableChannels, searchQuery]);

  const filteredPeople = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return people;
    return people.filter(
      (p) =>
        p.displayName.toLowerCase().includes(q) ||
        p.role.toLowerCase().includes(q) ||
        p.userId.toLowerCase().includes(q) ||
        (p.email || '').toLowerCase().includes(q)
    );
  }, [people, searchQuery]);

  const toggleChannel = (channelId: string) => {
    setSelectedChannelIds((prev) =>
      prev.includes(channelId) ? prev.filter((id) => id !== channelId) : [...prev, channelId]
    );
  };

  const togglePerson = (userId: string) => {
    setSelectedPersonIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const selectedChannelsList = useMemo(
    () => selectableChannels.filter((c) => selectedChannelIds.includes(c.id)),
    [selectableChannels, selectedChannelIds]
  );

  const selectedPeopleList = useMemo(
    () => people.filter((p) => selectedPersonIds.includes(p.userId)),
    [people, selectedPersonIds]
  );

  const totalSelected = selectedChannelsList.length + selectedPeopleList.length;

  const handleSend = () => {
    if (totalSelected === 0) return;
    onConfirmSend({
      channelIds: selectedChannelsList.map((c) => c.id),
      personTargets: selectedPeopleList,
      optionalNote: optionalNote.trim(),
    });
  };

  const pickerBody = (
    <div className="flex flex-col min-h-0 flex-1 overflow-hidden">
      {/* Header (Desktop modal includes its own header; MobileBottomDrawer uses this unified header too) */}
      <div className="px-4 sm:px-5 pt-1 md:pt-4 pb-3 border-b border-[var(--border)] flex items-start justify-between gap-3 shrink-0">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center shrink-0 mt-0.5">
            <Send className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-[15px] font-extrabold text-[var(--txt)] leading-tight">
              Share to Team Chat
            </h3>
            <p className="text-[11px] text-[var(--txt-3)] truncate mt-0.5">
              Choose a channel or person to send <span className="font-semibold text-[var(--txt-2)]">{title}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Share to Chat modal"
          className="min-w-[34px] min-h-[34px] p-1.5 rounded-xl bg-[var(--bg-input)] text-[var(--txt-2)] hover:text-[var(--txt)] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tabs + Search */}
      <div className="px-4 sm:px-5 pt-3 pb-2.5 space-y-2.5 border-b border-[var(--border)] shrink-0">
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--bg-input)] border border-[var(--border)]">
          <button
            type="button"
            data-testid="share-chat-tab-channels"
            onClick={() => setActiveTab('channels')}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'channels'
                ? 'bg-[var(--bg-card)] text-[#0052CC] shadow-sm border border-[var(--border)]'
                : 'text-[var(--txt-2)] hover:text-[var(--txt)]'
            }`}
          >
            <Hash className="w-3.5 h-3.5" />
            <span>Channels</span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-[var(--bg-input)] text-[var(--txt-3)]">
              {selectableChannels.length}
            </span>
          </button>
          <button
            type="button"
            data-testid="share-chat-tab-people"
            disabled={!allowDirectMessages}
            onClick={() => setActiveTab('people')}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              activeTab === 'people'
                ? 'bg-[var(--bg-card)] text-[#0052CC] shadow-sm border border-[var(--border)]'
                : 'text-[var(--txt-2)] hover:text-[var(--txt)]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>People (DM)</span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-[var(--bg-input)] text-[var(--txt-3)]">
              {people.length}
            </span>
          </button>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[var(--txt-3)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            data-testid="share-chat-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              activeTab === 'channels'
                ? 'Search channels by name or project...'
                : 'Search people by name or role...'
            }
            className="w-full pl-9 pr-8 py-2 text-xs rounded-xl bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)] placeholder:text-[var(--txt-3)] focus:outline-none focus:border-[#0052CC]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--txt-3)] hover:text-[var(--txt)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable List of Channels or People */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-2.5 space-y-1.5 min-h-[160px] max-h-[280px]">
        {activeTab === 'channels' ? (
          filteredChannels.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--txt-3)]">
              No matching channels found.
            </div>
          ) : (
            filteredChannels.map((ch) => {
              const isSelected = selectedChannelIds.includes(ch.id);
              const isCurrentProjectChannel = Boolean(projectId && ch.projectId === projectId);
              return (
                <button
                  key={ch.id}
                  type="button"
                  data-testid={`share-chat-channel-${ch.id}`}
                  onClick={() => toggleChannel(ch.id)}
                  className={`w-full min-h-[48px] px-3 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#DEEBFF]/70 border-[#2684FF] text-[var(--txt)]'
                      : 'bg-[var(--bg-card)] border-[var(--border)] hover:bg-[var(--bg-input)] text-[var(--txt)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-white font-bold"
                      style={{ backgroundColor: ch.color || '#0052CC' }}
                    >
                      <Hash className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-xs font-extrabold truncate">
                          {ch.name}
                        </span>
                        {isCurrentProjectChannel && (
                          <span className="text-[9.5px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC] shrink-0">
                            {projectName ? 'This Project' : 'Project'}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--txt-3)] truncate mt-0.5">
                        {ch.description || `${ch.type} channel`}
                      </p>
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-[#0052CC] border-[#0052CC] text-white'
                        : 'border-[var(--border)] bg-[var(--bg-input)]'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5" />}
                  </div>
                </button>
              );
            })
          )
        ) : filteredPeople.length === 0 ? (
          <div className="py-10 text-center text-xs text-[var(--txt-3)]">
            No matching team members found.
          </div>
        ) : (
          filteredPeople.map((person) => {
            const isSelected = selectedPersonIds.includes(person.userId);
            return (
              <button
                key={person.userId}
                type="button"
                data-testid={`share-chat-person-${person.userId}`}
                onClick={() => togglePerson(person.userId)}
                className={`w-full min-h-[48px] px-3 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#E3FCEF]/75 border-[#00875A] text-[var(--txt)]'
                    : 'bg-[var(--bg-card)] border-[var(--border)] hover:bg-[var(--bg-input)] text-[var(--txt)]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-[11px] font-extrabold text-white ${
                      person.isMaster ? 'bg-[#0052CC]' : 'bg-[#00875A]'
                    }`}
                  >
                    {getInitials(person.displayName) || <UserIcon className="w-3.5 h-3.5" />}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-xs font-extrabold truncate">
                        {person.displayName}
                      </span>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-input)] text-[var(--txt-2)] border border-[var(--border)] shrink-0">
                        {person.role}
                      </span>
                    </div>
                    {person.email && (
                      <p className="text-[10.5px] text-[var(--txt-3)] truncate mt-0.5">
                        {person.email}
                      </p>
                    )}
                  </div>
                </div>
                <div
                  className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-[#00875A] border-[#00875A] text-white'
                      : 'border-[var(--border)] bg-[var(--bg-input)]'
                  }`}
                >
                  {isSelected && <Check className="w-3.5 h-3.5" />}
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Selected Chips + Optional Note + Preview */}
      <div className="px-4 sm:px-5 pt-2.5 pb-3 border-t border-[var(--border)] bg-[var(--bg-subtle)]/60 space-y-2.5 shrink-0">
        {totalSelected > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {selectedChannelsList.map((ch) => (
              <span
                key={`chip-ch-${ch.id}`}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#DEEBFF] text-[#0052CC] text-[11px] font-bold"
              >
                <Hash className="w-3 h-3 shrink-0" />
                <span className="truncate max-w-[140px]">{ch.name}</span>
                <button
                  type="button"
                  onClick={() => toggleChannel(ch.id)}
                  aria-label={`Remove ${ch.name}`}
                  className="hover:opacity-75 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            {selectedPeopleList.map((p) => (
              <span
                key={`chip-dm-${p.userId}`}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#E3FCEF] text-[#006644] text-[11px] font-bold"
              >
                <MessageSquare className="w-3 h-3 shrink-0" />
                <span className="truncate max-w-[140px]">{p.displayName}</span>
                <button
                  type="button"
                  onClick={() => togglePerson(p.userId)}
                  aria-label={`Remove ${p.displayName}`}
                  className="hover:opacity-75 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        <input
          type="text"
          data-testid="share-chat-note-input"
          value={optionalNote}
          onChange={(e) => setOptionalNote(e.target.value)}
          placeholder="Add an optional note (e.g., Please review before call time)..."
          className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-card)] border border-[var(--border)] text-[var(--txt)] placeholder:text-[var(--txt-3)] focus:outline-none focus:border-[#0052CC]"
        />

        <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border)] px-3 py-2">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
            Shared Card Preview
          </div>
          <div className="text-xs font-bold text-[var(--txt)] truncate mt-0.5">{title}</div>
          <div className="text-[11px] text-[var(--txt-2)] line-clamp-2 whitespace-pre-line mt-0.5">
            {summaryText}
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="px-4 sm:px-5 py-3 border-t border-[var(--border)] bg-[var(--bg-card)] flex items-center justify-end gap-2 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={onClose}
          className="px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] text-xs font-bold text-[var(--txt-2)] hover:text-[var(--txt)] cursor-pointer transition-colors"
        >
          Cancel
        </button>
        <button
          type="button"
          data-testid="share-chat-confirm-send"
          disabled={totalSelected === 0}
          onClick={handleSend}
          className="px-4 py-2 rounded-xl bg-[#0052CC] hover:bg-[#0747A6] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors"
        >
          <Send className="w-3.5 h-3.5" />
          <span>
            {totalSelected === 0
              ? 'Select Recipient'
              : totalSelected === 1
              ? 'Send to 1 Recipient'
              : `Send to ${totalSelected} Recipients`}
          </span>
        </button>
      </div>
    </div>
  );

  if (isMobileViewport) {
    return (
      <MobileBottomDrawer
        open={open}
        onClose={onClose}
        testId="share-to-chat-modal"
        ariaLabel="Share to Team Chat"
        zIndexClass="z-[95]"
        maxHeightClass="max-h-[88vh]"
        mobileOnly={false}
        usePortal={true}
        showDefaultHeader={false}
      >
        {pickerBody}
      </MobileBottomDrawer>
    );
  }

  if (!open) return null;

  const desktopModal = (
    <div
      data-testid="share-to-chat-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Share to Team Chat"
      className="fixed inset-0 z-[95] bg-black/50 flex items-center justify-center p-4 fs-anim-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-lg max-h-[86vh] rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--txt)] shadow-2xl flex flex-col overflow-hidden fs-anim-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {pickerBody}
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(desktopModal, document.body);
  }
  return desktopModal;
};
