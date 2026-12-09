import React, { useState } from 'react';
import { MoreVertical } from 'lucide-react';
import { MobileBottomDrawer } from '../MobileBottomDrawer';

export interface MobileMenuActionItem {
  id: string;
  label: string;
  sublabel?: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  href?: string;
  active?: boolean;
  badge?: string | number;
  tone?: 'default' | 'primary' | 'warn' | 'danger';
  disabled?: boolean;
  hidden?: boolean;
  separatorBefore?: boolean;
}

interface MobileThreeDotMenuProps {
  title: string;
  subtitle?: string;
  ariaLabel: string;
  items: MobileMenuActionItem[];
  headerSlot?: React.ReactNode;
  badgeCount?: number;
  size?: 'sm' | 'md';
  triggerClassName?: string;
  testId?: string;
}

export const MobileThreeDotMenu: React.FC<MobileThreeDotMenuProps> = ({
  title,
  subtitle,
  ariaLabel,
  items,
  headerSlot,
  badgeCount = 0,
  size = 'md',
  triggerClassName = '',
  testId,
}) => {
  const [open, setOpen] = useState(false);

  const visibleItems = items.filter((item) => !item.hidden);

  if (visibleItems.length === 0 && !headerSlot) return null;

  const normalItems = visibleItems.filter((i) => i.tone !== 'danger');
  const dangerItems = visibleItems.filter((i) => i.tone === 'danger');

  const triggerSizing =
    size === 'sm'
      ? 'min-w-[34px] min-h-[34px] p-1.5 rounded-lg'
      : 'min-w-[38px] min-h-[38px] p-2 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC]';

  return (
    <>
      <button
        type="button"
        data-testid={testId}
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`fs-nav-tap relative inline-flex items-center justify-center text-[var(--txt-2)] hover:text-[#0052CC] cursor-pointer shrink-0 ${triggerSizing} ${triggerClassName}`}
      >
        <MoreVertical className="w-4 h-4" />
        {badgeCount > 0 && (
          <span
            key={badgeCount}
            className="fs-badge-pop absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#0052CC] text-white text-[9.5px] font-extrabold flex items-center justify-center leading-none"
          >
            {badgeCount}
          </span>
        )}
      </button>

      <MobileBottomDrawer
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        subtitle={subtitle}
        ariaLabel={title}
        testId="mobile-action-sheet"
        mobileOnly={false}
        usePortal={true}
        showDefaultHeader={true}
      >
        {/* Scrollable Actions List */}
        <div className="overflow-y-auto px-3 py-2.5 space-y-1 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {headerSlot && (
            <div className="pb-2.5 mb-1.5 border-b border-[var(--border)]">
              {headerSlot}
            </div>
          )}

          {normalItems.map((item) => {
            const rowCls = `w-full min-h-[44px] flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-left text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
              item.active
                ? 'bg-[#DEEBFF] text-[#0052CC]'
                : item.tone === 'primary'
                ? 'bg-[#F4F8FF] text-[#0052CC] hover:bg-[#DEEBFF]'
                : item.tone === 'warn'
                ? 'bg-[#FFFAE6] text-[#974F0C] hover:brightness-95'
                : 'text-[var(--txt)] hover:bg-[var(--bg-input)]'
            }`;
            const innerContent = (
              <>
                <span className="flex items-center gap-2.5 min-w-0">
                  {item.icon && (
                    <span className="shrink-0 opacity-90">{item.icon}</span>
                  )}
                  <span className="min-w-0">
                    <span className="block truncate">{item.label}</span>
                    {item.sublabel && (
                      <span className="block text-[10.5px] font-medium text-[var(--txt-3)] truncate">
                        {item.sublabel}
                      </span>
                    )}
                  </span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full shrink-0 ${
                      item.active
                        ? 'bg-[#0052CC] text-white'
                        : 'bg-[var(--bg-input)] text-[var(--txt-2)] border border-[var(--border)]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </>
            );
            return (
              <React.Fragment key={item.id}>
                {item.separatorBefore && (
                  <div className="my-1.5 border-t border-[var(--border)]" />
                )}
                {item.href ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      setOpen(false);
                      item.onClick?.();
                    }}
                    className={rowCls}
                  >
                    {innerContent}
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled={item.disabled}
                    onClick={() => {
                      setOpen(false);
                      item.onClick?.();
                    }}
                    className={rowCls}
                  >
                    {innerContent}
                  </button>
                )}
              </React.Fragment>
            );
          })}

          {dangerItems.length > 0 && (
            <div className="pt-1.5 mt-1.5 border-t border-[var(--border)] space-y-1">
              {dangerItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={item.disabled}
                  onClick={() => {
                    setOpen(false);
                    item.onClick?.();
                  }}
                  className="w-full min-h-[44px] flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left text-xs font-bold text-[#DE350B] hover:bg-[#FFEBE6] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {item.icon && <span className="shrink-0">{item.icon}</span>}
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </MobileBottomDrawer>
    </>
  );
};

