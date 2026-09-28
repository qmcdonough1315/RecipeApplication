import { getRecipe } from "@/app/recipes/actions";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RecipeDetail } from "./recipe-detail";

type RecipePageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: RecipePageProps): Promise<Metadata> {
  const { id } = await params;
  const { recipe } = await getRecipe(id);
  return { title: recipe?.title ?? "Recipe" };
}

export default async function RecipePage({ params }: RecipePageProps) {
  const { id } = await params;
  const { recipe, error } = await getRecipe(id);

  if (error) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16">
        <p className="text-sm font-medium text-red-700" role="alert">
          {error}
        </p>
      </main>
    );
  }

  if (!recipe) {
    notFound();
  }

  return <RecipeDetail recipe={recipe} />;
}
