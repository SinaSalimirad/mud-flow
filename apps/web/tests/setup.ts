import { afterEach, mock } from "bun:test";
import { Window } from "happy-dom";

const window = new Window({ url: "http://localhost:4000" });
for (const name of [
  "window",
  "document",
  "navigator",
  "HTMLElement",
  "Element",
  "Node",
  "NodeFilter",
  "HTMLTextAreaElement",
  "SVGElement",
  "DOMRect",
  "DocumentFragment",
  "MutationObserver",
  "CustomEvent",
  "Event",
  "MouseEvent",
  "KeyboardEvent",
  "PointerEvent",
  "HTMLInputElement",
  "HTMLSelectElement",
  "HTMLButtonElement",
  "ResizeObserver",
  "localStorage",
  "sessionStorage",
] as const) {
  const value = name === "window" ? window : window[name];
  Object.defineProperty(globalThis, name, { configurable: true, value });
}
Object.assign(globalThis, {
  scrollTo: window.scrollTo.bind(window),
  getComputedStyle: window.getComputedStyle.bind(window),
  requestAnimationFrame: window.requestAnimationFrame.bind(window),
  cancelAnimationFrame: window.cancelAnimationFrame.bind(window),
  IS_REACT_ACT_ENVIRONMENT: true,
});
mock.module("../src/lib/env", () => ({
  env: { success: true, data: { VITE_API_URL: "http://localhost:4001" } },
}));
const { cleanup } = await import("@testing-library/react");
afterEach(() => {
  cleanup();
  sessionStorage.clear();
  localStorage.clear();
});
