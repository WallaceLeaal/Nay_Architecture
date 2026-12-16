const toggle = document.querySelector(".menu-toggle");
const nav = document.querySelector("#nav");
function menu(open) {
  toggle.setAttribute("aria-expanded", String(open));
  nav.dataset.open = String(open);
}
toggle.onclick = () => menu(nav.dataset.open !== "true");
nav.onclick = () => menu(false);
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && nav.dataset.open === "true") {
    menu(false);
    toggle.focus();
  }
});
const dialog = document.querySelector("dialog");
if (dialog && dialog.showModal) {
  const photos = [...document.querySelectorAll(".zoom")];
  let index = 0;
  const show = n => {
    index = (n + photos.length) % photos.length;
    const image = dialog.querySelector("img");
    image.src = photos[index].href;
    image.alt = photos[index].querySelector("img").alt;
    dialog.querySelector("span").textContent = (index + 1) + " / " + photos.length;
  };
  photos.forEach((a,i) => {
    a.onclick = event => {
      event.preventDefault();
      show(i);
      dialog.showModal();
    };
  });
  dialog.querySelector(".close").onclick = () => dialog.close();
  dialog.querySelector(".next").onclick = () => show(index+1);
  dialog.querySelector(".prev").onclick = () => show(index-1);
  dialog.querySelector("div").hidden = photos.length < 2;
  dialog.onkeydown = e => {
    if (e.key === "ArrowRight") show(index+1);
    if (e.key === "ArrowLeft") show(index-1);
  };
}
