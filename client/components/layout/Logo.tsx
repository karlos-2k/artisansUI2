import { cn } from "@/lib/utils";

export function Logo({ className, showTagline = true, withSymbol = true, compact = false }: { className?: string; showTagline?: boolean; withSymbol?: boolean; compact?: boolean }) {
  return (
    <div className={cn("flex items-center", className)}>
      {withSymbol && (
        <div
          aria-hidden
          className="mr-2 h-8 w-8 shrink-0 rounded-md bg-gradient-to-br from-amber-600 to-rose-600"
        />
      )}
      <div className={cn("leading-none", compact && "leading-tight")}> 
        <div className={cn("font-extrabold tracking-tight", compact ? "text-base sm:text-lg" : "text-lg sm:text-xl")}>MAVIX</div>
        {showTagline && (
          <div className={cn("text-[10px] sm:text-xs text-muted-foreground italic")}>A Vivid Experience of Handmade Masterpieces</div>
        )}
      </div>
    </div>
  );
}
