import React from 'react';
import { labels } from '../../constants/labels';
import {
  MASTER_DATA_SECTIONS,
  selectMasterDataSection,
  useMasterDataNavStore,
} from '../../pages/masterData/sections';

export const MasterDataNav: React.FC = () => {
  const activeSectionId = useMasterDataNavStore((s) => s.activeSectionId);

  return (
    <nav
      aria-label={labels.masterData.navAriaLabel}
      className="w-full max-w-4xl flex items-center justify-center min-w-0"
    >
      <div
        role="tablist"
        aria-label={labels.masterData.navAriaLabel}
        className="w-full flex items-center justify-start md:justify-evenly gap-1 md:gap-2 overflow-x-auto no-scrollbar"
      >
        {MASTER_DATA_SECTIONS.map((section) => {
          const isActive = activeSectionId === section.id;
          const Icon = section.icon;
          return (
            <button
              key={section.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => selectMasterDataSection(section.id)}
              className={`group flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-t transition-all cursor-pointer relative shrink-0 whitespace-nowrap focus-visible:ring-2 focus-visible:ring-white focus:outline-none ${
                isActive
                  ? 'text-white font-semibold'
                  : 'text-white/75 hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="text-xs whitespace-nowrap">{section.label}</span>
              {isActive && (
                <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-white rounded-full" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
