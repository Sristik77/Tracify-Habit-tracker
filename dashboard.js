// js/dashboard.js

// Redirect to login if not authenticated
auth.onAuthStateChanged(user => {
  if (!user) {
    window.location.href = "login.html";
    return;
  }
  initDashboard(user).catch(error => {
    console.error('Error initializing dashboard:', error);
    alert('Error initializing dashboard: ' + error.message);
  });
});

async function initDashboard(user) {
  const emailSpan = document.getElementById('userEmail');
  emailSpan.textContent = user.email;

  document.getElementById('logoutBtn').addEventListener('click', async () => {
    await auth.signOut();
  });

  // Show today's date
  const todayText = document.getElementById('todayText');
  const today = new Date();
  const options = { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' };
  todayText.textContent = today.toLocaleDateString(undefined, options);

  // Coins & habits
  const coinsValue = document.getElementById('coinsValue');
  const habitCount = document.getElementById('habitCount');
  const completedCount = document.getElementById('completedCount');
  const habitList = document.getElementById('habitList');

  // Load user doc
  const userRef = db.collection('users').doc(user.uid);
  const habitsRef = userRef.collection('habits');

  async function loadUser() {
    try {
      const snap = await userRef.get();
      if (snap.exists) {
        const data = snap.data();
        coinsValue.textContent = data.coins ?? 0;
      } else {
        await userRef.set({ coins: 0 }, { merge: true });
        coinsValue.textContent = 0;
      }
    } catch (error) {
      console.error('Error loading user data:', error);
      coinsValue.textContent = 'Error';
    }
  }

  function todayKey() {
    // yyyy-mm-dd
    return new Date().toISOString().slice(0, 10);
  }

  async function loadHabits() {
    try {
      const snap = await habitsRef.orderBy('createdAt', 'asc').get();
      habitList.innerHTML = "";
      let completedToday = 0;

      snap.forEach(doc => {
        const h = doc.data();
        const isDoneToday = h.lastDone === todayKey();

        if (isDoneToday) completedToday++;

        const card = document.createElement('div');
        card.className = 'habit-card';

        const main = document.createElement('div');
        main.className = 'habit-main';

        const name = document.createElement('div');
        name.className = 'habit-name';
        name.textContent = h.name;

        const meta = document.createElement('div');
        meta.className = 'habit-meta';
        meta.textContent = `Streak: ${h.streak || 0} • Skips left: ${h.skipsLeft ?? 3}`;

        main.appendChild(name);
        main.appendChild(meta);

        const actions = document.createElement('div');
        actions.className = 'habit-actions';

        const btnDone = document.createElement('button');
        btnDone.className = 'btn-tiny primary';
        btnDone.textContent = isDoneToday ? 'Completed ✅' : 'Mark Done';

        const btnSkip = document.createElement('button');
        btnSkip.className = 'btn-tiny skip';
        btnSkip.textContent = 'Skip Day';

        const btnDelete = document.createElement('button');
        btnDelete.className = 'btn-tiny danger';
        btnDelete.textContent = 'Delete';

        // Done handler
        btnDone.addEventListener('click', async () => {
          if (h.lastDone === todayKey()) return;

          try {
            await db.runTransaction(async (tx) => {
              const userSnap = await tx.get(userRef);
              const userData = userSnap.data() || { coins: 0 };
              const newCoins = (userData.coins || 0) + 10; // 10 coins per habit completed

              const streak = (h.lastDone === todayKey()) ? (h.streak || 0) : (h.streak || 0) + 1;

              tx.update(userRef, { coins: newCoins });
              tx.update(habitsRef.doc(doc.id), {
                lastDone: todayKey(),
                streak,
                skipsLeft: h.skipsLeft ?? 3
              });
            });

            await loadUser();
            await loadHabits();
            await loadAnalytics();
          } catch (error) {
            console.error('Error completing habit:', error);
            alert('Error completing habit: ' + error.message);
          }
        });

        // Skip handler (no coins)
        btnSkip.addEventListener('click', async () => {
          try {
            const currentSkips = h.skipsLeft ?? 3;
            if (currentSkips <= 0) {
              alert('No skips left for this habit.');
              return;
            }
            await habitsRef.doc(doc.id).update({
              lastDone: todayKey(), // treated as "handled" today
              skipsLeft: currentSkips - 1
            });
            await loadHabits();
            await loadAnalytics();
          } catch (error) {
            console.error('Error skipping habit:', error);
            alert('Error skipping habit: ' + error.message);
          }
        });

        // Delete handler
        btnDelete.addEventListener('click', async () => {
          if (confirm(`Are you sure you want to delete the habit "${h.name}"?`)) {
            try {
              await habitsRef.doc(doc.id).delete();
              await loadHabits();
              await loadUser();
              await loadAnalytics();
            } catch (error) {
              console.error('Error deleting habit:', error);
              alert('Error deleting habit: ' + error.message);
            }
          }
        });

        actions.appendChild(btnDone);
        actions.appendChild(btnSkip);
        actions.appendChild(btnDelete);

        card.appendChild(main);
        card.appendChild(actions);

        habitList.appendChild(card);
      });

      habitCount.textContent = snap.size;
      completedCount.textContent = completedToday;
    } catch (error) {
      console.error('Error loading habits:', error);
      habitList.innerHTML = `<div class="error">Error loading habits: ${error.message}</div>`;
      habitCount.textContent = 'Error';
      completedCount.textContent = 'Error';
    }
  }

  // Templates
  document.querySelectorAll('.template-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      try {
        const name = btn.dataset.name;
        await habitsRef.add({
          name,
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          streak: 0,
          lastDone: null,
          skipsLeft: 3
        });
        await loadHabits();
      } catch (error) {
        console.error('Error adding template habit:', error);
        alert('Error adding habit: ' + error.message);
      }
    });
  });

  // Custom habit
  const customForm = document.getElementById('customHabitForm');
  customForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('customHabitName');
    const name = input.value.trim();
    if (!name) return;

    try {
      await habitsRef.add({
        name,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        streak: 0,
        lastDone: null,
        skipsLeft: 3
      });

      input.value = "";
      await loadHabits();
      await loadAnalytics();
    } catch (error) {
      console.error('Error adding custom habit:', error);
      alert('Error adding habit: ' + error.message);
    }
  });

  // Analytics functions
  let habitsChart = null;

  async function loadAnalytics() {
    try {
      // Get habits data for the last 7 days
      const habitsSnapshot = await habitsRef.get();
      
      // Prepare data for chart
      const dates = [];
      const completedCounts = [];
      
      // Generate last 7 days
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateKey = date.toISOString().slice(0, 10);
        dates.push(date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' }));
        
        // Count completed habits for this date
        let completed = 0;
        habitsSnapshot.forEach(doc => {
          const habit = doc.data();
          if (habit.lastDone === dateKey) {
            completed++;
          }
        });
        
        completedCounts.push(completed);
      }
      
      // Render chart
      renderHabitsChart(dates, completedCounts);
    } catch (error) {
      console.error('Error loading analytics:', error);
    }
  }

  function renderHabitsChart(labels, data) {
    const ctx = document.getElementById('habitsChart').getContext('2d');
    
    // Destroy existing chart if it exists
    if (habitsChart) {
      habitsChart.destroy();
    }
    
    // Create new chart
    habitsChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Completed Habits',
          data: data,
          backgroundColor: [
            'rgba(124, 58, 237, 0.7)',
            'rgba(124, 58, 237, 0.6)',
            'rgba(124, 58, 237, 0.5)',
            'rgba(124, 58, 237, 0.4)',
            'rgba(124, 58, 237, 0.3)',
            'rgba(124, 58, 237, 0.2)',
            'rgba(124, 58, 237, 0.1)'
          ],
          borderColor: [
            'rgba(124, 58, 237, 1)',
            'rgba(124, 58, 237, 1)',
            'rgba(124, 58, 237, 1)',
            'rgba(124, 58, 237, 1)',
            'rgba(124, 58, 237, 1)',
            'rgba(124, 58, 237, 1)',
            'rgba(124, 58, 237, 1)'
          ],
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              precision: 0,
              color: '#9ca3af'
            },
            grid: {
              color: 'rgba(148, 163, 184, 0.1)'
            }
          },
          x: {
            grid: {
              display: false
            },
            ticks: {
              color: '#9ca3af'
            }
          }
        },
        plugins: {
          legend: {
            labels: {
              color: '#e5e7eb'
            }
          }
        }
      }
    });
  }

  // Initial load
  try {
    await loadUser();
    await loadHabits();
    await loadAnalytics();
  } catch (error) {
    console.error('Error during initial load:', error);
    alert('Error loading dashboard: ' + error.message);
  }
}
