async function spin() {
  if (busy) return;
  busy = true;
  updateControls();
  document.querySelector(".reels").classList.remove("win");
  $("result").textContent = "Spinning…";
  const before = reels.map((r) => r.textContent);
  const symbols = Object.values(ICONS);
  reels.forEach((r) => r.classList.add("rolling"));
  // Visual shuffle only; the real symbols come from the server.
  const shuffle = setInterval(() => reels.forEach((r, i) => {
    if (r.classList.contains("rolling"))
      r.textContent = symbols[(Math.floor(Date.now() / 90) + i) % 4];
  }), 90);
  try {
    const [data] = await Promise.all([
      api("/api/spin", { odds, requestId: ${Date.now()}-${Math.random()} }),
      wait(900),
    ]);
    for (let i = 0; i < 3; i++) {
      await wait(250);
      reels[i].classList.remove("rolling");
      reels[i].textContent = ICONS[data.reels[i]];
    }
    $("result").textContent = data.message;
    document.querySelector(".reels").classList.toggle("win", data.win);
    render(data.state);
    tg?.HapticFeedback?.notificationOccurred(data.win ? "success" : "warning");
    if (data.nuclear) showNuclear(data.nuclear);
    if (data.steal) showSteal(data.steal);
  } catch (error) {
    reels.forEach((r, i) => (r.textContent = before[i]));
    $("result").textContent = error.message;
  } finally {
    clearInterval(shuffle);
    reels.forEach((r) => r.classList.remove("rolling"));
    busy = false;
    updateControls();
  }
}

// Each press goes up one level, then wraps back to 1.
$("oddsBtn").onclick = () => {
  const allowed = availableOdds();
  odds = allowed[(allowed.indexOf(odds) + 1) % allowed.length];
  updateControls();
};
$("spinBtn").onclick = spin;
$("closeBtn").onclick = () => $("modal").close();
$("tourBtn").onclick = () => openModal("Tournament",
  el("p", info || "8 hours per tournament, then a 15-minute break."),
  el("p", "Energy prizes: 1st +300, 2nd +200, 3rd +150"));
$("menuBtn").onclick = () => openModal("How to play",
  el("p", "Match 3: ☢️ attack, 🥷 steal, 🛡️ shield, 💰 1,000,000 coins."),
  el("p", "No match: 1 💰 = 100,000 and 2 💰 = 300,000."));

tg?.ready();
tg?.expand();
api("/api/state")
  .then((data) => { info = data.tournament?.info || ""; render(data.state); })
  .catch((error) => ($("result").textContent = error.message));