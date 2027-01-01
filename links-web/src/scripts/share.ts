/** How long the bar says that the address was copied, in milliseconds. */
const TOLD = 2000;

/** Hands the page to the system to share it, or copies its address where there is no such dialog. */
export function startShare() {
  const button = document.querySelector<HTMLButtonElement>("#share");
  const told = document.querySelector<HTMLElement>("#told");

  if (!button || !told) return;

  let telling = 0;

  const tell = (text: string) => {
    told.textContent = text;
    clearTimeout(telling);
    telling = window.setTimeout(() => (told.textContent = ""), TOLD);
  };

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      tell("Link copied");
    } catch {
      tell("Copy it from the address bar");
    }
  };

  button.hidden = false;

  button.addEventListener("click", async () => {
    const url = location.origin + location.pathname;

    if (!navigator.share) return copy(url);

    try {
      await navigator.share({ title: document.title, url });
    } catch (error) {
      // Whoever closed the dialog did so on purpose.
      if ((error as DOMException).name !== "AbortError") await copy(url);
    }
  });
}
