// Reads like the column around it: a hairline, then the notice.
function BetaCard({ className }: { className?: string }) {
  return (
    <div className={className}>
      <div className="mb-4 h-px bg-foreground/10" />
      <p className="text-[13px] leading-5 text-balance text-subtle">
        UI SDK is in beta, so some APIs may still change.
      </p>
    </div>
  )
}

export { BetaCard }
