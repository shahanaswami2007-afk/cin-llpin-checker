// Trim the ends and uppercase a-z only. We avoid toUpperCase() because it can
// turn some unusual Unicode characters into ordinary letters and hide a typo.
export function normalize(input) {
  return input.trim().replace(/[a-z]/g, (letter) => letter.toUpperCase());
}
