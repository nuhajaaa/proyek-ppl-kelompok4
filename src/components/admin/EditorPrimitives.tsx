'use client';

import type { ChangeEvent, ReactNode } from 'react';
import { SafeImage } from '@/components/SafeImage';

export type FieldKind = 'judul' | 'penjelasan' | 'tombol' | 'badge' | 'filter' | 'foto' | 'data';

interface EditorSectionCardProps {
  step: string;
  title: string;
  location: string;
  icon: string;
  previewText?: string;
  previewImage?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}

/**
 * Clean collapsible section card mirroring one visual block on the live website.
 * Shows step number, location cue, and live preview snippet even while collapsed.
 */
export function EditorSectionCard({
  step,
  title,
  location,
  icon,
  previewText,
  previewImage,
  open,
  onToggle,
  children,
}: EditorSectionCardProps) {
  return (
    <article className="bg-surface border border-outline-variant rounded-md overflow-hidden transition-colors hover:border-primary/40 shadow-[0_6px_20px_-18px_rgba(15,23,42,0.22)]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="w-full px-4 sm:px-5 py-3.5 sm:py-4 flex items-center justify-between gap-3 text-left bg-surface hover:bg-surface-container-low/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <span className="shrink-0 w-9 h-9 rounded-lg bg-primary-container/70 border border-primary/20 text-primary inline-flex items-center justify-center">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {icon}
            </span>
          </span>
          <div className="flex flex-col min-w-0 flex-1 gap-0.5">
            <span className="font-body text-[11px] text-outline truncate">{location}</span>
            <h3 className="font-headline text-title-md sm:text-title-lg text-on-surface leading-snug">
              {title}
            </h3>
            {!open && previewText && (
              <p className="font-body text-xs text-outline truncate max-w-xl">
                Saat ini: &ldquo;{previewText.replace(/\n/g, ' ')}&rdquo;
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {!open && previewImage && (
            <div className="hidden sm:block w-14 h-9 rounded overflow-hidden border border-outline-variant bg-surface-container-low shrink-0">
              <SafeImage
                src={previewImage}
                alt={title}
                className="w-full h-full object-cover"
                fallbackIcon={icon}
                fallbackLabel=""
              />
            </div>
          )}
          <span
            className={`w-8 h-8 rounded-full border border-outline-variant bg-surface-container-low text-on-surface-variant inline-flex items-center justify-center transition-transform duration-250 ${
              open ? 'rotate-180 border-primary/40 text-primary bg-primary-container/40' : ''
            }`}
            aria-hidden="true"
          >
            <span className="material-symbols-outlined text-[20px]">expand_more</span>
          </span>
        </div>
      </button>

      {open && (
        <div className="border-t border-outline-variant bg-surface-container-low/30 p-4 sm:p-5 flex flex-col gap-4">
          {children}
        </div>
      )}
    </article>
  );
}

interface EditorFieldProps {
  label: string;
  kind?: FieldKind;
  hint?: string;
  value: string;
  onChange: (val: string) => void;
  multiline?: boolean;
  rows?: number;
  required?: boolean;
  placeholder?: string;
  type?: 'text' | 'email' | 'url' | 'number';
  min?: number;
  max?: number;
  colSpanFull?: boolean;
}

export function EditorField({
  label,
  hint,
  value,
  onChange,
  multiline = false,
  rows = 3,
  required = false,
  placeholder,
  type = 'text',
  min,
  max,
  colSpanFull = false,
}: EditorFieldProps) {
  const inputClasses =
    'w-full min-w-0 px-3 py-2 bg-surface border border-outline-variant rounded font-body text-body-sm sm:text-body-md text-on-surface placeholder:text-outline/70 focus:border-primary focus:ring-1 focus:ring-primary/30 focus:outline-none transition-colors';

  return (
    <label className={`flex flex-col gap-1.5 min-w-0 ${colSpanFull ? 'md:col-span-2' : ''}`}>
      <span className="font-body text-xs sm:text-body-sm font-semibold text-on-surface">
        {label}
        {required && <span className="text-error ml-0.5">*</span>}
      </span>

      {multiline ? (
        <textarea
          rows={rows}
          required={required}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={inputClasses}
        />
      ) : (
        <input
          type={type}
          required={required}
          min={min}
          max={max}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={inputClasses}
        />
      )}

      {hint && <span className="font-body text-[11px] text-outline leading-snug">{hint}</span>}
    </label>
  );
}

interface EditorImageFieldProps {
  label: string;
  hint?: string;
  src: string;
  onUrlChange: (url: string) => void;
  onUploadFile: (e: ChangeEvent<HTMLInputElement>) => void;
  uploading: boolean;
  fallbackIcon?: string;
  aspectClass?: string;
  contain?: boolean;
  previewHeightPx?: number;
  stacked?: boolean;
}

export function EditorImageField({
  label,
  hint,
  src,
  onUrlChange,
  onUploadFile,
  uploading,
  fallbackIcon = 'image',
  aspectClass = 'aspect-[16/9]',
  contain = false,
  previewHeightPx,
  stacked = false,
}: EditorImageFieldProps) {
  return (
    <div className="p-3.5 sm:p-4 rounded-md bg-surface border border-outline-variant flex flex-col gap-3 h-full">
      <div className="flex flex-col">
        <span className="font-body text-xs sm:text-body-sm font-semibold text-on-surface">
          {label}
        </span>
        {hint && <span className="font-body text-[11px] text-outline">{hint}</span>}
      </div>

      <div
        className={
          stacked
            ? 'flex flex-col gap-3 flex-1'
            : 'grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-center'
        }
      >
        <div
          className={`${stacked ? 'w-full' : 'sm:col-span-4'} rounded overflow-hidden border border-outline-variant bg-surface-container-low flex items-center justify-center ${
            contain ? 'min-h-[88px] p-4' : aspectClass
          }`}
        >
          {contain ? (
            <img
              src={src || '/images/anindita-logo-blue.png'}
              alt={label}
              style={
                previewHeightPx
                  ? { height: `${Math.max(20, Math.min(64, previewHeightPx))}px` }
                  : undefined
              }
              className="w-auto max-w-full object-contain"
            />
          ) : (
            <SafeImage
              src={src}
              alt={label}
              className="w-full h-full object-cover"
              fallbackIcon={fallbackIcon}
            />
          )}
        </div>

        <div className={`${stacked ? 'w-full' : 'sm:col-span-8'} flex flex-col gap-2.5 min-w-0`}>
          <input
            type="text"
            value={src}
            onChange={(e) => onUrlChange(e.target.value)}
            placeholder="Tempel URL gambar atau klik tombol Unggah Foto..."
            className="w-full min-w-0 px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-xs sm:text-body-sm text-on-surface focus:border-primary focus:outline-none"
          />

          <div className="flex flex-wrap items-center gap-2">
            <label className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded bg-primary text-on-primary border border-primary font-body text-xs sm:text-label-lg cursor-pointer hover:bg-primary-container hover:text-on-primary-container transition-colors">
              <span
                className={`material-symbols-outlined text-[18px] ${uploading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              >
                {uploading ? 'progress_activity' : 'upload'}
              </span>
              <span>{uploading ? 'Mengunggah...' : 'Unggah Foto Baru'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                disabled={uploading}
                onChange={onUploadFile}
                className="hidden"
              />
            </label>
            <span className="font-body text-[11px] text-outline">
              PNG, JPG, WebP, atau SVG (maks. 5 MB)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
