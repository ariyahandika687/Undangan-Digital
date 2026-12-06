import { Check } from "lucide-react";

import { cn } from "@/lib/cn";

export interface OrderStepDefinition {
  number: 1 | 2 | 3 | 4;
  title: string;
  shortTitle: string;
}

export const ORDER_STEPS: readonly OrderStepDefinition[] = [
  { number: 1, title: "Template & Kontak", shortTitle: "Kontak" },
  { number: 2, title: "Paket Layanan", shortTitle: "Paket" },
  { number: 3, title: "Ringkasan & Setuju", shortTitle: "Ringkasan" },
  { number: 4, title: "Konfirmasi", shortTitle: "Selesai" },
] as const;

interface OrderStepperProps {
  currentStep: 1 | 2 | 3 | 4;
  onStepClick?: (step: 1 | 2 | 3) => void;
}

export function OrderStepper({ currentStep, onStepClick }: OrderStepperProps) {
  const progressPercent = ((currentStep - 1) / (ORDER_STEPS.length - 1)) * 100;

  return (
    <nav aria-label="Progres pemesanan" className="w-full">
      {/* Slim continuous progress bar */}
      <div className="mb-5 h-1 w-full overflow-hidden rounded-full bg-border">
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <ol className="grid grid-cols-4 gap-2 sm:gap-4">
        {ORDER_STEPS.map((step) => {
          const isCompleted = currentStep > step.number;
          const isCurrent = currentStep === step.number;
          const canJumpBack =
            Boolean(onStepClick) &&
            isCompleted &&
            currentStep < 4 &&
            step.number < 4;

          const content = (
            <div className="flex flex-col items-center gap-2 text-center sm:flex-row sm:text-left">
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors",
                  isCompleted
                    ? "border-accent bg-accent text-accent-foreground"
                    : isCurrent
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border-strong bg-surface text-muted-foreground",
                )}
              >
                {isCompleted ? (
                  <Check className="size-3.5" aria-hidden="true" />
                ) : (
                  step.number
                )}
              </span>
              <span
                className={cn(
                  "text-[11px] leading-tight font-medium sm:text-xs",
                  isCurrent
                    ? "text-foreground"
                    : isCompleted
                      ? "text-foreground-secondary"
                      : "text-muted-foreground",
                )}
              >
                <span className="sm:hidden">{step.shortTitle}</span>
                <span className="hidden sm:inline">{step.title}</span>
              </span>
            </div>
          );

          return (
            <li
              key={step.number}
              aria-current={isCurrent ? "step" : undefined}
            >
              {canJumpBack ? (
                <button
                  type="button"
                  onClick={() => onStepClick?.(step.number as 1 | 2 | 3)}
                  className="w-full cursor-pointer rounded-md p-1 text-left transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {content}
                </button>
              ) : (
                <div className="p-1">{content}</div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
