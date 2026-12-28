import Markdown from "react-markdown";

// Only these Markdown pieces render; anything else (headings, links, images, raw HTML) shows as plain text.
const ALLOWED = ["p", "strong", "em", "ul", "ol", "li", "code", "br"];

// Renders Claude's Markdown answer: bold key figures, short lists, nothing else.
export function AnswerMarkdown({ text }: { text: string }) {
  return (
    <div className="grid gap-2 leading-relaxed">
      <Markdown
        allowedElements={ALLOWED}
        unwrapDisallowed
        components={{
          p: ({ children }) => <p>{children}</p>,
          strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
          em: ({ children }) => <em className="text-muted-foreground not-italic">{children}</em>,
          ul: ({ children }) => <ul className="grid gap-1 pl-1">{children}</ul>,
          ol: ({ children }) => <ol className="grid list-decimal gap-1 pl-5 marker:text-muted-foreground">{children}</ol>,
          li: ({ children }) => (
            <li className="flex gap-2 [ol>&]:list-item [ol>&]:pl-1">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-foreground/40 [ol>li>&]:hidden" />
              <span>{children}</span>
            </li>
          ),
          code: ({ children }) => <code className="rounded-sm bg-background/70 px-1 py-0.5 font-mono text-[0.85em]">{children}</code>,
        }}
      >
        {text}
      </Markdown>
    </div>
  );
}
