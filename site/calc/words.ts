/** The page's sentence with its names and amounts: "{commune}" becomes "Genève". */
export const fill = (sentence: string, words: Record<string, string>) =>
  sentence
    .replace(/\{(\w+)\}/g, (_, key: string) => words[key] ?? '')
    // French: "à Le Chenit" is "au Chenit", "à Les Bois" is "aux Bois".
    .replace(/(^|[ ’])([àÀ]) (Les?) /g, (_, before: string, a: string, article: string) => {
      const joined = article === 'Le' ? 'au' : 'aux';
      return `${before}${a === 'À' ? joined[0]!.toUpperCase() + joined.slice(1) : joined} `;
    });
