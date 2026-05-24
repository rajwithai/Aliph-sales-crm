import colors from "@/constants/colors";

/**
 * Returns the Aliph dark design tokens.
 * The app is always dark (userInterfaceStyle: "dark" in app.json).
 */
export function useColors() {
  return { ...colors.dark, radius: colors.radius };
}
