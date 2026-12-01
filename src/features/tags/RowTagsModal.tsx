import { useState } from "react";
import { Link } from "react-router-dom";

import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { TagChip } from "../../components/TagChip";
import type { Tag } from "../../mocks/types";

interface RowTagsModalProps {
  rowLabel: string;
  tags: Tag[];
  selectedIds: string[];
  isSubmitting: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (tagIds: string[]) => void;
}

export const MAX_TAGS_PER_ROW = 10;

/** Escolhe as tags de uma linha da planilha. Tag arquivada só aparece se a linha já a tinha. */
export function RowTagsModal({
  rowLabel,
  tags,
  selectedIds,
  isSubmitting,
  error,
  onClose,
  onSubmit,
}: RowTagsModalProps) {
  const [selected, setSelected] = useState(() => new Set(selectedIds));
  const options = tags.filter((tag) => !tag.isArchived || selectedIds.includes(tag.id));
  const tooMany = selected.size > MAX_TAGS_PER_ROW;

  function toggle(tagId: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(tagId)) next.delete(tagId);
      else next.add(tagId);
      return next;
    });
  }

  return (
    <Modal
      title="Tags da linha"
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            disabled={isSubmitting || tooMany}
            onClick={() => onSubmit([...selected])}
          >
            Salvar
          </Button>
        </>
      }
    >
      <p className="page-subtitle">{rowLabel}</p>
      {options.length === 0 ? (
        <p className="page-subtitle">
          Nenhuma tag cadastrada. Crie em <Link to="/categorias">Categorias e tags</Link>.
        </p>
      ) : (
        <div className="row-tags">
          {options.map((tag) => (
            <label className="row-tags__option" key={tag.id}>
              <input
                type="checkbox"
                checked={selected.has(tag.id)}
                onChange={() => toggle(tag.id)}
              />
              <TagChip name={tag.name} color={tag.color} archived={tag.isArchived} />
            </label>
          ))}
        </div>
      )}
      {tooMany && (
        <p className="field__error" role="alert">
          Use no máximo {MAX_TAGS_PER_ROW} tags por linha.
        </p>
      )}
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </Modal>
  );
}
