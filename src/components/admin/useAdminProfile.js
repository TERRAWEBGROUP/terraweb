// Placeholder for the profile hook referenced by the records screens but not
// used in the current build. Returns an empty profile so any accidental call
// remains safe.
export default function useAdminProfile() {
  return { profile: null, loading: false };
}
