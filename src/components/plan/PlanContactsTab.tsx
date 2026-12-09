import React, { useMemo, useState } from 'react';
import {
  Users,
  Plus,
  Search,
  Phone,
  Mail,
  MessageSquare,
  Copy,
  Check,
  Download,
  Printer,
  Edit3,
  Trash2,
  UserPlus,
  Sparkles,
  X,
  AlertCircle,
  Utensils,
  ShieldAlert,
} from 'lucide-react';
import type { Project, TeamUserAccount } from '../../utils/studioLogic';
import type { ProjectBreakdownDocument } from '../../utils/breakdownLogic';
import {
  CONTACT_AVAILABILITY_OPTIONS,
  CONTACT_DEPARTMENTS,
  buildContactsCsv,
  buildContactsPrintHtml,
  importCastFromBreakdowns,
  importTeamUsersToContacts,
  type ContactAvailability,
  type ContactDepartment,
  type PlanContactItem,
} from '../../utils/planLogic';
import { MobileThreeDotMenu } from './MobileThreeDotMenu';
import { CopyMorphIcon, MobileSheetHandle, ModalPortal } from '../MotionPrimitives';

interface PlanContactsTabProps {
  project: Project;
  contacts: PlanContactItem[];
  breakdowns: ProjectBreakdownDocument[];
  teamUsers: TeamUserAccount[];
  canCreate?: boolean;
  canEdit: boolean;
  canDelete?: boolean;
  canExport: boolean;
  canCopyClipboard?: boolean;
  maskContactPii?: boolean;
  actorLabel: string;
  onSaveContact: (contact: PlanContactItem) => void;
  onSaveManyContacts: (contacts: PlanContactItem[]) => void;
  onDeleteContact: (contactId: string) => void;
  onMessageInTeamChat?: (contact: PlanContactItem) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'warn') => void;
}

const AVAILABILITY_STYLES: Record<
  ContactAvailability,
  { bg: string; text: string; border: string }
> = {
  Confirmed: { bg: '#E3FCEF', text: '#006644', border: '#ABF5D1' },
  'On Hold': { bg: '#FFFAE6', text: '#974F0C', border: '#FFE380' },
  'Pending Deal Memo': { bg: '#DEEBFF', text: '#0052CC', border: '#B3D4FF' },
  Unavailable: { bg: '#FFEBE6', text: '#BF2600', border: '#FFBDAD' },
};

function printHtmlViaHiddenFrame(html: string) {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(html);
    doc.close();
    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        setTimeout(() => document.body.removeChild(iframe), 1000);
      }
    }, 250);
  }
}

export const PlanContactsTab: React.FC<PlanContactsTabProps> = ({
  project,
  contacts,
  breakdowns,
  teamUsers,
  canCreate: canCreateProp,
  canEdit,
  canDelete: canDeleteProp,
  canExport,
  canCopyClipboard: canCopyClipboardProp,
  maskContactPii = false,
  actorLabel,
  onSaveContact,
  onSaveManyContacts,
  onDeleteContact,
  onMessageInTeamChat,
  showToast,
}) => {
  const canCreate = canCreateProp ?? canEdit;
  const canDelete = canDeleteProp ?? canEdit;
  const canCopyClipboard = (canCopyClipboardProp ?? true) && !maskContactPii;
  const [selectedDept, setSelectedDept] = useState<'All' | ContactDepartment>('All');
  const [availabilityFilter, setAvailabilityFilter] = useState<'All' | ContactAvailability>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modal state for Add / Edit Contact
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [department, setDepartment] = useState<ContactDepartment>('Production');
  const [characterName, setCharacterName] = useState('');
  const [agencyOrCompany, setAgencyOrCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [availability, setAvailability] = useState<ContactAvailability>('Confirmed');
  const [unavailableDatesText, setUnavailableDatesText] = useState('');
  const [dayRate, setDayRate] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [dietaryNotes, setDietaryNotes] = useState('');
  const [wardrobeSizes, setWardrobeSizes] = useState('');
  const [notes, setNotes] = useState('');

  const deptCounts = useMemo(() => {
    const map: Record<string, number> = { All: contacts.length };
    CONTACT_DEPARTMENTS.forEach((d) => {
      map[d] = 0;
    });
    contacts.forEach((c) => {
      map[c.department] = (map[c.department] || 0) + 1;
    });
    return map;
  }, [contacts]);

  const filteredContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return contacts.filter((c) => {
      if (selectedDept !== 'All' && c.department !== selectedDept) return false;
      if (availabilityFilter !== 'All' && c.availability !== availabilityFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q) ||
        c.department.toLowerCase().includes(q) ||
        (c.characterName || '').toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.agencyOrCompany || '').toLowerCase().includes(q)
      );
    });
  }, [contacts, selectedDept, availabilityFilter, searchQuery]);

  const openAddModal = () => {
    setEditingId(null);
    setName('');
    setRole('');
    setDepartment(selectedDept === 'All' ? 'Production' : selectedDept);
    setCharacterName('');
    setAgencyOrCompany('');
    setPhone('');
    setEmail('');
    setAvailability('Confirmed');
    setUnavailableDatesText('');
    setDayRate('');
    setEmergencyContact('');
    setDietaryNotes('');
    setWardrobeSizes('');
    setNotes('');
    setModalOpen(true);
  };

  const openEditModal = (c: PlanContactItem) => {
    setEditingId(c.id);
    setName(c.name);
    setRole(c.role);
    setDepartment(c.department);
    setCharacterName(c.characterName || '');
    setAgencyOrCompany(c.agencyOrCompany || '');
    setPhone(c.phone);
    setEmail(c.email);
    setAvailability(c.availability);
    setUnavailableDatesText((c.unavailableDates || []).join(', '));
    setDayRate(c.dayRate || '');
    setEmergencyContact(c.emergencyContact || '');
    setDietaryNotes(c.dietaryNotes || '');
    setWardrobeSizes(c.wardrobeSizes || '');
    setNotes(c.notes || '');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) {
      showToast('Read-only permission: Cannot edit contacts.', 'warn');
      return;
    }
    if (!name.trim()) {
      showToast('Please enter a contact name.', 'warn');
      return;
    }
    const existing = editingId ? contacts.find((c) => c.id === editingId) : undefined;
    const unavailableDates = unavailableDatesText
      .split(/[,;\s]+/)
      .map((s) => s.trim())
      .filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s));

    const item: PlanContactItem = {
      id: editingId || `contact-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      projectId: project.id,
      name: name.trim(),
      role: role.trim() || (department === 'Cast' ? 'Cast' : 'Crew'),
      department,
      characterName: characterName.trim() || undefined,
      agencyOrCompany: agencyOrCompany.trim() || undefined,
      phone: phone.trim(),
      email: email.trim(),
      availability,
      unavailableDates,
      dayRate: dayRate.trim() || undefined,
      emergencyContact: emergencyContact.trim() || undefined,
      dietaryNotes: dietaryNotes.trim() || undefined,
      wardrobeSizes: wardrobeSizes.trim() || undefined,
      notes: notes.trim() || undefined,
      linkedTeamUserId: existing?.linkedTeamUserId,
      source: existing?.source || 'manual',
      updatedAt: new Date().toLocaleDateString(),
      lastEditedBy: actorLabel,
    };

    onSaveContact(item);
    setModalOpen(false);
    showToast(editingId ? `Updated "${item.name}"` : `Added "${item.name}" to Project Contacts`, 'success');
  };

  const handleImportCast = () => {
    if (!canEdit) return;
    if (breakdowns.length === 0) {
      showToast('Create a Script Breakdown first to import cast characters.', 'warn');
      return;
    }
    const imported = importCastFromBreakdowns(breakdowns, contacts, project.id, actorLabel);
    if (imported.length === 0) {
      showToast('All Breakdown cast characters are already in Project Contacts.', 'warn');
      return;
    }
    onSaveManyContacts(imported);
    showToast(`Imported ${imported.length} Cast character${imported.length === 1 ? '' : 's'} from Script Breakdown!`, 'success');
  };

  const handleImportTeam = () => {
    if (!canEdit) return;
    const imported = importTeamUsersToContacts(teamUsers, contacts, project.id, actorLabel);
    if (imported.length === 0) {
      showToast('All active studio team members are already in Project Contacts.', 'warn');
      return;
    }
    onSaveManyContacts(imported);
    showToast(`Imported ${imported.length} studio team member${imported.length === 1 ? '' : 's'}!`, 'success');
  };

  const handleCopyContact = (c: PlanContactItem) => {
    const text = [
      `${c.name} (${c.role} · ${c.department})`,
      c.characterName ? `Character: ${c.characterName}` : '',
      c.phone ? `Phone: ${c.phone}` : '',
      c.email ? `Email: ${c.email}` : '',
    ]
      .filter(Boolean)
      .join(' | ');
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(c.id);
    showToast(`Copied ${c.name}'s details`, 'success');
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleExportCsv = () => {
    if (!canExport) {
      showToast('Guest Read-Only Mode: Exporting is disabled.', 'warn');
      return;
    }
    const csv = buildContactsCsv(contacts);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.replace(/[^\w\-]+/g, '_')}_Contacts.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported Project Contacts CSV', 'success');
  };

  const handlePrintSheet = () => {
    if (!canExport) {
      showToast('Guest Read-Only Mode: Printing is disabled.', 'warn');
      return;
    }
    printHtmlViaHiddenFrame(buildContactsPrintHtml(project, contacts));
  };

  const cleanDigitsForWhatsApp = (rawPhone: string) =>
    rawPhone.replace(/[^\d]/g, '');

  return (
    <div className="space-y-4" data-testid="plan-contacts-tab">
      {/* Top KPI + Actions Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3 bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-3 sm:p-3.5">
        <div className="flex items-center justify-between gap-2 w-full">
          <div className="flex items-center gap-3 sm:gap-4 flex-wrap min-w-0 flex-1">
            <div>
              <div className="text-[10.5px] sm:text-[11px] uppercase tracking-wider font-bold text-[var(--txt-3)]">
                Directory
              </div>
              <div className="text-sm sm:text-base font-extrabold text-[var(--txt)]">
                {contacts.length} Contact{contacts.length === 1 ? '' : 's'}
              </div>
            </div>
            <div className="h-7 w-px bg-[var(--border)] hidden sm:block" />
            <div className="hidden sm:flex items-center gap-3 text-xs text-[var(--txt-2)] flex-wrap">
              <span>
                <strong className="text-[#006644]">
                  {contacts.filter((c) => c.availability === 'Confirmed').length}
                </strong>{' '}
                Confirmed
              </span>
              <span>
                <strong className="text-[#0052CC]">{deptCounts['Cast'] || 0}</strong> Cast
              </span>
              <span>
                <strong className="text-[var(--txt)]">
                  {contacts.length - (deptCounts['Cast'] || 0)}
                </strong>{' '}
                Crew &amp; Vendors
              </span>
            </div>
          </div>

          {/* Mobile Major CTA + Three-Dot Menu */}
          <div className="ml-auto flex sm:hidden items-center justify-end gap-1.5 shrink-0">
            {canCreate && (
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            )}
            <MobileThreeDotMenu
              testId="contacts-mobile-top-menu"
              title="Project Contacts Options"
              subtitle={`${contacts.length} contacts · ${contacts.filter((c) => c.availability === 'Confirmed').length} confirmed`}
              ariaLabel="Project Contacts options"
              items={[
                {
                  id: 'import-cast',
                  label: 'Import Cast from Breakdown',
                  icon: <Sparkles className="w-4 h-4 text-[#0052CC]" />,
                  tone: 'primary',
                  hidden: !canCreate,
                  onClick: handleImportCast,
                },
                {
                  id: 'import-team',
                  label: 'Import Studio Team',
                  icon: <UserPlus className="w-4 h-4 text-[var(--txt-2)]" />,
                  hidden: !canCreate,
                  onClick: handleImportTeam,
                },
                {
                  id: 'export-csv',
                  label: 'Export Contacts CSV',
                  icon: <Download className="w-4 h-4 text-[var(--txt-2)]" />,
                  separatorBefore: canCreate,
                  hidden: !canExport || maskContactPii,
                  onClick: handleExportCsv,
                },
                {
                  id: 'print-sheet',
                  label: 'Contact Sheet PDF',
                  icon: <Printer className="w-4 h-4 text-[var(--txt-2)]" />,
                  hidden: !canExport || maskContactPii,
                  onClick: handlePrintSheet,
                },
              ]}
            />
          </div>
        </div>

        {/* Desktop sm+ Full Action Bar (Unchanged) */}
        <div className="hidden sm:flex items-center gap-2 flex-wrap">
          {canCreate && (
            <>
              <button
                type="button"
                onClick={handleImportCast}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#B3D4FF] bg-[#DEEBFF]/70 hover:bg-[#DEEBFF] text-[#0052CC] text-xs font-bold cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Import Cast from Breakdown</span>
              </button>
              <button
                type="button"
                onClick={handleImportTeam}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-[var(--txt-2)] hover:text-[#0052CC] text-xs font-semibold cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Import Team</span>
              </button>
            </>
          )}
          {canExport && !maskContactPii && (
            <>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-[var(--txt-2)] text-xs font-semibold cursor-pointer"
                title="Download Contacts CSV"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={handlePrintSheet}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-[var(--txt-2)] text-xs font-semibold cursor-pointer"
                title="Print Crew & Cast Contact Sheet PDF"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Contact Sheet PDF</span>
              </button>
            </>
          )}
          {canCreate && (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Contact</span>
            </button>
          )}
        </div>
      </div>

      {/* Search & Department Filter Rail */}
      <div className="space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--txt-3)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, role, character, phone, email, or agency..."
              aria-label="Search project contacts"
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-xs text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
            />
          </div>
          <select
            value={availabilityFilter}
            onChange={(e) =>
              setAvailabilityFilter(e.target.value as 'All' | ContactAvailability)
            }
            aria-label="Filter by availability"
            className="px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-xs font-semibold text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
          >
            <option value="All">All Statuses</option>
            {CONTACT_AVAILABILITY_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        {/* Horizontal scrollable department tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(['All', ...CONTACT_DEPARTMENTS] as const).map((dept) => {
            const active = selectedDept === dept;
            const count = deptCounts[dept] || 0;
            return (
              <button
                key={dept}
                type="button"
                onClick={() => setSelectedDept(dept)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 border ${
                  active
                    ? 'bg-[#0052CC] text-white border-[#0052CC]'
                    : 'bg-[var(--bg-card)] text-[var(--txt-2)] border-[var(--border)] hover:border-[#0052CC]'
                }`}
              >
                {dept} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Contact Cards Grid */}
      {filteredContacts.length === 0 ? (
        <div className="bg-[var(--bg-card)] border border-dashed border-[var(--border)] rounded-xl p-8 text-center space-y-2.5">
          <Users className="w-9 h-9 text-[var(--txt-3)] mx-auto" />
          <div className="text-sm font-bold text-[var(--txt)]">
            No matching contacts found
          </div>
          <p className="text-xs text-[var(--txt-3)] max-w-md mx-auto">
            Add cast, crew, or rental vendors manually, or use{' '}
            <strong>Import Cast from Breakdown</strong> to populate characters automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {filteredContacts.map((c) => {
            const badge = AVAILABILITY_STYLES[c.availability] || AVAILABILITY_STYLES.Confirmed;
            const waDigits = cleanDigitsForWhatsApp(c.phone);
            return (
              <div
                key={c.id}
                className="bg-[var(--bg-card)] border border-[var(--border)] hover:border-[#B3D4FF] rounded-xl p-4 flex flex-col justify-between gap-3 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-extrabold text-[var(--txt)] truncate">
                          {c.name}
                        </h3>
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded border whitespace-nowrap"
                          style={{
                            background: badge.bg,
                            color: badge.text,
                            borderColor: badge.border,
                          }}
                        >
                          {c.availability}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-[#0052CC] mt-0.5">
                        {c.role} &middot;{' '}
                        <span className="text-[var(--txt-3)] font-medium">{c.department}</span>
                      </div>
                      {c.characterName && (
                        <div className="text-[11px] font-bold text-[#403294] mt-0.5">
                          Character: {c.characterName}
                        </div>
                      )}
                    </div>
                    {/* Mobile Per-Card Three-Dot Menu */}
                    <div className="sm:hidden shrink-0">
                      <MobileThreeDotMenu
                        size="sm"
                        title={c.name}
                        subtitle={`${c.role} · ${c.department}`}
                        ariaLabel={`More options for ${c.name}`}
                        items={[
                          {
                            id: 'edit',
                            label: 'Edit Contact',
                            icon: <Edit3 className="w-4 h-4 text-[#0052CC]" />,
                            hidden: !canEdit,
                            onClick: () => openEditModal(c),
                          },
                          {
                            id: 'chat',
                            label: 'Message in Team Chat',
                            icon: <MessageSquare className="w-4 h-4 text-[#0052CC]" />,
                            hidden: !onMessageInTeamChat,
                            onClick: () => onMessageInTeamChat?.(c),
                          },
                          {
                            id: 'copy',
                            label: 'Copy Contact Details',
                            icon: <Copy className="w-4 h-4 text-[var(--txt-2)]" />,
                            hidden: !canCopyClipboard,
                            onClick: () => handleCopyContact(c),
                          },
                          {
                            id: 'delete',
                            label: 'Delete Contact',
                            icon: <Trash2 className="w-4 h-4" />,
                            tone: 'danger',
                            hidden: !canDelete,
                            onClick: () => onDeleteContact(c.id),
                          },
                        ]}
                      />
                    </div>

                    {/* Desktop sm+ Inline Edit & Delete */}
                    {(canEdit || canDelete) && (
                      <div className="hidden sm:flex items-center gap-1 shrink-0">
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => openEditModal(c)}
                            aria-label={`Edit ${c.name}`}
                            className="p-1.5 rounded-lg hover:bg-[var(--bg-input)] text-[var(--txt-3)] hover:text-[#0052CC] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => onDeleteContact(c.id)}
                            aria-label={`Delete ${c.name}`}
                            className="p-1.5 rounded-lg hover:bg-[#FFEBE6] text-[var(--txt-3)] hover:text-[#DE350B] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Contact info rows */}
                  <div className="space-y-1 text-xs text-[var(--txt-2)]">
                    {c.phone && (
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-[var(--txt-3)] shrink-0" />
                        <span className="font-mono text-[11.5px]">
                          {maskContactPii ? '•••-•••-•••• (Protected)' : c.phone}
                        </span>
                      </div>
                    )}
                    {c.email && (
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Mail className="w-3.5 h-3.5 text-[var(--txt-3)] shrink-0" />
                        <span className="truncate text-[11.5px]">
                          {maskContactPii ? 'hidden@••• (Protected)' : c.email}
                        </span>
                      </div>
                    )}
                    {(c.dayRate || c.agencyOrCompany) && (
                      <div className="text-[11px] text-[var(--txt-3)] flex items-center gap-2 flex-wrap pt-0.5">
                        {c.dayRate && !maskContactPii && (
                          <span className="font-semibold text-[var(--txt-2)]">
                            Rate: {c.dayRate}
                          </span>
                        )}
                        {c.agencyOrCompany && <span>Agency: {c.agencyOrCompany}</span>}
                      </div>
                    )}
                  </div>

                  {/* Call Sheet readiness tags (Dietary / Emergency / Blocked Dates) */}
                  {(c.dietaryNotes ||
                    c.emergencyContact ||
                    c.wardrobeSizes ||
                    (c.unavailableDates && c.unavailableDates.length > 0)) && (
                    <div className="pt-2 border-t border-[var(--border)] space-y-1 text-[11px] text-[var(--txt-3)]">
                      {c.dietaryNotes && (
                        <div className="flex items-center gap-1.5">
                          <Utensils className="w-3 h-3 shrink-0 text-[#00875A]" />
                          <span>Dietary: {c.dietaryNotes}</span>
                        </div>
                      )}
                      {c.emergencyContact && !maskContactPii && (
                        <div className="flex items-center gap-1.5">
                          <ShieldAlert className="w-3 h-3 shrink-0 text-[#DE350B]" />
                          <span>ICE: {c.emergencyContact}</span>
                        </div>
                      )}
                      {c.wardrobeSizes && (
                        <div>Wardrobe: {c.wardrobeSizes}</div>
                      )}
                      {c.unavailableDates && c.unavailableDates.length > 0 && (
                        <div className="flex items-center gap-1.5 text-[#BF2600]">
                          <AlertCircle className="w-3 h-3 shrink-0" />
                          <span>Blocked: {c.unavailableDates.join(', ')}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {c.notes && (
                    <p className="text-[11px] text-[var(--txt-3)] line-clamp-2">{c.notes}</p>
                  )}
                </div>

                {/* 1-Tap Quick Actions */}
                <div className="flex items-center gap-1.5 pt-2 border-t border-[var(--border)] flex-wrap">
                  {c.phone && !maskContactPii && (
                    <a
                      href={`tel:${c.phone}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] hover:bg-[#DEEBFF] text-[11px] font-bold text-[var(--txt-2)] hover:text-[#0052CC]"
                    >
                      <Phone className="w-3 h-3" />
                      Call
                    </a>
                  )}
                  {waDigits.length >= 8 && !maskContactPii && (
                    <a
                      href={`https://wa.me/${waDigits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E3FCEF] hover:brightness-95 text-[11px] font-bold text-[#006644]"
                    >
                      WhatsApp
                    </a>
                  )}
                  {c.email && !maskContactPii && (
                    <a
                      href={`mailto:${c.email}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] hover:bg-[#DEEBFF] text-[11px] font-bold text-[var(--txt-2)] hover:text-[#0052CC]"
                    >
                      <Mail className="w-3 h-3" />
                      Email
                    </a>
                  )}
                  {onMessageInTeamChat && (
                    <button
                      type="button"
                      onClick={() => onMessageInTeamChat(c)}
                      className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] hover:bg-[#DEEBFF] text-[11px] font-bold text-[#0052CC] cursor-pointer"
                    >
                      <MessageSquare className="w-3 h-3" />
                      Chat
                    </button>
                  )}
                  {canCopyClipboard && (
                    <button
                      type="button"
                      onClick={() => handleCopyContact(c)}
                      className="hidden sm:inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[var(--bg-input)] hover:bg-[var(--border)] text-[11px] font-semibold text-[var(--txt-2)] cursor-pointer ml-auto transition-colors"
                      aria-label={`Copy ${c.name}`}
                    >
                      <CopyMorphIcon copied={copiedId === c.id} className="w-3 h-3" />
                      <span>{copiedId === c.id ? 'Copied' : 'Copy'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Contact Modal */}
      {modalOpen && (
        <ModalPortal>
        <div
          className="fs-anim-backdrop fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <form
            onSubmit={handleSubmit}
            className="fs-sheet-mobile bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden"
          >
            <MobileSheetHandle />
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)] shrink-0">
              <h3 className="text-sm font-extrabold text-[var(--txt)]">
                {editingId ? 'Edit Project Contact' : 'Add Project Contact'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close contact dialog"
                className="p-1.5 rounded-lg hover:bg-[var(--bg-input)] text-[var(--txt-3)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-bold text-[var(--txt-2)]">Full Name *</span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Arjun Mehta"
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-bold text-[var(--txt-2)]">Role / Title</span>
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="e.g. Director of Photography"
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-bold text-[var(--txt-2)]">Department</span>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value as ContactDepartment)}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                  >
                    {CONTACT_DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="font-bold text-[var(--txt-2)]">Availability / Hold</span>
                  <select
                    value={availability}
                    onChange={(e) =>
                      setAvailability(e.target.value as ContactAvailability)
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                  >
                    {CONTACT_AVAILABILITY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-bold text-[var(--txt-2)]">Phone (WhatsApp-ready)</span>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98400 11223"
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-bold text-[var(--txt-2)]">Email</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@studio.io"
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-bold text-[var(--txt-2)]">Character Name (Cast)</span>
                  <input
                    type="text"
                    value={characterName}
                    onChange={(e) => setCharacterName(e.target.value)}
                    placeholder="Optional character link"
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-bold text-[var(--txt-2)]">Day Rate</span>
                  <input
                    type="text"
                    value={dayRate}
                    onChange={(e) => setDayRate(e.target.value)}
                    placeholder="e.g. ₹25,000/day or $650/day"
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-bold text-[var(--txt-2)]">Agency / Rental Company</span>
                  <input
                    type="text"
                    value={agencyOrCompany}
                    onChange={(e) => setAgencyOrCompany(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-bold text-[var(--txt-2)]">
                    Blocked Dates (YYYY-MM-DD)
                  </span>
                  <input
                    type="text"
                    value={unavailableDatesText}
                    onChange={(e) => setUnavailableDatesText(e.target.value)}
                    placeholder="e.g. 2026-12-12, 2026-12-15"
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="font-bold text-[var(--txt-2)]">Emergency Contact</span>
                  <input
                    type="text"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                    placeholder="Name & phone"
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-bold text-[var(--txt-2)]">Dietary / Allergies</span>
                  <input
                    type="text"
                    value={dietaryNotes}
                    onChange={(e) => setDietaryNotes(e.target.value)}
                    placeholder="e.g. Veg, No nuts"
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-bold text-[var(--txt-2)]">Wardrobe Sizes</span>
                  <input
                    type="text"
                    value={wardrobeSizes}
                    onChange={(e) => setWardrobeSizes(e.target.value)}
                    placeholder="e.g. M / 32 / UK9"
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="font-bold text-[var(--txt-2)]">Notes</span>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Call time preferences, pickup notes, gear package..."
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-[var(--border)] shrink-0">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] text-xs font-semibold text-[var(--txt-2)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
              >
                {editingId ? 'Save Changes' : 'Add Contact'}
              </button>
            </div>
          </form>
        </div>
        </ModalPortal>
      )}
    </div>
  );
};
