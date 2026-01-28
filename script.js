document.addEventListener('DOMContentLoaded', () => {
  const itemsContainer = document.getElementById('items-container');
  const addItemBtn = document.getElementById('add-item-btn');
  const summaryCard = document.getElementById('summary-card');
  const summaryText = document.getElementById('summary-text');
  const resetBtn = document.getElementById('reset-btn');

  let items = [];

  // Initialize with 2 items
  addItem();
  addItem();

  addItemBtn.addEventListener('click', () => addItem());
  resetBtn.addEventListener('click', resetAll);

  function addItem() {
    const id = Date.now() + Math.random().toString(36).substr(2, 9);
    const itemIndex = items.length;

    // Create DOM
    const card = document.createElement('div');
    card.className = 'item-card';
    card.dataset.id = id;

    card.innerHTML = `
      <div class="card-header">
        <span class="item-label">商品 ${getLabel(itemIndex)}</span>
        <div class="card-actions">
           <span class="winner-badge hidden">WINNER</span>
           ${items.length >= 2 ? `<button class="remove-btn" title="削除">×</button>` : ''}
        </div>
      </div>
      <div class="input-group">
        <label>価格 (円)</label>
        <input type="number" class="input-price" placeholder="例: 500" inputmode="numeric" />
      </div>
      <div class="input-group">
        <label>量 (g/個/ml)</label>
        <input type="number" class="input-amount" placeholder="例: 100" inputmode="numeric" />
      </div>
      <div class="result-display">
        <span class="unit-price">--</span>
        <span class="unit-label">円 / 単位</span>
      </div>
    `;

    itemsContainer.appendChild(card);

    // References
    const priceInput = card.querySelector('.input-price');
    const amountInput = card.querySelector('.input-amount');
    const unitPriceDisplay = card.querySelector('.unit-price');
    const badge = card.querySelector('.winner-badge');
    const removeBtn = card.querySelector('.remove-btn');

    // State object
    const newItem = {
      id,
      element: card,
      inputs: { price: priceInput, amount: amountInput },
      displays: { unitPrice: unitPriceDisplay, badge },
      values: { price: 0, amount: 0, unitPrice: 0, valid: false }
    };

    items.push(newItem);

    // Event Listeners
    priceInput.addEventListener('input', () => updateItem(newItem));
    amountInput.addEventListener('input', () => updateItem(newItem));

    if (removeBtn) {
      removeBtn.addEventListener('click', () => removeItem(id));
    }

    // Update UI states (show/hide remove buttons)
    updateRemoveButtons();
    updateLabels();
  }

  function removeItem(id) {
    if (items.length <= 2) return; // Prevent removing if only 2 left (though UI should hide button)

    const index = items.findIndex(i => i.id === id);
    if (index > -1) {
      items[index].element.remove();
      items.splice(index, 1);
      updateRemoveButtons();
      updateLabels();
      calculateAll(); // Re-calculate winner
    }
  }

  function updateRemoveButtons() {
    // If only 2 items, hide remove buttons. logic handled slightly differently in dynamic create, 
    // but we should check existing items too.
    const showRemove = items.length > 2;
    items.forEach(item => {
      let btn = item.element.querySelector('.remove-btn');
      // If we need to add/remove the button dynamically based on count
      const actionsDiv = item.element.querySelector('.card-actions');

      if (showRemove) {
        if (!btn) {
          // Add button if missing
          const newBtn = document.createElement('button');
          newBtn.className = 'remove-btn';
          newBtn.title = '削除';
          newBtn.textContent = '×';
          newBtn.addEventListener('click', () => removeItem(item.id));
          // Insert before badge (actually usually badge is left or right? css says gap .5rem)
          // DOM structure: header -> [label, actions -> [badge, btn]]
          actionsDiv.appendChild(newBtn);
        }
      } else {
        if (btn) {
          btn.remove();
        }
      }
    });
  }

  function updateLabels() {
    items.forEach((item, index) => {
      const label = item.element.querySelector('.item-label');
      label.textContent = `商品 ${getLabel(index)}`;
    });
  }

  function getLabel(index) {
    // A, B, C...
    return String.fromCharCode(65 + index);
  }

  function updateItem(item) {
    const p = parseFloat(item.inputs.price.value);
    const a = parseFloat(item.inputs.amount.value);

    if (p > 0 && a > 0) {
      item.values.price = p;
      item.values.amount = a;
      item.values.unitPrice = p / a;
      item.values.valid = true;
      item.displays.unitPrice.textContent = item.values.unitPrice.toLocaleString('ja-JP', { maximumFractionDigits: 2 });
    } else {
      item.values.valid = false;
      item.displays.unitPrice.textContent = '--';
    }

    calculateAll();
  }

  function calculateAll() {
    // Reset highlights
    items.forEach(i => {
      i.element.classList.remove('winner');
      i.element.style.opacity = 1;
      i.displays.badge.classList.add('hidden');
    });

    const validItems = items.filter(i => i.values.valid);

    if (validItems.length < 2) {
      summaryCard.classList.add('hidden');
      return;
    }

    // Find min unit price
    let minUnitPrice = Infinity;
    validItems.forEach(i => {
      if (i.values.unitPrice < minUnitPrice) {
        minUnitPrice = i.values.unitPrice;
      }
    });

    // Check for ties or single winner
    const winners = validItems.filter(i => Math.abs(i.values.unitPrice - minUnitPrice) < 0.0001); // Float tolerance

    if (winners.length === validItems.length) {
      // All same
      summaryCard.classList.remove('hidden');
      summaryText.innerHTML = `全て<strong>同じ単価</strong>です！`;
      return;
    }

    // Highlight winners
    winners.forEach(w => {
      w.element.classList.add('winner');
      w.displays.badge.classList.remove('hidden');
    });

    // Dim losers
    items.forEach(i => {
      if (!winners.includes(i)) {
        i.element.style.opacity = 0.6;
      }
    });

    // Summary
    const winnerNames = winners.map(w => w.element.querySelector('.item-label').textContent).join('・');

    // Calculate stats against the first loser found (for simple comparison text)
    // Or just say "Item A is cheapest!"

    // Find highest price one for dramatic comparison?
    // Let's compare the Winner to the "Runner up" or just the "Worst value"?
    // Usually user wants to know how much they save vs the other option they are considering.

    // Let's create a generic message
    summaryCard.classList.remove('hidden');
    summaryText.innerHTML = `<strong>${winnerNames}</strong> が一番お得です！`;
  }

  function resetAll() {
    items.forEach(item => {
      item.inputs.price.value = '';
      item.inputs.amount.value = '';
      item.displays.unitPrice.textContent = '--';
      item.values.valid = false;
      item.element.classList.remove('winner');
      item.element.style.opacity = 1;
      item.displays.badge.classList.add('hidden');
    });
    summaryCard.classList.add('hidden');
    items[0].inputs.price.focus();
  }
});
