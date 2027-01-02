/** The bar turns to glass once the page moves below it. */
export function startScroll() {
  const root = document.documentElement;

  let frame = 0;

  const update = () => {
    frame = 0;
    root.toggleAttribute("data-moved", root.scrollTop > 4);
  };

  const plan = () => {
    frame ||= requestAnimationFrame(update);
  };

  addEventListener("scroll", plan, { passive: true });
  plan();
}
