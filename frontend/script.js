const API_URL =
  window.location.port === "8000" || window.location.protocol === "file:"
    ? "http://127.0.0.1:5000"
    : window.location.origin;

const statusBanner = document.getElementById("statusBanner");
const explorerStatus = document.getElementById("explorerStatus");
const networkStatus = document.getElementById("networkStatus");
const chainSummary = document.getElementById("chainSummary");
const blockchainOutput = document.getElementById("blockchainOutput");

function showStatus(text, isError = false, target = statusBanner) {
  target.textContent = text;
  target.className = `message ${isError ? "error" : "success"}`;
  target.hidden = false;
  if (target !== statusBanner) {
    statusBanner.textContent = text;
    statusBanner.className = `message ${isError ? "error" : "success"}`;
    statusBanner.hidden = false;
  }
}

async function fetchJson(url, options = {}) {
  let res;
  try {
    res = await fetch(url, options);
  } catch (err) {
    throw new Error(
      `Cannot connect to backend (${API_URL}). Make sure run.bat is running and keep its window open.`
    );
  }
  const contentType = res.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await res.json()
    : { message: await res.text() };

  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

function attachFieldValidation(form) {
  const controls = form.querySelectorAll("input, textarea, select");
  controls.forEach((control) => {
    control.addEventListener("blur", () => {
      if (control.value !== "" || control.dataset.touched === "true") {
        const valid = control.checkValidity();
        control.setAttribute("aria-invalid", String(!valid));
      }
    });
    control.addEventListener("input", () => {
      control.dataset.touched = "true";
      if (control.checkValidity()) {
        control.removeAttribute("aria-invalid");
      }
    });
  });
}

async function refreshChain() {
  const data = await fetchJson(`${API_URL}/get_chain`);
  chainSummary.innerHTML = "";
  const summaryTitle = document.createElement("h3");
  summaryTitle.textContent = `Chain Length: ${data.length} block${data.length === 1 ? "" : "s"}`;
  chainSummary.appendChild(summaryTitle);
  chainSummary.hidden = false;
  blockchainOutput.textContent = JSON.stringify(data.chain, null, 2);
  return data;
}

// Mine new block
document.getElementById("mineBlockBtn").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  try {
    const data = await fetchJson(`${API_URL}/mine_block`);
    showStatus(`${data.message} (Block #${data.index})`);
    await refreshChain();
  } catch (err) {
    showStatus(err.message || "Error mining block", true);
  } finally {
    btn.disabled = false;
  }
});

// Create new freelance contract
const createContractForm = document.getElementById("createContractForm");
attachFieldValidation(createContractForm);
createContractForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!createContractForm.checkValidity()) {
    const firstInvalid = createContractForm.querySelector(":invalid");
    if (firstInvalid) {
      firstInvalid.setAttribute("aria-invalid", "true");
      firstInvalid.focus();
    }
    showStatus("Please complete all required contract fields.", true);
    return;
  }

  const submitBtn = document.getElementById("createContractBtn");
  submitBtn.disabled = true;
  const payload = {
    client: document.getElementById("client").value.trim(),
    freelancer: document.getElementById("freelancer").value.trim(),
    job_title: document.getElementById("jobTitle").value.trim(),
    description: document.getElementById("description").value.trim(),
    amount: document.getElementById("amount").value.trim(),
  };

  try {
    const result = await fetchJson(`${API_URL}/create_contract`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    showStatus(result.message);
    createContractForm.reset();
  } catch (err) {
    showStatus(err.message || "Error creating contract", true);
  } finally {
    submitBtn.disabled = false;
  }
});

// Update existing contract status / rating
const updateContractForm = document.getElementById("updateContractForm");
attachFieldValidation(updateContractForm);
updateContractForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!updateContractForm.checkValidity()) {
    const firstInvalid = updateContractForm.querySelector(":invalid");
    if (firstInvalid) {
      firstInvalid.setAttribute("aria-invalid", "true");
      firstInvalid.focus();
    }
    showStatus("Please fill in client, freelancer, and status (and valid rating 1-5 if provided).", true);
    return;
  }

  const submitBtn = document.getElementById("updateContractBtn");
  submitBtn.disabled = true;
  const ratingVal = document.getElementById("updateRating").value.trim();
  const payload = {
    client: document.getElementById("updateClient").value.trim(),
    freelancer: document.getElementById("updateFreelancer").value.trim(),
    job_title: document.getElementById("updateJobTitle").value.trim(),
    status: document.getElementById("updateStatus").value,
    rating: ratingVal ? Number(ratingVal) : null,
  };

  try {
    const result = await fetchJson(`${API_URL}/update_contract`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    showStatus(result.message);
    updateContractForm.reset();
  } catch (err) {
    showStatus(err.message || "Error updating contract", true);
  } finally {
    submitBtn.disabled = false;
  }
});

// View blockchain
document.getElementById("viewChainBtn").addEventListener("click", async () => {
  try {
    const data = await refreshChain();
    showStatus(`Blockchain loaded (${data.length} block${data.length === 1 ? "" : "s"}).`, false, explorerStatus);
  } catch (err) {
    showStatus(err.message || "Error fetching blockchain", true, explorerStatus);
  }
});

// Verify blockchain validity
document.getElementById("checkValidBtn").addEventListener("click", async () => {
  try {
    const data = await fetchJson(`${API_URL}/is_valid`);
    const isNotValid = data.message.toLowerCase().includes("not valid");
    showStatus(data.message, isNotValid, explorerStatus);
  } catch (err) {
    showStatus(err.message || "Error checking chain validity", true, explorerStatus);
  }
});

// Connect peer nodes
const connectNodeForm = document.getElementById("connectNodeForm");
attachFieldValidation(connectNodeForm);
connectNodeForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!connectNodeForm.checkValidity()) {
    const firstInvalid = connectNodeForm.querySelector(":invalid");
    if (firstInvalid) {
      firstInvalid.setAttribute("aria-invalid", "true");
      firstInvalid.focus();
    }
    showStatus("Please enter at least one peer node URL.", true, networkStatus);
    return;
  }

  const nodes = document
    .getElementById("nodeAddresses")
    .value.split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (nodes.length === 0) {
    showStatus("Please enter at least one peer node URL.", true, networkStatus);
    return;
  }

  const submitBtn = document.getElementById("connectNodeBtn");
  submitBtn.disabled = true;
  try {
    const data = await fetchJson(`${API_URL}/connect_node`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nodes }),
    });
    showStatus(`${data.message} Connected peers: ${data.total_nodes.join(", ")}`, false, networkStatus);
    connectNodeForm.reset();
  } catch (err) {
    showStatus(err.message || "Error connecting nodes", true, networkStatus);
  } finally {
    submitBtn.disabled = false;
  }
});

// Sync longest valid chain across connected peers
document.getElementById("replaceChainBtn").addEventListener("click", async () => {
  try {
    const data = await fetchJson(`${API_URL}/replace_chain`);
    showStatus(data.message, false, networkStatus);
    await refreshChain();
  } catch (err) {
    showStatus(err.message || "Error syncing chain", true, networkStatus);
  }
});
