import React from 'react';
import { X, CheckCircle2, Palette, Wrench, Sparkles } from 'lucide-react';
import { MobileSheetHandle } from './MotionPrimitives';

interface JiraEnhancementsModalProps {
  open: boolean;
  onClose: () => void;
}

export const JiraEnhancementsModal: React.FC<JiraEnhancementsModalProps> = ({
  open,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fs-anim-backdrop fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="fs-sheet-mobile bg-[var(--bg-card)] border-t md:border border-[var(--border)] rounded-t-3xl md:rounded-2xl w-full max-w-2xl max-h-[88vh] overflow-y-auto shadow-2xl p-5 md:p-6 pt-2 md:pt-6">
        <MobileSheetHandle className="mb-2" />
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border)]">
          <div>
            <span
              className="text-[11px] font-bold px-2.5 py-0.5 rounded uppercase tracking-wider"
              style={{ background: '#DEEBFF', color: '#0052CC' }}
            >
              Atlassian Jira Cloud Design System
            </span>
            <h2 className="font-display text-xl font-extrabold text-[var(--txt)] mt-2">
              UI Palette &amp; Functional Enhancements Report
            </h2>
            <p className="text-xs text-[var(--txt-3)] mt-0.5">
              Applied Jira Cloud Trademark Palette, 3-Color Status Hierarchy, and Bug Fixes
            </p>
          </div>
          <button
            type="button"
            aria-label="Close Jira Enhancements Guide"
            onClick={onClose}
            className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--txt-2)] hover:text-[var(--txt)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-6 mt-5">
          {/* 1. Trademark Color Palette */}
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--txt)] mb-3">
              <Palette className="w-4 h-4 text-[#0052CC]" />
              <span>1. Trademark Color Palette Applied</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg-input)]">
                <div className="w-full h-8 rounded-lg bg-[#0052CC] mb-2" />
                <div className="text-xs font-bold text-[var(--txt)]">
                  Primary Brand Blue (#0052CC)
                </div>
                <div className="text-[11px] text-[var(--txt-3)] mt-0.5">
                  Used for primary logo elements, main CTAs, active sidebar rail, and brand
                  navigation.
                </div>
              </div>
              <div className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg-input)]">
                <div className="w-full h-8 rounded-lg bg-[#2684FF] mb-2" />
                <div className="text-xs font-bold text-[var(--txt)]">
                  Secondary / Light Blue (#2684FF)
                </div>
                <div className="text-[11px] text-[var(--txt-3)] mt-0.5">
                  Used for interactive focus rings, brand gradients, hover borders, and secondary
                  accents.
                </div>
              </div>
              <div className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg-input)]">
                <div className="w-full h-8 rounded-lg bg-[#172B4D] mb-2" />
                <div className="text-xs font-bold text-[var(--txt)]">
                  Deep Dark Blue (#172B4D)
                </div>
                <div className="text-[11px] text-[var(--txt-3)] mt-0.5">
                  Used for structural headers, high-contrast typography, and dark-theme surfaces.
                </div>
              </div>
            </div>
          </div>

          {/* 2. Rigid 3-Color Status Rule */}
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--txt)] mb-3">
              <Sparkles className="w-4 h-4 text-[#0052CC]" />
              <span>2. Jira Cloud 3-Color Status Category System</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div
                className="p-3.5 rounded-xl border"
                style={{ background: '#DFE1E6', borderColor: '#C1C7D0', color: '#172B4D' }}
              >
                <div className="text-xs font-extrabold uppercase tracking-wider">
                  TO DO / PRE-PROD (#DFE1E6)
                </div>
                <div className="text-[11px] mt-1 opacity-90">
                  Neutral Gray representing unstarted work, pre-production projects, and queued
                  shots.
                </div>
              </div>
              <div
                className="p-3.5 rounded-xl border"
                style={{ background: '#DEEBFF', borderColor: '#B3D4FF', color: '#0052CC' }}
              >
                <div className="text-xs font-extrabold uppercase tracking-wider">
                  IN PROGRESS / ACTIVE (#DEEBFF)
                </div>
                <div className="text-[11px] mt-1 opacity-90">
                  Primary Blue representing active production, shooting drafts, and ongoing tasks.
                </div>
              </div>
              <div
                className="p-3.5 rounded-xl border"
                style={{ background: '#E3FCEF', borderColor: '#ABF5D1', color: '#006644' }}
              >
                <div className="text-xs font-extrabold uppercase tracking-wider">
                  DONE / WRAPPED (#E3FCEF)
                </div>
                <div className="text-[11px] mt-1 opacity-90">
                  Success Green representing completed scenes, locked scripts, and wrapped projects.
                </div>
              </div>
            </div>
          </div>

          {/* 3. Fixed Features from Original HTML */}
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--txt)] mb-3">
              <Wrench className="w-4 h-4 text-[#0052CC]" />
              <span>3. Fixed &amp; Enhanced Features (Same Working Principle)</span>
            </div>
            <div className="space-y-2 text-xs text-[var(--txt-2)]">
              {[
                'Fixed Transition Autocomplete Bug: In the original HTML, SP_TRANSITIONS and spShowTransSuggest were accidentally pasted inside the <style> tag instead of <script>. Transition autocomplete now works cleanly alongside Character autocomplete.',
                'Fixed Multi-Page Counter (1 pg bug): Removed the duplicate spUpdatePageCount() override that counted hidden .sp-page-divider elements, so A4 page counts update live as scripts grow.',
                'Fixed Module Tabs & 14 Production Tools: Clicking Write, Breakdown, Visualize, Plan, Shoot tabs or any of the 14 tools (Docs, Script Breakdowns, Stripboards, Shot Lists, Call Sheets, Locations, Contacts, etc.) now opens an interactive workspace.',
                'Fixed Sidebar Tasks View: Clicking "Tasks" in the left navigation bar now opens a full Jira Cloud 3-column Kanban board (To Do #DFE1E6, In Progress #DEEBFF, Done #E3FCEF).',
                'Fixed Screenplay Password Lock: Screenplays created with password protection in the New Screenplay Wizard now verify the password when unlocking.',
                'Iframe-Safe PDF & Print Export: Replaced blocked window.open() popups with native @media print A4 page rendering.',
              ].map((fix, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-lt)]"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#006644] shrink-0 mt-0.5" />
                  <span>{fix}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
