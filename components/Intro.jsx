/* The sea that covers the page while the board makes its entrance. Surge moves it, Traveller times it.
   The board's shadow passes under the surface while the 3D loads: plain CSS, so it moves from the first paint.
   It only shows when the script in the layout asks for it, so there is nothing to clear without JavaScript. */
export default function Intro() {
  return <div className="intro" aria-hidden="true"><i className="intro-shade" /></div>;
}
