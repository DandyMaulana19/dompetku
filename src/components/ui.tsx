import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from "react";
import { Link } from "react-router";
import { formatInput, parseRupiah } from "../lib/money";
import { IconChevronRight } from "./icons";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

/** UITableView inset-grouped section. */
export function Group({
  header,
  footer,
  children,
  className,
  action,
}: {
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
  action?: ReactNode;
}) {
  return (
    <section className={cx("mb-8", className)}>
      {(header || action) && (
        <div className="mb-1.5 flex items-baseline justify-between px-4">
          {header && (
            <h2 className="text-[13px] uppercase text-label-2">{header}</h2>
          )}
          {action && <div className="text-[15px] text-tint">{action}</div>}
        </div>
      )}
      <div className="ios-group overflow-hidden rounded-[10px] bg-card">
        {children}
      </div>
      {footer && (
        <div className="mt-1.5 px-4 text-[13px] leading-snug text-label-2">
          {footer}
        </div>
      )}
    </section>
  );
}

/** A plain card (same material as a group) for free-form content. */
export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("rounded-[10px] bg-card", className)}>{children}</div>
  );
}

interface RowProps {
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  value?: ReactNode;
  chevron?: boolean;
  to?: string;
  onClick?: () => void;
  destructive?: boolean;
  tint?: boolean;
  center?: boolean;
  className?: string;
}

/** UITableViewCell: leading icon, title (+ subtitle), trailing value, optional chevron. */
export function Row({
  leading,
  title,
  subtitle,
  value,
  chevron,
  to,
  onClick,
  destructive,
  tint,
  center,
  className,
}: RowProps) {
  const inner = (
    <>
      {leading && <span className="shrink-0 py-2">{leading}</span>}
      <span
        className={cx(
          "row-body flex min-h-11 min-w-0 flex-1 items-center gap-2 py-2.5 pr-4",
          center && "justify-center",
        )}
      >
        <span className={cx("min-w-0", !center && "flex-1")}>
          <span
            className={cx(
              "block truncate",
              destructive && "text-red",
              tint && "text-tint",
            )}
          >
            {title}
          </span>
          {subtitle && (
            <span className="block truncate text-[15px] text-label-2">
              {subtitle}
            </span>
          )}
        </span>
        {value !== undefined && (
          <span className="shrink-0 text-right text-label-2">{value}</span>
        )}
        {chevron && <IconChevronRight className="shrink-0 text-label-3" />}
      </span>
    </>
  );
  const cls = cx(
    "flex w-full items-center gap-3 pl-4 text-left",
    (to || onClick) && "active:bg-card-press",
    className,
  );
  if (to)
    return (
      <Link to={to} className={cls}>
        {inner}
      </Link>
    );
  if (onClick)
    return (
      <button type="button" onClick={onClick} className={cls}>
        {inner}
      </button>
    );
  return <div className={cls}>{inner}</div>;
}

/** Settings-style rounded-square icon tile with a white glyph. */
export function Tile({
  color,
  children,
  size = 29,
}: {
  color: string;
  children: ReactNode;
  size?: number;
}) {
  return (
    <span
      className="flex items-center justify-center rounded-[7px] text-white"
      style={{ background: color, width: size, height: size }}
    >
      {children}
    </span>
  );
}

/** Contacts-style monogram circle for categories. */
export function Monogram({
  color,
  name,
  size = 36,
}: {
  color: string;
  name: string;
  size?: number;
}) {
  const letters = name.trim().charAt(0).toUpperCase();
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{
        background: color,
        width: size,
        height: size,
        fontSize: Math.round(size * 0.44),
      }}
    >
      {letters || "?"}
    </span>
  );
}

type BtnVariant = "primary" | "secondary" | "plain";
export function Button({
  variant = "primary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant }) {
  const styles: Record<BtnVariant, string> = {
    primary: "bg-tint text-white active:opacity-80",
    secondary: "bg-fill text-tint active:opacity-70",
    plain: "text-tint active:opacity-60",
  };
  return (
    <button
      {...props}
      className={cx(
        "inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl px-5 text-[17px] font-semibold transition-opacity disabled:opacity-40",
        styles[variant],
        className,
      )}
    />
  );
}

/** Text field as a table row: label left, input right. */
export function InputRow({
  label,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="flex w-full items-center gap-3 pl-4">
      <span className="row-body flex min-h-11 flex-1 items-center gap-3 pr-4">
        <span className="shrink-0">{label}</span>
        <input
          {...props}
          className={cx(
            "min-w-0 flex-1 bg-transparent py-2.5 text-right outline-none placeholder:text-label-3",
            props.className,
          )}
        />
      </span>
    </label>
  );
}

/** Picker row: label left, current value + chevron right, native select on top (invisible). */
export function SelectRow({
  label,
  display,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  display: ReactNode;
}) {
  return (
    <label className="relative flex w-full items-center gap-3 pl-4 active:bg-card-press">
      <span className="row-body flex min-h-11 flex-1 items-center gap-2 py-2.5 pr-4">
        <span className="flex-1">{label}</span>
        <span className="truncate text-label-2">{display}</span>
        <IconChevronRight className="shrink-0 text-label-3" />
      </span>
      <select
        {...props}
        aria-label={label}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
    </label>
  );
}

/** Big centred amount, like Apple Cash. */
export function AmountInput({
  value,
  onChange,
  autoFocus,
  tone = "label",
  label = "Nominal",
}: {
  value: number;
  onChange: (n: number) => void;
  autoFocus?: boolean;
  tone?: "label" | "red" | "green";
  label?: string;
}) {
  const color =
    tone === "red"
      ? "text-red"
      : tone === "green"
        ? "text-green"
        : "text-label";
  return (
    <label
      className={cx(
        "flex min-w-0 items-baseline justify-center gap-1 py-6",
        color,
      )}
    >
      <span className="sr-only">{label}</span>
      <span className="shrink-0 text-[28px] font-semibold">Rp</span>
      <span className="relative inline-grid min-w-0 max-w-full overflow-hidden">
        <span
          aria-hidden
          className="num invisible whitespace-pre text-[52px] font-semibold tracking-tight"
        >
          {formatInput(value) || "0"}
        </span>
        <input
          inputMode="numeric"
          autoComplete="off"
          autoFocus={autoFocus}
          placeholder="0"
          value={formatInput(value)}
          onChange={(e) => onChange(parseRupiah(e.target.value))}
          className="num absolute inset-0 w-full min-w-0 bg-transparent text-[52px] font-semibold tracking-tight outline-none placeholder:text-label-3"
        />
      </span>
    </label>
  );
}

/** UISegmentedControl */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div role="tablist" className="flex rounded-[9px] bg-fill p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            "min-h-8 flex-1 rounded-[7px] text-[13px] font-semibold transition",
            value === o.value
              ? "bg-card shadow-[0_3px_8px_rgba(0,0,0,0.12),0_3px_1px_rgba(0,0,0,0.04)] dark:bg-[#636366]"
              : "text-label",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Empty({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="px-6 py-14 text-center">
      <p className="text-[20px] font-semibold">{title}</p>
      {children && (
        <div className="mx-auto mt-1.5 max-w-[30ch] text-[15px] leading-snug text-label-2">
          {children}
        </div>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Progress({
  value,
  tone,
}: {
  value: number;
  tone?: "ok" | "warn" | "over";
}) {
  const color =
    tone === "over" ? "bg-red" : tone === "warn" ? "bg-orange" : "bg-tint";
  return (
    <div
      className="h-1 overflow-hidden rounded-full bg-fill"
      role="progressbar"
      aria-valuenow={Math.round(value * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cx("h-full rounded-full", color)}
        style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }}
      />
    </div>
  );
}

/** Signed amount: income green with +, expense in label colour with −, like Apple Wallet. */
export function Amount({
  value,
  type,
  className,
}: {
  value: number;
  type: "income" | "expense" | "transfer";
  className?: string;
}) {
  const color =
    type === "income"
      ? "text-green"
      : type === "expense"
        ? "text-label"
        : "text-label-2";
  const sign = type === "income" ? "+" : type === "expense" ? "−" : "";
  return (
    <span className={cx("num whitespace-nowrap", color, className)}>
      {sign}
      {formatInput(Math.abs(value)) || "0"}
    </span>
  );
}

/** "Rp 1.234.567" with sign for negatives. */
export function rp(n: number): string {
  return `${n < 0 ? "−" : ""}Rp ${formatInput(Math.abs(Math.round(n))) || "0"}`;
}

/** Category emoji on a neutral iOS fill tile; falls back to the monogram when no emoji is set. */
export function EmojiIcon({
  icon,
  color,
  name,
  size = 29,
}: {
  icon: string;
  color: string;
  name: string;
  size?: number;
}) {
  const emoji = icon.trim();
  if (!emoji || emoji === "•")
    return <Monogram color={color} name={name} size={size} />;
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-[7px] bg-fill leading-none"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.6) }}
    >
      {emoji}
    </span>
  );
}

/** UISwitch */
export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx(
        "relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-200",
        checked ? "bg-[#34c759]" : "bg-fill dark:bg-[#39393d]",
      )}
    >
      <span
        className={cx(
          "absolute top-[2px] left-[2px] h-[27px] w-[27px] rounded-full bg-white shadow-[0_3px_8px_rgba(0,0,0,0.15),0_3px_1px_rgba(0,0,0,0.06)] transition-transform duration-200",
          checked && "translate-x-5",
        )}
      />
    </button>
  );
}
