import { useState } from "react";

import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { Modal } from "../../components/Modal";
import { TagChip } from "../../components/TagChip";
import { ApiError } from "../../lib/api";
import type { Tag } from "../../mocks/types";
import { useArchiveTag, useCreateTag, useTags, useUpdateTag } from "./tagQueries";

const DEFAULT_TAG_COLOR = "#5b5fef";

interface TagModalProps {
  tag?: Tag;
  isSubmitting: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (input: { name: string; color: string }) => void;
}

function TagModal({ tag, isSubmitting, error, onClose, onSubmit }: TagModalProps) {
  const [name, setName] = useState(tag?.name ?? "");
  const [color, setColor] = useState(tag?.color.toLowerCase() ?? DEFAULT_TAG_COLOR);
  const [localError, setLocalError] = useState<string | null>(null);

  function handleSubmit() {
    if (!name.trim()) {
      setLocalError("Informe o nome da tag.");
      return;
    }
    setLocalError(null);
    onSubmit({ name: name.trim(), color });
  }

  return (
    <Modal
      title={tag ? "Editar tag" : "Nova tag"}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={isSubmitting}>
            {tag ? "Salvar" : "Criar tag"}
          </Button>
        </>
      }
    >
      <p className="page-subtitle">
        Junta linhas da planilha de categorias diferentes — por exemplo, todas as despesas pagas no
        cartão de crédito.
      </p>
      <input
        className="field__input"
        placeholder="Nome da tag"
        maxLength={40}
        value={name}
        onChange={(event) => setName(event.target.value)}
        aria-label="Nome da tag"
        autoFocus
      />
      <label className="category-color">
        <span className="field__label">Cor</span>
        <input
          className="field__input category-color__input"
          type="color"
          value={color}
          onChange={(event) => setColor(event.target.value)}
          aria-label="Cor da tag"
        />
      </label>
      {(localError || error) && (
        <p className="field__error" role="alert">
          {localError ?? error}
        </p>
      )}
    </Modal>
  );
}

function rowsLabel(count: number): string {
  if (count === 0) return "Nenhuma linha marcada";
  return `${count} linha${count === 1 ? "" : "s"} da planilha`;
}

/** Cadastro de tags da planilha, na tela de Categorias. */
export function TagsSection({ spaceId, canEdit }: { spaceId: string | null; canEdit: boolean }) {
  const tagsQuery = useTags(spaceId);
  const createTag = useCreateTag(spaceId);
  const updateTag = useUpdateTag(spaceId);
  const archiveTag = useArchiveTag(spaceId);

  const [isCreating, setIsCreating] = useState(false);
  const [editing, setEditing] = useState<Tag | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const tags = tagsQuery.data ?? [];

  function closeForm() {
    setIsCreating(false);
    setEditing(null);
    setFormError(null);
  }

  function handleSubmit(input: { name: string; color: string }) {
    const onError = (error: unknown) =>
      setFormError(error instanceof ApiError ? error.message : "Não foi possível salvar a tag.");
    if (editing) {
      updateTag.mutate({ id: editing.id, ...input }, { onSuccess: closeForm, onError });
    } else {
      createTag.mutate(input, { onSuccess: closeForm, onError });
    }
  }

  return (
    <div className="section">
      <div className="tags-section__header">
        <div>
          <h2 className="section-title">Tags da planilha</h2>
          <p className="page-subtitle">
            Marque linhas de Lançamentos para ver o total do mês por tag.
          </p>
        </div>
        {canEdit && (
          <Button variant="secondary" onClick={() => setIsCreating(true)}>
            + Nova tag
          </Button>
        )}
      </div>

      <Card>
        {tagsQuery.isLoading ? (
          <p className="page-subtitle">Carregando tags…</p>
        ) : tags.length === 0 ? (
          <EmptyState
            title="Nenhuma tag ainda"
            description="Crie uma tag como “Cartão de crédito” e marque as linhas na planilha."
          />
        ) : (
          tags.map((tag) => (
            <div className="category-row" key={tag.id}>
              <div className="category-row__info">
                <div>
                  <TagChip name={tag.name} color={tag.color} archived={tag.isArchived} />
                  <p className="page-subtitle category-row__rule">{rowsLabel(tag.rowsCount)}</p>
                </div>
              </div>
              <div className="category-row__actions">
                {tag.isArchived && <Badge tone="neutral">Arquivada</Badge>}
                {canEdit && (
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Editar ${tag.name}`}
                    title="Editar"
                    onClick={() => setEditing(tag)}
                  >
                    ✏️
                  </button>
                )}
                {canEdit &&
                  (tag.isArchived ? (
                    <Button
                      variant="ghost"
                      onClick={() => updateTag.mutate({ id: tag.id, isArchived: false })}
                    >
                      Reativar
                    </Button>
                  ) : (
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Arquivar ${tag.name}`}
                      title="Arquivar (as linhas continuam marcadas)"
                      onClick={() => archiveTag.mutate(tag.id)}
                    >
                      🗄️
                    </button>
                  ))}
              </div>
            </div>
          ))
        )}
      </Card>

      {(isCreating || editing) && (
        <TagModal
          key={editing?.id ?? "new"}
          tag={editing ?? undefined}
          isSubmitting={createTag.isPending || updateTag.isPending}
          error={formError}
          onClose={closeForm}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  );
}
