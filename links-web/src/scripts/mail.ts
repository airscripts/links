import { mailAddress } from "../lib/mail";

/** How long the row says that it copied the address, in milliseconds. */
const TOLD = 2000;

/** The address is in no page, where programs that send spam would collect it. A press on the row opens
 * the mail app, and copies the address for whoever has none. */
export function startMail() {
  const button = document.querySelector<HTMLButtonElement>("[data-mail]");
  const hint = button?.querySelector("span");

  if (!button || !hint) return;

  const text = hint.textContent!;

  let telling = 0;

  button.closest<HTMLElement>("[hidden]")?.removeAttribute("hidden");

  button.addEventListener("click", async ({ detail }) => {
    const address = mailAddress();

    // After a click the frame that shows the focus would stay behind the mail app.
    if (detail > 0) button.blur();

    location.href = `mailto:${address}`;

    try {
      await navigator.clipboard.writeText(address);
    } catch {
      // Without the clipboard, the mail app still has the address.
      return;
    }

    hint.textContent = "Address copied";
    clearTimeout(telling);
    telling = window.setTimeout(() => (hint.textContent = text), TOLD);
  });
}
