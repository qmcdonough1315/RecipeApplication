import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Recipes",
  description: "Browse and delete recipes saved to your vault.",
};

export default function RecipesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
