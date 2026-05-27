import { useEffect, useRef } from 'react';

export function useDrag(locked: boolean) {
  const isDragging = useRef(false);

  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      if (locked) return;
      // Check if click is on a drag region
      const target = e.target as HTMLElement;
      if (target.closest('[data-drag-handle]')) {
        isDragging.current = true;
      }
    };

    const handleMouseUp = () => {
      isDragging.current = false;
    };

    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [locked]);

  return { isDragging };
}
