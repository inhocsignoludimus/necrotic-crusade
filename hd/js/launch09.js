document
  .getElementById("albrand")
  .insertAdjacentHTML("beforeend", '<small id="parish-info"></small>');
hideIntroScreens();
const title04 = document.createElement("div");
title04.id = "town04";
title04.innerHTML =
  '<section><div class="cross04"></div><small>IN HOC SIGNO LUDIMUS　 /　 CEDAR 09</small><h1>AFTER LIGHT</h1><h2>Extended Island</h2><p>Choose your starting town.</p><select id="origem05"><option>Elmstead</option><option>Saltmarsh</option><option>Ashgrove</option><option>Fairview</option><option>Cedar Falls</option><option>Millbrook</option><option>Brookhaven</option><option>Oakridge</option><option>Ashford</option><option>Dunmore</option><option>Harlow</option><option>Pinecrest</option><option>Kingsbridge</option><option>Westbrook</option><option>Ironvale</option><option>Port Halden</option></select><p></p><button id="clean04">Survival　 ·　 Day 4</button><button id="dead04">The Dead Arise　 ·　 Day 9</button><button id="save04">Load Game</button><footer>WASD　 Move　　 E　 Open or talk　　 M　 Map</footer></section>';
document.body.append(title04);
document.getElementById("save04").disabled = !newestSave();
// cidades pequenas para o modo Original e cidades com hospital para The Dead Arise
const TOWNS59 = ["Elmstead", "Saltmarsh", "Ashgrove", "Fairview", "Cedar Falls", "Millbrook", "Brookhaven", "Oakridge", "Ashford", "Dunmore", "Harlow", "Pinecrest"],
  WARDS59 = ["Kingsbridge", "Westbrook", "Ironvale", "Port Halden"];
function boot04(mode) {
  if (
    lab06 && mode !== "save" &&
    slotMeta.every(Boolean) &&
    !confirm("All save slots are full. Overwrite the oldest save?")
  )
    return;
  SFX.init();
  const city = document.querySelector("#origem05").value; title04.remove();
  if (mode === "save") {
    continueGame();
    return;
  }
  chosenMap = "x";
  chosenMode = mode;
  if(lab06)selectedProfessions = ["police"];
  spawnChoice = city;
  const backup = findSpawn,
    todos = hospitals,
    leito = mode === "tda" && !lab06;
  if (leito) {
    const daqui = () => todos().filter((b) => regionAt((b.x + b.w / 2) * T, (b.y + b.h / 2) * T)?.name === city);
    hospitals = () => (daqui().length ? daqui() : todos());
  } else findSpawn = () => { const c61 = lab06 ? null : igreja61.comeco(city); if (c61) return c61; const q = parishes04.find(q=>q.city===city); return q ? [q.dx,q.dy+1,city] : [356,438,"Cedar Falls"]; };
  if(lab06){
  document.getElementById("char-name").value = "Alex";
  chosenLook = {
    ...randomLook("m"),
    hair: "#442e22",
    pants: "#424d51",
    jacket: "#cb8131",
    jacketD: "#784627",
    style: "short",
    beard: true,
  };
  }
  try {startGame()} finally {findSpawn=backup;hospitals=todos}
  player.face = leito ? "down" : "up";
  time = TDA ? 17.51 : 16;
  weather.kind = TDA ? "rain" : "cloudy";
  weather.int = TDA ? 0.65 : 0.38;
  document.querySelector("#toasts").replaceChildren();
  if (!lab06 && !quickLocalSave()) toast("This browser has no room to save. Use Menu › Export to keep your game.");
  toast(
    leito
      ? `Day 9. You wake up in ${tdaSpawnLabel.split(", ")[0]}. The ward is dark and nobody answers.`
      : lab06
        ? "Church · Press E to open the door and W to step inside."
        : `Day 4. ${bld[idx(Math.floor(player.x / T), Math.floor((player.y - 4) / T))] >= 0 ? "You wake up in an empty house" : "You wake up"} in ${city}. The power is out and nobody answers.`,
  );
  if (TDA && lab06)
    for (let [x, y] of [
      [425, 462],
      [406, 464],
      [419, 455],
    ])
      if (!solidTile(x, y)) spawnZed(x * 16 + 8, y * 16 + 8);
}
document.querySelector("#clean04").onclick = () => boot04("clean");
document.querySelector("#dead04").onclick = () => boot04("tda");
document.querySelector("#save04").onclick = () => boot04("save");

const visitButton=document.createElement("button");
document.querySelector("#save04").after(visitButton);
visitButton.textContent=lab06?"Back to Game":"Test Tour · Bridges and Landmarks";
visitButton.onclick=()=>{location.hash=lab06?"":"visita";location.reload()};
if(lab06){
  title04.querySelector("h2").textContent="Test Tour";
  title04.querySelector("p").textContent="Progress is temporary. Reload to choose another location.";
  for(const id of ["origem05","clean04","dead04","save04"]) document.getElementById(id).hidden=true;
  for(const [id,label] of Object.entries({boat:"Bridge · Sail Underneath",road:"Bridge · Walk Across",gate:"Ravenmoor · Castle Gate",base:"Military Base",hatch:"Bunker · Hatch"})){
    const el=document.createElement("button");
    el.textContent=label;el.id=id+"06";
    visitButton.before(el);
    el.onclick=()=>{boot04("clean");visit06(id)};
  }
}
