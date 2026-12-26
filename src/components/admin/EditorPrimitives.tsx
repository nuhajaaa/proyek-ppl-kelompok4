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
 */
export function EditorSectionCard({
  step: _step,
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
    <article className="bg-white border border-slate-200/90 rounded-[12px] overflow-hidden transition-colors hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="w-full px-4 sm:px-5 py-3.5 sm:py-4 flex items-center justify-between gap-3 text-left bg-white hover:bg-slate-50/75 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <span className="shrink-0 w-9 h-9 rounded-[9px] bg-blue-50 text-primary inline-flex items-center justify-center">
            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
              {icon}
            </span>
          </span>
          <div className="flex flex-col min-w-0 flex-1 gap-0.5">
            <span className="font-body text-[11.5px] text-slate-500 truncate">{location}</span>
            <h3 className="font-headline text-[15px] sm:text-[16px] font-semibold text-slate-900 leading-snug">
              {title}
            </h3>
            {!open && previewText && (
              <p className="font-body text-[12px] text-slate-500 truncate max-w-xl">
                Saat ini: &ldquo;{previewText.replace(/\n/g, ' ')}&rdquo;
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {!open && previewImage && (
            <div className="hidden sm:block w-14 h-9 rounded-[6px] overflow-hidden border border-slate-200 bg-slate-50 shrink-0">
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
            className={`w-8 h-8 rounded-[8px] border border-slate-200/90 bg-slate-50 text-slate-500 inline-flex items-center justify-center transition-transform duration-200 ${open ? 'rotate-180 border-blue-200 text-primary bg-blue-50' : ''
              }`}
            aria-hidden="true"
          >
            <span className="material-symbols-outlined text-[19px]">expand_more</span>
          </span>
        </div>
      </button>

      {open && (
        <div className="border-t border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 flex flex-col gap-4">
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
    'w-full min-w-0 px-3 py-2 bg-white border border-slate-300/90 rounded-[8px] font-body text-[13.5px] sm:text-[14px] text-slate-900 placeholder:text-slate-400 hover:border-slate-400 focus:border-primary focus:ring-[3px] focus:ring-primary/12 focus:outline-none transition-all';

  return (
    <label className={`flex flex-col gap-1.5 min-w-0 ${colSpanFull ? 'md:col-span-2' : ''}`}>
      <span className="font-body text-[12.5px] sm:text-[13px] font-medium text-slate-700">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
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

      {hint && <span className="font-body text-[11.5px] text-slate-500 leading-snug">{hint}</span>}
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
    <div className="p-3.5 sm:p-4 rounded-[10px] bg-white border border-slate-200/90 flex flex-col gap-3 h-full">
      <div className="flex flex-col gap-0.5">
        <span className="font-body text-[13px] font-medium text-slate-800">{label}</span>
        {hint && <span className="font-body text-[11.5px] text-slate-500">{hint}</span>}
      </div>

      <div
        className={
          stacked
            ? 'flex flex-col gap-3 flex-1'
            : 'grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-center'
        }
      >
        <div
          className={`${stacked ? 'w-full' : 'sm:col-span-4'} rounded-[8px] overflow-hidden border border-slate-200 bg-slate-50 flex items-center justify-center ${contain ? 'min-h-[88px] p-4' : aspectClass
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
            className="w-full min-w-0 h-[38px] px-3 bg-white border border-slate-300/90 rounded-[8px] font-body text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-primary focus:ring-[3px] focus:ring-primary/12 focus:outline-none"
          />

          <div className="flex flex-wrap items-center gap-2">
            <label className="h-[36px] inline-flex items-center justify-center gap-1.5 px-3.5 rounded-[8px] bg-primary hover:bg-[#0044B8] text-white font-body text-[12.5px] font-medium cursor-pointer shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors">
              <span
                className={`material-symbols-outlined text-[16px] ${uploading ? 'animate-spin' : ''}`}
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
            <span className="font-body text-[11.5px] text-slate-500">
              PNG, JPG, WebP, atau SVG (maks. 10 MB)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
