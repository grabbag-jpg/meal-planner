const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;
const SPOONACULAR_API_KEY = process.env.SPOONACULAR_API_KEY;
const SPOONACULAR_BASE_URL = 'https://api.spoonacular.com';

app.use(cors());
app.use(express.json());

// Helper to fetch from Spoonacular
async function spoonacularFetch(endpoint, params = {}) {
  const url = new URL(`${SPOONACULAR_BASE_URL}${endpoint}`);
  url.searchParams.append('apiKey', SPOONACULAR_API_KEY);
  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.append(key, value);
  });

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw new Error(`Spoonacular API error: ${response.status}`);
  }
  return response.json();
}

// Calculate difficulty based on ready time and ingredients
function getDifficulty(readyInMinutes, ingredientCount) {
  if (readyInMinutes <= 20 && ingredientCount <= 8) return 'Easy';
  if (readyInMinutes <= 35 && ingredientCount <= 12) return 'Medium';
  return 'Hard';
}

// Format recipe with all needed info
function formatRecipe(recipe) {
  const nutrients = recipe.nutrition?.nutrients || [];
  const findNutrient = (name) => {
    const n = nutrients.find(n => n.name === name);
    return n ? Math.round(n.amount) : 0;
  };

  const ingredientCount = recipe.extendedIngredients?.length || 0;
  const readyInMinutes = recipe.readyInMinutes || 30;

  // Extract ingredients for grocery list
  const ingredients = (recipe.extendedIngredients || []).map(ing => ({
    id: ing.id,
    name: ing.name,
    amount: ing.amount,
    unit: ing.unit,
    original: ing.original,
    aisle: ing.aisle || 'Other'
  }));

  return {
    id: recipe.id,
    name: recipe.title,
    image: recipe.image,
    readyInMinutes,
    prepMinutes: recipe.preparationMinutes || Math.round(readyInMinutes * 0.3),
    cookMinutes: recipe.cookingMinutes || Math.round(readyInMinutes * 0.7),
    servings: recipe.servings || 1,
    ingredientCount,
    ingredients,
    difficulty: getDifficulty(readyInMinutes, ingredientCount),
    calories: findNutrient('Calories'),
    protein: findNutrient('Protein'),
    carbs: findNutrient('Carbohydrates'),
    fat: findNutrient('Fat'),
    estimatedCost: recipe.pricePerServing ? (recipe.pricePerServing / 100).toFixed(2) : '0.00'
  };
}

// Get simple recipes for a meal type
async function getSimpleRecipes(mealType, targetCalories, count = 5) {
  const calorieRanges = {
    breakfast: { min: targetCalories * 0.2, max: targetCalories * 0.3 },
    lunch: { min: targetCalories * 0.3, max: targetCalories * 0.4 },
    dinner: { min: targetCalories * 0.35, max: targetCalories * 0.45 }
  };

  const range = calorieRanges[mealType] || { min: 300, max: 600 };

  const data = await spoonacularFetch('/recipes/complexSearch', {
    type: mealType === 'breakfast' ? 'breakfast' : 'main course',
    maxReadyTime: 35,
    minCalories: Math.round(range.min),
    maxCalories: Math.round(range.max),
    number: count,
    addRecipeNutrition: true,
    addRecipeInformation: true,
    fillIngredients: true,
    sort: 'popularity',
    instructionsRequired: true
  });

  return data.results || [];
}

// Generate a single day's meals
async function generateDayMeals(targetCalories, breakfastPool, lunchPool, dinnerPool) {
  const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

  const meals = [
    breakfastPool.length ? formatRecipe(pickRandom(breakfastPool)) : null,
    lunchPool.length ? formatRecipe(pickRandom(lunchPool)) : null,
    dinnerPool.length ? formatRecipe(pickRandom(dinnerPool)) : null
  ].filter(Boolean);

  const totals = meals.reduce((acc, meal) => ({
    calories: acc.calories + meal.calories,
    protein: acc.protein + meal.protein,
    carbs: acc.carbs + meal.carbs,
    fat: acc.fat + meal.fat,
    estimatedCost: acc.estimatedCost + parseFloat(meal.estimatedCost)
  }), { calories: 0, protein: 0, carbs: 0, fat: 0, estimatedCost: 0 });

  return { meals, totals };
}

// Generate a meal plan for one day with simple meals
app.get('/api/meal-plan', async (req, res) => {
  try {
    const targetCalories = parseInt(req.query.calories) || 2000;

    const [breakfastRecipes, lunchRecipes, dinnerRecipes] = await Promise.all([
      getSimpleRecipes('breakfast', targetCalories, 5),
      getSimpleRecipes('lunch', targetCalories, 5),
      getSimpleRecipes('dinner', targetCalories, 5)
    ]);

    const { meals, totals } = await generateDayMeals(
      targetCalories, breakfastRecipes, lunchRecipes, dinnerRecipes
    );

    res.json({
      date: new Date().toISOString().split('T')[0],
      meals,
      totals: {
        ...totals,
        estimatedCost: totals.estimatedCost.toFixed(2)
      }
    });
  } catch (error) {
    console.error('Error generating meal plan:', error);
    res.status(500).json({ error: 'Failed to generate meal plan' });
  }
});

// Generate a weekly meal plan
app.get('/api/meal-plan/week', async (req, res) => {
  try {
    const targetCalories = parseInt(req.query.calories) || 2000;

    // Fetch larger pools to have variety across the week
    const [breakfastRecipes, lunchRecipes, dinnerRecipes] = await Promise.all([
      getSimpleRecipes('breakfast', targetCalories, 10),
      getSimpleRecipes('lunch', targetCalories, 10),
      getSimpleRecipes('dinner', targetCalories, 10)
    ]);

    const days = [];
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay()); // Start from Sunday

    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);

      const { meals, totals } = await generateDayMeals(
        targetCalories, breakfastRecipes, lunchRecipes, dinnerRecipes
      );

      days.push({
        dayName: dayNames[i],
        date: date.toISOString().split('T')[0],
        meals,
        totals: {
          ...totals,
          estimatedCost: totals.estimatedCost.toFixed(2)
        }
      });
    }

    // Calculate week totals
    const weekTotals = days.reduce((acc, day) => ({
      calories: acc.calories + day.totals.calories,
      protein: acc.protein + day.totals.protein,
      carbs: acc.carbs + day.totals.carbs,
      fat: acc.fat + day.totals.fat,
      estimatedCost: acc.estimatedCost + parseFloat(day.totals.estimatedCost)
    }), { calories: 0, protein: 0, carbs: 0, fat: 0, estimatedCost: 0 });

    res.json({
      weekStarting: startOfWeek.toISOString().split('T')[0],
      days,
      weekTotals: {
        ...weekTotals,
        estimatedCost: weekTotals.estimatedCost.toFixed(2),
        avgCaloriesPerDay: Math.round(weekTotals.calories / 7),
        avgProteinPerDay: Math.round(weekTotals.protein / 7)
      }
    });
  } catch (error) {
    console.error('Error generating weekly meal plan:', error);
    res.status(500).json({ error: 'Failed to generate weekly meal plan' });
  }
});

// Generate grocery list from a weekly meal plan
app.post('/api/grocery-list', async (req, res) => {
  try {
    const { days } = req.body; // Expects the days array from weekly meal plan

    if (!days || !Array.isArray(days)) {
      return res.status(400).json({ error: 'Days array is required' });
    }

    // Collect all ingredients from all meals
    const allIngredients = [];
    days.forEach(day => {
      day.meals.forEach(meal => {
        if (meal.ingredients) {
          meal.ingredients.forEach(ing => {
            allIngredients.push({
              ...ing,
              fromRecipe: meal.name
            });
          });
        }
      });
    });

    // Group and combine ingredients by name
    const ingredientMap = new Map();
    allIngredients.forEach(ing => {
      const key = ing.name.toLowerCase();
      if (ingredientMap.has(key)) {
        const existing = ingredientMap.get(key);
        // Try to combine amounts if same unit
        if (existing.unit === ing.unit) {
          existing.amount += ing.amount;
        }
        existing.recipes.push(ing.fromRecipe);
      } else {
        ingredientMap.set(key, {
          id: ing.id,
          name: ing.name,
          amount: ing.amount,
          unit: ing.unit,
          aisle: ing.aisle,
          recipes: [ing.fromRecipe],
          checked: false
        });
      }
    });

    // Convert to array and group by aisle
    const ingredients = Array.from(ingredientMap.values());
    const byAisle = {};
    ingredients.forEach(ing => {
      const aisle = ing.aisle || 'Other';
      if (!byAisle[aisle]) {
        byAisle[aisle] = [];
      }
      byAisle[aisle].push(ing);
    });

    // Sort aisles alphabetically, but put common ones first
    const aisleOrder = ['Produce', 'Meat', 'Seafood', 'Dairy', 'Bakery', 'Frozen', 'Canned', 'Pasta and Rice', 'Spices and Seasonings'];
    const sortedAisles = Object.keys(byAisle).sort((a, b) => {
      const aIndex = aisleOrder.indexOf(a);
      const bIndex = aisleOrder.indexOf(b);
      if (aIndex === -1 && bIndex === -1) return a.localeCompare(b);
      if (aIndex === -1) return 1;
      if (bIndex === -1) return -1;
      return aIndex - bIndex;
    });

    const groceryList = sortedAisles.map(aisle => ({
      aisle,
      items: byAisle[aisle].sort((a, b) => a.name.localeCompare(b.name))
    }));

    res.json({
      totalItems: ingredients.length,
      groceryList
    });
  } catch (error) {
    console.error('Error generating grocery list:', error);
    res.status(500).json({ error: 'Failed to generate grocery list' });
  }
});

// Get meal prep suggestions (batch cooking recipes)
app.get('/api/meal-prep', async (req, res) => {
  try {
    const targetCalories = parseInt(req.query.calories) || 2000;

    const data = await spoonacularFetch('/recipes/complexSearch', {
      query: 'meal prep',
      type: 'main course',
      maxReadyTime: 60,
      minServings: 4,
      number: 6,
      addRecipeNutrition: true,
      addRecipeInformation: true,
      sort: 'popularity',
      instructionsRequired: true
    });

    const recipes = (data.results || []).map(recipe => {
      const formatted = formatRecipe(recipe);
      return {
        ...formatted,
        servings: recipe.servings,
        totalPrepTime: formatted.readyInMinutes,
        costPerServing: formatted.estimatedCost,
        totalCost: (parseFloat(formatted.estimatedCost) * recipe.servings).toFixed(2),
        mealsProvided: recipe.servings,
        isMealPrep: true
      };
    });

    const proteins = await spoonacularFetch('/recipes/complexSearch', {
      query: 'grilled chicken breast OR ground turkey OR baked salmon',
      maxReadyTime: 30,
      number: 3,
      addRecipeNutrition: true,
      addRecipeInformation: true
    });

    const bases = await spoonacularFetch('/recipes/complexSearch', {
      query: 'rice OR quinoa OR roasted vegetables',
      maxReadyTime: 30,
      number: 3,
      addRecipeNutrition: true,
      addRecipeInformation: true
    });

    const proteinOptions = (proteins.results || []).map(formatRecipe);
    const baseOptions = (bases.results || []).map(formatRecipe);

    res.json({
      title: 'Weekly Meal Prep',
      description: 'Batch cook these on Sunday for easy meals all week',
      fullRecipes: recipes,
      buildYourOwn: {
        description: 'Mix and match proteins + bases for simple bowl meals',
        proteins: proteinOptions,
        bases: baseOptions,
        suggestion: 'Cook 2 proteins and 2 bases, portion into containers for the week'
      },
      tips: [
        'Prep proteins and grains separately for variety',
        'Store in glass containers for best freshness',
        'Most meals keep 4-5 days refrigerated',
        'Season differently each day to avoid boredom'
      ]
    });
  } catch (error) {
    console.error('Error generating meal prep:', error);
    res.status(500).json({ error: 'Failed to generate meal prep suggestions' });
  }
});

// Search for recipes
app.get('/api/recipes/search', async (req, res) => {
  try {
    const { query, maxCalories, minProtein, maxReadyTime } = req.query;

    const params = {
      query: query || '',
      number: 10,
      addRecipeNutrition: true,
      addRecipeInformation: true,
      maxReadyTime: maxReadyTime || 45
    };

    if (maxCalories) params.maxCalories = maxCalories;
    if (minProtein) params.minProtein = minProtein;

    const data = await spoonacularFetch('/recipes/complexSearch', params);

    const recipes = (data.results || []).map(formatRecipe);
    res.json({ results: recipes });
  } catch (error) {
    console.error('Error searching recipes:', error);
    res.status(500).json({ error: 'Failed to search recipes' });
  }
});

// Get recipe details
app.get('/api/recipes/:id', async (req, res) => {
  try {
    const data = await spoonacularFetch(`/recipes/${req.params.id}/information`, {
      includeNutrition: true
    });
    res.json(formatRecipe(data));
  } catch (error) {
    console.error('Error fetching recipe:', error);
    res.status(500).json({ error: 'Failed to fetch recipe' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
