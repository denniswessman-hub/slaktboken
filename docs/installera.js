(() => {
  "use strict";

  let promptEvent;
  let installed = false;
  let prompting = false;
  const inApp = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const local = () => location.protocol === "file:" || !document.querySelector('link[rel="manifest"]');
  const namn = document.querySelector('meta[name="application-name"]')?.content || "Släktboken";
  const kortnamn = document.querySelector('meta[name="apple-mobile-web-app-title"]')?.content || namn;

  window.addEventListener("beforeinstallprompt", event => {
    if (local() || inApp() || installed) return;
    event.preventDefault();
    promptEvent = event;
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    promptEvent = null;
    document.querySelector("dialog.installera[open]")?.close();
  });

  function show(title, intro, steps = []) {
    if (document.querySelector("dialog.installera[open]")) return;
    const dialog = document.createElement("dialog");
    dialog.className = "installera";
    dialog.setAttribute("aria-labelledby", "installationstitel");

    function add(tag, text, className = "") {
      const element = document.createElement(tag);
      element.className = className;
      element.textContent = text;
      dialog.append(element);
      return element;
    }
    function closeButton(label, className) {
      const button = add("button", label, className);
      button.type = "button";
      button.addEventListener("click", () => dialog.close());
      return button;
    }

    closeButton("×", "close").setAttribute("aria-label", "Stäng");
    add("div", namn, "over");
    add("h2", title).id = "installationstitel";
    add("p", intro);
    if (steps.length) {
      const list = add("ol", "");
      for (const step of steps) {
        const item = document.createElement("li");
        item.textContent = step;
        list.append(item);
      }
    }
    closeButton("Stäng", "primary");
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    document.body.append(dialog);
    dialog.showModal();
  }

  function guide() {
    const ua = navigator.userAgent;
    if (/iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) {
      show("Lägg till på hemskärmen", "Öppna den här sidan i Safari på din iPhone eller iPad.", [
        "Tryck på Dela, rutan med en uppåtpil. Den kan ligga under Mer (…).",
        "Välj Lägg till på hemskärmen. Tryck på Visa mer eller Redigera åtgärder om valet saknas.",
        "Välj namnet " + kortnamn + ". Slå på Öppna som webbapp om reglaget visas och tryck på Lägg till."
      ]);
    } else if (/Android/.test(ua)) {
      show("Lägg till på startskärmen", "Öppna den här sidan i Chrome på din telefon eller surfplatta.", [
        "Tryck på Mer (⋮) vid adressfältet.",
        "Välj Installera och skapa genväg eller Lägg till på startskärmen.",
        "Tryck på Installera eller välj att skapa en genväg och bekräfta."
      ]);
    } else {
      show("Installera " + kortnamn, "Se efter om det finns en installationsikon i adressfältet eller använd webbläsarens meny.", [
        "I Chrome väljer du Mer (⋮) → Casta, spara och dela → Installera sidan som en app.",
        "I Safari på Mac väljer du Arkiv → Lägg till i Dock.",
        "På en telefon öppnar du Släktboken i Safari eller Chrome och väljer Lägg till på hemskärmen här för att få rätt steg."
      ]);
    }
  }

  document.addEventListener("click", async event => {
    if (!event.target.closest("[data-installera]")) return;
    event.preventDefault();
    if (prompting) return;
    if (inApp()) return show("Du är i en webbapp", "För att lägga till en egen ikon för " + kortnamn + " öppnar du den här sidan i webbläsaren.");
    if (installed) return show(kortnamn + " är installerad", "Öppna boken med appikonen på enheten.");
    if (local()) return show("Öppna webbversionen", "Den lokala förhandsvisningen kan inte installeras. Öppna Släktbokens publicerade webbadress på telefonen och välj Lägg till på hemskärmen där.");
    if (!promptEvent) return guide();

    // Webbläsaren tillåter ett enda försök per händelse, direkt vid användarens klick.
    const request = promptEvent;
    promptEvent = null;
    prompting = true;
    try {
      await request.prompt();
    } catch (error) {
      if (error.name !== "AbortError" && !installed) guide();
    } finally {
      prompting = false;
    }
  });
})();
