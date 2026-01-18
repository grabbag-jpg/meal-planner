import { useState, useEffect } from 'react'

function MealPrep({ calories }) {
  const [mealPrepData, setMealPrepData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    setLoading(true)
    fetch(`http://localhost:3001/api/meal-prep?calories=${calories}`)
      .then(res => {
        if (!res.ok) throw new Error('Server error')
        return res.json()
      })
      .then(data => {
        setMealPrepData(data)
        setLoading(false)
      })
      .catch(err => {
        setError('Could not load meal prep suggestions')
        setLoading(false)
      })
  }, [calories])

  if (loading) return <p>Loading meal prep suggestions...</p>
  if (error) return <p className="error">{error}</p>
  if (!mealPrepData) return null

  return (
    <div className="meal-prep-container">
      <div className="meal-prep-header">
        <h2>{mealPrepData.title}</h2>
        <p className="meal-prep-description">{mealPrepData.description}</p>
      </div>

      <div className="tips-section">
        <h3>Meal Prep Tips</h3>
        <ul className="tips-list">
          {mealPrepData.tips.map((tip, index) => (
            <li key={index}>{tip}</li>
          ))}
        </ul>
      </div>

      <section className="prep-section">
        <h3>Build Your Own Bowls</h3>
        <p className="section-description">{mealPrepData.buildYourOwn.description}</p>
        <p className="suggestion-text">{mealPrepData.buildYourOwn.suggestion}</p>

        <div className="bowl-components">
          <div className="component-group">
            <h4>Proteins</h4>
            <div className="component-cards">
              {mealPrepData.buildYourOwn.proteins.map(protein => (
                <div key={protein.id} className="component-card">
                  {protein.image && (
                    <img src={protein.image} alt={protein.name} />
                  )}
                  <div className="component-info">
                    <h5>{protein.name}</h5>
                    <div className="component-meta">
                      <span className={`difficulty-badge ${protein.difficulty.toLowerCase()}`}>
                        {protein.difficulty}
                      </span>
                      <span className="time-badge">{protein.readyInMinutes} min</span>
                    </div>
                    <div className="component-macros">
                      <span>{protein.calories} cal</span>
                      <span>{protein.protein}g protein</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="component-group">
            <h4>Bases</h4>
            <div className="component-cards">
              {mealPrepData.buildYourOwn.bases.map(base => (
                <div key={base.id} className="component-card">
                  {base.image && (
                    <img src={base.image} alt={base.name} />
                  )}
                  <div className="component-info">
                    <h5>{base.name}</h5>
                    <div className="component-meta">
                      <span className={`difficulty-badge ${base.difficulty.toLowerCase()}`}>
                        {base.difficulty}
                      </span>
                      <span className="time-badge">{base.readyInMinutes} min</span>
                    </div>
                    <div className="component-macros">
                      <span>{base.calories} cal</span>
                      <span>{base.carbs}g carbs</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="prep-section">
        <h3>Full Meal Prep Recipes</h3>
        <p className="section-description">Complete recipes that make multiple servings</p>

        <div className="full-recipes">
          {mealPrepData.fullRecipes.map(recipe => (
            <div key={recipe.id} className="meal-card prep-card">
              {recipe.image && (
                <img src={recipe.image} alt={recipe.name} className="meal-image" />
              )}
              <div className="meal-content">
                <div className="meal-header">
                  <span className="servings-badge">{recipe.servings} servings</span>
                  <span className={`difficulty-badge ${recipe.difficulty.toLowerCase()}`}>
                    {recipe.difficulty}
                  </span>
                </div>
                <h2>{recipe.name}</h2>
                <div className="time-info">
                  <span className="time-item">
                    <span className="time-icon">⏱</span>
                    {recipe.prepMinutes} min prep
                  </span>
                  <span className="time-item">
                    <span className="time-icon">🍳</span>
                    {recipe.cookMinutes} min cook
                  </span>
                  <span className="time-item total">
                    {recipe.readyInMinutes} min total
                  </span>
                </div>
                <div className="macros">
                  <span className="macro calories">{recipe.calories} cal/serving</span>
                  <span className="macro protein">{recipe.protein}g protein</span>
                  <span className="macro carbs">{recipe.carbs}g carbs</span>
                  <span className="macro fat">{recipe.fat}g fat</span>
                </div>
                <div className="prep-cost-info">
                  <span className="cost">${recipe.costPerServing}/serving</span>
                  <span className="total-cost">${recipe.totalCost} total</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

export default MealPrep
