/**
 * A wall of steel morgue drawers, as an inline SVG pattern. Decorative, so hidden from screen
 * readers. It sits only behind the drawer row on Home, where every bit of text is on an opaque
 * --surface (toe tags and the Coroner's bubble), so it never lowers text contrast.
 */
export function MorgueWall() {
  return (
    <svg className="morgue-wall" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="morgue-drawer" width="132" height="84" patternUnits="userSpaceOnUse">
          <rect className="wall-face" x="3" y="3" width="126" height="78" rx="4" />
          <rect className="wall-slot" x="50" y="16" width="32" height="13" rx="1.5" />
          <rect className="wall-handle" x="44" y="54" width="44" height="8" rx="4" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#morgue-drawer)" />
    </svg>
  );
}
