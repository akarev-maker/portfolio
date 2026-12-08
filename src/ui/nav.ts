export function shouldStepExhibit(args: {
  caseOpen: boolean;
  profileOpen: boolean;
  target: EventTarget | null;
}): boolean {
  if (args.caseOpen || args.profileOpen) return false;
  if (args.target instanceof Element && args.target.closest("[data-scroll-lock]")) return false;
  return true;
}
