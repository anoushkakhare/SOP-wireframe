import React, { useRef } from 'react';
import { GripHorizontal } from 'lucide-react';

interface DockResizeHandleProps {
  height: number;
  minHeight: number;
  maxHeight: number;
  defaultHeight: number;
  onChange: (nextHeight: number) => void;
}

export const DockResizeHandle: React.FC<DockResizeHandleProps> = ({
  height,
  minHeight,
  maxHeight,
  defaultHeight,
  onChange,
}) => {
  const dragRef = useRef<{ startY: number; startHeight: number } | null>(null);
  const clamp = (val: number) => Math.min(maxHeight, Math.max(minHeight, Math.round(val)));

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    dragRef.current = { startY: e.clientY, startHeight: height };

    const onPointerMove = (ev: PointerEvent) => {
      if (!dragRef.current) return;
      const deltaY = ev.clientY - dragRef.current.startY;
      onChange(clamp(dragRef.current.startHeight - deltaY));
    };

    const onPointerUp = () => {
      dragRef.current = null;
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
  };

  const handleDoubleClick = () => {
    const clampedDefault = clamp(defaultHeight);
    const isNearMax = Math.abs(height - maxHeight) <= 12;
    onChange(isNearMax ? clampedDefault : maxHeight);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      onChange(clamp(height + 24));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      onChange(clamp(height - 24));
    }
  };

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation="horizontal"
      aria-label="Resize table height"
      aria-valuemin={minHeight}
      aria-valuemax={maxHeight}
      aria-valuenow={height}
      onPointerDown={handlePointerDown}
      onDoubleClick={handleDoubleClick}
      onKeyDown={handleKeyDown}
      title="Drag to resize, double-click to toggle max/default"
      className="h-[6px] w-full shrink-0 cursor-row-resize touch-none select-none flex items-center justify-center bg-primary-50 hover:bg-primary-100 focus:outline-none focus:bg-primary-100 border-b border-border transition-colors"
    >
      <GripHorizontal className="w-4 h-3 text-text-secondary/70 pointer-events-none" />
    </div>
  );
};
