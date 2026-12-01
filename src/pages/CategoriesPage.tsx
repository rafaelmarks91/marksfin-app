import { Badge } from "../components/Badge";
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { TagChip } from "../components/TagChip";
import { mockCategories, mockTags } from "../mocks/data";
import type { Category } from "../mocks/types";

function CategoryList({ categories }: { categories: Category[] }) {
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
            <span>{category.name}</span>
          </div>
          {category.isArchived && <Badge tone="neutral">Arquivada</Badge>}
        </div>
      ))}
    </Card>
  );
}

export function CategoriesPage() {
  const income = mockCategories.filter((category) => category.type === "INCOME");
  const expense = mockCategories.filter((category) => category.type === "EXPENSE");

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Categorias</h1>
          <p className="page-subtitle">
            Organize receitas e despesas por categoria e agrupe lançamentos com tags.
          </p>
        </div>
        <Button variant="secondary" disabled>
          Nova categoria
        </Button>
      </div>

      <div className="grid-2">
        <div className="section">
          <h2 className="section-title">Receitas</h2>
          <CategoryList categories={income} />
        </div>
        <div className="section">
          <h2 className="section-title">Despesas</h2>
          <CategoryList categories={expense} />
        </div>
      </div>

      <div className="section">
        <div className="page-header">
          <div>
            <h2 className="section-title">Tags</h2>
            <p className="page-subtitle">
              Agrupamentos livres, como “Cartão de crédito”: um lançamento pode ter várias tags, de
              qualquer categoria ou conta.
            </p>
          </div>
          <Button variant="secondary" disabled>
            Nova tag
          </Button>
        </div>
        <Card>
          {mockTags.map((tag) => (
            <div className="category-row" key={tag.id}>
              <TagChip name={tag.name} color={tag.color} archived={tag.isArchived} />
              <div className="category-row__info">
                <span className="page-subtitle">
                  {tag.transactionsCount}{" "}
                  {tag.transactionsCount === 1 ? "lançamento" : "lançamentos"}
                </span>
                {tag.isArchived && <Badge tone="neutral">Arquivada</Badge>}
              </div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}
