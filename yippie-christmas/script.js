const MAX_ITEMS = 5;
const MAX_DAYS = 14;

const form = document.getElementById("decor-form");
const feedback = document.getElementById("feedback");
const dateRow = document.getElementById("date-row");
const selectionCount = document.getElementById("selection-count");
const itemLegend = document.getElementById("items-legend");

const roleText = {
  Borrow: {
    legend: `Choose decorations to borrow (up to ${MAX_ITEMS})`,
    help: "Browse the collection below and select the pieces that would make your space feel a little more festive.",
    button: "Send my request",
    message: "Message to the person sharing (optional)"
  },
  Share: {
    legend: "Choose decorations you can share",
    help: "Browse the collection and select the decorations you're happy to lend or share this season.",
    button: "Offer to share",
    message: "Message to the person borrowing (optional)"
  },
  Donate: {
    legend: "Choose decorations you would like to donate",
    help: "Browse the collection and select the decorations you'd like to pass along to another home.",
    button: "Send my donation offer",
    message: "Message to the team and future receiver (optional)"
  }
};

function getRole() {
  return form.elements.role.value;
}

function getSelectedItems() {
  return [...form.querySelectorAll('input[name="item"]:checked')].map(input => input.value);
}

function updateSelectionCount() {
  const count = getSelectedItems().length;
  const noun = count === 1 ? "decoration" : "decorations";
  selectionCount.textContent = `${count} ${noun} selected`;
  if (getRole() === "Borrow") {
    selectionCount.textContent += ` · ${Math.max(0, MAX_ITEMS - count)} remaining`;
  }
}

function updateRoleUI() {
  const role = getRole();
  const copy = roleText[role];
  itemLegend.textContent = copy.legend + " *";
  document.getElementById("items-help").textContent = copy.help;
  document.getElementById("submit-btn").innerHTML = `${copy.button} <span aria-hidden="true">✦</span>`;
  document.getElementById("message-label").textContent = copy.message;
  dateRow.hidden = role !== "Borrow";
  updateSelectionCount();
}

function clearFeedback() {
  feedback.className = "feedback";
  feedback.replaceChildren();
  form.querySelectorAll(".invalid").forEach(field => field.classList.remove("invalid"));
}

function makeElement(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

function showFeedback(type, nodes) {
  feedback.className = `feedback ${type}`;
  feedback.replaceChildren(...nodes);
  feedback.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function formatDate(value) {
  if (!value) return "";
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: "long", day: "numeric", year: "numeric"
  });
}

// Show a friendly fallback if a supplied gallery image cannot be loaded.
document.querySelectorAll(".gallery-image img").forEach(image => {
  image.addEventListener("error", () => {
    image.parentElement.classList.add("image-missing");
  });
});

form.querySelectorAll('input[name="role"]').forEach(input => {
  input.addEventListener("change", () => {
    updateRoleUI();
    clearFeedback();
  });
});
form.querySelectorAll('input[name="item"]').forEach(input => {
  input.addEventListener("change", () => {
    updateSelectionCount();
    // Clear old errors as soon as the user changes their item selection.
    if (feedback.classList.contains("error")) clearFeedback();
  });
});

updateRoleUI();

form.addEventListener("submit", event => {
  event.preventDefault();

  const role = getRole();
  const name = form.elements.fullname.value.trim();
  const email = form.elements.email.value.trim();
  const phone = form.elements.phone.value.trim();
  const pickup = form.elements.pickup.value;
  const returnDate = form.elements.return.value;
  const message = form.elements.message.value.trim();
  const items = getSelectedItems();

  const errors = [];
  const invalidFields = [];

  if (name.length < 2) {
    errors.push("Please enter your full name.");
    invalidFields.push(form.elements.fullname);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push("Please enter a valid email address, such as name@example.com.");
    invalidFields.push(form.elements.email);
  }
  if (phone.replace(/\D/g, "").length < 7) {
    errors.push("Please enter a contact number with at least 7 digits.");
    invalidFields.push(form.elements.phone);
  }
  if (items.length === 0) errors.push("Please choose at least one decoration.");

  if (role === "Borrow") {
    if (items.length > MAX_ITEMS) {
      errors.push(`You selected ${items.length} decorations. The borrowing limit is ${MAX_ITEMS}; please uncheck ${items.length - MAX_ITEMS}.`);
    }
    if (!pickup) {
      errors.push("Please choose a pickup date.");
      invalidFields.push(form.elements.pickup);
    }
    if (!returnDate) {
      errors.push("Please choose a return date.");
      invalidFields.push(form.elements.return);
    }
    if (pickup && returnDate) {
      const [py, pm, pd] = pickup.split("-").map(Number);
      const [ry, rm, rd] = returnDate.split("-").map(Number);
      const pickupUTC = Date.UTC(py, pm - 1, pd);
      const returnUTC = Date.UTC(ry, rm - 1, rd);
      const days = (returnUTC - pickupUTC) / 86400000;
      if (days <= 0) {
        errors.push("Your return date must be after your pickup date.");
        invalidFields.push(form.elements.return);
      } else if (days > MAX_DAYS) {
        errors.push(`Borrowing is limited to ${MAX_DAYS} days. Please choose a return date within ${MAX_DAYS} days of pickup.`);
        invalidFields.push(form.elements.return);
      }
    }
  }

  clearFeedback();
  invalidFields.forEach(field => field.classList.add("invalid"));

  if (errors.length > 0) {
    const list = makeElement("ul");
    errors.forEach(error => list.append(makeElement("li", error)));
    showFeedback("error", [
      makeElement("h4", "Almost there! A little fixing, please."),
      list,
      makeElement("p", "Your entries are still here, so you can make the changes and try again.")
    ]);
    return;
  }

  const summaryRows = [
    ["Request", role],
    ["Full name", name],
    ["Email", email],
    ["Contact number", phone],
    ["Decorations", items.join(", ")]
  ];
  if (role === "Borrow") {
    summaryRows.push(["Pickup date", formatDate(pickup)]);
    summaryRows.push(["Return date", formatDate(returnDate)]);
  }
  if (message) summaryRows.push(["Message", message]);

  const summary = makeElement("ul");
  summaryRows.forEach(([label, value]) => {
    const row = makeElement("li");
    const strong = makeElement("strong", `${label}: `);
    row.append(strong, document.createTextNode(value));
    summary.append(row);
  });

  const thanks = {
    Borrow: "We hope these decorations help make your home feel extra festive!",
    Share: "Thank you for sharing what you have and helping another home shine!",
    Donate: "Thank you for passing a little Christmas joy to someone else!"
  }[role];

  showFeedback("success", [
    makeElement("h4", `Yippiee, ${name.split(/\s+/)[0]}! Your ${role.toLowerCase()} request is ready. 🎄`),
    summary,
    makeElement("p", `${thanks} Let's celebrate Christmas as one and spread the warmth around.`)
  ]);

  form.reset();
  updateRoleUI();
  updateSelectionCount();
});
