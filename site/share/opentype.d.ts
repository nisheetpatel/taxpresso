/** The two calls the share pictures make (opentype.js ships no types). */
declare module 'opentype.js' {
  interface Options {
    letterSpacing?: number;
  }
  export interface Font {
    getAdvanceWidth(text: string, size: number, options?: Options): number;
    getPath(
      text: string,
      x: number,
      y: number,
      size: number,
      options?: Options,
    ): { toPathData(decimals?: number): string };
  }
  const opentype: { parse(file: ArrayBuffer): Font };
  export default opentype;
}
