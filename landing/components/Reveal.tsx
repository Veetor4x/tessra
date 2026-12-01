/** Words rise in one after another (CSS only; reduced-motion safe). */
export function Reveal({ text, delay = 0, className = '' }: { text: string; delay?: number; className?: string }) {
  return (
    <span className={`reveal ${className}`}>
      {text.split(' ').map((w, i, all) => (
        <span key={i} style={{ animationDelay: `${delay + i * 90}ms` }}>
          {w}
          {i < all.length - 1 ? '\u00a0' : null}
        </span>
      ))}
    </span>
  );
}
