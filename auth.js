
(() => {
  const supabase = window.threadlySupabase;

  if (!supabase) {
    console.error("Supabase is not connected.");
    return;
  }

  const header = document.querySelector(".header-actions");

  if (!header) {
    console.error("Threadly header was not found.");
    return;
  }

  // Create the ACCOUNT button
  const accountButton = document.createElement("button");
  accountButton.className = "round-action account-action";
  accountButton.textContent = "ACCOUNT";
  accountButton.type = "button";
  header.appendChild(accountButton);

  // Create the login popup
  const backdrop = document.createElement("div");
  backdrop.className = "auth-backdrop";

  const modal = document.createElement("div");
  modal.className = "auth-modal";

  document.body.append(backdrop, modal);

  let currentSession = null;
  let authMode = "login";

  function closeModal() {
    backdrop.classList.remove("show");
    modal.classList.remove("open");
  }

  function openModal() {
    renderModal();
    backdrop.classList.add("show");
    modal.classList.add("open");
  }
  // Allow the checkout system to open the login popup
window.threadlyOpenAuth = openModal;

  function updateAccountButton() {
    accountButton.textContent = currentSession
      ? "MY ACCOUNT"
      : "ACCOUNT";
  }

  function showStatus(message, isError = false) {
    const status = modal.querySelector(".auth-status");

    if (!status) return;

    status.textContent = message;
    status.classList.toggle("error", isError);
  }

  function renderModal() {
    if (currentSession) {
      modal.innerHTML = `
        <button class="auth-close" type="button">×</button>
        <span class="auth-kicker">THREADLY MEMBERS</span>
        <h2>Welcome back.</h2>
        <p class="auth-description">
          You're signed in to your Threadly account.
        </p>
        <div class="auth-email">
          ${escapeHTML(currentSession.user.email || "")}
        </div>
        <button class="auth-submit" id="logoutButton">
          LOG OUT →
        </button>
      `;

      modal.querySelector("#logoutButton").addEventListener(
        "click",
        async () => {
          const { error } = await supabase.auth.signOut();

          if (error) {
            showStatus(error.message, true);
            return;
          }

          closeModal();
        }
      );

    } else {
      modal.innerHTML = `
        <button class="auth-close" type="button">×</button>

        <span class="auth-kicker">YOUR THREADLY ACCOUNT</span>
        <h2>${authMode === "login" ? "Good to see you." : "Join Threadly."}</h2>

        <p class="auth-description">
          ${authMode === "login"
            ? "Sign in to access your wardrobe and saved styles."
            : "Create an account and make Threadly yours."}
        </p>

        <div class="auth-tabs">
          <button type="button" data-mode="login"
            class="${authMode === "login" ? "active" : ""}">
            LOG IN
          </button>
          <button type="button" data-mode="signup"
            class="${authMode === "signup" ? "active" : ""}">
            SIGN UP
          </button>
        </div>

        <form id="authForm">
          ${authMode === "signup" ? `
            <label for="authName">FULL NAME</label>
            <input id="authName" type="text"
              placeholder="Your name" required>
          ` : ""}

          <label for="authEmail">EMAIL ADDRESS</label>
          <input id="authEmail" type="email"
            placeholder="you@example.com" required>

          <label for="authPassword">PASSWORD</label>
          <input id="authPassword" type="password"
            placeholder="At least 6 characters"
            minlength="6" required>

          <button class="auth-submit" type="submit">
            ${authMode === "login" ? "LOG IN →" : "CREATE ACCOUNT →"}
          </button>
        </form>

        <p class="auth-status" aria-live="polite"></p>
      `;

      modal.querySelectorAll("[data-mode]").forEach(button => {
        button.addEventListener("click", () => {
          authMode = button.dataset.mode;
          renderModal();
        });
      });

      modal.querySelector("#authForm").addEventListener(
        "submit",
        async (event) => {
          event.preventDefault();

          const email = modal.querySelector("#authEmail").value.trim();
          const password = modal.querySelector("#authPassword").value;

          const submitButton = modal.querySelector(".auth-submit");
          submitButton.disabled = true;
          submitButton.textContent = "PLEASE WAIT...";

          let result;

          if (authMode === "signup") {
            const fullName = modal.querySelector("#authName").value.trim();

            result = await supabase.auth.signUp({
              email,
              password,
              options: {
                data: {
                  full_name: fullName
                }
              }
            });

          } else {
            result = await supabase.auth.signInWithPassword({
              email,
              password
            });
          }

          submitButton.disabled = false;
          submitButton.textContent =
            authMode === "login" ? "LOG IN →" : "CREATE ACCOUNT →";

          if (result.error) {
            showStatus(result.error.message, true);
            return;
          }

          if (result.data.session) {
            currentSession = result.data.session;
            updateAccountButton();
            closeModal();
          } else if (authMode === "signup") {
            showStatus(
              "Account created! Check your email for a confirmation link."
            );
          }
        }
      );
    }

    modal.querySelector(".auth-close").addEventListener(
      "click",
      closeModal
    );
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[character]);
  }

  accountButton.addEventListener("click", openModal);
  backdrop.addEventListener("click", closeModal);

  // Restore existing login session
  supabase.auth.getSession().then(({ data, error }) => {
    if (error) {
      console.error("Session error:", error.message);
      return;
    }

    currentSession = data.session;
    updateAccountButton();
  });

  // Keep the header updated when login state changes
  supabase.auth.onAuthStateChange((event, session) => {
    currentSession = session;
    updateAccountButton();
  });

})();
