import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Add Recipe",
  description:
    "Add a recipe to your vault: paste a link, upload a cookbook photo, or write it by hand.",
};

export default function AddRecipeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
