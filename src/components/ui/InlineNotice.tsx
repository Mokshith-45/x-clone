// Renders accessible inline feedback using the app's X-inspired theme.
import {
  AlertCircle,
  CheckCircle2,
  Info,
  type LucideIcon,
} from "lucide-react";

type NoticeTone = "success" | "error" | "info";

const toneStyles: Record<
  NoticeTone,
  { icon: LucideIcon; iconClass: string; containerClass: string }
> = {
  success: {
    icon: CheckCircle2,
    iconClass: "bg-brand/15 text-brand",
    containerClass: "border-brand/30 bg-brand/10",
  },
  error: {
    icon: AlertCircle,
    iconClass: "bg-red-500/15 text-red-500",
    containerClass: "border-red-500/30 bg-red-500/10",
  },
  info: {
    icon: Info,
    iconClass: "bg-brand/15 text-brand",
    containerClass: "border-brand/30 bg-brand/10",
  },
};

/**
 * Announces a success, error, or informational message without a browser dialog.
 */
export default function InlineNotice({
  tone,
  title,
  message,
}: {
  tone: NoticeTone;
  title?: string;
  message: string;
}) {
  const style = toneStyles[tone];
  const Icon = style.icon;
  const isError = tone === "error";

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      className={`flex items-start gap-3 rounded-2xl border p-4 ${style.containerClass}`}
    >
      <span
        className={`flex size-9 shrink-0 items-center justify-center rounded-full ${style.iconClass}`}
      >
        <Icon aria-hidden="true" size={18} />
      </span>
      <div className="min-w-0 pt-0.5">
        {title && <p className="font-bold">{title}</p>}
        <p className={`break-words ${title ? "mt-1 text-sm text-muted" : "text-sm"}`}>
          {message}
        </p>
      </div>
    </div>
  );
}
