// Form state consists of immutable, plain objects and arrays. Keep a missing key
// distinct from an enabled numeric field with an empty (undefined) value.
export function formChanged(initial: unknown, current: unknown): boolean {
  if (Object.is(initial, current)) return false;
  if (!initial || !current || typeof initial !== 'object' || typeof current !== 'object') return true;
  if (Array.isArray(initial) !== Array.isArray(current)) return true;
  const keys = Object.keys(initial);
  return (
    keys.length !== Object.keys(current).length ||
    keys.some(
      (key) =>
        !Object.hasOwn(current, key) || formChanged(Reflect.get(initial, key), Reflect.get(current, key)),
    )
  );
}

type FormLocation = { pathname: string; search: string };

export function leavesForm(current: FormLocation, next: FormLocation, keepOnSearch: boolean) {
  return current.pathname !== next.pathname || (!keepOnSearch && current.search !== next.search);
}
