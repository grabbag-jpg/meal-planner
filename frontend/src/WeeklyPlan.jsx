import { useState, useEffect } from 'react'

function WeeklyPlan({ calories, onGenerateGroceryList }) {
  const [weekPlan, setWeekPlan] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [expandedDay, setExpandedDay] = useState(null)

  const fetchWeekPlan = () => {
    setLoading(true)
    setError(null)
    fetch(`http://localhost:3001/api/meal-plan/week?calories=${calories}`)
      .then(res => {
        if (!res.ok) throw new Error('Server error')
        return res.json()
      })
      .then(data => {
        setWeekPlan(data)
        setLoading(false)
      })
      .catch(err => {
        setError('Could not load weekly plan')
        setLoading(false)
      })
  }

  useEffect(() => {
    fetchWeekPlan()
  }, [calories])

  const handleGenerateGroceryList = () => {
    if (weekPlan && weekPlan.days) {
      onGenerateGroceryList(weekPlan.days)
    }
  }

  if (loading) return <p>Generating your weekly meal plan...</p>
  if (error) return <p className="error">{error}</p>
  if (!weekPlan) return null

  return (
    <div className="weekly-plan">
      <div className="weekly-header">
        <div>
          <h2>Week of {new Date(weekPlan.weekStarting).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</h2>
          <p className="weekly-summary">
            Avg {weekPlan.weekTotals.avgCaloriesPerDay} cal/day •
            {weekPlan.weekTotals.avgProteinPerDay}g protein/day •
            ${weekPlan.weekTotals.estimatedCost} total
          </p>
        </div>
        <div className="weekly-actions">
          <button onClick={handleGenerateGroceryList} className="grocery-btn">
            Generate Grocery List
          </button>
          <button onClick={fetchWeekPlan} className="refresh-btn">
            New Week
          </button>
        </div>
      </div>

      <div className="days-grid">
        {weekPlan.days.map((day, index) => (
          <div
            key={day.date}
            className={`day-card ${expandedDay === index ? 'expanded' : ''}`}
            onClick={() => setExpandedDay(expandedDay === index ? null : index)}
          >
            <div className="day-header">
              <div>
                <h3>{day.dayName}</h3>
                <span className="day-date">{new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
              </div>
              <div className="day-summary">
                <span className="day-calories">{day.totals.calories} cal</span>
                <span className="day-cost">${day.totals.estimatedCost}</span>
              </div>
            </div>

            {expandedDay === index && (
              <div className="day-meals">
                {day.meals.map((meal, mealIndex) => (
                  <div key={meal.id} className="day-meal">
                    <div className="day-meal-header">
                      <span className="meal-type">{['Breakfast', 'Lunch', 'Dinner'][mealIndex]}</span>
                      <span className={`difficulty-badge ${meal.difficulty.toLowerCase()}`}>
                        {meal.difficulty}
                      </span>
                    </div>
                    {meal.image && (
                      <img src={meal.image} alt={meal.name} className="day-meal-image" />
                    )}
                    <h4>{meal.name}</h4>
                    <div className="day-meal-meta">
                      <span>{meal.readyInMinutes} min</span>
                      <span>{meal.calories} cal</span>
                      <span>{meal.protein}g protein</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {expandedDay !== index && (
              <div className="day-preview">
                {day.meals.map((meal, mealIndex) => (
                  <div key={meal.id} className="meal-preview">
                    <span className="preview-type">{['B', 'L', 'D'][mealIndex]}</span>
                    <span className="preview-name">{meal.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="week-totals">
        <h3>Weekly Totals</h3>
        <div className="week-totals-grid">
          <div className="week-total-item">
            <span className="week-total-value">{weekPlan.weekTotals.calories.toLocaleString()}</span>
            <span className="week-total-label">Total Calories</span>
          </div>
          <div className="week-total-item">
            <span className="week-total-value">{weekPlan.weekTotals.protein}g</span>
            <span className="week-total-label">Total Protein</span>
          </div>
          <div className="week-total-item">
            <span className="week-total-value">${weekPlan.weekTotals.estimatedCost}</span>
            <span className="week-total-label">Est. Cost</span>
          </div>
          <div className="week-total-item">
            <span className="week-total-value">${(parseFloat(weekPlan.weekTotals.estimatedCost) / 7).toFixed(2)}</span>
            <span className="week-total-label">Per Day</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default WeeklyPlan
