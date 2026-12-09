import React, { useState, useRef, useEffect, useMemo } from 'react';
import { MobileSheetHandle } from './MotionPrimitives';
import {
  X,
  Plus,
  Trash2,
  BarChart2,
  Check,
  Forward,
  Search,
  Hash,
  User as UserIcon,
  Megaphone,
  Film,
  Mic,
  Square,
  Play,
  Pause,
  Send,
} from 'lucide-react';
import {
  formatChatChannelDisplayName,
  searchAllVisibleChatMessages,
  stripChatUserIdentifier,
  type ChatPollData,
  type ChatVoiceNote,
  type TeamChatBackupArchive,
  type TeamChatChannel,
  type TeamChatMessage,
} from '../utils/studioLogic';

/* ── 1. CREATE CREW POLL MODAL ───────────────────────────────────────────── */
export interface ChatPollModalProps {
  darkMode?: boolean;
  initialQuestion?: string;
  onClose: () => void;
  onSubmitPoll: (poll: ChatPollData) => void;
}

const POLL_PRESETS = [
  {
    label: 'Call Time Confirm',
    question: 'Confirm 5:30 AM Call Time for tomorrow’s shoot?',
    options: ['Confirmed — On Time', 'Need Transport Pickup', 'Running 15m Late'],
  },
  {
    label: 'Lunch Break Slot',
    question: 'Preferred lunch break slot for today’s schedule?',
    options: ['1:00 PM', '1:30 PM', 'After Scene Wrap'],
  },
  {
    label: 'Location Pick',
    question: 'Which scouted location works best for the scene?',
    options: ['Location A (Natural Light)', 'Location B (Controlled Set)', 'Need Re-Scout'],
  },
];

export const ChatPollModal: React.FC<ChatPollModalProps> = ({
  darkMode = false,
  initialQuestion = '',
  onClose,
  onSubmitPoll,
}) => {
  const [question, setQuestion] = useState(initialQuestion);
  const [options, setOptions] = useState<string[]>(['', '']);
  const [allowMultiple, setAllowMultiple] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const validOptions = options.map((o) => o.trim()).filter(Boolean);
  const canSubmit = question.trim().length > 0 && validOptions.length >= 2;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSubmitPoll({
      question: question.trim(),
      allowMultiple,
      options: validOptions.map((text, idx) => ({
        id: `opt-${Date.now()}-${idx}`,
        text,
        voterIds: [],
      })),
    });
  };

  return (
    <div
      className="fs-anim-backdrop fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={onClose}
    >
      <div
        data-testid="chat-poll-modal"
        onClick={(e) => e.stopPropagation()}
        className={`fs-sheet-mobile w-full md:max-w-md rounded-t-3xl md:rounded-2xl border-t md:border shadow-2xl overflow-hidden ${
          darkMode
            ? 'bg-[#161B22] border-[#30363D] text-[#F0F6FC]'
            : 'bg-white border-[#DFE1E6] text-[#172B4D]'
        }`}
      >
        <MobileSheetHandle />
        <div
          className={`px-4 py-3 border-b flex items-center justify-between ${
            darkMode ? 'border-[#30363D]' : 'border-[#DFE1E6]'
          }`}
        >
          <div className="flex items-center gap-2">
            <BarChart2 size={16} className="text-[#0052CC]" />
            <h3 className="text-[14px] font-bold">Create Crew Poll</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Poll Modal"
            className={`p-1 rounded-lg transition-colors cursor-pointer ${
              darkMode ? 'hover:bg-[#30363D] text-[#8B949E]' : 'hover:bg-[#F4F5F7] text-[#5E6C84]'
            }`}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3.5">
          {/* Quick Presets */}
          <div>
            <div
              className={`text-[10.5px] font-bold uppercase tracking-wider mb-1.5 ${
                darkMode ? 'text-[#8B949E]' : 'text-[#5E6C84]'
              }`}
            >
              Quick Film-Crew Templates
            </div>
            <div className="flex flex-wrap gap-1.5">
              {POLL_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setQuestion(preset.question);
                    setOptions([...preset.options]);
                  }}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                    darkMode
                      ? 'bg-[#21262D] border-[#30363D] text-[#C9D1D9] hover:border-[#58A6FF]'
                      : 'bg-[#FAFBFC] border-[#DFE1E6] text-[#42526E] hover:border-[#0052CC] hover:text-[#0052CC]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="chat-poll-question"
              className={`block text-[11px] font-bold mb-1 ${
                darkMode ? 'text-[#C9D1D9]' : 'text-[#42526E]'
              }`}
            >
              Poll Question
            </label>
            <input
              id="chat-poll-question"
              data-testid="input-poll-question"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g., Confirm 5:30 AM Call Time for Scene 4?"
              className={`w-full px-3 py-2 rounded-lg border text-[12.5px] focus:outline-none ${
                darkMode
                  ? 'bg-[#0D1117] border-[#30363D] text-[#F0F6FC] placeholder-[#8B949E] focus:border-[#58A6FF]'
                  : 'bg-white border-[#DFE1E6] text-[#172B4D] placeholder-[#6B778C] focus:border-[#0052CC]'
              }`}
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span
                className={`text-[11px] font-bold ${
                  darkMode ? 'text-[#C9D1D9]' : 'text-[#42526E]'
                }`}
              >
                Options ({options.length}/6)
              </span>
              {options.length < 6 && (
                <button
                  type="button"
                  onClick={() => setOptions((prev) => [...prev, ''])}
                  className="text-[11px] font-bold text-[#0052CC] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={12} /> Add Option
                </button>
              )}
            </div>
            {options.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <input
                  type="text"
                  data-testid={`input-poll-option-${idx}`}
                  value={opt}
                  onChange={(e) =>
                    setOptions((prev) =>
                      prev.map((v, i) => (i === idx ? e.target.value : v))
                    )
                  }
                  placeholder={`Option ${idx + 1}`}
                  className={`flex-1 px-3 py-1.5 rounded-lg border text-[12px] focus:outline-none ${
                    darkMode
                      ? 'bg-[#0D1117] border-[#30363D] text-[#F0F6FC] placeholder-[#8B949E] focus:border-[#58A6FF]'
                      : 'bg-white border-[#DFE1E6] text-[#172B4D] placeholder-[#6B778C] focus:border-[#0052CC]'
                  }`}
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      setOptions((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label={`Remove option ${idx + 1}`}
                    className="p-1.5 rounded-lg text-[#DE350B] hover:bg-[#FFEBE6] cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            ))}
          </div>

          <label className="flex items-center gap-2 text-[12px] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={allowMultiple}
              onChange={(e) => setAllowMultiple(e.target.checked)}
              className="rounded border-[#DFE1E6] text-[#0052CC]"
            />
            <span className={darkMode ? 'text-[#C9D1D9]' : 'text-[#42526E]'}>
              Allow crew members to select multiple options
            </span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#DFE1E6]/40">
            <button
              type="button"
              onClick={onClose}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer ${
                darkMode
                  ? 'bg-[#21262D] text-[#C9D1D9] hover:bg-[#30363D]'
                  : 'bg-[#F4F5F7] text-[#42526E] hover:bg-[#EBECF0]'
              }`}
            >
              Cancel
            </button>
            <button
              type="submit"
              data-testid="btn-submit-chat-poll"
              disabled={!canSubmit}
              className="px-3.5 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] disabled:opacity-40 text-white text-[12px] font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Send size={12} />
              Post Poll
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ── 2. INTERACTIVE POLL CARD INSIDE CHAT BUBBLE ─────────────────────────── */
export interface ChatPollCardProps {
  poll: ChatPollData;
  messageId: string;
  currentVoterLabel: string;
  isOwnBubble?: boolean;
  darkMode?: boolean;
  onVote: (optionId: string) => void;
}

export const ChatPollCard: React.FC<ChatPollCardProps> = ({
  poll,
  messageId,
  currentVoterLabel,
  isOwnBubble = false,
  darkMode = false,
  onVote,
}) => {
  const totalVotes = poll.options.reduce(
    (sum, opt) => sum + (opt.voterIds?.length || 0),
    0
  );

  return (
    <div
      data-testid={`chat-poll-card-${messageId}`}
      className={`mt-1.5 p-3 rounded-xl border space-y-2 ${
        isOwnBubble
          ? darkMode
            ? 'bg-[#0D1117]/60 border-[#58A6FF]/35'
            : 'bg-white/85 border-[#B3D4FF]'
          : darkMode
          ? 'bg-[#0D1117]/75 border-[#30363D]'
          : 'bg-[#FAFBFC] border-[#DFE1E6]'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <BarChart2 size={14} className="text-[#0052CC] shrink-0" />
          <span
            className={`text-[12.5px] font-bold leading-snug ${
              darkMode ? 'text-[#F0F6FC]' : 'text-[#172B4D]'
            }`}
          >
            {poll.question}
          </span>
        </div>
        <span
          className={`text-[10px] font-semibold shrink-0 px-1.5 py-0.5 rounded ${
            darkMode ? 'bg-[#21262D] text-[#8B949E]' : 'bg-[#EBECF0] text-[#5E6C84]'
          }`}
        >
          {poll.allowMultiple ? 'Multi-vote' : 'Single vote'}
        </span>
      </div>

      <div className="space-y-1.5">
        {poll.options.map((opt) => {
          const votes = opt.voterIds?.length || 0;
          const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
          const votedByMe = (opt.voterIds || []).includes(currentVoterLabel);

          return (
            <button
              key={opt.id}
              type="button"
              data-testid={`poll-option-btn-${opt.id}`}
              onClick={() => onVote(opt.id)}
              title={
                votes > 0
                  ? `Voted by: ${(opt.voterIds || [])
                      .map((v) => stripChatUserIdentifier(v))
                      .join(', ')}`
                  : 'Click to vote'
              }
              className={`relative w-full text-left rounded-lg border overflow-hidden px-2.5 py-1.5 transition-all cursor-pointer ${
                votedByMe
                  ? darkMode
                    ? 'border-[#58A6FF] bg-[#1F6FEB]/15'
                    : 'border-[#0052CC] bg-[#DEEBFF]/40'
                  : darkMode
                  ? 'border-[#30363D] bg-[#161B22] hover:border-[#58A6FF]/60'
                  : 'border-[#DFE1E6] bg-white hover:border-[#0052CC]/60'
              }`}
            >
              <div
                className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                  votedByMe
                    ? darkMode
                      ? 'bg-[#1F6FEB]/30'
                      : 'bg-[#0052CC]/15'
                    : darkMode
                    ? 'bg-[#30363D]/45'
                    : 'bg-[#EBECF0]/70'
                }`}
                style={{ width: `${pct}%` }}
              />
              <div className="relative flex items-center justify-between gap-2 text-[11.5px]">
                <span className="flex items-center gap-1.5 min-w-0 font-semibold">
                  <span
                    className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                      votedByMe
                        ? 'bg-[#0052CC] border-[#0052CC] text-white'
                        : darkMode
                        ? 'border-[#8B949E]/50'
                        : 'border-[#97A0AF]'
                    }`}
                  >
                    {votedByMe && <Check size={10} />}
                  </span>
                  <span
                    className={`truncate ${
                      darkMode ? 'text-[#F0F6FC]' : 'text-[#172B4D]'
                    }`}
                  >
                    {opt.text}
                  </span>
                </span>
                <span
                  className={`text-[10.5px] font-bold shrink-0 ${
                    darkMode ? 'text-[#8B949E]' : 'text-[#5E6C84]'
                  }`}
                >
                  {votes} ({pct}%)
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div
        className={`text-[10px] flex items-center justify-between ${
          darkMode ? 'text-[#8B949E]' : 'text-[#6B778C]'
        }`}
      >
        <span>
          {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'} cast
        </span>
        <span>Tap an option to vote / change</span>
      </div>
    </div>
  );
};

/* ── 3. FORWARD MESSAGE MODAL ────────────────────────────────────────────── */
export interface ChatForwardModalProps {
  darkMode?: boolean;
  sourceMessage: TeamChatMessage;
  visibleChannels: TeamChatChannel[];
  currentUserId: string;
  currentActorLabel: string;
  onClose: () => void;
  onForwardToChannel: (targetChannelId: string, note: string) => void;
}

export const ChatForwardModal: React.FC<ChatForwardModalProps> = ({
  darkMode = false,
  sourceMessage,
  visibleChannels,
  currentUserId,
  currentActorLabel,
  onClose,
  onForwardToChannel,
}) => {
  const [query, setQuery] = useState('');
  const [note, setNote] = useState('');
  const [selectedId, setSelectedId] = useState<string>('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visibleChannels.filter((ch) => {
      if (ch.frozen) return false;
      const name = formatChatChannelDisplayName(
        ch,
        currentUserId,
        currentActorLabel
      ).toLowerCase();
      return !q || name.includes(q);
    });
  }, [visibleChannels, query, currentUserId, currentActorLabel]);

  return (
    <div
      className="fs-anim-backdrop fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={onClose}
    >
      <div
        data-testid="chat-forward-modal"
        onClick={(e) => e.stopPropagation()}
        className={`fs-sheet-mobile w-full md:max-w-md rounded-t-3xl md:rounded-2xl border-t md:border shadow-2xl overflow-hidden ${
          darkMode
            ? 'bg-[#161B22] border-[#30363D] text-[#F0F6FC]'
            : 'bg-white border-[#DFE1E6] text-[#172B4D]'
        }`}
      >
        <MobileSheetHandle />
        <div
          className={`px-4 py-3 border-b flex items-center justify-between ${
            darkMode ? 'border-[#30363D]' : 'border-[#DFE1E6]'
          }`}
        >
          <div className="flex items-center gap-2">
            <Forward size={16} className="text-[#0052CC]" />
            <h3 className="text-[14px] font-bold">Forward Message</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Forward Modal"
            className={`p-1 rounded-lg cursor-pointer ${
              darkMode ? 'hover:bg-[#30363D] text-[#8B949E]' : 'hover:bg-[#F4F5F7] text-[#5E6C84]'
            }`}
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div
            className={`p-2.5 rounded-xl border text-[11.5px] ${
              darkMode
                ? 'bg-[#0D1117] border-[#30363D] text-[#C9D1D9]'
                : 'bg-[#FAFBFC] border-[#DFE1E6] text-[#42526E]'
            }`}
          >
            <div className="text-[10px] font-bold text-[#0052CC] mb-0.5">
              From {stripChatUserIdentifier(sourceMessage.senderName)}
            </div>
            <div className="line-clamp-2">
              {sourceMessage.text ||
                (sourceMessage.poll
                  ? `Poll: ${sourceMessage.poll.question}`
                  : sourceMessage.voiceNote
                  ? 'Voice Note'
                  : 'Shared Attachment')}
            </div>
          </div>

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add an optional note before forwarding..."
            className={`w-full px-3 py-1.5 rounded-lg border text-[12px] focus:outline-none ${
              darkMode
                ? 'bg-[#0D1117] border-[#30363D] text-[#F0F6FC] placeholder-[#8B949E] focus:border-[#58A6FF]'
                : 'bg-white border-[#DFE1E6] text-[#172B4D] placeholder-[#6B778C] focus:border-[#0052CC]'
            }`}
          />

          <div className="relative">
            <Search
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B778C]"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search DM or channel..."
              className={`w-full pl-8 pr-3 py-1.5 rounded-lg border text-[12px] focus:outline-none ${
                darkMode
                  ? 'bg-[#0D1117] border-[#30363D] text-[#F0F6FC] placeholder-[#8B949E] focus:border-[#58A6FF]'
                  : 'bg-white border-[#DFE1E6] text-[#172B4D] placeholder-[#6B778C] focus:border-[#0052CC]'
              }`}
            />
          </div>

          <div className="max-h-52 overflow-y-auto space-y-1 pr-1">
            {filtered.map((ch) => {
              const display = formatChatChannelDisplayName(
                ch,
                currentUserId,
                currentActorLabel
              );
              const isSelected = selectedId === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  data-testid={`forward-target-${ch.id}`}
                  onClick={() => setSelectedId(ch.id)}
                  className={`w-full px-2.5 py-2 rounded-lg border flex items-center justify-between text-left transition-colors cursor-pointer ${
                    isSelected
                      ? darkMode
                        ? 'bg-[#1F6FEB]/20 border-[#58A6FF] text-[#F0F6FC]'
                        : 'bg-[#DEEBFF] border-[#0052CC] text-[#0052CC]'
                      : darkMode
                      ? 'bg-[#0D1117] border-[#30363D] text-[#C9D1D9] hover:bg-[#21262D]'
                      : 'bg-white border-[#DFE1E6] text-[#172B4D] hover:bg-[#F4F5F7]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-6 h-6 ${
                        ch.type === 'dm' ? 'rounded-full' : 'rounded-md'
                      } text-white flex items-center justify-center shrink-0`}
                      style={{ backgroundColor: ch.color || '#0052CC' }}
                    >
                      {ch.type === 'dm' ? (
                        <UserIcon size={12} />
                      ) : ch.type === 'announcement' ? (
                        <Megaphone size={12} />
                      ) : ch.type === 'project' ? (
                        <Film size={12} />
                      ) : (
                        <Hash size={12} />
                      )}
                    </span>
                    <span className="text-[12px] font-semibold truncate">{display}</span>
                  </span>
                  <span className="text-[10px] uppercase font-bold opacity-65 shrink-0">
                    {ch.type === 'dm' ? 'DM' : ch.type}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#DFE1E6]/40">
            <button
              type="button"
              onClick={onClose}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer ${
                darkMode
                  ? 'bg-[#21262D] text-[#C9D1D9] hover:bg-[#30363D]'
                  : 'bg-[#F4F5F7] text-[#42526E] hover:bg-[#EBECF0]'
              }`}
            >
              Cancel
            </button>
            <button
              type="button"
              data-testid="btn-confirm-forward-msg"
              disabled={!selectedId}
              onClick={() => selectedId && onForwardToChannel(selectedId, note)}
              className="px-3.5 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] disabled:opacity-40 text-white text-[12px] font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Forward size={12} />
              Forward Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ── 4. GLOBAL CHAT SEARCH MODAL (Ctrl+K) ────────────────────────────────── */
export interface ChatGlobalSearchModalProps {
  darkMode?: boolean;
  archive: TeamChatBackupArchive;
  visibleChannels: TeamChatChannel[];
  currentUserId: string;
  currentActorLabel: string;
  onClose: () => void;
  onJumpToMessage: (channelId: string, messageId: string) => void;
}

export const ChatGlobalSearchModal: React.FC<ChatGlobalSearchModalProps> = ({
  darkMode = false,
  archive,
  visibleChannels,
  currentUserId,
  currentActorLabel,
  onClose,
  onJumpToMessage,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const results = useMemo(
    () => searchAllVisibleChatMessages(archive, visibleChannels, query, 40),
    [archive, visibleChannels, query]
  );

  return (
    <div
      className="fs-anim-backdrop fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end md:items-start justify-center md:pt-16 p-0 md:p-4"
      onClick={onClose}
    >
      <div
        data-testid="chat-global-search-modal"
        onClick={(e) => e.stopPropagation()}
        className={`fs-sheet-mobile w-full md:max-w-xl rounded-t-3xl md:rounded-2xl border-t md:border shadow-2xl overflow-hidden ${
          darkMode
            ? 'bg-[#161B22] border-[#30363D] text-[#F0F6FC]'
            : 'bg-white border-[#DFE1E6] text-[#172B4D]'
        }`}
      >
        <MobileSheetHandle />
        <div
          className={`px-4 py-3 border-b flex items-center gap-2.5 ${
            darkMode ? 'border-[#30363D]' : 'border-[#DFE1E6]'
          }`}
        >
          <Search size={16} className="text-[#0052CC] shrink-0" />
          <input
            type="text"
            data-testid="input-global-chat-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search messages, polls, @mentions, or Shot IDs across all chats & channels..."
            className={`flex-1 bg-transparent text-[13px] focus:outline-none ${
              darkMode
                ? 'text-[#F0F6FC] placeholder-[#8B949E]'
                : 'text-[#172B4D] placeholder-[#6B778C]'
            }`}
            autoFocus
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-[11px] font-bold text-[#0052CC] hover:underline cursor-pointer"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Global Chat Search"
            className={`p-1 rounded-lg cursor-pointer ${
              darkMode ? 'hover:bg-[#30363D] text-[#8B949E]' : 'hover:bg-[#F4F5F7] text-[#5E6C84]'
            }`}
          >
            <X size={16} />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-3 space-y-1.5">
          {!query.trim() ? (
            <div
              className={`py-10 text-center text-[12px] ${
                darkMode ? 'text-[#8B949E]' : 'text-[#6B778C]'
              }`}
            >
              Type a keyword, crew name, or Shot ID (e.g. <strong>Shot 1.1</strong>) to search across{' '}
              {visibleChannels.length} channels &amp; DMs.
            </div>
          ) : results.length === 0 ? (
            <div
              className={`py-10 text-center text-[12px] ${
                darkMode ? 'text-[#8B949E]' : 'text-[#6B778C]'
              }`}
            >
              No matching messages found for “{query}”.
            </div>
          ) : (
            results.map((res) => {
              const chName = formatChatChannelDisplayName(
                res.channel,
                currentUserId,
                currentActorLabel
              );
              return (
                <button
                  key={`${res.channel.id}-${res.message.id}`}
                  type="button"
                  data-testid={`global-search-hit-${res.message.id}`}
                  onClick={() => {
                    onJumpToMessage(res.channel.id, res.message.id);
                    onClose();
                  }}
                  className={`w-full p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    darkMode
                      ? 'bg-[#0D1117] border-[#30363D] hover:border-[#58A6FF]'
                      : 'bg-[#FAFBFC] border-[#DFE1E6] hover:border-[#0052CC] hover:bg-[#DEEBFF]/35'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10.5px] mb-0.5">
                    <span className="font-bold text-[#0052CC] truncate">
                      {res.channel.type === 'dm' ? `DM · ${chName}` : chName}
                    </span>
                    <span className={darkMode ? 'text-[#8B949E]' : 'text-[#6B778C]'}>
                      {new Date(res.message.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                  <div
                    className={`text-[11.5px] font-bold ${
                      darkMode ? 'text-[#F0F6FC]' : 'text-[#172B4D]'
                    }`}
                  >
                    {stripChatUserIdentifier(res.message.senderName)}
                  </div>
                  <div
                    className={`text-[11.5px] line-clamp-2 ${
                      darkMode ? 'text-[#C9D1D9]' : 'text-[#42526E]'
                    }`}
                  >
                    {res.snippet}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

/* ── 5. WALKIE-TALKIE VOICE NOTE RECORDER BAR ────────────────────────────── */
export interface ChatVoiceNoteRecorderProps {
  darkMode?: boolean;
  onCancel: () => void;
  onSendVoiceNote: (note: ChatVoiceNote) => void;
  showNotification: (msg: string) => void;
}

export const ChatVoiceNoteRecorder: React.FC<ChatVoiceNoteRecorderProps> = ({
  darkMode = false,
  onCancel,
  onSendVoiceNote,
  showNotification,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [recordedNote, setRecordedNote] = useState<ChatVoiceNote | null>(null);
  const [micError, setMicError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);

  const stopTracks = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopTracks();
    };
  }, []);

  const startRecording = async () => {
    setMicError(null);
    setRecordedNote(null);
    elapsedRef.current = 0;
    setElapsedSec(0);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setMicError('Microphone recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : '';
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      chunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : '';
          if (dataUrl) {
            setRecordedNote({
              dataUrl,
              durationSec: Math.max(1, elapsedRef.current),
              mimeType: blob.type,
            });
          }
        };
        reader.readAsDataURL(blob);
        stopTracks();
        setIsRecording(false);
      };

      recorder.start();
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        elapsedRef.current += 1;
        setElapsedSec(elapsedRef.current);
        if (elapsedRef.current >= 60) {
          recorder.stop();
          showNotification('Voice note reached 60s max duration.');
        }
      }, 1000);
    } catch {
      setMicError('Microphone permission denied or no mic found.');
      stopTracks();
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const formatSec = (sec: number) =>
    `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

  return (
    <div
      data-testid="chat-voice-recorder-bar"
      className={`mb-2 px-3 py-2 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
        darkMode
          ? 'bg-[#161B22] border-[#30363D] text-[#F0F6FC]'
          : 'bg-[#FFF5F5] border-[#FFBDAD] text-[#172B4D]'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <span
          className={`w-2.5 h-2.5 rounded-full ${
            isRecording ? 'bg-[#DE350B] animate-pulse' : 'bg-[#0052CC]'
          }`}
        />
        <span className="text-[11.5px] font-bold">
          {micError
            ? micError
            : isRecording
            ? `Recording Walkie-Talkie Note… ${formatSec(elapsedSec)} / 1:00`
            : recordedNote
            ? `Voice Note Ready (${formatSec(recordedNote.durationSec)})`
            : 'Ready to record walkie-talkie voice note (max 60s)'}
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        {!isRecording && !recordedNote && (
          <button
            type="button"
            data-testid="btn-start-voice-recording"
            onClick={startRecording}
            className="px-2.5 py-1 rounded-lg bg-[#DE350B] hover:bg-[#BF2600] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
          >
            <Mic size={12} /> Record
          </button>
        )}
        {isRecording && (
          <button
            type="button"
            data-testid="btn-stop-voice-recording"
            onClick={stopRecording}
            className="px-2.5 py-1 rounded-lg bg-[#172B4D] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
          >
            <Square size={11} /> Stop
          </button>
        )}
        {recordedNote && (
          <button
            type="button"
            data-testid="btn-send-voice-note"
            onClick={() => onSendVoiceNote(recordedNote)}
            className="px-2.5 py-1 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
          >
            <Send size={11} /> Send Voice Note
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            stopTracks();
            onCancel();
          }}
          className={`px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
            darkMode
              ? 'bg-[#21262D] text-[#C9D1D9] hover:bg-[#30363D]'
              : 'bg-white border border-[#DFE1E6] text-[#42526E]'
          }`}
        >
          Cancel
        </button>
      </div>
    </div>
  );
};

/* ── 6. INLINE VOICE NOTE AUDIO PLAYER INSIDE CHAT BUBBLE ────────────────── */
export const ChatVoiceNotePlayer: React.FC<{
  voiceNote: ChatVoiceNote;
  darkMode?: boolean;
}> = ({ voiceNote, darkMode = false }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      el.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
  };

  const dur = Math.max(1, Math.round(voiceNote.durationSec || 1));
  const label = `${Math.floor(dur / 60)}:${String(dur % 60).padStart(2, '0')}`;

  return (
    <div
      className={`mt-1.5 px-2.5 py-2 rounded-xl border flex items-center gap-2.5 min-w-[200px] ${
        darkMode
          ? 'bg-[#0D1117]/75 border-[#30363D]'
          : 'bg-white/90 border-[#DFE1E6]'
      }`}
    >
      <audio
        ref={audioRef}
        src={voiceNote.dataUrl}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          if (el.duration && Number.isFinite(el.duration)) {
            setProgress(Math.min(100, (el.currentTime / el.duration) * 100));
          }
        }}
        onEnded={() => {
          setPlaying(false);
          setProgress(0);
        }}
      />
      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? 'Pause voice note' : 'Play voice note'}
        className="w-7 h-7 rounded-full bg-[#0052CC] hover:bg-[#0747A6] text-white flex items-center justify-center shrink-0 cursor-pointer"
      >
        {playing ? <Pause size={12} /> : <Play size={12} className="ml-0.5" />}
      </button>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between text-[10px] font-bold mb-1">
          <span className="flex items-center gap-1 text-[#0052CC]">
            <Mic size={10} /> Voice Note
          </span>
          <span className={darkMode ? 'text-[#8B949E]' : 'text-[#5E6C84]'}>
            {label}
          </span>
        </div>
        <div
          className={`h-1.5 rounded-full overflow-hidden ${
            darkMode ? 'bg-[#30363D]' : 'bg-[#DFE1E6]'
          }`}
        >
          <div
            className="h-full bg-[#0052CC] transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
};
