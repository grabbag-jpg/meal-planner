import { useState, useEffect } from 'react'

function Profile({ profile, onSave, onClose }) {
  const [formData, setFormData] = useState({
    age: '',
    gender: 'male',
    weight: '', // in lbs
    height: '', // in inches
    activityLevel: 'moderate',
    goal: 'lose', // lose, maintain, gain
    ...profile
  })

  const [calculatedTargets, setCalculatedTargets] = useState(null)

  // Calculate BMR using Mifflin-St Jeor equation
  const calculateTargets = () => {
    const { age, gender, weight, height, activityLevel, goal } = formData

    if (!age || !weight || !height) return null

    // Convert to metric for calculation
    const weightKg = parseFloat(weight) * 0.453592
    const heightCm = parseFloat(height) * 2.54
    const ageNum = parseInt(age)

    // BMR calculation
    let bmr
    if (gender === 'male') {
      bmr = 10 * weightKg + 6.25 * heightCm - 5 * ageNum + 5
    } else {
      bmr = 10 * weightKg + 6.25 * heightCm - 5 * ageNum - 161
    }

    // Activity multiplier
    const activityMultipliers = {
      sedentary: 1.2,
      light: 1.375,
      moderate: 1.55,
      active: 1.725,
      veryActive: 1.9
    }

    let tdee = bmr * activityMultipliers[activityLevel]

    // Adjust for goal
    if (goal === 'lose') {
      tdee -= 500 // 500 calorie deficit for ~1lb/week loss
    } else if (goal === 'gain') {
      tdee += 300 // 300 calorie surplus for muscle gain
    }

    const calories = Math.round(tdee)

    // Macro split for muscle building/maintenance with weight loss:
    // Higher protein (30%), moderate carbs (40%), moderate fat (30%)
    const protein = Math.round((calories * 0.30) / 4) // 4 cal per gram
    const carbs = Math.round((calories * 0.40) / 4)   // 4 cal per gram
    const fat = Math.round((calories * 0.30) / 9)     // 9 cal per gram

    return { calories, protein, carbs, fat }
  }

  useEffect(() => {
    const targets = calculateTargets()
    setCalculatedTargets(targets)
  }, [formData.age, formData.gender, formData.weight, formData.height, formData.activityLevel, formData.goal])

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSave = () => {
    if (calculatedTargets) {
      onSave({
        ...formData,
        targets: calculatedTargets
      })
    }
  }

  return (
    <div className="profile-overlay">
      <div className="profile-modal">
        <h2>Your Profile</h2>
        <p className="profile-subtitle">Enter your info to calculate personalized macro targets</p>

        <div className="form-grid">
          <div className="form-group">
            <label>Age</label>
            <input
              type="number"
              name="age"
              value={formData.age}
              onChange={handleChange}
              placeholder="25"
            />
          </div>

          <div className="form-group">
            <label>Gender</label>
            <select name="gender" value={formData.gender} onChange={handleChange}>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </div>

          <div className="form-group">
            <label>Weight (lbs)</label>
            <input
              type="number"
              name="weight"
              value={formData.weight}
              onChange={handleChange}
              placeholder="180"
            />
          </div>

          <div className="form-group">
            <label>Height (inches)</label>
            <input
              type="number"
              name="height"
              value={formData.height}
              onChange={handleChange}
              placeholder="70"
            />
          </div>

          <div className="form-group full-width">
            <label>Activity Level</label>
            <select name="activityLevel" value={formData.activityLevel} onChange={handleChange}>
              <option value="sedentary">Sedentary (desk job, little exercise)</option>
              <option value="light">Light (1-3 days/week exercise)</option>
              <option value="moderate">Moderate (3-5 days/week exercise)</option>
              <option value="active">Active (6-7 days/week exercise)</option>
              <option value="veryActive">Very Active (athlete, physical job)</option>
            </select>
          </div>

          <div className="form-group full-width">
            <label>Goal</label>
            <select name="goal" value={formData.goal} onChange={handleChange}>
              <option value="lose">Lose weight (~1 lb/week)</option>
              <option value="maintain">Maintain weight</option>
              <option value="gain">Build muscle (lean bulk)</option>
            </select>
          </div>
        </div>

        {calculatedTargets && (
          <div className="calculated-targets">
            <h3>Your Daily Targets</h3>
            <div className="targets-grid">
              <div className="target-item">
                <span className="target-value">{calculatedTargets.calories}</span>
                <span className="target-label">Calories</span>
              </div>
              <div className="target-item">
                <span className="target-value">{calculatedTargets.protein}g</span>
                <span className="target-label">Protein</span>
              </div>
              <div className="target-item">
                <span className="target-value">{calculatedTargets.carbs}g</span>
                <span className="target-label">Carbs</span>
              </div>
              <div className="target-item">
                <span className="target-value">{calculatedTargets.fat}g</span>
                <span className="target-label">Fat</span>
              </div>
            </div>
          </div>
        )}

        <div className="profile-actions">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button
            className="btn-primary"
            onClick={handleSave}
            disabled={!calculatedTargets}
          >
            Save Profile
          </button>
        </div>
      </div>
    </div>
  )
}

export default Profile
