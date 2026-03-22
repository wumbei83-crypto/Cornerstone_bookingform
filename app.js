/**
 * Cornerstone Dental Clinic — Booking Form Logic
 * ----------------------------------------------
 * Connects to Firebase Firestore and saves booking
 * data when the form is submitted.
 *
 * Firebase is loaded via CDN in index.html using
 * the "compat" (v8-style) API for simplicity.
 */

/* ── 1. FIREBASE INITIALISATION ── */
const firebaseConfig = {
  apiKey:            "AIzaSyAqLBZH89No01y9_julcTyxXskn7xoGQgA",
  authDomain:        "cornerstone-dental-4e524.firebaseapp.com",
  projectId:         "cornerstone-dental-4e524",
  storageBucket:     "cornerstone-dental-4e524.firebasestorage.app",
  messagingSenderId: "5508274128",
  appId:             "1:5508274128:web:aa632c32cad1a3ad070bd5"
};

// Initialise Firebase app
firebase.initializeApp(firebaseConfig);

// Get a reference to Firestore
const db = firebase.firestore();


/* ── 2. DOM REFERENCES ── */
const bookingForm    = document.getElementById("bookingForm");
const submitBtn      = document.getElementById("submitBtn");
const btnText        = document.getElementById("btnText");
const btnLoader      = document.getElementById("btnLoader");
const successMessage = document.getElementById("successMessage");
const errorMessage   = document.getElementById("errorMessage");
const errorText      = document.getElementById("errorText");
const bookAnotherBtn = document.getElementById("bookAnotherBtn");

// Individual field references (for validation)
const fields = {
  fullName:      document.getElementById("fullName"),
  phone:         document.getElementById("phone"),
  email:         document.getElementById("email"),
  service:       document.getElementById("service"),
  preferredDate: document.getElementById("preferredDate"),
  preferredTime: document.getElementById("preferredTime"),
  notes:         document.getElementById("notes"),
};


/* ── 3. SET MINIMUM DATE (today, no past dates) ── */
(function setMinDate() {
  const today = new Date().toISOString().split("T")[0];
  fields.preferredDate.setAttribute("min", today);
})();


/* ── 4. VALIDATION HELPERS ── */

/**
 * Show or clear a field-level error message.
 * @param {string} fieldId  - The field id (e.g. "fullName")
 * @param {string} message  - Error text to show, or "" to clear
 */
function setFieldError(fieldId, message) {
  const el      = document.getElementById(fieldId + "Error");
  const inputEl = fields[fieldId];
  if (!el || !inputEl) return;

  el.textContent = message;

  if (message) {
    inputEl.classList.add("invalid");
    inputEl.setAttribute("aria-describedby", fieldId + "Error");
  } else {
    inputEl.classList.remove("invalid");
    inputEl.removeAttribute("aria-describedby");
  }
}

/**
 * Validate all form fields.
 * Returns true if all valid, false otherwise.
 */
function validateForm() {
  let isValid = true;

  // Full Name — required, at least 2 characters
  const name = fields.fullName.value.trim();
  if (!name) {
    setFieldError("fullName", "Please enter your full name.");
    isValid = false;
  } else if (name.length < 2) {
    setFieldError("fullName", "Name must be at least 2 characters.");
    isValid = false;
  } else {
    setFieldError("fullName", "");
  }

  // Phone — required, basic format check
  const phone = fields.phone.value.trim();
  if (!phone) {
    setFieldError("phone", "Please enter your phone number.");
    isValid = false;
  } else if (!/^[0-9\s\+\-\(\)]{7,15}$/.test(phone)) {
    setFieldError("phone", "Please enter a valid phone number.");
    isValid = false;
  } else {
    setFieldError("phone", "");
  }

  // Email — required, basic format check
  const email = fields.email.value.trim();
  if (!email) {
    setFieldError("email", "Please enter your email address.");
    isValid = false;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setFieldError("email", "Please enter a valid email address.");
    isValid = false;
  } else {
    setFieldError("email", "");
  }

  // Service — must be selected
  if (!fields.service.value) {
    setFieldError("service", "Please select a service.");
    isValid = false;
  } else {
    setFieldError("service", "");
  }

  // Preferred Date — required
  if (!fields.preferredDate.value) {
    setFieldError("date", "Please choose a preferred date.");
    isValid = false;
  } else {
    setFieldError("date", "");
  }

  // Preferred Time — required
  if (!fields.preferredTime.value) {
    setFieldError("time", "Please choose a preferred time.");
    isValid = false;
  } else {
    setFieldError("time", "");
  }

  return isValid;
}


/* ── 5. UI STATE HELPERS ── */

/** Show loading state on the button */
function setLoading(isLoading) {
  submitBtn.disabled = isLoading;
  btnText.hidden     =  isLoading;
  btnLoader.hidden   = !isLoading;
}

/** Hide the error banner */
function hideError() {
  errorMessage.hidden = true;
  errorText.textContent = "";
}

/** Show the error banner with a message */
function showError(message) {
  errorText.textContent = message;
  errorMessage.hidden = false;
  // Scroll the banner into view
  errorMessage.scrollIntoView({ behavior: "smooth", block: "nearest" });
}


/* ── 6. FORM SUBMISSION ── */
bookingForm.addEventListener("submit", async function (event) {
  event.preventDefault(); // Prevent default browser form submission

  // Hide any previous error
  hideError();

  // Run validation
  const isValid = validateForm();
  if (!isValid) {
    // Scroll to the first invalid field
    const firstInvalid = bookingForm.querySelector(".invalid");
    if (firstInvalid) {
      firstInvalid.scrollIntoView({ behavior: "smooth", block: "center" });
      firstInvalid.focus();
    }
    return;
  }

  // Start loading state
  setLoading(true);

  // Build the booking data object
  const bookingData = {
    name:      fields.fullName.value.trim(),
    phone:     fields.phone.value.trim(),
    email:     fields.email.value.trim(),
    service:   fields.service.value,
    date:      fields.preferredDate.value,     // ISO format: "YYYY-MM-DD"
    time:      fields.preferredTime.value,
    notes:     fields.notes.value.trim() || "", // Empty string if not provided
    status:    "new",                           // Automatically set to "new"
    createdAt: firebase.firestore.FieldValue.serverTimestamp(), // Server timestamp
  };

  try {
    // Save to Firestore "bookings" collection
    await db.collection("bookings").add(bookingData);

    // SUCCESS — show success message, hide form
    bookingForm.hidden   = true;
    successMessage.hidden = false;
    successMessage.scrollIntoView({ behavior: "smooth", block: "start" });

  } catch (err) {
    // FAILURE — show error banner, keep form visible
    console.error("Firestore error:", err);
    showError(
      "We couldn't save your booking right now. Please check your internet connection and try again, or call us directly."
    );
  } finally {
    // Always restore the button
    setLoading(false);
  }
});


/* ── 7. "BOOK ANOTHER" BUTTON ── */
bookAnotherBtn.addEventListener("click", function () {
  // Reset the form fields
  bookingForm.reset();

  // Remove any lingering "invalid" styles
  Object.values(fields).forEach(function (el) {
    el.classList.remove("invalid");
    el.removeAttribute("aria-describedby");
  });

  // Clear any field error messages
  bookingForm.querySelectorAll(".field-error").forEach(function (el) {
    el.textContent = "";
  });

  // Hide success message, show form again
  successMessage.hidden = true;
  bookingForm.hidden    = false;

  // Hide any error banner
  hideError();

  // Scroll to top of card
  document.querySelector(".card-header").scrollIntoView({ behavior: "smooth" });
});


/* ── 8. LIVE VALIDATION (clears errors as user types) ── */
Object.entries(fields).forEach(function ([key, el]) {
  const eventType = (el.tagName === "SELECT" || el.type === "date") ? "change" : "input";

  el.addEventListener(eventType, function () {
    // Only clear error if field now has a value
    if (el.value.trim()) {
      el.classList.remove("invalid");
      const errorEl = document.getElementById(key + "Error");
      // Handle date and time which use different error IDs
      const altErrorId = key === "preferredDate" ? "dateError" :
                         key === "preferredTime" ? "timeError" : null;
      if (errorEl) errorEl.textContent = "";
      if (altErrorId) {
        const altEl = document.getElementById(altErrorId);
        if (altEl) altEl.textContent = "";
      }
    }
  });
});
