import type { AccountProfile } from "../../mocks/types";

export interface CategoryLink {
  id: string;
  sourceCategoryId: string;
  sourceProfile: AccountProfile;
  sourceCategoryName: string;
  sourceCategoryIcon: string | null;
  targetCategoryId: string;
  targetProfile: AccountProfile;
  targetCategoryName: string;
  targetCategoryIcon: string | null;
  monthOffset: number;
  defaultPercentage: string | null;
}

const monthOffsetLabel: Record<number, string> = {
  0: "mesmo mês",
  1: "mês seguinte",
};

export function describeCategoryLinkWhen(link: CategoryLink): string {
  return monthOffsetLabel[link.monthOffset] ?? `+${link.monthOffset} meses`;
}

export function describeCategoryLinkHow(link: CategoryLink): string {
  return link.defaultPercentage
    ? `${link.defaultPercentage.replace(/\.00$/, "")}% do valor`
    : "alíquota perguntada no primeiro lançamento";
}

/** Resumo de uma regra do ponto de vista da categoria de origem — usado na listagem de Categorias. */
export function describeCategoryLinkTarget(link: CategoryLink): string {
  return `→ ${link.targetCategoryIcon ?? ""} ${link.targetCategoryName} (${link.targetProfile}) · ${describeCategoryLinkWhen(link)} · ${describeCategoryLinkHow(link)}`;
}
