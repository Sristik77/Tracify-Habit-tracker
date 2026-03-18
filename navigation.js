// navigation.js

// Redirect to login if not authenticated
auth.onAuthStateChanged(user => {
  if (!user) {
    window.location.href = "login.html";
    return;
  }
  initNavigation(user).catch(error => {
    console.error('Error initializing navigation:', error);
    alert('Error initializing navigation: ' + error.message);
  });
});

async function initNavigation(user) {
  const emailSpan = document.getElementById('userEmail');
  emailSpan.textContent = user.email;

  // Load user data
  const userRef = db.collection('users').doc(user.uid);
  const habitsRef = userRef.collection('habits');

  // Show today's date
  const today = new Date();
  const options = { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' };
  
  async function loadUser() {
    try {
      const snap = await userRef.get();
      if (snap.exists) {
        const data = snap.data();
        // We could display user-specific data here if needed
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  }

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
      
      // Calculate stats
      let totalHabits = habitsSnapshot.size;
      let currentStreak = 0;
      let bestStreak = 0;
      
      // Simple streak calculation (you might want to improve this)
      habitsSnapshot.forEach(doc => {
        const habit = doc.data();
        if (habit.streak > bestStreak) {
          bestStreak = habit.streak || 0;
        }
        // Current streak logic could be more complex
        if (habit.lastDone === new Date().toISOString().slice(0, 10)) {
          currentStreak = Math.max(currentStreak, habit.streak || 0);
        }
      });
      
      // Update stats display
      document.getElementById('totalHabits').textContent = totalHabits;
      document.getElementById('currentStreak').textContent = currentStreak;
      document.getElementById('bestStreak').textContent = bestStreak;
      
      // Render chart
      renderAnalyticsChart(dates, completedCounts);
      

    } catch (error) {
      console.error('Error loading analytics:', error);
    }
  }

  function renderAnalyticsChart(labels, data) {
    const ctx = document.getElementById('analyticsChart').getContext('2d');
    
    // Create new chart
    new Chart(ctx, {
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
    await loadAnalytics();
  } catch (error) {
    console.error('Error during initial load:', error);
    alert('Error loading navigation: ' + error.message);
  }
}