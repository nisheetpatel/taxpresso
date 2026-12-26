// Test helper: the element tree a component renders, its plain function components called in turn,
// without a DOM. The ones in `opaque` hold their own state and stay as they are, with their props.
import { isValidElement, type VNode } from 'preact';

export interface El {
  type: string;
  props: Record<string, unknown>;
  children: Tree[];
}
export type Tree = El | string;

export const expander = (opaque: ReadonlySet<unknown> = new Set()) =>
  function expand(node: unknown): Tree[] {
    if (Array.isArray(node)) return node.flatMap(expand);
    if (node === null || node === undefined || typeof node === 'boolean') return [];
    if (typeof node === 'string' || typeof node === 'number') return [String(node)];
    if (!isValidElement(node)) return [];
    const v = node as VNode<Record<string, unknown>>;
    if (typeof v.type === 'function') {
      const fn = v.type as (props: Record<string, unknown>) => unknown;
      if (opaque.has(fn)) return [{ type: fn.name, props: v.props, children: [] }];
      return expand(fn(v.props));
    }
    const { children, ...props } = v.props;
    return [{ type: v.type, props, children: expand(children) }];
  };

export const textOf = (t: Tree | Tree[]): string =>
  Array.isArray(t) ? t.map(textOf).join('') : typeof t === 'string' ? t : textOf(t.children);
export const all = (t: Tree[], match: (e: El) => boolean): El[] =>
  t.flatMap((x) =>
    typeof x === 'string' ? [] : [...(match(x) ? [x] : []), ...all(x.children, match)],
  );
export const ofType = (t: Tree[], type: string) => all(t, (e) => e.type === type);
