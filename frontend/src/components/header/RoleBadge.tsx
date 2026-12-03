import React from 'react';
import { labels } from '../../constants/labels';

interface RoleBadgeProps {
  roleTitle: string;
  userName?: string;
}

/**
 * RoleBadge – shown in the top-left of the sticky header.
 * Displays a user avatar initial, the user's name and their role.
 * "Role based access" subtitle removed per spec.
 */
export const RoleBadge: React.FC<RoleBadgeProps> = ({ roleTitle, userName = labels.header.defaultUserName }) => {
  const displayName = userName?.trim() || labels.header.defaultUserName;
  const displayRole = roleTitle?.trim();
  const fullTooltip = displayRole ? `${displayName}, ${displayRole}` : displayName;
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div className="flex items-center gap-2 min-[1500px]:gap-2.5 min-w-0" title={fullTooltip}>
      {/* Avatar circle – white bg, primary text */}
      <div
        className="w-8 h-8 min-[1500px]:w-9 min-[1500px]:h-9 rounded-full bg-white flex items-center justify-center text-primary-700 text-xs min-[1500px]:text-sm font-bold shrink-0 shadow-sm select-none"
        aria-hidden="true"
      >
        {initial}
      </div>
      <div className="flex flex-col min-w-0 max-w-[104px] min-[1500px]:max-w-[220px]">
        <span className="text-xs min-[1500px]:text-sm font-semibold text-white leading-tight truncate">
          {displayName}
        </span>
        {displayRole && (
          <span className="text-[11px] text-white/65 leading-none font-normal truncate">
            {displayRole}
          </span>
        )}
      </div>
    </div>
  );
};
