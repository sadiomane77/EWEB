// DOM-Helper: Strings werden über append() automatisch als Textknoten eingefügt.
export function el(tag, props = {}, ...children) {
  const { class: className, ...attrs } = props;
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }

  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    node.setAttribute(key, value === true ? '' : String(value));
  }

  for (const child of children) {
    if (child !== null && child !== undefined) {
      node.append(child);
    }
  }
  return node;
}
