(function () {
  const { createClient } = window.supabase;
  const supabase = createClient(
    window.MCH_SUPABASE_URL,
    window.MCH_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }
  );
  window.mchSupabase = supabase;

  const gate = document.getElementById("mchAuthGate");
  const form = document.getElementById("mchAuthForm");
  const title = document.getElementById("mchAuthTitle");
  const submit = document.getElementById("mchAuthSubmit");
  const switcher = document.getElementById("mchAuthSwitch");
  const forgot = document.getElementById("mchForgot");
  const status = document.getElementById("mchAuthStatus");
  const emailInput = document.getElementById("mchAuthEmail");
  const passwordInput = document.getElementById("mchAuthPassword");
  let mode = "login";
  let activeUser = null;
  let saveTimer = null;
  let loading = false;

  function message(text, bad=false) {
    status.textContent = text;
    status.style.color = bad ? "#b42318" : "#16745a";
  }
  function setMode(next) {
    mode = next;
    title.textContent = mode === "signup" ? "Create your MCH account" : "Sign in to MCH Invoice";
    submit.textContent = mode === "signup" ? "Create account" : "Sign in";
    switcher.textContent = mode === "signup" ? "Already have an account? Sign in" : "New employee? Create account";
    forgot.style.display = mode === "signup" ? "none" : "inline-block";
    passwordInput.autocomplete = mode === "signup" ? "new-password" : "current-password";
    message("");
  }
  switcher.addEventListener("click", () => setMode(mode === "signup" ? "login" : "signup"));

  async function getCloudRow(userId) {
    const { data, error } = await supabase
      .from("mch_app_state").select("app_data").eq("user_id", userId).maybeSingle();
    if (error) throw error;
    return data ? data.app_data : null;
  }
  async function writeCloud(userId, entries) {
    const payload = { entries, schemaVersion: 1 };
    const { error } = await supabase.from("mch_app_state").upsert(
      { user_id: userId, app_data: payload, updated_at: new Date().toISOString() },
      { onConflict: "user_id" }
    );
    if (error) throw error;
  }
  function refreshApp() {
    if (typeof render === "function") render();
    if (typeof updateAnalytics === "function") updateAnalytics();
    if (typeof renderInvoiceTable === "function") renderInvoiceTable();
    if (typeof renderProfileOptions === "function") renderProfileOptions();
  }
  async function enterApp(user) {
    activeUser = user;
    message("Loading your private invoices…");
    try {
      const cloudData = await getCloudRow(user.id);
      if (cloudData && Array.isArray(cloudData.entries)) {
        entries = cloudData.entries;
        localStorage.setItem("mch_user_" + user.id + "_entries", JSON.stringify(entries));
      } else {
        // One-time explicit import: existing local records are never uploaded silently.
        const legacy = localStorage.getItem("multiInvoiceDuesPercent");
        const handled = localStorage.getItem("mch_legacy_import_handled");
        if (legacy && !handled) {
          let legacyEntries = [];
          try { legacyEntries = JSON.parse(legacy); } catch (_) {}
          if (Array.isArray(legacyEntries) && legacyEntries.length) {
            const importIt = confirm(
              "This account has no cloud data yet.\n\nImport the existing " +
              legacyEntries.length + " invoices from this PC into " + user.email +
              "?\n\nChoose Cancel for a new, empty employee account."
            );
            if (importIt) {
              await writeCloud(user.id, legacyEntries);
              entries = legacyEntries;
              localStorage.setItem("mch_user_" + user.id + "_entries", JSON.stringify(entries));
              localStorage.setItem("mch_legacy_import_handled", "yes");
              localStorage.removeItem("multiInvoiceDuesPercent");
              alert("Existing invoices imported into this account.");
            } else {
              entries = [];
              // Keep the legacy source untouched so the intended owner can import later.
              await writeCloud(user.id, entries);
            }
          } else {
            entries = [];
            await writeCloud(user.id, entries);
          }
        } else {
          const cached = localStorage.getItem("mch_user_" + user.id + "_entries");
          entries = cached ? JSON.parse(cached) : [];
          await writeCloud(user.id, entries);
        }
      }
      document.body.classList.remove("mch-auth-locked");
      gate.style.display = "none";
      document.getElementById("mchUserEmail").textContent = user.email || "Signed in";
      document.getElementById("mchAccountBar").style.display = "flex";
      refreshApp();
      message("");
    } catch (e) {
      message("Cloud connection error: " + (e.message || e), true);
    }
  }
  window.mchCloudSave = function (currentEntries) {
    if (!activeUser || loading) return;
    const copy = JSON.parse(JSON.stringify(currentEntries || []));
    localStorage.setItem("mch_user_" + activeUser.id + "_entries", JSON.stringify(copy));
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try {
        await writeCloud(activeUser.id, copy);
        const indicator = document.getElementById("mchSyncStatus");
        if (indicator) indicator.textContent = "Synced";
      } catch (e) {
        const indicator = document.getElementById("mchSyncStatus");
        if (indicator) indicator.textContent = "Sync error";
        console.error("MCH cloud sync failed:", e);
      }
    }, 700);
    const indicator = document.getElementById("mchSyncStatus");
    if (indicator) indicator.textContent = "Saving…";
  };
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (loading) return;
    loading = true;
    submit.disabled = true;
    try {
      const email = emailInput.value.trim();
      const password = passwordInput.value;
      if (!email || password.length < 8) throw new Error("Enter a valid email and password (at least 8 characters).");
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (data.session) await enterApp(data.user);
        else message("Account created. Check your email and confirm it, then sign in.");
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await enterApp(data.user);
      }
    } catch (e) {
      message(e.message || "Authentication failed.", true);
    } finally {
      loading = false;
      submit.disabled = false;
    }
  });
  forgot.addEventListener("click", async () => {
    const email = emailInput.value.trim();
    if (!email) return message("Enter your email first.", true);
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    message(error ? error.message : "Password reset email sent (if the address is registered).", !!error);
  });
  document.getElementById("mchSignOut").addEventListener("click", async () => {
    if (!confirm("Sign out of this MCH account?")) return;
    await supabase.auth.signOut();
    activeUser = null;
    document.body.classList.add("mch-auth-locked");
    gate.style.display = "grid";
    document.getElementById("mchAccountBar").style.display = "none";
    setMode("login");
  });

  setMode("login");
  supabase.auth.getSession().then(({ data }) => {
    if (data.session) enterApp(data.session.user);
  }).catch(e => message(e.message, true));
})();
