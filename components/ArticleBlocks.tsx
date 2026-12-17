import Link from 'next/link';
import type { ReactNode } from 'react';

export type Block =
  | { k: 'h2'; t: string }
  | { k: 'p'; t: string }
  | { k: 'ul'; items: string[] }
  | { k: 'table'; rows: string[][] };

const link =
  'text-ink underline decoration-line underline-offset-2 hover:text-brand-700';

/** Plain text with **bold**, *italic* and [text](url) only. Internal links start with "/". */
export function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*|\[(.+?)\]\((.+?)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(<strong key={i++}>{m[1]}</strong>);
    else if (m[2]) out.push(<em key={i++}>{m[2]}</em>);
    else if (m[4].startsWith('/'))
      out.push(
        <Link key={i++} href={m[4]} className={link}>
          {m[3]}
        </Link>
      );
    else
      out.push(
        <a
          key={i++}
          href={m[4]}
          className={link}
          target="_blank"
          rel="noopener noreferrer"
        >
          {m[3]}
        </a>
      );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function ArticleBlocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="mt-8 space-y-4 text-base leading-relaxed text-ink-muted">
      {blocks.map((b, n) => {
        if (b.k === 'h2')
          return (
            <h2 key={n} className="pt-4 text-xl font-semibold text-ink">
              {b.t}
            </h2>
          );
        if (b.k === 'p') return <p key={n}>{inline(b.t)}</p>;
        if (b.k === 'ul')
          return (
            <ul key={n} className="list-disc space-y-2 pl-5">
              {b.items.map((it) => (
                <li key={it}>{inline(it)}</li>
              ))}
            </ul>
          );
        return (
          <table
            key={n}
            className="w-full border-collapse text-left text-sm text-ink"
          >
            <thead>
              <tr>
                {b.rows[0].map((c) => (
                  <th
                    key={c}
                    className="border-b border-line py-2 pr-4 font-semibold"
                  >
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.slice(1).map((r) => (
                <tr key={r[0]}>
                  {r.map((c) => (
                    <td key={c} className="border-b border-line py-2 pr-4">
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        );
      })}
    </div>
  );
}
