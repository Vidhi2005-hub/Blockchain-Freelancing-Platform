const backendURL = "http://127.0.0.1:5000";

document.getElementById("mineBtn").addEventListener("click", async () => {
  const res = await fetch(`${backendURL}/mine`);
  const data = await res.json();
  document.getElementById("output").textContent = JSON.stringify(data, null, 2);
});

document.getElementById("transactionBtn").addEventListener("click", async () => {
  const sender = document.getElementById("sender").value;
  const receiver = document.getElementById("receiver").value;
  const amount = document.getElementById("amount").value;

  const res = await fetch(`${backendURL}/transactions/new`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sender, recipient: receiver, amount }),
  });

  const data = await res.json();
  document.getElementById("output").textContent = JSON.stringify(data, null, 2);
});

document.getElementById("viewChainBtn").addEventListener("click", async () => {
  const res = await fetch(`${backendURL}/chain`);
  const data = await res.json();
  document.getElementById("output").textContent = JSON.stringify(data, null, 2);
});

