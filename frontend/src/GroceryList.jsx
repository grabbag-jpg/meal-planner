import { useState } from 'react'

function GroceryList({ groceryData, onClose }) {
  const [checkedItems, setCheckedItems] = useState(new Set())

  const toggleItem = (aisle, itemName) => {
    const key = `${aisle}-${itemName}`
    const newChecked = new Set(checkedItems)
    if (newChecked.has(key)) {
      newChecked.delete(key)
    } else {
      newChecked.add(key)
    }
    setCheckedItems(newChecked)
  }

  const checkedCount = checkedItems.size
  const totalCount = groceryData.totalItems

  const formatAmount = (amount, unit) => {
    if (!amount) return ''
    const rounded = Math.round(amount * 10) / 10
    return `${rounded}${unit ? ' ' + unit : ''}`
  }

  return (
    <div className="grocery-overlay">
      <div className="grocery-modal">
        <div className="grocery-header">
          <div>
            <h2>Grocery List</h2>
            <p className="grocery-progress">
              {checkedCount} of {totalCount} items checked
            </p>
          </div>
          <button onClick={onClose} className="close-btn">×</button>
        </div>

        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{ width: `${(checkedCount / totalCount) * 100}%` }}
          />
        </div>

        <div className="grocery-content">
          {groceryData.groceryList.map(section => (
            <div key={section.aisle} className="aisle-section">
              <h3 className="aisle-name">{section.aisle}</h3>
              <ul className="item-list">
                {section.items.map(item => {
                  const key = `${section.aisle}-${item.name}`
                  const isChecked = checkedItems.has(key)
                  return (
                    <li
                      key={key}
                      className={`grocery-item ${isChecked ? 'checked' : ''}`}
                      onClick={() => toggleItem(section.aisle, item.name)}
                    >
                      <span className="checkbox">
                        {isChecked ? '✓' : ''}
                      </span>
                      <div className="item-details">
                        <span className="item-name">{item.name}</span>
                        <span className="item-amount">
                          {formatAmount(item.amount, item.unit)}
                        </span>
                      </div>
                      {item.recipes && item.recipes.length > 0 && (
                        <span className="item-recipes" title={item.recipes.join(', ')}>
                          {item.recipes.length} recipe{item.recipes.length > 1 ? 's' : ''}
                        </span>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>

        <div className="grocery-footer">
          <button onClick={() => setCheckedItems(new Set())} className="btn-secondary">
            Clear All
          </button>
          <button
            onClick={() => {
              const allKeys = groceryData.groceryList.flatMap(section =>
                section.items.map(item => `${section.aisle}-${item.name}`)
              )
              setCheckedItems(new Set(allKeys))
            }}
            className="btn-secondary"
          >
            Check All
          </button>
        </div>
      </div>
    </div>
  )
}

export default GroceryList
