// A browser-like global for the real CodeMirror 6 (imported first by every test in test/dom).
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { pretendToBeVisual: true });
const g = globalThis as any;
for (const k of ["window", "document", "navigator", "Node", "HTMLElement", "Element", "Text", "MutationObserver", "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame", "KeyboardEvent", "MouseEvent", "Event", "DOMParser", "Range", "Selection"]) {
  if (!(k in g) || k === "navigator") Object.defineProperty(g, k, { value: (dom.window as any)[k] ?? (dom.window as any)[k], configurable: true, writable: true });
}
// layout is not computed by jsdom; CodeMirror only needs these to exist
const rect = () => ({ left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0, toJSON: () => ({}) });
(dom.window as any).Range.prototype.getClientRects = () => [];
(dom.window as any).Range.prototype.getBoundingClientRect = rect;
(dom.window as any).HTMLElement.prototype.getClientRects = function () { return []; };
export { dom };
