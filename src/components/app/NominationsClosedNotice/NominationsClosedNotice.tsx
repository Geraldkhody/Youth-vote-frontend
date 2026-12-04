// Plain-text stand-in for a nominate button/link once nominations are
// closed. Never a Button or Link -- it must not look clickable.
export function NominationsClosedNotice() {
  return (
    <p className="text-sm font-medium text-muted-foreground">
      Nominations are closed. Thank you to everyone who took part.
    </p>
  )
}
