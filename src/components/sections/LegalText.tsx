import Link from "next/link";
import type { ReactNode } from "react";

/*
 * The light markup of the legal documents, written in the admin:
 * a blank line starts a new block; "- " lines are a list; "a | b" lines are a table whose first row is the header;
 * **bold**; [text](address); {{English text}} keeps an English phrase in its place inside a Hebrew sentence;
 * `code` shows an address or a technical name left to right.
 * Only addresses on this site or https links are made into links. A link label with no Hebrew is kept in place by itself.
 */

const TOKEN = /\*\*(.+?)\*\*|\{\{(.+?)\}\}|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;
const HEBREW = /[֐-׿]/;

const english = (text: string, key?: number) => <bdi key={key} dir="ltr" lang="en">{text}</bdi>;
const label = (text: string) => (HEBREW.test(text) ? text : english(text));

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const at = match.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    const [, bold, phrase, code, name, href] = match;
    if (bold !== undefined) {
      out.push(<strong key={at}>{bold}</strong>);
    } else if (phrase !== undefined) {
      out.push(english(phrase, at));
    } else if (code !== undefined) {
      out.push(<code key={at} dir="ltr">{code}</code>);
    } else if (href.startsWith("/") && !href.startsWith("//")) {
      out.push(<Link key={at} href={href}>{label(name)}</Link>);
    } else if (/^https:\/\//.test(href)) {
      out.push(<a key={at} href={href} target="_blank" rel="noopener noreferrer">{label(name)}<span className="sr-only"> (נפתח בלשונית חדשה)</span></a>);
    } else {
      out.push(<span key={at}>{label(name)}</span>);
    }
    last = at + match[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function LegalText({ text }: { text: string }) {
  const blocks = text.split(/\n\s*\n/).map((block) => block.trim()).filter(Boolean);
  return (
    <>
      {blocks.map((block, index) => {
        const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
        if (lines.every((line) => line.startsWith("- "))) {
          return <ul key={index}>{lines.map((line, at) => <li key={at}>{inline(line.slice(2))}</li>)}</ul>;
        }
        if (lines.length > 1 && lines.every((line) => line.includes(" | "))) {
          const [head, ...rows] = lines.map((line) => line.split(" | "));
          return (
            <table key={index}>
              <thead><tr>{head.map((cell, at) => <th key={at} scope="col">{inline(cell)}</th>)}</tr></thead>
              <tbody>
                {rows.map((row, at) => (
                  <tr key={at}>{row.map((cell, col) => (col === 0 ? <th key={col} scope="row">{inline(cell)}</th> : <td key={col}>{inline(cell)}</td>))}</tr>
                ))}
              </tbody>
            </table>
          );
        }
        return <p key={index}>{inline(lines.join(" "))}</p>;
      })}
    </>
  );
}
