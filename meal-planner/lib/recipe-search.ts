export function matchesRecipeQuery(
  recipe: { title: string; ingredients: string[] },
  query: string,
) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;

  return (
    recipe.title.toLowerCase().includes(normalized) ||
    recipe.ingredients.some((ing) => ing.toLowerCase().includes(normalized))
  );
}
