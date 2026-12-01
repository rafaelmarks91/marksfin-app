interface TagChipProps {
  name: string;
  color: string;
  archived?: boolean;
}

/** Etiqueta de uma tag de lançamento: ponto na cor da tag + nome. */
export function TagChip({ name, color, archived = false }: TagChipProps) {
  return (
    <span className={archived ? "tag-chip tag-chip--archived" : "tag-chip"}>
      <span className="tag-chip__dot" style={{ background: color }} aria-hidden="true" />
      {name}
    </span>
  );
}
