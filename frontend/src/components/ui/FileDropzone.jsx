import { useId, useRef, useState } from 'react';
import { Camera, ImagePlus, UploadCloud, X } from 'lucide-react';
import { cn } from '../../lib/utils';

export function FileDropzone({
  onFileSelect,
  previewUrl = null,
  onClear,
  accept = 'image/*',
  capture,
  label = 'Upload image',
  hint = 'PNG, JPG, or WEBP',
  disabled = false,
  className,
}) {
  const inputId = useId();
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (fileList) => {
    const file = fileList?.[0];
    if (file && onFileSelect) {
      onFileSelect(file);
    }
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      inputRef.current?.click();
    }
  };

  return (
    <div className={cn('space-y-3', className)}>
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-disabled={disabled}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={handleKeyDown}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled) handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          'flex flex-col items-center justify-center text-center rounded-2xl border-2 border-dashed p-6 transition-colors duration-150 cursor-pointer min-h-[132px]',
          dragging
            ? 'border-forest bg-forest-tint/60'
            : 'border-edge bg-paper/60 hover:border-forest/60 hover:bg-subtle/60',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        <div className="w-10 h-10 rounded-xl bg-forest-tint text-forest flex items-center justify-center mb-2.5">
          {capture ? (
            <Camera className="w-5 h-5" aria-hidden="true" />
          ) : dragging ? (
            <UploadCloud className="w-5 h-5" aria-hidden="true" />
          ) : (
            <ImagePlus className="w-5 h-5" aria-hidden="true" />
          )}
        </div>
        <span className="text-sm font-semibold text-ink">{label}</span>
        <span className="text-xs text-muted mt-1">{hint}</span>
      </div>

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        capture={capture}
        disabled={disabled}
        aria-label={label}
        tabIndex={-1}
        onChange={(e) => handleFiles(e.target.files)}
        className="sr-only"
      />

      {previewUrl && (
        <div className="relative rounded-2xl overflow-hidden border border-edge bg-white">
          <img src={previewUrl} alt="Selected preview" className="w-full h-56 object-cover" />
          {onClear && (
            <button
              type="button"
              onClick={onClear}
              aria-label="Remove selected image"
              className="absolute top-3 right-3 inline-flex items-center justify-center w-9 h-9 rounded-full bg-ink/80 text-white hover:bg-ink transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
