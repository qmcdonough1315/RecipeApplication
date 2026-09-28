import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Weekly Meal Planner",
  description:
    "Plan seven days of meals from your recipe vault, then generate a nutrition report.",
};

export default function MealPlannerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
