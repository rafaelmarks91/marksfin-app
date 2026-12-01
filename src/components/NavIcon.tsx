/** Ícones do menu lateral (traço, herdam a cor do link). */
export type NavIconName = "home" | "sheet" | "chart" | "tag" | "bell" | "user" | "logout";

const paths: Record<NavIconName, string[]> = {
  home: ["M3 10.5 12 3l9 7.5", "M5 9.5V21h5v-6h4v6h5V9.5"],
  sheet: ["M4 4h16v16H4z", "M4 9.5h16", "M4 15h16", "M10 4v16"],
  chart: ["M4 20h16", "M4 16l5-6 4 3 7-8", "M15 5h5v5"],
  tag: ["M3 12V4h8l9 9-8 8-9-9z", "M7.5 7.5h.01"],
  bell: ["M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z", "M10 20a2 2 0 0 0 4 0"],
  user: ["M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"],
  logout: ["M15 4h4v16h-4", "M10 8l-4 4 4 4", "M6 12h10"],
};

export function NavIcon({ name }: { name: NavIconName }) {
  return (
    <svg
      className="nav-icon"
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
