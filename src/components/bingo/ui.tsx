"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AvatarImage } from "@/components/portal/AvatarImage";
import { Primary } from "@/components/Primary";

export type PersonLike = { id: string; name: string; avatarUrl: string | null };

const TINTS = ["var(--color-accent-primary)", "#dbeafe", "#fde68a", "#fbcfe8", "#c7d2fe", "#bbf7d0", "#fed7aa", "#e9d5ff", "#a5f3fc", "#d9f99d"];

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0]!.toUpperCase())
    .join("")
    .slice(0, 2);

function tintFor(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return TINTS[hash % TINTS.length];
}

/** Member photo, or their initials on a soft tint if they haven't added one. */
export function PersonAvatar({
  person,
  size = 32,
  className = "",
}: {
  person: PersonLike;
  size?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (person.avatarUrl && !failed) {
    return (
      <AvatarImage
        src={person.avatarUrl}
        width={size}
        height={size}
        onFail={() => setFailed(true)}
        className={`block shrink-0 rounded-full object-cover ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full font-bold text-ink ${className}`}
      style={{
        width: size,
        height: size,
        background: tintFor(person.id),
        fontSize: Math.max(10, Math.round(size * 0.36)),
        letterSpacing: "-0.02em",
      }}
    >
      {initialsOf(person.name)}
    </span>
  );
}

/** Centered modal on desktop, bottom sheet on phones. */
export function Sheet({
  open,
  onClose,
  title,
  children,
  wide = false,
  hero,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
  /** A picture above the title; centers the window's heading. */
  hero?: ReactNode;
}) {
  const reduce = useReducedMotion();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      // An open dropdown inside the sheet handles its own Escape first.
      if (event.key === "Escape" && !event.defaultPrevented) onClose();
    };
    document.addEventListener("keydown", onKey);
    panelRef.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="sheet"
          className="fixed inset-0 z-40 grid items-end justify-items-center bg-ink/30 sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.18 }}
          onPointerDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            className={`relative max-h-[92dvh] w-full overflow-y-auto rounded-t-[20px] bg-white p-6 shadow-[0_12px_32px_rgb(18_24_38/0.14)] outline-none sm:rounded-[20px] sm:p-8 ${wide ? "sm:max-w-[640px]" : "sm:max-w-[480px]"}`}
            initial={reduce ? false : { y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { y: 16, opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {hero}
            <div className={hero ? "mt-6 text-center" : "mb-6 flex items-start justify-between gap-4"}>
              <h2
                id={titleId}
                className={`m-0 font-bold leading-tight tracking-[-0.04em] ${hero ? "text-[32px]" : "text-2xl"}`}
              >
                {title}
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={onClose}
                className={`grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-muted transition-colors hover:bg-surface-muted hover:text-ink ${hero ? "absolute top-4 right-4" : "-mt-1 -mr-2"}`}
              >
                <CloseIcon />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/** After sending or approving: the chat's photo, who it was with, and one short line. */
export function ChatDoneSheet({
  onClose,
  title,
  line,
  photoUrl,
  person,
  status,
  children,
}: {
  onClose: () => void;
  title: string;
  line: string;
  photoUrl: string | null;
  person: PersonLike | null;
  status: "pending" | "approved";
  children?: ReactNode;
}) {
  const reduce = useReducedMotion();
  const [photoFailed, setPhotoFailed] = useState(false);
  const pop = (delay: number) => ({
    initial: reduce ? false : { scale: 0.8, opacity: 0 },
    animate: { scale: 1, opacity: 1 },
    transition: { type: "spring" as const, stiffness: 320, damping: 20, delay: reduce ? 0 : delay },
  });
  const hero = (
    <div className="relative mx-auto mt-2 w-fit">
      <motion.div {...pop(0.08)}>
        {photoUrl && !photoFailed ? (
          // eslint-disable-next-line @next/next/no-img-element -- object URL or private photo
          <img
            src={photoUrl}
            alt=""
            onError={() => setPhotoFailed(true)}
            className="block h-36 w-48 -rotate-3 rounded-[16px] bg-surface-muted object-cover shadow-[0_8px_24px_rgb(18_24_38/0.16)] ring-4 ring-white"
          />
        ) : person ? (
          <PersonAvatar person={person} size={104} />
        ) : null}
      </motion.div>
      <motion.span
        {...pop(0.22)}
        className={`absolute -right-3 -bottom-3 grid size-12 place-items-center rounded-full text-ink ring-4 ring-white ${status === "approved" ? "bg-accent-primary" : "bg-[#ffd66b]"}`}
      >
        {status === "approved" ? <CheckIcon size={24} /> : <ClockIcon size={24} />}
      </motion.span>
    </div>
  );
  return (
    <Sheet open onClose={onClose} title={title} hero={hero}>
      <p className="m-0 mt-2 text-center text-base text-muted">{line}</p>
      <div className="mt-7 grid gap-2">
        <Primary fullWidth variant="secondary" className="justify-center!" onClick={onClose}>
          Done
        </Primary>
        {children}
      </div>
    </Sheet>
  );
}

const icon = {
  width: 16,
  height: 16,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export const BellIcon = ({ size = 20 }: { size?: number }) => (
  <svg {...icon} width={size} height={size}>
    <path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" />
    <path d="M10.3 20a1.94 1.94 0 0 0 3.4 0" />
  </svg>
);
export const CheckIcon = ({ size = 16 }: { size?: number }) => (
  <svg {...icon} width={size} height={size} strokeWidth={2.5}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);
export const ClockIcon = ({ size = 14 }: { size?: number }) => (
  <svg {...icon} width={size} height={size}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);
export const PlusIcon = () => (
  <svg {...icon}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
export const CameraIcon = () => (
  <svg {...icon} width={20} height={20}>
    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
    <circle cx="12" cy="13" r="3.5" />
  </svg>
);
export const CloseIcon = () => (
  <svg {...icon} width={18} height={18}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);
export const SearchIcon = ({ size = 16 }: { size?: number }) => (
  <svg {...icon} width={size} height={size}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);
export const CupIcon = ({ size = 16 }: { size?: number }) => (
  <svg {...icon} width={size} height={size}>
    <path d="M4 9h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z" />
    <path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3" />
  </svg>
);
export const QuestionIcon = () => (
  <svg {...icon} width={18} height={18}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.3" />
    <path d="M12 17h.01" strokeWidth={2.5} />
  </svg>
);
export const InfoIcon = ({ size = 16 }: { size?: number }) => (
  <svg {...icon} width={size} height={size}>
    <circle cx="12" cy="12" r="9.5" />
    <path d="M12 11v5.5" />
    <path d="M12 7.75h.01" strokeWidth={2.75} />
  </svg>
);
export const GiftIcon = () => (
  <svg {...icon} width={18} height={18}>
    <path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13" />
    <path d="M12 7c-1.5-3-5-3.5-5-1.5S10 7 12 7Zm0 0c1.5-3 5-3.5 5-1.5S14 7 12 7Z" />
  </svg>
);
/** Checkbox row. Square box and an outline, so it reads as something you can switch on and off. */
export function CheckRow({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="group flex w-full cursor-pointer items-center gap-3 rounded-[14px] border-0 bg-transparent p-4 text-left transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-ink"
    >
      <span
        aria-hidden
        className={[
          "grid size-6 shrink-0 place-items-center rounded-[7px] transition-[background-color,box-shadow,scale] duration-150 group-active:scale-90 motion-reduce:transition-none",
          checked ? "bg-ink text-white" : "bg-white ring-2 ring-gray-400 ring-inset group-hover:ring-ink",
        ].join(" ")}
      >
        {checked ? <CheckIcon size={16} /> : null}
      </span>
      <span className="grid gap-0.5">
        <span className="text-base font-bold text-ink">{label}</span>
        {hint ? <span className="text-sm text-muted">{hint}</span> : null}
      </span>
    </button>
  );
}
export const SlackHashIcon = () => (
  <svg {...icon}>
    <path d="M9 3 7 21M17 3l-2 18M4 9h17M3 15h17" />
  </svg>
);
