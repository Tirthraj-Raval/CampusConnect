/** Preserve the existing native confirmation interaction during the component split. */
export function confirmAction(message: string): boolean {
  return window.confirm(message);
}
