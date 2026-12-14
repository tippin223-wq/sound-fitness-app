import Image from "next/image";
import { ChevronRight, Droplets, Utensils, X } from "lucide-react";
import { dishTitle, findMealDish, matchingPhotoRecipe } from "@/lib/nutrition/mealDishes";
import { calorieText, proteinText, mealIngredientRows, mealNutrition } from "@/lib/nutrition/mealNutrition";
import { programMeals } from "@/lib/nutrition/programMeals";
import type { ProgramActivity } from "@/lib/programs/types";
import styles from "./PlanCalendar.module.css";

const names = ["Breakfast", "Lunch", "Dinner", "Snack"];
const defaults = ["08:00", "12:00", "18:00", "15:00"];

export function calendarMenu(activities: ProgramActivity[]) {
  const meals = activities.flatMap(activity => {
    if (activity.kind !== "meal") return [];
    return programMeals(activity).map(({ index, text }) => {
      const recipe = findMealDish(text);
      const rows = mealIngredientRows(activity, index, recipe);
      const nutrients = mealNutrition(rows);
      const extra = activity.extraMeals?.[index - 4];
      return {
        key: activity.id + "-" + index,
        name: extra?.type ?? names[index] ?? "Meal",
        time: extra?.time || activity.mealTimes?.[names[index]] || defaults[index] || "16:00",
        title: dishTitle(text),
        image: matchingPhotoRecipe(recipe, rows)?.image,
        calories: nutrients?.calories, protein: nutrients?.protein,
      };
    });
  }).sort((a, b) => a.time.localeCompare(b.time));
  if (!meals.length) return null;
  const total = meals.reduce<number | null>((sum, meal) =>
    sum == null || meal.calories == null ? null : sum + meal.calories, 0);
  const highlight = total == null ? meals[0] : meals.reduce((best, meal) =>
    (meal.calories ?? 0) > (best.calories ?? 0) ? meal : best);
  const protein = meals.reduce<number | null>((sum, meal) =>
    sum == null || meal.protein == null ? null : sum + meal.protein, 0);
  return { meals, highlight, total, protein };
}

type Menu = NonNullable<ReturnType<typeof calendarMenu>>;

function MealPhoto({ meal }: { meal: Menu["highlight"] }) {
  return meal.image
    ? <Image unoptimized className={styles.photo} src={meal.image.src} alt={meal.image.alt} width={100} height={80} />
    : <Utensils aria-hidden="true" className={styles.photo} />;
}

export function MealHighlight({ menu }: { menu: Menu }) {
  const meal = menu.highlight;
  return <div className={styles.highlight}>
    <MealPhoto meal={meal} />
    <div>
      <small>Highlight · {meal.name}</small>
      <strong>{meal.title}</strong>
      <div>{calorieText(meal.calories)} · {proteinText(meal.protein)}</div>
    </div>
  </div>;
}

function Hydration({ activity, waterGoal }: { activity: ProgramActivity; waterGoal?: number }) {
  const saved = activity.hydrationOunces;
  const amount = saved || waterGoal;
  const standard = activity.prescription.startsWith("Follow your saved hydration target");
  return <div className={styles.hydration}>
    <Droplets size={21} aria-hidden="true" />
    <div>
      <strong>{amount && amount > 0
        ? `${saved ? "Daily hydration" : "Linked water goal"} · ${amount} fl oz (${(amount * 0.0295735).toFixed(2)} L)`
        : "Track your fluids"}</strong>
      <div>{standard || !activity.prescription
        ? "Log what you drink throughout the day. Follow your personal fluid guidance and avoid forcing extra water."
        : activity.prescription}</div>
    </div>
  </div>;
}

export function DayMeals({ menu, waterGoal, label, other, onClose, onView }: {
  menu: Menu;
  label: string;
  waterGoal?: number;
  other: ProgramActivity[];
  onClose: () => void;
  onView?: () => void;
}) {
  return <dialog className={styles.meals} aria-label="Meals for the day"
    ref={node => { if (node && !node.open) node.showModal(); }}
    onCancel={event => event.stopPropagation()} onClose={event => { event.stopPropagation(); onClose(); }}>
    <header>
      <div><small>{label}</small><h2>Daily total · {calorieText(menu.total)} · {proteinText(menu.protein)}</h2></div>
      <button type="button" aria-label="Close meals" onClick={e => e.currentTarget.closest("dialog")?.close()}><X /></button>
    </header>
    <div className={styles.list}>
      {menu.meals.map(meal => <div className={styles.entry} data-featured={meal === menu.highlight} key={meal.key}>
        <MealPhoto meal={meal} />
        <div>
          <small>{meal.name} · {meal.time}{meal === menu.highlight && " · Highlight"}</small>
          <strong>{meal.title}</strong>
          <div>{calorieText(meal.calories)} · {proteinText(meal.protein)}</div>
        </div>
      </div>)}
      {other.map(activity => activity.kind === "hydration"
        ? <Hydration key={activity.id} activity={activity} waterGoal={waterGoal} />
        : <p key={activity.id}>{activity.title}</p>)}
    </div>
    <footer>
      <small>{menu.total == null ? "First meal highlighted" : "Highest-calorie meal highlighted"}</small>
      {onView && <button type="button" onClick={onView}>View day <ChevronRight size={16}/></button>}
    </footer>
  </dialog>;
}
