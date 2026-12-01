import { useMemo, useState } from "react";

import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { EmptyState } from "../components/EmptyState";
import { CATEGORY_ICON_OPTIONS } from "../components/categoryIcons";
import { IconPicker } from "../components/IconPicker";
import { Modal } from "../components/Modal";
import { Tabs } from "../components/Tabs";
import { useAuth } from "../features/auth/AuthContext";
import { TagsSection } from "../features/tags/TagsSection";
import { useCategoryLinks } from "../features/finance/categoryLinkQueries";
import { describeCategoryLinkTarget } from "../features/finance/categoryLinks";
import {
  useCategories,
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from "../features/finance/queries";
import { ApiError } from "../lib/api";
import type { Category, CategoryType } from "../mocks/types";

const categoryTypeOptions: { value: CategoryType; label: string }[] = [
  { value: "EXPENSE", label: "Despesa" },
  { value: "INCOME", label: "Receita" },
  { value: "TRANSFER", label: "Transferência PJ→PF" },
];

const categoryTypeHint: Record<CategoryType, string> = {
  EXPENSE: "Ex.: imposto, contador e prestadores (PJ); IPTU, cartões, água e luz (PF).",
  INCOME: "Ex.: prestação de serviços recebida pela PJ.",
  TRANSFER:
    "Ex.: pró-labore, antecipação de lucros. É lançada na planilha PJ e entra sozinha como recebimento na PF.",
};

interface CategoryFormInput {
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
}

interface CategoryModalProps {
  /** Ausente = criar; presente = editar (o tipo não muda). */
  category?: Category;
  onClose: () => void;
  onSubmit: (input: CategoryFormInput) => void;
  isSubmitting: boolean;
  error: string | null;
}

const DEFAULT_COLOR = "#00a99d";

function CategoryModal({ category, onClose, onSubmit, isSubmitting, error }: CategoryModalProps) {
  const isEditing = Boolean(category);
  const [name, setName] = useState(category?.name ?? "");
  const [type, setType] = useState<CategoryType>(category?.type ?? "EXPENSE");
  const [icon, setIcon] = useState(category?.icon || CATEGORY_ICON_OPTIONS[0]);
  const [color, setColor] = useState(category?.color || DEFAULT_COLOR);
  const [localError, setLocalError] = useState<string | null>(null);

  function handleSubmit() {
    if (!name.trim()) {
      setLocalError("Informe o nome da categoria.");
      return;
    }
    setLocalError(null);
    onSubmit({ name: name.trim(), type, icon, color });
  }

  const typeLabel = categoryTypeOptions.find((option) => option.value === type)?.label;

  return (
    <Modal
      title={isEditing ? "Editar categoria" : "Nova categoria"}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={isSubmitting}>
            {isEditing ? "Salvar" : "Criar categoria"}
          </Button>
        </>
      }
    >
      {isEditing ? (
        <p className="page-subtitle">
          Tipo: <strong>{typeLabel}</strong>. O tipo não muda depois de criada — para trocar, crie
          outra categoria.
        </p>
      ) : (
        <>
          <Tabs
            items={categoryTypeOptions}
            value={type}
            onChange={setType}
            label="Tipo da categoria"
          />
          <p className="page-subtitle">{categoryTypeHint[type]}</p>
        </>
      )}

      <input
        className="field__input"
        placeholder="Nome da categoria"
        value={name}
        onChange={(event) => setName(event.target.value)}
        aria-label="Nome da categoria"
        autoFocus
      />

      <div>
        <p className="field__label">Ícone</p>
        <IconPicker value={icon} onChange={setIcon} />
      </div>

      <label className="category-color">
        <span className="field__label">Cor</span>
        <input
          className="field__input category-color__input"
          type="color"
          value={color}
          onChange={(event) => setColor(event.target.value)}
          aria-label="Cor da categoria"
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

interface DeleteCategoryModalProps {
  category: Category;
  /** A API avisou que há valores lançados: pede a segunda confirmação. */
  inUse: boolean;
  isDeleting: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
}

function DeleteCategoryModal({
  category,
  inUse,
  isDeleting,
  error,
  onClose,
  onConfirm,
}: DeleteCategoryModalProps) {
  return (
    <Modal
      title="Excluir categoria"
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={isDeleting}>
            {inUse ? "Excluir mesmo assim" : "Excluir"}
          </Button>
        </>
      }
    >
      <p>
        Excluir{" "}
        <strong>
          {category.icon} {category.name}
        </strong>
        ? As linhas dela na planilha e as regras ligadas a ela também serão removidas.
      </p>
      {inUse && (
        <p className="field__error" role="alert">
          Esta categoria já tem valores lançados na planilha. Excluir apaga esses valores e os
          valores gerados por regras a partir deles. Não dá para desfazer.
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

function CategoryList({
  categories,
  ruleDescriptionsByCategory,
  onEdit,
  onDelete,
}: {
  categories: Category[];
  ruleDescriptionsByCategory: Map<string, string[]>;
  /** Ausentes quando o usuário não pode editar (só OWNER). */
  onEdit?: (category: Category) => void;
  onDelete?: (category: Category) => void;
}) {
  if (categories.length === 0) {
    return (
      <Card>
        <EmptyState title="Nenhuma categoria ainda" />
      </Card>
    );
  }

  return (
    <Card>
      {categories.map((category) => (
        <div className="category-row" key={category.id}>
          <div className="category-row__info">
            <span
              className="category-row__icon"
              style={{ background: `${category.color}22` }}
              aria-hidden="true"
            >
              {category.icon}
            </span>
            <div>
              <div>{category.name}</div>
              {ruleDescriptionsByCategory.get(category.id)?.map((description) => (
                <p className="page-subtitle category-row__rule" key={description}>
                  {description}
                </p>
              ))}
            </div>
          </div>
          <div className="category-row__actions">
            {category.isArchived && <Badge tone="neutral">Arquivada</Badge>}
            {onEdit && (
              <button
                type="button"
                className="icon-button"
                aria-label={`Editar ${category.name}`}
                title="Editar"
                onClick={() => onEdit(category)}
              >
                ✏️
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                className="icon-button"
                aria-label={`Excluir ${category.name}`}
                title="Excluir"
                onClick={() => onDelete(category)}
              >
                🗑️
              </button>
            )}
          </div>
        </div>
      ))}
    </Card>
  );
}

export function CategoriesPage() {
  const { spaceId, role } = useAuth();
  const canEdit = role === "OWNER";

  const [isCreating, setIsCreating] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [deleteInUse, setDeleteInUse] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const categoriesQuery = useCategories(spaceId);
  const categoryLinksQuery = useCategoryLinks(spaceId);
  const createCategory = useCreateCategory(spaceId);
  const updateCategory = useUpdateCategory(spaceId);
  const deleteCategory = useDeleteCategory(spaceId);

  function closeForm() {
    setIsCreating(false);
    setEditing(null);
    setFormError(null);
  }

  function formErrorMessage(error: unknown) {
    return error instanceof ApiError && error.code === "CATEGORIA_DUPLICADA"
      ? "Já existe uma categoria com este nome e tipo."
      : "Não foi possível salvar a categoria. Tente novamente.";
  }

  function handleFormSubmit(input: CategoryFormInput) {
    if (editing) {
      updateCategory.mutate(
        { id: editing.id, name: input.name, icon: input.icon, color: input.color },
        { onSuccess: closeForm, onError: (error) => setFormError(formErrorMessage(error)) },
      );
    } else {
      createCategory.mutate(input, {
        onSuccess: closeForm,
        onError: (error) => setFormError(formErrorMessage(error)),
      });
    }
  }

  function closeDelete() {
    setDeleting(null);
    setDeleteInUse(false);
    setDeleteError(null);
  }

  function handleDeleteConfirm() {
    if (!deleting) return;
    deleteCategory.mutate(
      { id: deleting.id, confirm: deleteInUse },
      {
        onSuccess: closeDelete,
        onError: (error) => {
          if (error instanceof ApiError && error.code === "CATEGORIA_EM_USO") {
            setDeleteInUse(true);
            setDeleteError(null);
          } else {
            setDeleteError("Não foi possível excluir a categoria. Tente novamente.");
          }
        },
      },
    );
  }

  const listActions = canEdit
    ? {
        onEdit: (category: Category) => {
          setFormError(null);
          setEditing(category);
        },
        onDelete: (category: Category) => {
          setDeleteInUse(false);
          setDeleteError(null);
          setDeleting(category);
        },
      }
    : {};

  const categories = useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data]);
  const categoryLinks = useMemo(() => categoryLinksQuery.data ?? [], [categoryLinksQuery.data]);

  const income = useMemo(
    () => categories.filter((category) => category.type === "INCOME"),
    [categories],
  );
  const expense = useMemo(
    () => categories.filter((category) => category.type === "EXPENSE"),
    [categories],
  );
  const transfer = useMemo(
    () => categories.filter((category) => category.type === "TRANSFER"),
    [categories],
  );

  const ruleDescriptionsByCategory = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const link of categoryLinks) {
      const list = map.get(link.sourceCategoryId) ?? [];
      list.push(describeCategoryLinkTarget(link));
      map.set(link.sourceCategoryId, list);
    }
    return map;
  }, [categoryLinks]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Categorias e tags</h1>
          <p className="page-subtitle">
            Receitas, despesas e transferências da PJ para a PF, e as tags que agrupam linhas da
            planilha.
          </p>
        </div>
        {canEdit && <Button onClick={() => setIsCreating(true)}>+ Nova categoria</Button>}
      </div>

      <div className="grid-3">
        <div className="section">
          <h2 className="section-title">Receitas</h2>
          <CategoryList
            categories={income}
            ruleDescriptionsByCategory={ruleDescriptionsByCategory}
            {...listActions}
          />
        </div>
        <div className="section">
          <h2 className="section-title">Despesas</h2>
          <CategoryList
            categories={expense}
            ruleDescriptionsByCategory={ruleDescriptionsByCategory}
            {...listActions}
          />
        </div>
        <div className="section">
          <h2 className="section-title">Transferências PJ→PF</h2>
          <CategoryList
            categories={transfer}
            ruleDescriptionsByCategory={ruleDescriptionsByCategory}
            {...listActions}
          />
        </div>
      </div>

      <TagsSection spaceId={spaceId} canEdit={canEdit} />

      {(isCreating || editing) && (
        <CategoryModal
          key={editing?.id ?? "new"}
          category={editing ?? undefined}
          isSubmitting={createCategory.isPending || updateCategory.isPending}
          error={formError}
          onClose={closeForm}
          onSubmit={handleFormSubmit}
        />
      )}

      {deleting && (
        <DeleteCategoryModal
          category={deleting}
          inUse={deleteInUse}
          isDeleting={deleteCategory.isPending}
          error={deleteError}
          onClose={closeDelete}
          onConfirm={handleDeleteConfirm}
        />
      )}
    </div>
  );
}
