import { AlertCircle, CheckCircle2, Info } from "lucide-react";

interface AlertBannerProps {
  variant: "error" | "success" | "info";
  title?: string;
  message: string;
}

const variants = {
  error: { colors: "text-auth-error border-auth-error/30 bg-auth-error/8", Icon: AlertCircle },
  success: { colors: "text-auth-success border-auth-success/30 bg-auth-success/8", Icon: CheckCircle2 },
  info: { colors: "text-auth-accent border-auth-accent/30 bg-auth-accent/8", Icon: Info },
};

export function AlertBanner({ variant, title, message }: AlertBannerProps) {
  const { colors, Icon } = variants[variant];

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-lg border px-3.5 py-3 ${colors}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-0.5 text-xs leading-relaxed">
        {title && <p className="font-semibold">{title}</p>}
        <p>{message}</p>
      </div>
    </div>
  );
}
