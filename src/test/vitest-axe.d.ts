// vitest-axe's own shipped types augment the old `Vi.Assertion` global
// namespace, which this project's vitest version no longer merges into the
// real `expect()` return type (it declares `Assertion<R, T>` under the
// `vitest` module instead — same pattern @testing-library/jest-dom/types
// uses). This re-declares the one matcher we use against that module.
import type { AxeResults } from 'axe-core'

declare module 'vitest' {
  interface Assertion<T = any> {
    toHaveNoViolations(): T extends Promise<AxeResults> ? Promise<void> : void
  }
}
