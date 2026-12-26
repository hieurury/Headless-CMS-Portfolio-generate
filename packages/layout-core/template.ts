import type { LayoutSection, PageLayout } from './layout';

// Copy a static layout as one unit. This also remaps anchors across sibling roots.
export function copyTemplate(
  layout: PageLayout,
  newId: () => string,
  occupied: Iterable<string> = [],
): PageLayout {
  const taken = new Set(occupied);
  const targets = new Map<string, string>();
  const copy: PageLayout = JSON.parse(JSON.stringify(layout));
  function identify(node: LayoutSection) {
    if (!node) return;
    const oldId = node.id;
    node.id = newId();
    taken.add(node.id);
    if (node.name) {
      const name = node.name;
      let i = 2;
      while (taken.has(node.name)) node.name = name + '-' + i++;
      targets.set(name, node.name);
      taken.add(node.name);
    }
    targets.set(oldId, node.name || node.id);
    node.children?.forEach(identify);
  }
  function fixLinks(value: unknown) {
    if (!value || typeof value !== 'object') return;
    for (const [key, child] of Object.entries(value)) {
      if (
        key === 'href' &&
        typeof child === 'string' &&
        child.startsWith('#')
      ) {
        const target = targets.get(child.slice(1));
        if (target) (value as Record<string, unknown>)[key] = '#' + target;
      } else if (typeof child === 'object') fixLinks(child);
    }
  }
  function link(node: LayoutSection) {
    if (!node) return;
    fixLinks(node.props);
    const target = node.props.target;
    if (
      node.type === 'label' &&
      typeof target === 'string' &&
      targets.has(target)
    )
      node.props.target = targets.get(target);
    node.children?.forEach(link);
  }
  copy.sections.forEach(identify);
  copy.sections.forEach(link);
  return copy;
}
