import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { ProjectBreakdownDocument } from '../../utils/breakdownLogic';
import type { PlanMediaAsset } from '../../utils/planLogic';
import {
  DEFAULT_TECH_SCOUT,
  LOCATION_PERMIT_STATUSES,
  buildGoogleMapsDirectionsUrl,
  sanitizeExternalMapsUrl,
  computeTechScoutScore,
  extractLocationsFromBreakdowns,
  isPermitExpiringSoon,
  type LocationPermitStatus,
  type LocationTechScoutChecklist,
  type ShootLocationItem,
} from '../../utils/shootLogic';
import { MobileThreeDotMenu } from '../plan/MobileThreeDotMenu';
import { MobileSheetHandle, ModalPortal } from '../MotionPrimitives';

interface ShootLocationsTabProps {
  projectId: string;
  locations: ShootLocationItem[];
  breakdowns: ProjectBreakdownDocument[];
  mediaAssets: PlanMediaAsset[];
  canCreate?: boolean;
  canEdit: boolean;
  canDelete?: boolean;
  actorLabel: string;
  onSaveLocation: (loc: ShootLocationItem) => void;
  onDeleteLocation: (locId: string) => void;
  onOpenMediaLibrary?: () => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'warn') => void;
}

const PERMIT_BADGE: Record<LocationPermitStatus, string> = {
  Scouting: 'bg-[#F4F5F7] text-[#42526E] border-[#DFE1E6]',
  Hold: 'bg-[#FFFAE6] text-[#974F0C] border-[#FFE380]',
  'Permit Pending': 'bg-[#DEEBFF] text-[#0052CC] border-[#B3D4FF]',
  Locked: 'bg-[#E3FCEF] text-[#006644] border-[#ABF5D1]',
  Wrapped: 'bg-[#EAE6FF] text-[#403294] border-[#C0B6F2]',
};

const TECH_SCOUT_FIELDS: {
  key: keyof LocationTechScoutChecklist;
  label: string;
}[] = [
  { key: 'electricity', label: 'Power / Genny' },
  { key: 'soundChecked', label: 'Sound Sweep' },
  { key: 'sunPath', label: 'Sun Path' },
  { key: 'parkingVerified', label: 'Parking / Basecamp' },
  { key: 'washrooms', label: 'Washrooms' },
  { key: 'cellSignal', label: 'Wi-Fi / Cell Signal' },
];

export const ShootLocationsTab: React.FC<ShootLocationsTabProps> = ({
  projectId,
  locations,
  breakdowns,
  mediaAssets,
  canCreate,
  canEdit,
  canDelete,
  actorLabel,
  onSaveLocation,
  onDeleteLocation,
  onOpenMediaLibrary,
  showToast,
}) => {
  const canCreateAllowed = canCreate ?? canEdit;
  const canDeleteAllowed = canDelete ?? canEdit;
  const [selectedId, setSelectedId] = useState<string>(locations[0]?.id || '');
  const [mobileDetailOpen, setMobileDetailOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [permitFilter, setPermitFilter] = useState<'ALL' | LocationPermitStatus>('ALL');
  const [mediaPickerOpen, setMediaPickerOpen] = useState<boolean>(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Create Location popup modal state (never auto-inserts dummy records)
  const [createModalOpen, setCreateModalOpen] = useState<boolean>(false);
  const [createError, setCreateError] = useState<string>('');
  const [createDraft, setCreateDraft] = useState<{
    name: string;
    address: string;
    googleMapsUrl: string;
    permitStatus: LocationPermitStatus;
    permitNumber: string;
    permitExpiryDate: string;
    contactName: string;
    contactPhone: string;
    contactEmail: string;
    parkingBasecamp: string;
    powerAccess: string;
    generalNotes: string;
  }>({
    name: '',
    address: '',
    googleMapsUrl: '',
    permitStatus: 'Scouting',
    permitNumber: '',
    permitExpiryDate: '',
    contactName: '',
    contactPhone: '',
    contactEmail: '',
    parkingBasecamp: '',
    powerAccess: '',
    generalNotes: '',
  });

  const filteredLocations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return locations.filter((loc) => {
      if (permitFilter !== 'ALL' && loc.permitStatus !== permitFilter) return false;
      if (!q) return true;
      return (
        loc.name.toLowerCase().includes(q) ||
        loc.address.toLowerCase().includes(q) ||
        (loc.contactName || '').toLowerCase().includes(q) ||
        loc.linkedScenes.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [locations, permitFilter, searchQuery]);

  const activeLocation = useMemo(() => {
    if (!locations.length) return null;
    return locations.find((l) => l.id === selectedId) || locations[0];
  }, [locations, selectedId]);

  const updateActiveLocation = (patch: Partial<ShootLocationItem>) => {
    if (!activeLocation || !canEdit) return;
    onSaveLocation({
      ...activeLocation,
      ...patch,
      updatedAt: new Date().toLocaleDateString(),
      lastEditedBy: actorLabel,
    });
  };

  const handleAddLocation = () => {
    setCreateError('');
    setCreateDraft({
      name: '',
      address: '',
      googleMapsUrl: '',
      permitStatus: 'Scouting',
      permitNumber: '',
      permitExpiryDate: '',
      contactName: '',
      contactPhone: '',
      contactEmail: '',
      parkingBasecamp: '',
      powerAccess: '',
      generalNotes: '',
    });
    setCreateModalOpen(true);
  };

  const handleSubmitCreateLocation = (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleanName = createDraft.name.trim();
    if (!cleanName) {
      setCreateError('Please enter a Location Name before creating.');
      return;
    }
    const rawMapsUrl = createDraft.googleMapsUrl.trim();
    if (rawMapsUrl && !sanitizeExternalMapsUrl(rawMapsUrl)) {
      setCreateError('Google Maps Link must start with https:// or http://');
      return;
    }
    const cleanAddress = createDraft.address.trim();
    const loc: ShootLocationItem = {
      id: `shoot-loc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      projectId,
      name: cleanName,
      address: cleanAddress,
      mapsQuery: cleanAddress || cleanName,
      googleMapsUrl: rawMapsUrl ? sanitizeExternalMapsUrl(rawMapsUrl) : undefined,
      permitStatus: createDraft.permitStatus,
      permitNumber: createDraft.permitNumber.trim() || undefined,
      permitExpiryDate: createDraft.permitExpiryDate.trim() || undefined,
      contactName: createDraft.contactName.trim() || undefined,
      contactPhone: createDraft.contactPhone.trim() || undefined,
      contactEmail: createDraft.contactEmail.trim() || undefined,
      parkingBasecamp: createDraft.parkingBasecamp.trim(),
      powerAccess: createDraft.powerAccess.trim(),
      soundNotes: '',
      generalNotes: createDraft.generalNotes.trim(),
      linkedScenes: [],
      linkedShootDays: [],
      linkedMediaIds: [],
      techScout: { ...DEFAULT_TECH_SCOUT },
      updatedAt: new Date().toLocaleDateString(),
      lastEditedBy: actorLabel,
    };
    onSaveLocation(loc);
    setSelectedId(loc.id);
    setCreateModalOpen(false);
    setCreateError('');
    showToast(`Added "${loc.name}"`, 'success');
  };

  const handleImportFromBreakdown = () => {
    const imported = extractLocationsFromBreakdowns({
      breakdowns,
      existingLocations: locations,
      projectId,
      actorLabel,
    });
    if (imported.length === 0) {
      showToast('All Script Breakdown locations are already in your Locations directory.', 'warn');
      return;
    }
    imported.forEach((loc) => onSaveLocation(loc));
    setSelectedId(imported[0].id);
    showToast(`Imported ${imported.length} location(s) from Script Breakdown.`, 'success');
  };

  const toggleLinkedMedia = (assetId: string) => {
    if (!activeLocation || !canEdit) return;
    const exists = activeLocation.linkedMediaIds.includes(assetId);
    const nextIds = exists
      ? activeLocation.linkedMediaIds.filter((id) => id !== assetId)
      : [...activeLocation.linkedMediaIds, assetId];
    updateActiveLocation({ linkedMediaIds: nextIds });
  };

  const linkedMediaForActive = useMemo(() => {
    if (!activeLocation) return [];
    const set = new Set(activeLocation.linkedMediaIds);
    return mediaAssets.filter((m) => set.has(m.id));
  }, [activeLocation, mediaAssets]);

  const renderInspectorContent = (loc: ShootLocationItem) => {
    const scout = computeTechScoutScore(loc.techScout);
    const expiryState = isPermitExpiringSoon(loc.permitExpiryDate);

    return (
      <div className="space-y-4">
        <div className="space-y-2.5">
          <div>
            <label className="block text-[10px] font-bold uppercase text-[var(--txt-3)] mb-1">
              Location Name
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={loc.name}
              onChange={(e) => updateActiveLocation({ name: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-bold text-[var(--txt)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold uppercase text-[var(--txt-3)] mb-1">
                Permit Status
              </label>
              <select
                disabled={!canEdit}
                value={loc.permitStatus}
                onChange={(e) =>
                  updateActiveLocation({
                    permitStatus: e.target.value as LocationPermitStatus,
                  })
                }
                className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-bold text-[var(--txt)]"
              >
                {LOCATION_PERMIT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-[var(--txt-3)] mb-1">
                Permit #
              </label>
              <input
                type="text"
                disabled={!canEdit}
                placeholder="e.g. CH-8841"
                value={loc.permitNumber || ''}
                onChange={(e) => updateActiveLocation({ permitNumber: e.target.value })}
                className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-mono text-[var(--txt)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 items-end">
            <div>
              <label className="block text-[10px] font-bold uppercase text-[var(--txt-3)] mb-1">
                Permit Expiry
              </label>
              <input
                type="date"
                disabled={!canEdit}
                value={loc.permitExpiryDate || ''}
                onChange={(e) =>
                  updateActiveLocation({ permitExpiryDate: e.target.value })
                }
                className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
              />
            </div>
            <div>
              <a
                data-testid="inspector-open-google-maps"
                href={buildGoogleMapsDirectionsUrl(
                  loc.mapsQuery || loc.address || loc.name,
                  loc.googleMapsUrl
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#E3FCEF] border border-[#ABF5D1] text-[#006644] text-xs font-bold hover:brightness-95"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>{loc.googleMapsUrl ? 'Open Map Pin' : 'Google Maps'}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {(expiryState === 'expired' || expiryState === 'soon') && (
            <div className="px-2.5 py-1.5 rounded-lg bg-[#FFEBE6] border border-[#FFBDAD] text-[#BF2600] text-[11px] font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>
                {expiryState === 'expired'
                  ? 'Location permit has expired — renew before shoot day!'
                  : 'Permit expires within 7 days.'}
              </span>
            </div>
          )}

          <div>
            <label className="block text-[10px] font-bold uppercase text-[var(--txt-3)] mb-1">
              Address / Landmark
            </label>
            <input
              type="text"
              disabled={!canEdit}
              placeholder="Street address, landmark, or GPS coordinates"
              value={loc.address}
              onChange={(e) =>
                updateActiveLocation({
                  address: e.target.value,
                  mapsQuery: e.target.value || loc.name,
                })
              }
              className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
            />
          </div>

          <div>
            <label
              htmlFor="inspector-location-gmaps-url"
              className="flex items-center justify-between text-[10px] font-bold uppercase text-[var(--txt-3)] mb-1"
            >
              <span>Google Maps Link</span>
              {loc.googleMapsUrl && sanitizeExternalMapsUrl(loc.googleMapsUrl) && (
                <span className="text-[#006644] normal-case font-bold">Saved Pin ✓</span>
              )}
            </label>
            <input
              id="inspector-location-gmaps-url"
              data-testid="inspector-google-maps-input"
              type="url"
              disabled={!canEdit}
              placeholder="https://maps.google.com/... or https://maps.app.goo.gl/..."
              value={loc.googleMapsUrl || ''}
              onChange={(e) =>
                updateActiveLocation({
                  googleMapsUrl: e.target.value,
                })
              }
              className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)] font-mono"
            />
            {loc.googleMapsUrl && !sanitizeExternalMapsUrl(loc.googleMapsUrl) && (
              <p className="text-[10px] text-[#BF2600] font-semibold mt-1">
                Enter a valid https:// or http:// Google Maps URL.
              </p>
            )}
          </div>
        </div>

        {/* Tech Scout 6-Point Checklist */}
        <div className="p-3 rounded-xl bg-[var(--bg-input)]/60 border border-[var(--border)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#006644]">
              Tech Scout Checklist
            </span>
            <span className="text-[10.5px] font-mono font-bold text-[#006644]">
              {scout.completed}/{scout.total}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {TECH_SCOUT_FIELDS.map((item) => {
              const checked = Boolean(loc.techScout[item.key]);
              return (
                <button
                  key={item.key}
                  type="button"
                  disabled={!canEdit}
                  onClick={() =>
                    updateActiveLocation({
                      techScout: {
                        ...loc.techScout,
                        [item.key]: !checked,
                      },
                    })
                  }
                  className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-[11px] font-semibold text-left cursor-pointer disabled:cursor-default ${
                    checked
                      ? 'bg-[#E3FCEF] border-[#ABF5D1] text-[#006644]'
                      : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--txt-2)]'
                  }`}
                >
                  <CheckCircle2
                    className={`w-3.5 h-3.5 shrink-0 ${
                      checked ? 'text-[#006644]' : 'text-[var(--txt-3)] opacity-40'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Site Contact */}
        <div className="space-y-2">
          <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
            Site Contact
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              disabled={!canEdit}
              placeholder="Contact Name"
              value={loc.contactName || ''}
              onChange={(e) => updateActiveLocation({ contactName: e.target.value })}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
            />
            <input
              type="text"
              disabled={!canEdit}
              placeholder="Phone Number"
              value={loc.contactPhone || ''}
              onChange={(e) => updateActiveLocation({ contactPhone: e.target.value })}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {loc.contactPhone && (
              <a
                href={`tel:${loc.contactPhone.replace(/[^\d+]/g, '')}`}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#DEEBFF] text-[#0052CC] text-[11px] font-bold"
              >
                <Phone className="w-3 h-3" />
                Call Site Contact
              </a>
            )}
            {loc.contactEmail && (
              <a
                href={`mailto:${loc.contactEmail}`}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt-2)] text-[11px] font-bold"
              >
                <Mail className="w-3 h-3" />
                Email
              </a>
            )}
          </div>
        </div>

        {/* Practical On-Set Logistics */}
        <div className="space-y-2">
          <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
            Logistics &amp; Notes
          </div>
          <input
            type="text"
            disabled={!canEdit}
            placeholder="Parking & Basecamp Access"
            value={loc.parkingBasecamp}
            onChange={(e) => updateActiveLocation({ parkingBasecamp: e.target.value })}
            className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
          />
          <input
            type="text"
            disabled={!canEdit}
            placeholder="Power / Generator Access"
            value={loc.powerAccess}
            onChange={(e) => updateActiveLocation({ powerAccess: e.target.value })}
            className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
          />
          <input
            type="text"
            disabled={!canEdit}
            placeholder="Sound / Traffic / Crowd Warnings"
            value={loc.soundNotes}
            onChange={(e) => updateActiveLocation({ soundNotes: e.target.value })}
            className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
          />
        </div>

        {/* Scout Photos & Permits from Media Library */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
              Scout Media &amp; Permits ({linkedMediaForActive.length})
            </span>
            <div className="flex items-center gap-1.5">
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setMediaPickerOpen(true)}
                  className="text-[11px] font-bold text-[#006644] hover:underline cursor-pointer"
                >
                  + Attach from Media Library
                </button>
              )}
              {onOpenMediaLibrary && (
                <button
                  type="button"
                  onClick={onOpenMediaLibrary}
                  className="text-[11px] font-semibold text-[#0052CC] hover:underline cursor-pointer"
                >
                  Open Library
                </button>
              )}
            </div>
          </div>

          {linkedMediaForActive.length === 0 ? (
            <div className="p-3 rounded-lg border border-dashed border-[var(--border)] text-[11px] text-[var(--txt-3)] text-center">
              No scout photos or permit PDFs linked yet.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {linkedMediaForActive.map((asset) => (
                <div
                  key={asset.id}
                  className="p-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] flex items-center gap-2 min-w-0"
                >
                  {asset.thumbnailUrl || asset.url.startsWith('data:image/') ? (
                    <img
                      src={asset.thumbnailUrl || asset.url}
                      alt={asset.title}
                      className="w-8 h-8 rounded object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded bg-[var(--bg-card)] flex items-center justify-center shrink-0">
                      <ImageIcon className="w-4 h-4 text-[#006644]" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-bold text-[var(--txt)] truncate">
                      {asset.title}
                    </div>
                    <div className="text-[9.5px] text-[var(--txt-3)] truncate">
                      {asset.category}
                    </div>
                  </div>
                  {canEdit && (
                    <button
                      type="button"
                      aria-label={`Unlink ${asset.title}`}
                      onClick={() => toggleLinkedMedia(asset.id)}
                      className="text-[var(--txt-3)] hover:text-[#BF2600] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {canDeleteAllowed && (
          <div className="pt-2 border-t border-[var(--border)] flex justify-end">
            <button
              type="button"
              onClick={() => setConfirmDeleteId(loc.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FFEBE6] border border-[#FFBDAD] text-[#BF2600] text-xs font-bold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete Location
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      data-testid="shoot-locations-tab"
      className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[var(--bg-page)]"
    >
      {/* Top Toolbar */}
      <div className="px-3 sm:px-5 py-2.5 bg-[var(--bg-card)] border-b border-[var(--border)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-[var(--txt-3)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search locations, scenes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
            />
          </div>
          <div className="hidden md:flex items-center gap-1">
            {(['ALL', ...LOCATION_PERMIT_STATUSES] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setPermitFilter(st)}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                  permitFilter === st
                    ? 'bg-[#006644] text-white'
                    : 'bg-[var(--bg-input)] text-[var(--txt-2)] hover:text-[var(--txt)]'
                }`}
              >
                {st === 'ALL' ? `All (${locations.length})` : st}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Actions */}
        <div className="ml-auto flex sm:hidden items-center justify-end gap-1.5 shrink-0">
          {canCreateAllowed && (
            <button
              type="button"
              onClick={handleAddLocation}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#006644] text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Location</span>
            </button>
          )}
          <MobileThreeDotMenu
            size="sm"
            title="Locations Actions"
            ariaLabel="Locations Menu"
            items={[
              {
                id: 'import-bd',
                label: 'Import from Script Breakdown',
                icon: <Sparkles className="w-4 h-4 text-[#006644]" />,
                hidden: !canCreateAllowed || breakdowns.length === 0,
                onClick: handleImportFromBreakdown,
              },
              {
                id: 'open-media',
                label: 'Open Media Library',
                icon: <ImageIcon className="w-4 h-4 text-[#0052CC]" />,
                hidden: !onOpenMediaLibrary,
                onClick: () => onOpenMediaLibrary?.(),
              },
            ]}
          />
        </div>

        {/* Desktop Actions */}
        <div className="hidden sm:flex items-center gap-1.5 shrink-0">
          {canCreateAllowed && breakdowns.length > 0 && (
            <button
              type="button"
              data-testid="import-breakdown-locations-btn"
              onClick={handleImportFromBreakdown}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#E3FCEF] border border-[#ABF5D1] text-[#006644] text-xs font-bold cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Import from Breakdown</span>
            </button>
          )}
          {canCreateAllowed && (
            <button
              type="button"
              data-testid="add-location-btn"
              onClick={handleAddLocation}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#006644] hover:bg-[#005238] text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Location</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Split Directory + Inspector */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Location Cards Grid */}
        <div className="flex-1 min-w-0 overflow-y-auto p-3 sm:p-5">
          {filteredLocations.length === 0 ? (
            <div className="max-w-md mx-auto my-10 bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-6 text-center space-y-2.5">
              <MapPin className="w-8 h-8 text-[#006644] mx-auto" />
              <div className="text-sm font-extrabold text-[var(--txt)]">
                No Locations Found
              </div>
              <p className="text-xs text-[var(--txt-3)]">
                Import locations automatically from your Script Breakdown or add a new set/location manually.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredLocations.map((loc) => {
                const isSelected = activeLocation?.id === loc.id;
                const scout = computeTechScoutScore(loc.techScout);
                return (
                  <div
                    key={loc.id}
                    onClick={() => {
                      setSelectedId(loc.id);
                      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                        setMobileDetailOpen(true);
                      }
                    }}
                    className={`p-3.5 rounded-xl bg-[var(--bg-card)] border transition-colors cursor-pointer space-y-2 ${
                      isSelected
                        ? 'border-[#006644] ring-1 ring-[#006644]/30'
                        : 'border-[var(--border)] hover:border-[#006644]/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-[var(--txt)] truncate">
                          {loc.name}
                        </div>
                        <div className="text-[11px] text-[var(--txt-3)] truncate mt-0.5">
                          {loc.address || 'Address not set yet'}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border shrink-0 ${PERMIT_BADGE[loc.permitStatus]}`}
                      >
                        {loc.permitStatus}
                      </span>
                    </div>

                    {loc.linkedScenes.length > 0 && (
                      <div className="flex items-center gap-1 flex-wrap">
                        {loc.linkedScenes.slice(0, 5).map((sc) => (
                          <span
                            key={sc}
                            className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC]"
                          >
                            Sc {sc}
                          </span>
                        ))}
                        {loc.linkedShootDays.map((d) => (
                          <span
                            key={d}
                            className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#E3FCEF] text-[#006644]"
                          >
                            Day {d}
                          </span>
                        ))}
                      </div>
                    )}

                    <div
                      className="pt-2 border-t border-[var(--border)] flex items-center justify-between gap-2 text-[11px]"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span className="text-[var(--txt-3)] font-semibold">
                        Tech Scout: <strong className="text-[#006644]">{scout.completed}/{scout.total}</strong>
                        {loc.linkedMediaIds.length > 0 && ` · ${loc.linkedMediaIds.length} media`}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <a
                          data-testid={`location-card-maps-${loc.id}`}
                          href={buildGoogleMapsDirectionsUrl(
                            loc.mapsQuery || loc.address || loc.name,
                            loc.googleMapsUrl
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#E3FCEF] text-[#006644] font-bold"
                        >
                          <MapPin className="w-3 h-3" />
                          {loc.googleMapsUrl && sanitizeExternalMapsUrl(loc.googleMapsUrl)
                            ? 'Map Pin'
                            : 'Maps'}
                        </a>
                        {loc.contactPhone && (
                          <a
                            href={`tel:${loc.contactPhone.replace(/[^\d+]/g, '')}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#DEEBFF] text-[#0052CC] font-bold"
                          >
                            <Phone className="w-3 h-3" />
                            Call
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Desktop Right Location Inspector */}
        {activeLocation && (
          <aside
            data-testid="location-detail-inspector"
            className="hidden lg:block w-96 shrink-0 bg-[var(--bg-card)] border-l border-[var(--border)] overflow-y-auto p-4"
          >
            <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--txt-3)] mb-3">
              Location Details &amp; Tech Scout
            </div>
            {renderInspectorContent(activeLocation)}
          </aside>
        )}
      </div>

      {/* Mobile Location Detail Modal Sheet */}
      {mobileDetailOpen && activeLocation && (
        <ModalPortal>
        <div
          className="fs-anim-backdrop lg:hidden fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs flex items-end justify-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileDetailOpen(false);
          }}
        >
          <div className="fs-sheet-mobile w-full max-h-[86vh] bg-[var(--bg-card)] rounded-t-3xl border-t border-[var(--border)] flex flex-col overflow-hidden">
            <MobileSheetHandle />
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between shrink-0">
              <span className="text-sm font-extrabold text-[var(--txt)] truncate">
                {activeLocation.name}
              </span>
              <button
                type="button"
                onClick={() => setMobileDetailOpen(false)}
                className="p-1 text-[var(--txt-3)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto">
              {renderInspectorContent(activeLocation)}
            </div>
          </div>
        </div>
        </ModalPortal>
      )}

      {/* Attach Media Library Scout Picker Modal */}
      {mediaPickerOpen && activeLocation && (
        <ModalPortal>
        <div
          className="fs-anim-backdrop fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMediaPickerOpen(false);
          }}
        >
          <div className="fs-sheet-mobile w-full max-w-md bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <MobileSheetHandle />
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[var(--txt)]">
                Attach Media Library Files
              </h3>
              <button
                type="button"
                onClick={() => setMediaPickerOpen(false)}
                className="text-xs font-bold text-[var(--txt-3)] cursor-pointer"
              >
                Done
              </button>
            </div>
            <div className="p-3 max-h-80 overflow-y-auto space-y-1.5">
              {mediaAssets.length === 0 ? (
                <div className="p-6 text-center text-xs text-[var(--txt-3)]">
                  No files in Media Library yet. Upload scout photos or permit PDFs in Plan → Media Library first.
                </div>
              ) : (
                mediaAssets.map((asset) => {
                  const attached = activeLocation.linkedMediaIds.includes(asset.id);
                  return (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => toggleLinkedMedia(asset.id)}
                      className={`w-full text-left p-2.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer ${
                        attached
                          ? 'bg-[#E3FCEF] border-[#006644]'
                          : 'bg-[var(--bg-input)] border-[var(--border)]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--txt)] truncate">
                          {asset.title}
                        </div>
                        <div className="text-[10.5px] text-[var(--txt-3)]">
                          {asset.category}
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-[#006644] shrink-0">
                        {attached ? 'Linked ✓' : 'Attach'}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
        </ModalPortal>
      )}

      {/* Create Location Popup Modal */}
      {createModalOpen && (
        <ModalPortal>
        <div
          data-testid="create-location-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Create Location"
          className="fs-anim-backdrop fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateModalOpen(false);
          }}
        >
          <form
            onSubmit={handleSubmitCreateLocation}
            className="fs-sheet-mobile w-full max-w-lg bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            <MobileSheetHandle />
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#006644]" />
                <h3 className="text-sm font-extrabold text-[var(--txt)]">
                  Add New Location
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                aria-label="Close add location modal"
                className="p-1 rounded-lg text-[var(--txt-3)] hover:bg-[var(--bg-input)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 overflow-y-auto">
              {createError && (
                <div
                  role="alert"
                  className="px-3 py-2 rounded-lg bg-[#FFEBE6] border border-[#FFBDAD] text-xs font-bold text-[#BF2600]"
                >
                  {createError}
                </div>
              )}

              <div>
                <label
                  htmlFor="create-loc-name"
                  className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                >
                  Location Name <span className="text-[#BF2600]">*</span>
                </label>
                <input
                  id="create-loc-name"
                  type="text"
                  autoFocus
                  value={createDraft.name}
                  onChange={(e) => {
                    setCreateDraft((p) => ({ ...p, name: e.target.value }));
                    if (createError) setCreateError('');
                  }}
                  placeholder="e.g. Marina Harbor Pier"
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-semibold text-[var(--txt)]"
                />
              </div>

              <div>
                <label
                  htmlFor="create-loc-address"
                  className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                >
                  Address / Landmark
                </label>
                <input
                  id="create-loc-address"
                  type="text"
                  value={createDraft.address}
                  onChange={(e) =>
                    setCreateDraft((p) => ({ ...p, address: e.target.value }))
                  }
                  placeholder="Full street address or landmark"
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                />
              </div>

              <div>
                <label
                  htmlFor="create-loc-gmaps-url"
                  className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                >
                  Google Maps Link (Optional)
                </label>
                <input
                  id="create-loc-gmaps-url"
                  data-testid="create-location-gmaps-input"
                  type="url"
                  value={createDraft.googleMapsUrl}
                  onChange={(e) => {
                    setCreateDraft((p) => ({ ...p, googleMapsUrl: e.target.value }));
                    if (createError) setCreateError('');
                  }}
                  placeholder="https://maps.google.com/... or https://maps.app.goo.gl/..."
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-mono text-[var(--txt)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label
                    htmlFor="create-loc-status"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Permit Status
                  </label>
                  <select
                    id="create-loc-status"
                    value={createDraft.permitStatus}
                    onChange={(e) =>
                      setCreateDraft((p) => ({
                        ...p,
                        permitStatus: e.target.value as LocationPermitStatus,
                      }))
                    }
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  >
                    {LOCATION_PERMIT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="create-loc-permit-num"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Permit #
                  </label>
                  <input
                    id="create-loc-permit-num"
                    type="text"
                    value={createDraft.permitNumber}
                    onChange={(e) =>
                      setCreateDraft((p) => ({ ...p, permitNumber: e.target.value }))
                    }
                    placeholder="e.g. CH-2045"
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-mono text-[var(--txt)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="create-loc-expiry"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Permit Expiry
                  </label>
                  <input
                    id="create-loc-expiry"
                    type="date"
                    value={createDraft.permitExpiryDate}
                    onChange={(e) =>
                      setCreateDraft((p) => ({ ...p, permitExpiryDate: e.target.value }))
                    }
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label
                    htmlFor="create-loc-contact"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Site Contact
                  </label>
                  <input
                    id="create-loc-contact"
                    type="text"
                    value={createDraft.contactName}
                    onChange={(e) =>
                      setCreateDraft((p) => ({ ...p, contactName: e.target.value }))
                    }
                    placeholder="Manager name"
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="create-loc-phone"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Contact Phone
                  </label>
                  <input
                    id="create-loc-phone"
                    type="tel"
                    value={createDraft.contactPhone}
                    onChange={(e) =>
                      setCreateDraft((p) => ({ ...p, contactPhone: e.target.value }))
                    }
                    placeholder="+91 98400 ..."
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="create-loc-email"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Contact Email
                  </label>
                  <input
                    id="create-loc-email"
                    type="email"
                    value={createDraft.contactEmail}
                    onChange={(e) =>
                      setCreateDraft((p) => ({ ...p, contactEmail: e.target.value }))
                    }
                    placeholder="site@venue.com"
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="create-loc-parking"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Parking &amp; Basecamp
                  </label>
                  <input
                    id="create-loc-parking"
                    type="text"
                    value={createDraft.parkingBasecamp}
                    onChange={(e) =>
                      setCreateDraft((p) => ({ ...p, parkingBasecamp: e.target.value }))
                    }
                    placeholder="Trucks / basecamp lot"
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="create-loc-power"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Power Access
                  </label>
                  <input
                    id="create-loc-power"
                    type="text"
                    value={createDraft.powerAccess}
                    onChange={(e) =>
                      setCreateDraft((p) => ({ ...p, powerAccess: e.target.value }))
                    }
                    placeholder="Genny / house power"
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="create-loc-notes"
                  className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                >
                  Scout Notes
                </label>
                <textarea
                  id="create-loc-notes"
                  rows={2}
                  value={createDraft.generalNotes}
                  onChange={(e) =>
                    setCreateDraft((p) => ({ ...p, generalNotes: e.target.value }))
                  }
                  placeholder="Access hours, restrictions, noise notes..."
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                />
              </div>
            </div>

            <div className="px-4 py-3 border-t border-[var(--border)] flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="px-3 py-2 rounded-lg text-xs font-bold text-[var(--txt-2)] hover:bg-[var(--bg-input)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#006644] hover:bg-[#005237] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Create Location
              </button>
            </div>
          </form>
        </div>
        </ModalPortal>
      )}

      {/* Confirm Delete Location Modal */}
      {confirmDeleteId && (
        <ModalPortal>
        <div
          className="fs-anim-backdrop fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDeleteId(null);
          }}
        >
          <div className="fs-sheet-mobile w-full max-w-sm bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl p-5 shadow-2xl space-y-4">
            <MobileSheetHandle />
            <h3 className="text-sm font-extrabold text-[var(--txt)]">Delete Location?</h3>
            <p className="text-xs text-[var(--txt-3)]">
              This removes the location and its tech scout checklist from the Shoot Suite.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-3 py-1.5 rounded-lg bg-[var(--bg-input)] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteLocation(confirmDeleteId);
                  setConfirmDeleteId(null);
                  setMobileDetailOpen(false);
                  showToast('Deleted location.', 'success');
                }}
                className="px-3 py-1.5 rounded-lg bg-[#BF2600] text-white text-xs font-bold cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}
    </div>
  );
};
