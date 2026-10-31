import { useRef, useState, useEffect } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

interface Photo {
  id: string;
  url: string;
  caption: string | null;
}

interface Props {
  photos: Photo[];
}

export default function CarruselFotos({ photos }: Props) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [index, setIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const indexRef = useRef(0);
  indexRef.current = index;

  const [dragOffset, setDragOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragOffsetRef = useRef(0);
  const draggedRef = useRef(false);
  const dragCleanupRef = useRef<(() => void) | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    return () => dragCleanupRef.current?.();
  }, []);

  function goTo(next: number) {
    const clamped = Math.max(0, Math.min(photos.length - 1, next));
    setIndex(clamped);
  }

  // Dragging is tracked with window-level listeners (not setPointerCapture) so the
  // browser's own click synthesis on the photo button is left untouched.
  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (photos.length <= 1 || (event.pointerType === "mouse" && event.button !== 0)) return;
    const pointerId = event.pointerId;
    const startX = event.clientX;
    draggedRef.current = false;
    dragOffsetRef.current = 0;
    setDragging(true);

    function onMove(e: PointerEvent) {
      if (e.pointerId !== pointerId) return;
      const delta = e.clientX - startX;
      if (Math.abs(delta) > 4) draggedRef.current = true;
      dragOffsetRef.current = delta;
      setDragOffset(delta);
    }

    function onUp(e: PointerEvent) {
      if (e.pointerId !== pointerId) return;
      cleanup();
      setDragging(false);
      const width = wrapperRef.current?.clientWidth || 1;
      const threshold = width * 0.2;
      const finalOffset = dragOffsetRef.current;
      if (finalOffset < -threshold) goTo(indexRef.current + 1);
      else if (finalOffset > threshold) goTo(indexRef.current - 1);
      dragOffsetRef.current = 0;
      setDragOffset(0);
    }

    function cleanup() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      dragCleanupRef.current = null;
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    dragCleanupRef.current = cleanup;
  }

  useEffect(() => {
    if (!lightboxOpen) return;
    closeButtonRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setLightboxOpen(false);
      if (event.key === "ArrowLeft") goTo(indexRef.current - 1);
      if (event.key === "ArrowRight") goTo(indexRef.current + 1);
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen]);

  if (photos.length === 0) return null;

  const wrapperWidth = wrapperRef.current?.clientWidth || 1;
  const translatePercent = -index * 100 - (dragOffset / wrapperWidth) * 100;

  return (
    <div className="relative">
      <div
        ref={wrapperRef}
        className="overflow-hidden select-none touch-pan-y"
        onPointerDown={handlePointerDown}
      >
        <div
          className="flex"
          style={{
            transform: `translateX(${translatePercent}%)`,
            transition: dragging || reducedMotion ? "none" : "transform 300ms ease-out",
          }}
        >
          {photos.map((photo, i) => (
            <div key={photo.id} className="shrink-0 w-full">
              <button
                type="button"
                onClick={() => {
                  if (!draggedRef.current) setLightboxOpen(true);
                }}
                className="block w-full cursor-zoom-in"
                aria-label="Ver foto en grande"
              >
                <img
                  src={photo.url}
                  alt={photo.caption || ""}
                  loading={i === 0 ? "eager" : "lazy"}
                  decoding="async"
                  draggable={false}
                  className="w-full aspect-[3/4] object-cover border border-line"
                />
              </button>
            </div>
          ))}
        </div>
      </div>

      {photos.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            disabled={index === 0}
            aria-label="Foto anterior"
            className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center bg-paper/80 border border-line text-ink disabled:opacity-0 transition-opacity"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            disabled={index === photos.length - 1}
            aria-label="Foto siguiente"
            className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center bg-paper/80 border border-line text-ink disabled:opacity-0 transition-opacity"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </>
      )}

      {photos.length > 1 && (
        <div className="flex justify-center gap-2 mt-4">
          {photos.map((photo, i) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Ir a la foto ${i + 1}`}
              aria-current={i === index}
              className={`w-2 h-2 rounded-full transition-colors ${i === index ? "bg-accent" : "bg-line"}`}
            />
          ))}
        </div>
      )}

      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Foto en grande"
          className="fixed inset-0 z-50 bg-ink/90 flex items-center justify-center p-6"
          onClick={(event) => {
            if (event.target === event.currentTarget) setLightboxOpen(false);
          }}
        >
          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Cerrar"
            className="absolute top-5 right-5 w-10 h-10 flex items-center justify-center text-paper hover:text-accent"
          >
            <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>

          <img
            src={photos[index].url}
            alt={photos[index].caption || ""}
            className="max-h-[85vh] max-w-[90vw] object-contain"
          />

          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => goTo(index - 1)}
                disabled={index === 0}
                aria-label="Foto anterior"
                className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-paper disabled:opacity-30 hover:text-accent"
              >
                <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M15 5l-7 7 7 7" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => goTo(index + 1)}
                disabled={index === photos.length - 1}
                aria-label="Foto siguiente"
                className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-paper disabled:opacity-30 hover:text-accent"
              >
                <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
