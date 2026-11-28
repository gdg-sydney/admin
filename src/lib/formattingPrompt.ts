// The formatting the proposal text boxes accept, written once. Everything that tells people or
// agents about it builds from FORMATTING_RULES: the "Formatting" tooltip under each box, the
// prompt behind "Copy a prompt to format this with your AI tool", and, on gdgsydney.com, the
// /speak page's WebMCP tool description and /llms.txt. markdownText.ts parses more than this
// (numbered lists, italics, code), but these are the parts we promise.
//
// This file is identical in the gdg-sydney repo (the speak page) and the devfest-sydney repo
// (src/components/FormattingHelp.tsx): change both together. src/lib/formatting.test.ts checks it.

export interface FormattingRule {
  /** What to type, as the tooltip shows it. */
  example: string;
  /** For a rule that applies to a whole line, the characters the line starts with. */
  lineStart?: string;
  /** What it makes, as a noun phrase: "a heading". */
  makes: string;
}

export const FORMATTING_RULES: readonly FormattingRule[] = [
  { example: '## Heading', lineStart: '## ', makes: 'a heading' },
  { example: '- item', lineStart: '- ', makes: 'a bullet point' },
  { example: '**words**', makes: 'bold text' },
  { example: '[text](https://…)', makes: 'a link' },
];

/** Each rule as a phrase, "a line starting with "## " is a heading", with `quote` around what to type. */
export function formattingRulePhrases(quote: (syntax: string) => string = (syntax) => `"${syntax}"`): string[] {
  return FORMATTING_RULES.map(({ example, lineStart, makes }) =>
    lineStart ? `a line starting with ${quote(lineStart)} is ${makes}` : `${quote(example)} is ${makes}`,
  );
}

// The prompt asks the speaker's own AI tool to put the box's text (or a placeholder, if it's
// empty) into this formatting. It carries the rules itself rather than linking to them, so it
// works in tools that can't fetch a URL.
export function formattingPrompt(label: string, text: string): string {
  const rules = formattingRulePhrases().map((phrase) => `- ${phrase[0].toUpperCase()}${phrase.slice(1)}\n`);
  return (
    `Reformat my ${label} for a talk proposal form. The form supports only this formatting:\n` +
    rules.join('') +
    '\n' +
    'Keep my wording and meaning, and fix only the formatting. Use bullets where I list things, ' +
    'and headings only to split a longer text into parts. ' +
    'Do not add tables, emoji or any other Markdown. ' +
    'Reply with only the reformatted text, ready to paste back into the form.\n\n' +
    `My ${label}:\n${text.trim() || '[paste it here]'}`
  );
}
