import { useState, useEffect } from 'react'
import Profile from './Profile'
import MealPrep from './MealPrep'
import WeeklyPlan from './WeeklyPlan'
import GroceryList from './GroceryList'
import './App.css'

function App() {
  const [mealPlan, setMealPlan] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showProfile, setShowProfile] = useState(false)
  const [activeTab, setActiveTab] = useState('weekly') // 'daily', 'weekly', or 'mealprep'
  const [groceryData, setGroceryData] = useState(null)
  const [showGroceryList, setShowGroceryList] = useState(false)
  const [profile, setProfile] = useState(() => {
    const saved = localStorage.getItem('mealPlannerProfile')
    return saved ? JSON.parse(saved) : null
  })

  const fetchMealPlan = (targets) => {
    setLoading(true)
    setError(null)

    const calories = targets?.calories || 2000
    const url = `http://localhost:3001/api/meal-plan?calories=${calories}`

    fetch(url)
      .then(res => {
        if (!res.ok) throw new Error('Server error')
        return res.json()
      })
      .then(data => {
        setMealPlan(data)
        setLoading(false)
      })
      .catch(err => {
        setError('Could not connect to server. Make sure the backend is running.')
        setLoading(false)
      })
  }

  useEffect(() => {
    fetchMealPlan(profile?.targets)
  }, [])

  const handleSaveProfile = (newProfile) => {
    setProfile(newProfile)
    localStorage.setItem('mealPlannerProfile', JSON.stringify(newProfile))
    setShowProfile(false)
    fetchMealPlan(newProfile.targets)
  }

  const handleNewPlan = () => {
    fetchMealPlan(profile?.targets)
  }

  const handleGenerateGroceryList = async (days) => {
    try {
      const response = await fetch('http://localhost:3001/api/grocery-list', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ days })
      })
      if (!response.ok) throw new Error('Failed to generate grocery list')
      const data = await response.json()
      setGroceryData(data)
      setShowGroceryList(true)
    } catch (err) {
      console.error('Error generating grocery list:', err)
      alert('Could not generate grocery list. Make sure your meal plan has ingredients.')
    }
  }

  const getDifficultyClass = (difficulty) => {
    return difficulty.toLowerCase()
  }

  if (loading && activeTab === 'daily') {
    return <div className="container"><p>Loading meal plan...</p></div>
  }
  if (error && activeTab === 'daily') {
    return <div className="container"><p className="error">{error}</p></div>
  }

  return (
    <div className="container">
      <header className="header">
        <h1>Meal Planner</h1>
        <div className="header-actions">
          <button onClick={() => setShowProfile(true)} className="profile-btn">
            {profile ? 'Edit Profile' : 'Set Goals'}
          </button>
          {activeTab === 'daily' && (
            <button onClick={handleNewPlan} className="refresh-btn">New Plan</button>
          )}
        </div>
      </header>

      {profile?.targets && (
        <div className="targets-banner">
          <span>Daily targets:</span>
          <span className="target-pill">{profile.targets.calories} cal</span>
          <span className="target-pill">{profile.targets.protein}g protein</span>
          <span className="target-pill">{profile.targets.carbs}g carbs</span>
          <span className="target-pill">{profile.targets.fat}g fat</span>
        </div>
      )}

      <div className="tabs">
        <button
          className={`tab ${activeTab === 'weekly' ? 'active' : ''}`}
          onClick={() => setActiveTab('weekly')}
        >
          Weekly Plan
        </button>
        <button
          className={`tab ${activeTab === 'daily' ? 'active' : ''}`}
          onClick={() => setActiveTab('daily')}
        >
          Daily View
        </button>
        <button
          className={`tab ${activeTab === 'mealprep' ? 'active' : ''}`}
          onClick={() => setActiveTab('mealprep')}
        >
          Meal Prep
        </button>
      </div>

      {activeTab === 'weekly' && (
        <WeeklyPlan
          calories={profile?.targets?.calories || 2000}
          onGenerateGroceryList={handleGenerateGroceryList}
        />
      )}

      {activeTab === 'daily' && mealPlan && (
        <>
          <p className="subtitle">Your daily meal plan for {mealPlan.date}</p>

          <div className="meals">
            {mealPlan.meals.map((meal, index) => (
              <div key={meal.id} className="meal-card">
                {meal.image && (
                  <img src={meal.image} alt={meal.name} className="meal-image" />
                )}
                <div className="meal-content">
                  <div className="meal-header">
                    <h3>{['Breakfast', 'Lunch', 'Dinner'][index]}</h3>
                    <span className={`difficulty-badge ${getDifficultyClass(meal.difficulty)}`}>
                      {meal.difficulty}
                    </span>
                  </div>
                  <h2>{meal.name}</h2>
                  <div className="time-info">
                    <span className="time-item">
                      <span className="time-icon">⏱</span>
                      {meal.prepMinutes} min prep
                    </span>
                    <span className="time-item">
                      <span className="time-icon">🍳</span>
                      {meal.cookMinutes} min cook
                    </span>
                    <span className="time-item total">
                      {meal.readyInMinutes} min total
                    </span>
                  </div>
                  <div className="macros">
                    <span className="macro calories">{meal.calories} cal</span>
                    <span className="macro protein">{meal.protein}g protein</span>
                    <span className="macro carbs">{meal.carbs}g carbs</span>
                    <span className="macro fat">{meal.fat}g fat</span>
                  </div>
                  <p className="cost">${parseFloat(meal.estimatedCost).toFixed(2)} per serving</p>
                </div>
              </div>
            ))}
          </div>

          <div className="totals">
            <h2>Daily Totals {profile?.targets && <span className="vs-target">vs Target</span>}</h2>
            <div className="totals-grid">
              <div className="total-item">
                <span className="total-value">{mealPlan.totals.calories}</span>
                {profile?.targets && (
                  <span className={`total-diff ${getDiffClass(mealPlan.totals.calories, profile.targets.calories)}`}>
                    / {profile.targets.calories}
                  </span>
                )}
                <span className="total-label">Calories</span>
              </div>
              <div className="total-item">
                <span className="total-value">{mealPlan.totals.protein}g</span>
                {profile?.targets && (
                  <span className={`total-diff ${getDiffClass(mealPlan.totals.protein, profile.targets.protein)}`}>
                    / {profile.targets.protein}g
                  </span>
                )}
                <span className="total-label">Protein</span>
              </div>
              <div className="total-item">
                <span className="total-value">{mealPlan.totals.carbs}g</span>
                {profile?.targets && (
                  <span className={`total-diff ${getDiffClass(mealPlan.totals.carbs, profile.targets.carbs)}`}>
                    / {profile.targets.carbs}g
                  </span>
                )}
                <span className="total-label">Carbs</span>
              </div>
              <div className="total-item">
                <span className="total-value">{mealPlan.totals.fat}g</span>
                {profile?.targets && (
                  <span className={`total-diff ${getDiffClass(mealPlan.totals.fat, profile.targets.fat)}`}>
                    / {profile.targets.fat}g
                  </span>
                )}
                <span className="total-label">Fat</span>
              </div>
              <div className="total-item cost">
                <span className="total-value">${parseFloat(mealPlan.totals.estimatedCost).toFixed(2)}</span>
                <span className="total-label">Est. Cost</span>
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === 'mealprep' && (
        <MealPrep calories={profile?.targets?.calories || 2000} />
      )}

      {showProfile && (
        <Profile
          profile={profile}
          onSave={handleSaveProfile}
          onClose={() => setShowProfile(false)}
        />
      )}

      {showGroceryList && groceryData && (
        <GroceryList
          groceryData={groceryData}
          onClose={() => setShowGroceryList(false)}
        />
      )}
    </div>
  )
}

// Helper to determine if actual is close to target
function getDiffClass(actual, target) {
  const diff = Math.abs(actual - target) / target
  if (diff <= 0.1) return 'on-target'
  if (actual < target) return 'under'
  return 'over'
}

export default App
