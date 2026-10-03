import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Weekly Meal Planner",
  description:
    "Plan Monday through Sunday breakfasts, lunches, dinners, and desserts from your saved recipes.",
};

export default function MealPlannerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
