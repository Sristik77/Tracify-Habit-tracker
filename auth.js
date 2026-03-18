// js/auth.js

function setupLogin() {
  const form = document.getElementById('loginForm');
  const msg  = document.getElementById('loginMessage');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.textContent = "";
    const email = document.getElementById('loginEmail').value.trim();
    const pass  = document.getElementById('loginPassword').value;

    try {
      await auth.signInWithEmailAndPassword(email, pass);
      window.location.href = "dashboard.html";
    } catch (err) {
      msg.textContent = err.message;
    }
  });
}

function setupSignup() {
  const form = document.getElementById('signupForm');
  const msg  = document.getElementById('signupMessage');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.textContent = "";
    const name  = document.getElementById('signupName').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const pass  = document.getElementById('signupPassword').value;

    try {
      const cred = await auth.createUserWithEmailAndPassword(email, pass);
      await cred.user.updateProfile({ displayName: name });

      // Create user doc with starting coins
      await db.collection('users').doc(cred.user.uid).set({
        name,
        email,
        coins: 0,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      window.location.href = "dashboard.html";
    } catch (err) {
      msg.textContent = err.message;
    }
  });
}
