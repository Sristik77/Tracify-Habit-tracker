// motivation.js

// Redirect to login if not authenticated
auth.onAuthStateChanged(user => {
  if (!user) {
    window.location.href = "login.html";
    return;
  }
  initMotivation(user).catch(error => {
    console.error('Error initializing motivation:', error);
    alert('Error initializing motivation: ' + error.message);
  });
});

async function initMotivation(user) {
  const emailSpan = document.getElementById('userEmail');
  emailSpan.textContent = user.email;

  // Load user data
  const userRef = db.collection('users').doc(user.uid);
  const habitsRef = userRef.collection('habits');

  async function loadUserStats() {
    try {
      // Get habits data
      const habitsSnapshot = await habitsRef.get();
      
      // Calculate stats
      let totalHabits = habitsSnapshot.size;
      let currentStreak = 0;
      let bestStreak = 0;
      
      // Simple streak calculation
      habitsSnapshot.forEach(doc => {
        const habit = doc.data();
        if (habit.streak > bestStreak) {
          bestStreak = habit.streak || 0;
        }
        // Current streak logic
        if (habit.lastDone === new Date().toISOString().slice(0, 10)) {
          currentStreak = Math.max(currentStreak, habit.streak || 0);
        }
      });
      
      // Update motivation text based on stats
      updateMotivationText(totalHabits, currentStreak, bestStreak);
    } catch (error) {
      console.error('Error loading user stats:', error);
    }
  }

  // Motivation lines
  const motivationLines = [
    "Small consistent actions lead to remarkable results.",
    "Every day you show up, you're building a stronger version of yourself.",
    "Your future self will thank you for the habits you build today.",
    "Progress, not perfection, is the path to lasting change.",
    "The habits you build today shape the life you'll live tomorrow.",
    "You're not just building habits, you're building the life you want.",
    "Each completed habit is a victory worth celebrating.",
    "Consistency is the bridge between goal-setting and goal-achieving.",
    "The journey of a thousand miles begins with a single step - and you've already started.",
    "Your dedication to self-improvement is inspiring. Keep going!",
    "Every habit you complete makes you stronger than your excuses.",
    "You're doing better than you think. Trust the process.",
    "The best time to start was yesterday. The second best time is now.",
    "Your commitment to growth is paying off. Keep it up!",
    "Building habits is building character. You're becoming unstoppable."
  ];

  function updateMotivationText(totalHabits, currentStreak, bestStreak) {
    const motivationElement = document.getElementById('motivationText');
    
    // Select a motivation line based on user stats
    let selectedIndex = 0;
    
    if (currentStreak >= 7) {
      // If on a 7+ day streak, show more advanced motivation
      selectedIndex = 12 + (currentStreak % 3);
    } else if (bestStreak >= 5) {
      // If they've had a good streak before, encourage continuation
      selectedIndex = 8 + (bestStreak % 4);
    } else if (totalHabits >= 3) {
      // If they have several habits, encourage consistency
      selectedIndex = 4 + (totalHabits % 4);
    } else {
      // For beginners, show foundational motivation
      selectedIndex = currentStreak % 4;
    }
    
    // Ensure we don't go out of bounds
    selectedIndex = selectedIndex % motivationLines.length;
    
    motivationElement.textContent = motivationLines[selectedIndex];
  }

  // Initial load
  try {
    await loadUserStats();
  } catch (error) {
    console.error('Error during initial load:', error);
    alert('Error loading motivation: ' + error.message);
  }
}