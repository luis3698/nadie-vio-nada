export const $ = (selector) => document.querySelector(selector);

// Todo texto entra con textContent: nada de lo que escriba el jugador o la IA se interpreta.
export function el(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

export function fill(select, options) {
  select.replaceChildren(...options.map(([value, label]) => new Option(label, value)));
}
