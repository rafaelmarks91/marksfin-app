import { useMemo, useState } from "react";

import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { Modal } from "../../components/Modal";
import type { AccountProfile, Category } from "../../mocks/types";
import {
  useCategoryLinks,
  useCreateCategoryLink,
  useDeleteCategoryLink,
} from "./categoryLinkQueries";
import { describeCategoryLinkHow, describeCategoryLinkWhen } from "./categoryLinks";

interface CategoryLinksModalProps {
  spaceId: string;
  categories: Category[];
  onClose: () => void;
}

export function CategoryLinksModal({ spaceId, categories, onClose }: CategoryLinksModalProps) {
  const linksQuery = useCategoryLinks(spaceId);
  const createLink = useCreateCategoryLink(spaceId);
  const deleteLink = useDeleteCategoryLink(spaceId);

  const [sourceCategoryId, setSourceCategoryId] = useState("");
  const [sourceProfile, setSourceProfile] = useState<AccountProfile>("PJ");
  const [targetCategoryId, setTargetCategoryId] = useState("");
  const [targetProfile, setTargetProfile] = useState<AccountProfile>("PJ");
  const [monthOffset, setMonthOffset] = useState(1);
  const [percentage, setPercentage] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const links = linksQuery.data ?? [];
  // Transferências PJ→PF não participam de regras.
  const ruleCategories = useMemo(
    () => categories.filter((category) => category.type !== "TRANSFER"),
    [categories],
  );

  function resetForm() {
    setSourceCategoryId("");
    setTargetCategoryId("");
    setMonthOffset(1);
    setPercentage("");
  }

  function handleSubmit() {
    setFormError(null);
    if (!sourceCategoryId || !targetCategoryId) {
      setFormError("Escolha a categoria de origem e a de destino.");
      return;
    }
    const normalizedPercentage = percentage.trim().replace(",", ".");
    if (normalizedPercentage && !/^\d+(\.\d{1,2})?$/.test(normalizedPercentage)) {
      setFormError("Informe a alíquota como número, ex.: 6 ou 15,5.");
      return;
    }

    createLink.mutate(
      {
        sourceCategoryId,
        sourceProfile,
        targetCategoryId,
        targetProfile,
        monthOffset,
        defaultPercentage: normalizedPercentage || null,
      },
      {
        onSuccess: resetForm,
        onError: () =>
          setFormError("Não foi possível criar a regra. Confira se a origem já não tem uma regra."),
      },
    );
  }

  return (
    <Modal title="Imposto automático" onClose={onClose}>
      <p className="page-subtitle">
        Um lançamento numa categoria gera outro como % do valor — por exemplo, a receita da PJ gera
        o imposto no mês seguinte. A alíquota é informada uma vez e reaplicada sozinha.
      </p>

      {linksQuery.isLoading ? (
        <EmptyState title="Carregando…" />
      ) : links.length === 0 ? (
        <EmptyState title="Nenhuma regra criada ainda" />
      ) : (
        <ul className="category-links-list">
          {links.map((link) => (
            <li key={link.id} className="category-links-list__item">
              <span>
                {link.sourceCategoryIcon} {link.sourceCategoryName} ({link.sourceProfile}) →{" "}
                {link.targetCategoryIcon} {link.targetCategoryName} ({link.targetProfile})
                <br />
                <span className="page-subtitle">
                  {describeCategoryLinkWhen(link)} · {describeCategoryLinkHow(link)}
                </span>
              </span>
              <Button variant="ghost" onClick={() => deleteLink.mutate(link.id)}>
                Remover
              </Button>
            </li>
          ))}
        </ul>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          handleSubmit();
        }}
      >
        <h3 className="section-title">Nova regra</h3>

        <div className="category-links-form__row">
          <select
            className="field__input"
            value={sourceCategoryId}
            onChange={(event) => setSourceCategoryId(event.target.value)}
            aria-label="Categoria de origem"
          >
            <option value="">Quando lançar em…</option>
            {ruleCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.icon} {category.name}
              </option>
            ))}
          </select>
          <select
            className="field__input"
            value={sourceProfile}
            onChange={(event) => setSourceProfile(event.target.value as AccountProfile)}
            aria-label="Conta de origem"
          >
            <option value="PJ">PJ</option>
            <option value="PF">PF</option>
          </select>
        </div>

        <div className="category-links-form__row">
          <select
            className="field__input"
            value={targetCategoryId}
            onChange={(event) => setTargetCategoryId(event.target.value)}
            aria-label="Categoria de destino"
          >
            <option value="">Gerar em…</option>
            {ruleCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.icon} {category.name}
              </option>
            ))}
          </select>
          <select
            className="field__input"
            value={targetProfile}
            onChange={(event) => setTargetProfile(event.target.value as AccountProfile)}
            aria-label="Conta de destino"
          >
            <option value="PJ">PJ</option>
            <option value="PF">PF</option>
          </select>
        </div>

        <div className="category-links-form__row">
          <select
            className="field__input"
            value={monthOffset}
            onChange={(event) => setMonthOffset(Number(event.target.value))}
            aria-label="Quando lançar"
          >
            <option value={1}>Mês seguinte</option>
            <option value={0}>Mesmo mês</option>
          </select>
          <input
            className="field__input"
            inputMode="decimal"
            placeholder="Alíquota % (ex.: 6)"
            aria-label="Alíquota em %"
            value={percentage}
            onChange={(event) => setPercentage(event.target.value)}
          />
        </div>

        {formError && (
          <p className="field__error" role="alert">
            {formError}
          </p>
        )}

        <Button type="submit" disabled={createLink.isPending}>
          Adicionar regra
        </Button>
      </form>
    </Modal>
  );
}
